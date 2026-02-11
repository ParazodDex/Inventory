const pool = require('../Backend/db');

async function debugOverdueQuery() {
  try {
    console.log('=== Debugging Overdue Query ===\n');

    // First, check all borrowed transactions
    const allBorrowedResult = await pool.query(`
      SELECT 
        bt.id,
        bt.transaction_code,
        bt.status,
        bt.expected_return_date::DATE as expected_return_date,
        CURRENT_DATE as today,
        bt.expected_return_date < CURRENT_DATE as is_overdue,
        bt.expected_return_date::DATE < CURRENT_DATE as is_overdue_cast
      FROM borrow_transactions bt
      WHERE bt.status = 'Borrowed'
      ORDER BY bt.id DESC
    `);

    console.log(`Found ${allBorrowedResult.rows.length} borrowed transactions:`);
    allBorrowedResult.rows.forEach(row => {
      console.log(`\nID: ${row.id}`);
      console.log(`Code: ${row.transaction_code}`);
      console.log(`Status: ${row.status}`);
      console.log(`Expected Return: ${row.expected_return_date}`);
      console.log(`Today: ${row.today}`);
      console.log(`Is Overdue (no cast): ${row.is_overdue}`);
      console.log(`Is Overdue (with cast): ${row.is_overdue_cast}`);
    });

    // Now run the exact overdue query
    console.log('\n\n=== Running Overdue Query ===\n');
    const overdueResult = await pool.query(`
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
      WHERE bt.status = 'Borrowed' 
        AND bt.expected_return_date < CURRENT_DATE
      ORDER BY bt.expected_return_date ASC
    `);

    console.log(`Found ${overdueResult.rows.length} overdue transactions:`);
    overdueResult.rows.forEach(row => {
      console.log(`\nID: ${row.id}`);
      console.log(`Code: ${row.transaction_code}`);
      console.log(`Borrower: ${row.first_name} ${row.last_name}`);
      console.log(`Item: ${row.item_name}`);
      console.log(`Expected Return: ${row.expected_return_date}`);
      console.log(`Days Overdue: ${row.days_overdue}`);
    });

    process.exit(0);
    
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

debugOverdueQuery();
