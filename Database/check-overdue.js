const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  password: 'admin',
  host: 'localhost',
  port: 5432,
  database: 'SanBriIMS'
});

async function checkOverdue() {
  try {
    // Check for overdue transactions
    console.log('=== OVERDUE TRANSACTIONS ===');
    const transactionsResult = await pool.query(`
      SELECT 
        bt.transaction_code, 
        bt.due_date, 
        bt.status, 
        CURRENT_DATE - bt.due_date AS days_overdue, 
        b.name as borrower_name,
        i.item_name
      FROM borrow_transactions bt
      JOIN borrowers b ON bt.borrower_id = b.borrower_id
      JOIN items i ON bt.item_id = i.item_id
      WHERE bt.status = 'borrowed' 
        AND bt.due_date < CURRENT_DATE
      ORDER BY days_overdue DESC
    `);
    
    console.log(`Found ${transactionsResult.rows.length} overdue transactions:`);
    transactionsResult.rows.forEach(t => {
      console.log(`  - ${t.transaction_code}: ${t.item_name} (${t.borrower_name}), ${t.days_overdue} days overdue, due: ${t.due_date}`);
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
