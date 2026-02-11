const pool = require('../Backend/db');

async function testNotifications() {
  try {
    console.log('Testing notification system...\n');

    // Check for overdue transactions
    console.log('=== Checking for Overdue Transactions ===');
    const overdueQuery = `
      SELECT 
        bt.id,
        bt.transaction_code,
        bt.status,
        bt.borrow_date,
        bt.expected_return_date,
        CURRENT_DATE as today,
        (CURRENT_DATE - bt.expected_return_date) as days_overdue,
        br.first_name,
        br.last_name,
        i.name as item_name
      FROM borrow_transactions bt
      JOIN borrowers br ON bt.borrower_id = br.id
      JOIN items i ON bt.item_id = i.id
      WHERE bt.status = 'Borrowed'
      ORDER BY bt.expected_return_date
    `;
    
    const overdueResult = await pool.query(overdueQuery);
    console.log(`Found ${overdueResult.rows.length} borrowed transaction(s):\n`);
    
    overdueResult.rows.forEach(row => {
      console.log(`ID: ${row.id}`);
      console.log(`Transaction: ${row.transaction_code}`);
      console.log(`Status: ${row.status}`);
      console.log(`Borrower: ${row.first_name} ${row.last_name}`);
      console.log(`Item: ${row.item_name}`);
      console.log(`Expected Return: ${row.expected_return_date}`);
      console.log(`Today: ${row.today}`);
      console.log(`Days Overdue: ${row.days_overdue}`);
      console.log(`Is Overdue: ${row.expected_return_date < row.today ? 'YES' : 'NO'}`);
      console.log('---');
    });

    // Now test notification generation
    console.log('\n=== Generating Notifications ===');
    const { generateNotifications } = require('../Backend/controllers/notification.controller');
    await generateNotifications();
    console.log('Notifications generated successfully\n');

    // Check notifications table
    console.log('=== Checking Notifications Table ===');
    const notificationsResult = await pool.query(`
      SELECT 
        id,
        type,
        severity,
        title,
        message,
        created_at
      FROM notifications
      WHERE is_dismissed = FALSE
      ORDER BY severity, created_at DESC
    `);
    
    console.log(`Found ${notificationsResult.rows.length} active notification(s):\n`);
    
    notificationsResult.rows.forEach(notif => {
      console.log(`[${notif.severity.toUpperCase()}] ${notif.type}`);
      console.log(`Title: ${notif.title}`);
      console.log(`Message: ${notif.message}`);
      console.log(`Created: ${notif.created_at}`);
      console.log('---');
    });

    console.log('\nTest completed successfully!');
    process.exit(0);
    
  } catch (error) {
    console.error('Error testing notifications:', error);
    process.exit(1);
  }
}

testNotifications();
