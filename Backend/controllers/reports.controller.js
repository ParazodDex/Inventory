const pool = require('../db');

// Get overview analytics
const getOverviewAnalytics = async (req, res) => {
  try {
    // Total items and value
    const itemsResult = await pool.query(`
      SELECT 
        COUNT(*) as total_items,
        SUM(quantity) as total_quantity,
        SUM(total_value) as total_value
      FROM items
      WHERE status != 'Disposed'
    `);

    // Items by condition
    const conditionsResult = await pool.query(`
      SELECT 
        ic.name as condition,
        COUNT(i.id) as count
      FROM items i
      JOIN item_conditions ic ON i.condition_id = ic.id
      GROUP BY ic.name
      ORDER BY ic.id
    `);

    // Active borrows
    const borrowsResult = await pool.query(`
      SELECT COUNT(*) as active_borrows
      FROM borrow_transactions
      WHERE status IN ('Borrowed', 'Overdue')
    `);

    // Overdue items
    const overdueResult = await pool.query(`
      SELECT COUNT(*) as overdue_count
      FROM borrow_transactions
      WHERE status = 'Overdue' 
         OR (status = 'Borrowed' AND expected_return_date < CURRENT_DATE)
    `);

    // Items needing attention (damaged, poor condition, out of stock)
    const attentionResult = await pool.query(`
      SELECT 
        COUNT(*) FILTER (WHERE quantity = 0) as out_of_stock,
        COUNT(*) FILTER (WHERE quantity < 10 AND quantity > 0) as low_stock,
        COUNT(*) FILTER (WHERE condition_id >= 4) as damaged_items
      FROM items
      WHERE status != 'Disposed'
    `);

    res.json({
      overview: {
        totalItems: parseInt(itemsResult.rows[0].total_items) || 0,
        totalQuantity: parseInt(itemsResult.rows[0].total_quantity) || 0,
        totalValue: parseFloat(itemsResult.rows[0].total_value) || 0,
        activeBorrows: parseInt(borrowsResult.rows[0].active_borrows) || 0,
        overdueCount: parseInt(overdueResult.rows[0].overdue_count) || 0,
        outOfStock: parseInt(attentionResult.rows[0].out_of_stock) || 0,
        lowStock: parseInt(attentionResult.rows[0].low_stock) || 0,
        damagedItems: parseInt(attentionResult.rows[0].damaged_items) || 0
      },
      conditionBreakdown: conditionsResult.rows
    });
  } catch (error) {
    console.error('Error fetching overview analytics:', error);
    res.status(500).json({ error: 'Failed to fetch overview analytics' });
  }
};

// Get borrowing statistics by time period
const getBorrowingStats = async (req, res) => {
  try {
    const { period = 'monthly' } = req.query;

    let dateFormat, groupBy, limit;
    switch (period) {
      case 'daily':
        dateFormat = 'YYYY-MM-DD';
        groupBy = "DATE(borrow_date)";
        limit = 30;
        break;
      case 'weekly':
        dateFormat = 'YYYY-"W"IW';
        groupBy = "DATE_TRUNC('week', borrow_date)";
        limit = 12;
        break;
      case 'monthly':
        dateFormat = 'YYYY-MM';
        groupBy = "DATE_TRUNC('month', borrow_date)";
        limit = 12;
        break;
      case 'annually':
        dateFormat = 'YYYY';
        groupBy = "DATE_TRUNC('year', borrow_date)";
        limit = 5;
        break;
      default:
        dateFormat = 'YYYY-MM';
        groupBy = "DATE_TRUNC('month', borrow_date)";
        limit = 12;
    }

    const result = await pool.query(`
      SELECT 
        TO_CHAR(${groupBy}, '${dateFormat}') as period,
        COUNT(*) as total_transactions,
        COUNT(*) FILTER (WHERE status = 'Borrowed' OR status = 'Overdue') as active,
        COUNT(*) FILTER (WHERE status = 'Returned') as returned,
        COUNT(*) FILTER (WHERE status = 'Overdue' OR (status = 'Borrowed' AND expected_return_date < CURRENT_DATE)) as overdue
      FROM borrow_transactions
      GROUP BY ${groupBy}
      ORDER BY ${groupBy} DESC
      LIMIT ${limit}
    `);

    res.json({ borrowingStats: result.rows.reverse() });
  } catch (error) {
    console.error('Error fetching borrowing stats:', error);
    res.status(500).json({ error: 'Failed to fetch borrowing stats' });
  }
};

