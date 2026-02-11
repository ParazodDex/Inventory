const { Pool } = require('pg');
const dbConfig = require('../Database/db.config');

const pool = new Pool(dbConfig);

async function checkAllTransactions() {
  try {
    // Check all transactions
    console.log('=== ALL BORROW TRANSACTIONS ===');
    const result = await pool.query(`
      SELECT 
        transaction_code, 
        expected_return_date, 
        status,
        CURRENT_DATE - expected_return_date AS days_difference,
        CASE 
          WHEN expected_return_date < CURRENT_DATE THEN 'SHOULD BE OVERDUE'
          ELSE 'NOT OVERDUE'
        END as overdue_status
      FROM borrow_transactions
      ORDER BY expected_return_date DESC
      LIMIT 20
    `);
    
    console.log(`Found ${result.rows.length} total transactions:`);
    result.rows.forEach(t => {
      console.log(`  - ${t.transaction_code}: status="${t.status}", expected return: ${t.expected_return_date}, days diff: ${t.days_difference}, ${t.overdue_status}`);
    });
    
    // Check distinct statuses
    console.log('\n=== DISTINCT STATUS VALUES ===');
    const statusResult = await pool.query(`
      SELECT DISTINCT status, COUNT(*) as count
      FROM borrow_transactions
      GROUP BY status
      ORDER BY count DESC
    `);
    
    console.log('Status values in database:');
    statusResult.rows.forEach(s => {
      console.log(`  - "${s.status}": ${s.count} records`);
    });
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await pool.end();
  }
}

checkAllTransactions();
