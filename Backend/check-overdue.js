const { Pool } = require('pg');
const dbConfig = require('../Database/db.config');

const pool = new Pool(dbConfig);

async function checkOverdue() {
  try {
    // Check for overdue transactions
    console.log('=== OVERDUE TRANSACTIONS ===');
    const transactionsResult = await pool.query(`
      SELECT 
        transaction_code, 
        expected_return_date, 
        status, 
        CURRENT_DATE - expected_return_date AS days_overdue
      FROM borrow_transactions
      WHERE status = 'borrowed' 
        AND expected_return_date < CURRENT_DATE
      ORDER BY days_overdue DESC
    `);
    
    console.log(`Found ${transactionsResult.rows.length} overdue transactions:`);
    transactionsResult.rows.forEach(t => {
      console.log(`  - ${t.transaction_code}: ${t.days_overdue} days overdue, expected return: ${t.expected_return_date}`);
    });
    
    // Check for overdue notifications
    console.log('\n=== OVERDUE NOTIFICATIONS ===');
    const notificationsResult = await pool.query(`
      SELECT 
        type, 
        title, 
        message, 
        metadata,
        created_at
      FROM notifications 
      WHERE type = 'overdue' 
        AND is_dismissed = false
      ORDER BY created_at DESC
    `);
    
    console.log(`Found ${notificationsResult.rows.length} overdue notifications:`);
    notificationsResult.rows.forEach(n => {
      console.log(`  - ${n.title}`);
      console.log(`    Message: ${n.message}`);
      console.log(`    Metadata:`, n.metadata);
      console.log(`    Created: ${n.created_at}`);
    });
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await pool.end();
  }
}

checkOverdue();
