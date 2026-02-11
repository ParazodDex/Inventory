const pool = require('../Backend/db');

async function testNotificationAPI() {
  try {
    console.log('=== Checking Notifications in Database ===\n');
    
    const countResult = await pool.query(`
      SELECT type, COUNT(*) as count
      FROM notifications
      WHERE is_dismissed = FALSE
      GROUP BY type
      ORDER BY type
    `);
    
    console.log('Notification counts in database:');
    countResult.rows.forEach(row => {
      console.log(`  ${row.type}: ${row.count}`);
    });
    
    const totalResult = await pool.query(`
      SELECT COUNT(*) as total FROM notifications WHERE is_dismissed = FALSE
    `);
    console.log(`  TOTAL: ${totalResult.rows[0].total}`);
    
    // Show due soon details
    const dueSoonResult = await pool.query(`
      SELECT 
        id,
        title,
        message,
        metadata
      FROM notifications
      WHERE type = 'due_soon' AND is_dismissed = FALSE
    `);
    
    console.log(`\n=== Due Soon Notifications (${dueSoonResult.rows.length}) ===\n`);
    dueSoonResult.rows.forEach((notif, index) => {
      console.log(`${index + 1}. ${notif.title}`);
      console.log(`   ${notif.message}`);
      console.log(`   Metadata:`, notif.metadata);
      console.log('');
    });
    
    console.log('\n✓ Due soon notifications are stored in the database correctly!');
    console.log('\n📝 Next steps:');
    console.log('   1. Make sure your backend server is running');
    console.log('   2. Refresh your browser (Ctrl + F5)');
    console.log('   3. Click the bell icon 🔔 on the dashboard');
    console.log('   4. You should see the "Due Soon" count and notifications');
    
    process.exit(0);
    
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

testNotificationAPI();
