const pool = require('../Backend/db');

async function testDueSoon() {
  try {
    console.log('=== Testing Due Soon Notifications ===\n');
    console.log(`Current Date: ${new Date().toISOString().split('T')[0]}\n`);

    // Check all borrowed transactions and their due dates
    const borrowedQuery = `
      SELECT 
        bt.id,
        bt.transaction_code,
        bt.status,
        bt.expected_return_date,
        CURRENT_DATE as today,
        (bt.expected_return_date - CURRENT_DATE) as days_until_due,
        br.first_name || ' ' || br.last_name as borrower,
        i.name as item
      FROM borrow_transactions bt
      JOIN borrowers br ON bt.borrower_id = br.id
      JOIN items i ON bt.item_id = i.id
      WHERE bt.status = 'Borrowed'
      ORDER BY bt.expected_return_date
    `;
    
    const borrowedResult = await pool.query(borrowedQuery);
    
    console.log(`Found ${borrowedResult.rows.length} borrowed transactions:\n`);
    
    borrowedResult.rows.forEach(row => {
      const daysUntil = row.days_until_due;
      const isDueSoon = daysUntil >= 0 && daysUntil <= 3;
      
      console.log(`Transaction: ${row.transaction_code}`);
      console.log(`Borrower: ${row.borrower}`);
      console.log(`Item: ${row.item}`);
      console.log(`Expected Return: ${row.expected_return_date}`);
      console.log(`Days Until Due: ${daysUntil}`);
      console.log(`Is Due Soon (0-3 days): ${isDueSoon ? 'YES ✓' : 'NO'}`);
      console.log('---\n');
    });

    // Now test the actual due soon query
    console.log('\n=== Testing Due Soon Query ===\n');
    
    const dueSoonQuery = `
      SELECT 
        bt.id,
        bt.transaction_code,
        (bt.expected_return_date - CURRENT_DATE) as days_until_due
      FROM borrow_transactions bt
      WHERE bt.status = 'Borrowed' 
        AND bt.expected_return_date >= CURRENT_DATE
        AND bt.expected_return_date <= CURRENT_DATE + INTERVAL '3 days'
    `;
    
    const dueSoonResult = await pool.query(dueSoonQuery);
    
    console.log(`Found ${dueSoonResult.rows.length} transactions due soon:\n`);
    
    if (dueSoonResult.rows.length > 0) {
      dueSoonResult.rows.forEach(row => {
        console.log(`Transaction: ${row.transaction_code}`);
        console.log(`Days Until Due: ${row.days_until_due}`);
        console.log('---');
      });
    } else {
      console.log('No transactions are due within the next 3 days.');
      console.log('\nTo test this feature, we need a transaction due between:');
      console.log(`  ${new Date().toISOString().split('T')[0]} (today)`);
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 3);
      console.log(`  ${futureDate.toISOString().split('T')[0]} (+3 days)`);
    }

    // Create a test transaction due tomorrow
    console.log('\n\n=== Creating Test Transaction Due Tomorrow ===\n');
    
    const borrowerResult = await pool.query('SELECT id, first_name, last_name FROM borrowers LIMIT 1');
    const itemResult = await pool.query('SELECT id, name FROM items WHERE quantity > 0 AND status = \'Available\' LIMIT 1');
    
    if (borrowerResult.rows.length === 0 || itemResult.rows.length === 0) {
      console.log('Cannot create test transaction - no borrowers or available items');
      process.exit(0);
    }
    
    const borrower = borrowerResult.rows[0];
    const item = itemResult.rows[0];
    
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1); // Due tomorrow
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    const transactionCode = `BRW-TEST-DUESOON-${Date.now()}`;
    
    await pool.query(`
      INSERT INTO borrow_transactions 
        (transaction_code, borrower_id, item_id, quantity, borrow_date, expected_return_date, status, approved_by, condition_on_borrow)
      VALUES ($1, $2, $3, 1, $4, $5, 'Borrowed', 1, 1)
    `, [transactionCode, borrower.id, item.id, todayStr, tomorrowStr]);
    
    console.log(`✓ Created test transaction: ${transactionCode}`);
    console.log(`  Borrower: ${borrower.first_name} ${borrower.last_name}`);
    console.log(`  Item: ${item.name}`);
    console.log(`  Due Date: ${tomorrowStr} (tomorrow)`);
    
    // Verify it appears in due soon query
    const verifyResult = await pool.query(dueSoonQuery);
    console.log(`\n✓ Verification: Found ${verifyResult.rows.length} transaction(s) due soon`);
    
    if (verifyResult.rows.length > 0) {
      console.log('\n✓ SUCCESS! Due soon notifications should now work!\n');
    }
    
    process.exit(0);
    
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

testDueSoon();
