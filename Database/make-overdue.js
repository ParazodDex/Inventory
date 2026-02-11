const pool = require('../Backend/db');

async function makeTransactionOverdue() {
  try {
    console.log('Making transaction ID 8 overdue...\n');

    // Update transaction 8 to be 5 days overdue
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 5);
    const pastDateStr = pastDate.toISOString().split('T')[0];

    await pool.query(`
      UPDATE borrow_transactions
      SET expected_return_date = $1
      WHERE id = 8
    `, [pastDateStr]);

    console.log(`✓ Updated transaction 8 expected_return_date to: ${pastDateStr}`);
    console.log(`  Current date: ${new Date().toISOString().split('T')[0]}`);

    // Verify the update
    const result = await pool.query(`
      SELECT 
        id,
        transaction_code,
        status,
        expected_return_date,
        CURRENT_DATE as today,
        (CURRENT_DATE - expected_return_date) as days_overdue
      FROM borrow_transactions
      WHERE id = 8
    `);

    console.log('\nTransaction after update:');
    console.log(result.rows[0]);

    // Generate notifications
    console.log('\n=== Generating Notifications ===');
    const { generateNotifications } = require('../Backend/controllers/notification.controller');
    await generateNotifications();

    // Check notifications
    const notifResult = await pool.query(`
      SELECT * FROM notifications 
      WHERE type = 'overdue' AND is_dismissed = FALSE
    `);

    console.log(`\n✓ Found ${notifResult.rows.length} overdue notification(s)`);
    notifResult.rows.forEach(notif => {
      console.log(`\n  [${notif.severity.toUpperCase()}] ${notif.title}`);
      console.log(`  Message: ${notif.message}`);
      console.log(`  Metadata:`, notif.metadata);
    });

    console.log('\n✓ Done!');
    process.exit(0);
    
  } catch (error) {
    console.error('Error:', error);
    console.error(error.stack);
    process.exit(1);
  }
}

makeTransactionOverdue();
