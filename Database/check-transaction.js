const pool = require('../Backend/db');

async function checkTransaction() {
  try {
    const result = await pool.query(`
      SELECT 
        id,
        transaction_code,
        status,
        borrow_date,
        expected_return_date,
        borrower_id,
        item_id
      FROM borrow_transactions
      WHERE id = 14 OR transaction_code LIKE '%TEST-OVERDUE%'
      ORDER BY id DESC
    `);

    console.log(`Found ${result.rows.length} test transactions:`);
    result.rows.forEach(row => {
      console.log('\n', row);
    });

    // Check all transactions
    const allResult = await pool.query(`
      SELECT COUNT(*) as count FROM borrow_transactions
    `);
    console.log(`\nTotal transactions in database: ${allResult.rows[0].count}`);

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkTransaction();
