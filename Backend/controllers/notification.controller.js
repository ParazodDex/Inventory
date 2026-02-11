const pool = require('../db');

// Cache to prevent duplicate generation
let lastGenerationTime = 0;
let isGenerating = false;
const GENERATION_COOLDOWN = 30000; // 30 seconds

// Generate and update notifications in database
const generateNotifications = async () => {
  // Prevent concurrent generation
  if (isGenerating) {
    console.log('Notification generation already in progress, skipping...');
    return;
  }

  // Check if we generated recently
  const now = Date.now();
  if (now - lastGenerationTime < GENERATION_COOLDOWN) {
    console.log('Notifications were generated recently, skipping...');
    return;
  }

  isGenerating = true;
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // Clear existing non-dismissed notifications to regenerate them
    await client.query('DELETE FROM notifications WHERE is_dismissed = FALSE');

    // 1. Check for items OUT OF STOCK
    const outOfStockQuery = `
      SELECT 
        i.id,
        i.item_code,
        i.name,
        i.quantity,
        c.name as category
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      WHERE i.quantity = 0 AND i.status = 'Available'
      ORDER BY i.name
    `;
    const outOfStockResult = await client.query(outOfStockQuery);
    
    for (const item of outOfStockResult.rows) {
      await client.query(`
        INSERT INTO notifications (type, severity, title, message, reference_type, reference_id, metadata)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [
        'out_of_stock',
        'critical',
        'Item Out of Stock',
        `${item.name} (${item.item_code}) is out of stock`,
        'item',
        item.id,
        JSON.stringify({
          item_code: item.item_code,
          item_name: item.name,
          category: item.category,
          quantity: item.quantity
        })
      ]);
    }

    // 2. Check for items NEARING OUT OF STOCK (quantity < 10)
    const lowStockQuery = `
      SELECT 
        i.id,
        i.item_code,
        i.name,
        i.quantity,
        c.name as category
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      WHERE i.quantity > 0 AND i.quantity < 10 AND i.status = 'Available'
      ORDER BY i.quantity ASC, i.name
    `;
    const lowStockResult = await client.query(lowStockQuery);
    
    for (const item of lowStockResult.rows) {
      await client.query(`
        INSERT INTO notifications (type, severity, title, message, reference_type, reference_id, metadata)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [
        'low_stock',
        'warning',
        'Low Stock Alert',
        `${item.name} (${item.item_code}) has only ${item.quantity} units left`,
        'item',
        item.id,
        JSON.stringify({
          item_code: item.item_code,
          item_name: item.name,
          category: item.category,
          quantity: item.quantity
        })
      ]);
    }

    // 3. Check for items with POOR or DAMAGED condition
    const poorConditionQuery = `
      SELECT 
        i.id,
        i.item_code,
        i.name,
        i.quantity,
        ic.name as condition,
        c.name as category
      FROM items i
      LEFT JOIN item_conditions ic ON i.condition_id = ic.id
      LEFT JOIN categories c ON i.category_id = c.id
      WHERE ic.name IN ('Poor', 'Damaged', 'Broken')
      ORDER BY ic.name, i.name
    `;
    const poorConditionResult = await client.query(poorConditionQuery);
    
    for (const item of poorConditionResult.rows) {
      await client.query(`
        INSERT INTO notifications (type, severity, title, message, reference_type, reference_id, metadata)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [
        'poor_condition',
        'warning',
        'Item Condition Alert',
        `${item.name} (${item.item_code}) is in ${item.condition} condition`,
        'item',
        item.id,
        JSON.stringify({
          item_code: item.item_code,
          item_name: item.name,
          category: item.category,
          condition: item.condition,
          quantity: item.quantity
        })
      ]);
    }

    // 4. Check for OVERDUE borrowers
    const overdueQuery = `
      SELECT 
        bt.id,
        bt.transaction_code,
        bt.borrow_date,
        bt.expected_return_date,
        bt.quantity,
        br.first_name,
        br.last_name,
        br.borrower_code,
        br.phone,
        i.name as item_name,
        i.item_code,
        (CURRENT_DATE - bt.expected_return_date) as days_overdue
      FROM borrow_transactions bt
      JOIN borrowers br ON bt.borrower_id = br.id
      JOIN items i ON bt.item_id = i.id
      WHERE (bt.status = 'Borrowed' OR bt.status = 'Overdue')
        AND bt.expected_return_date < CURRENT_DATE
      ORDER BY bt.expected_return_date ASC
    `;
    const overdueResult = await client.query(overdueQuery);
    
    console.log(`Found ${overdueResult.rows.length} overdue transactions`);
    
    for (const transaction of overdueResult.rows) {
      await client.query(`
        INSERT INTO notifications (type, severity, title, message, reference_type, reference_id, metadata)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [
        'overdue',
        'critical',
        'Overdue Return',
        `${transaction.first_name} ${transaction.last_name} is ${transaction.days_overdue} day(s) overdue for ${transaction.item_name}`,
        'transaction',
        transaction.id,
        JSON.stringify({
          transaction_code: transaction.transaction_code,
          borrower_name: `${transaction.first_name} ${transaction.last_name}`,
          borrower_code: transaction.borrower_code,
          borrower_phone: transaction.phone,
          item_name: transaction.item_name,
          item_code: transaction.item_code,
          expected_return_date: transaction.expected_return_date,
          days_overdue: transaction.days_overdue,
          quantity: transaction.quantity
        })
      ]);
    }

    // 5. Check for returns DUE SOON (within 3 days)
    const dueSoonQuery = `
      SELECT 
        bt.id,
        bt.transaction_code,
        bt.borrow_date,
        bt.expected_return_date,
        bt.quantity,
        br.first_name,
        br.last_name,
        br.borrower_code,
        br.phone,
        i.name as item_name,
        i.item_code,
        (bt.expected_return_date - CURRENT_DATE) as days_until_due
      FROM borrow_transactions bt
      JOIN borrowers br ON bt.borrower_id = br.id
      JOIN items i ON bt.item_id = i.id
      WHERE bt.status = 'Borrowed' 
        AND bt.expected_return_date >= CURRENT_DATE
        AND bt.expected_return_date <= CURRENT_DATE + INTERVAL '3 days'
      ORDER BY bt.expected_return_date ASC
    `;
    const dueSoonResult = await client.query(dueSoonQuery);
    
    for (const transaction of dueSoonResult.rows) {
      const daysText = transaction.days_until_due === 0 ? 'today' : 
                       transaction.days_until_due === 1 ? 'tomorrow' : 
                       `in ${transaction.days_until_due} days`;
      
      await client.query(`
        INSERT INTO notifications (type, severity, title, message, reference_type, reference_id, metadata)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [
        'due_soon',
        'info',
        'Return Due Soon',
        `${transaction.first_name} ${transaction.last_name} should return ${transaction.item_name} ${daysText}`,
        'transaction',
        transaction.id,
        JSON.stringify({
          transaction_code: transaction.transaction_code,
          borrower_name: `${transaction.first_name} ${transaction.last_name}`,
          borrower_code: transaction.borrower_code,
          borrower_phone: transaction.phone,
          item_name: transaction.item_name,
          item_code: transaction.item_code,
          expected_return_date: transaction.expected_return_date,
          days_until_due: transaction.days_until_due,
          quantity: transaction.quantity
        })
      ]);
    }

    await client.query('COMMIT');
    lastGenerationTime = Date.now();
    console.log(`Generated notifications successfully at ${new Date().toISOString()}`);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error generating notifications:', error);
    throw error;
  } finally {
    isGenerating = false;
    client.release();
  }
};

// Get all notifications from database
const getNotifications = async (req, res) => {
  try {
    // First, regenerate notifications
    await generateNotifications();

    // Fetch from database
    const result = await pool.query(`
      SELECT 
        id,
        type,
        severity,
        title,
        message,
        reference_type,
        reference_id,
        metadata,
        is_read,
        is_dismissed,
        created_at,
        updated_at
      FROM notifications
      WHERE is_dismissed = FALSE
      ORDER BY 
        CASE severity 
          WHEN 'critical' THEN 1
          WHEN 'warning' THEN 2
          WHEN 'info' THEN 3
        END,
        created_at DESC
    `);

    // Transform the results to match the frontend format
    const notifications = result.rows.map(row => {
      const metadata = row.metadata || {};
      return {
        id: `${row.type}_${row.id}`,
        db_id: row.id,
        type: row.type,
        severity: row.severity,
        title: row.title,
        message: row.message,
        reference_type: row.reference_type,
        reference_id: row.reference_id,
        is_read: row.is_read,
        is_dismissed: row.is_dismissed,
        timestamp: row.created_at,
        ...metadata
      };
    });

    res.json({
      success: true,
      count: notifications.length,
      notifications
    });

  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch notifications',
      details: error.message
    });
  }
};

// Get Generate notifications if needed (respects cooldown)
const getNotificationCounts = async (req, res) => {
  try {
    // Regenerate notifications first
    await generateNotifications();

    const result = await pool.query(`
      SELECT 
        type,
        COUNT(*) as count
      FROM notifications
      WHERE is_dismissed = FALSE
      GROUP BY type
    `);

    const counts = {
      out_of_stock: 0,
      low_stock: 0,
      poor_condition: 0,
      overdue: 0,
      due_soon: 0,
      total: 0
    };

    result.rows.forEach(row => {
      counts[row.type] = parseInt(row.count);
      counts.total += parseInt(row.count);
    });

    res.json({
      success: true,
      counts
    });

  } catch (error) {
    console.error('Error fetching notification counts:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch notification counts',
      details: error.message
    });
  }
};

// Mark notification as read
const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query(
      'UPDATE notifications SET is_read = TRUE WHERE id = $1',
      [id]
    );

    res.json({
      success: true,
      message: 'Notification marked as read'
    });

  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to mark notification as read' 
    });
  }
};

// Dismiss notification
const dismissNotification = async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query(
      'UPDATE notifications SET is_dismissed = TRUE WHERE id = $1',
      [id]
    );

    res.json({
      success: true,
      message: 'Notification dismissed'
    });

  } catch (error) {
    console.error('Error dismissing notification:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to dismiss notification' 
    });
  }
};

// Manually trigger notification generation
const refreshNotifications = async (req, res) => {
  try {
    await generateNotifications();

    res.json({
      success: true,
      message: 'Notifications refreshed successfully'
    });

  } catch (error) {
    console.error('Error refreshing notifications:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to refresh notifications',
      details: error.message
    });
  }
};

module.exports = {
  getNotifications,
  getNotificationCounts,
  markAsRead,
  dismissNotification,
  refreshNotifications,
  generateNotifications
};
