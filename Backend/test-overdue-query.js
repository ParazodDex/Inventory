const pool = require('./db');

async function testOverdueDetection() {
  try {
    console.log('Testing overdue detection...\n');
    
    // Manually run the overdue query
    const overdueQuery = `
      SELECT 
        bt.id,
        bt.transaction_code,
        bt.status,
        bt.expected_return_date,
        br.first_name,
        br.last_name,
        i.name as item_name,
        (CURRENT_DATE - bt.expected_return_date) as days_overdue
      FROM borrow_transactions bt
      JOIN borrowers br ON bt.borrower_id = br.id
      JOIN items i ON bt.item_id = i.id
      WHERE (bt.status = 'Borrowed' OR bt.status = 'Overdue')
        AND bt.expected_return_date < CURRENT_DATE
      ORDER BY bt.expected_return_date ASC
    `;
    
    const result = await pool.query(overdueQuery);
    
    console.log(`Found ${result.rows.length} overdue transactions:\n`);
    result.rows.forEach(t => {
      console.log(`  ✓ ${t.transaction_code}`);
      console.log(`    Status: ${t.status}`);
      console.log(`    Borrower: ${t.first_name} ${t.last_name}`);
      console.log(`    Item: ${t.item_name}`);
      console.log(`    Days overdue: ${t.days_overdue}`);
      console.log(`    Expected return: ${t.expected_return_date}\n`);
    });
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await pool.end();
    process.exit(0);
  }
}

testOverdueDetection();