// Get inventory trends by time period
const getInventoryTrends = async (req, res) => {
  try {
    const { period = 'monthly' } = req.query;

    let dateFormat, groupBy, limit;
    switch (period) {
      case 'daily':
        dateFormat = 'YYYY-MM-DD';
        groupBy = "DATE(created_at)";
        limit = 30;
        break;
      case 'weekly':
        dateFormat = 'YYYY-"W"IW';
        groupBy = "DATE_TRUNC('week', created_at)";
        limit = 12;
        break;
      case 'monthly':
        dateFormat = 'YYYY-MM';
        groupBy = "DATE_TRUNC('month', created_at)";
        limit = 12;
        break;
      case 'annually':
        dateFormat = 'YYYY';
        groupBy = "DATE_TRUNC('year', created_at)";
        limit = 5;
        break;
      default:
        dateFormat = 'YYYY-MM';
        groupBy = "DATE_TRUNC('month', created_at)";
        limit = 12;
    }

    const result = await pool.query(`
      SELECT 
        TO_CHAR(${groupBy}, '${dateFormat}') as period,
        COUNT(*) as items_added,
        SUM(quantity) as total_quantity_added,
        SUM(total_value) as total_value_added
      FROM items
      GROUP BY ${groupBy}
      ORDER BY ${groupBy} DESC
      LIMIT ${limit}
    `);

    res.json({ inventoryTrends: result.rows.reverse() });
  } catch (error) {
    console.error('Error fetching inventory trends:', error);
    res.status(500).json({ error: 'Failed to fetch inventory trends' });
  }
};

// Get damaged/maintenance items report
const getDamagedMaintenanceReport = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        i.id,
        i.item_code,
        i.name,
        i.quantity,
        ic.name as condition,
        i.status,
        c.name as category,
        l.name as location,
        i.notes,
        i.updated_at
      FROM items i
      LEFT JOIN item_conditions ic ON i.condition_id = ic.id
      LEFT JOIN categories c ON i.category_id = c.id
      LEFT JOIN locations l ON i.location_id = l.id
      WHERE i.condition_id >= 4 OR i.status IN ('Maintenance', 'Damaged')
      ORDER BY i.condition_id DESC, i.updated_at DESC
    `);

    // Get history of condition changes
    const historyResult = await pool.query(`
      SELECT 
        ih.item_id,
        i.item_code,
        i.name as item_name,
        ih.action,
        ih.old_value,
        ih.new_value,
        ih.changed_at,
        u.username as changed_by_user
      FROM item_history ih
      JOIN items i ON ih.item_id = i.id
      LEFT JOIN users u ON ih.changed_by = u.id
      WHERE ih.field_changed = 'condition_id' 
        AND (ih.new_value IN ('4', '5') OR ih.old_value IN ('4', '5'))
      ORDER BY ih.changed_at DESC
      LIMIT 50
    `);

    res.json({ 
      damagedItems: result.rows,
      conditionHistory: historyResult.rows
    });
  } catch (error) {
    console.error('Error fetching damaged/maintenance report:', error);
    res.status(500).json({ error: 'Failed to fetch damaged/maintenance report' });
  }
};

// Get top borrowed items
const getTopBorrowedItems = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const result = await pool.query(`
      SELECT 
        i.item_code,
        i.name,
        c.name as category,
        COUNT(*) as borrow_count,
        COUNT(*) FILTER (WHERE bt.status = 'Returned') as returned_count,
        COUNT(*) FILTER (WHERE bt.status = 'Overdue' OR (bt.status = 'Borrowed' AND bt.expected_return_date < CURRENT_DATE)) as overdue_count
      FROM borrow_transactions bt
      JOIN items i ON bt.item_id = i.id
      LEFT JOIN categories c ON i.category_id = c.id
      GROUP BY i.id, i.item_code, i.name, c.name
      ORDER BY borrow_count DESC
      LIMIT $1
    `, [limit]);

    res.json({ topBorrowedItems: result.rows });
  } catch (error) {
    console.error('Error fetching top borrowed items:', error);
    res.status(500).json({ error: 'Failed to fetch top borrowed items' });
  }
};

// Get category-wise inventory report
const getCategoryReport = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        c.name as category,
        COUNT(i.id) as total_items,
        SUM(i.quantity) as total_quantity,
        SUM(i.total_value) as total_value,
        COUNT(*) FILTER (WHERE i.quantity = 0) as out_of_stock_count,
        COUNT(*) FILTER (WHERE i.condition_id >= 4) as damaged_count
      FROM categories c
      LEFT JOIN items i ON c.id = i.category_id AND i.status != 'Disposed'
      GROUP BY c.id, c.name
      ORDER BY total_quantity DESC
    `);

    res.json({ categoryReport: result.rows });
  } catch (error) {
    console.error('Error fetching category report:', error);
    res.status(500).json({ error: 'Failed to fetch category report' });
  }
};

module.exports = {
  getOverviewAnalytics,
  getBorrowingStats,
  getInventoryTrends,
  getDamagedMaintenanceReport,
  getTopBorrowedItems,
  getCategoryReport
};
