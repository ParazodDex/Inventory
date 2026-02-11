const pool = require('../Backend/db');

async function createOverdueTransaction() {
  const client = await pool.connect();
  
  try {
    console.log('Creating test overdue transaction...\n');

    await client.query('BEGIN');

    // Get a borrower
    const borrowerResult = await client.query('SELECT id, first_name, last_name FROM borrowers LIMIT 1');
    if (borrowerResult.rows.length === 0) {
      throw new Error('No borrowers found');
    }
    const borrower = borrowerResult.rows[0];
    console.log(`Using borrower: ${borrower.first_name} ${borrower.last_name}`);

    // Get an available item
    const itemResult = await client.query('SELECT id, name, quantity FROM items WHERE quantity > 0 AND status = \'Available\' LIMIT 1');
    if (itemResult.rows.length === 0) {
      throw new Error('No available items found');
    }
    const item = itemResult.rows[0];
    console.log(`Using item: ${item.name} (Current quantity: ${item.quantity})`);

    // Create an overdue transaction (expected return date 5 days ago)
    const transactionCode = `BRW-TEST-OVERDUE-${Date.now()}`;
    const overdueDate = new Date();
    overdueDate.setDate(overdueDate.getDate() - 5); // 5 days ago
    
    const borrowDate = new Date();
    borrowDate.setDate(borrowDate.getDate() - 10); // Borrowed 10 days ago

    const insertResult = await client.query(`
      INSERT INTO borrow_transactions 
        (transaction_code, borrower_id, item_id, quantity, borrow_date, expected_return_date, status, approved_by, condition_on_borrow)
      VALUES ($1, $2, $3, 1, $4, $5, 'Borrowed', 1, 1)
      RETURNING id, transaction_code, expected_return_date
    `, [transactionCode, borrower.id, item.id, borrowDate, overdueDate]);

    const transaction = insertResult.rows[0];
    console.log(`\n✓ Created overdue transaction:`);
    console.log(`  ID: ${transaction.id}`);
    console.log(`  Code: ${transaction.transaction_code}`);
    console.log(`  Expected Return Date: ${transaction.expected_return_date}`);
    console.log(`  Current Date: ${new Date()}`);
    console.log(`  Days Overdue: 5`);

    // Update item quantity
    await client.query('UPDATE items SET quantity = quantity - 1 WHERE id = $1', [item.id]);

    await client.query('COMMIT');
    console.log('\n✓ Transaction committed successfully');

    // Now generate notifications
    console.log('\n=== Generating Notifications ===');
    const { generateNotifications } = require('../Backend/controllers/notification.controller');
    await generateNotifications();

    // Check for overdue notifications
    const notifResult = await client.query(`
      SELECT * FROM notifications 
      WHERE type = 'overdue' AND is_dismissed = FALSE
    `);

    console.log(`\n✓ Found ${notifResult.rows.length} overdue notification(s)`);
    notifResult.rows.forEach(notif => {
      console.log(`\n  Title: ${notif.title}`);
      console.log(`  Message: ${notif.message}`);
      console.log(`  Severity: ${notif.severity}`);
    });

    console.log('\n✓ Test overdue transaction created successfully!');
    process.exit(0);
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error:', error);
    process.exit(1);
  } finally {
    client.release();
  }
}

createOverdueTransaction();
