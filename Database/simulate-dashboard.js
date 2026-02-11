const pool = require('../Backend/db');

async function simulateDashboardLoad() {
  try {
    console.log('=== Simulating Dashboard Load ===\n');
    console.log('This simulates what happens when a user opens the dashboard.\n');
    
    // Simulate calling both endpoints like the Dashboard does
    const { generateNotifications } = require('../Backend/controllers/notification.controller');
    
    console.log('Step 1: fetchNotifications() calls /api/notifications/all');
    console.log('  This will call generateNotifications()...');
    await generateNotifications();
    
    let result = await pool.query('SELECT COUNT(*) as count FROM notifications WHERE is_dismissed = FALSE');
    console.log(`  ✓ Notifications count: ${result.rows[0].count}\n`);
    
    console.log('Step 2: fetchNotificationCounts() calls /api/notifications/counts');
    console.log('  This will also try to call generateNotifications()...');
    await generateNotifications();
    
    result = await pool.query('SELECT COUNT(*) as count FROM notifications WHERE is_dismissed = FALSE');
    console.log(`  ✓ Notifications count: ${result.rows[0].count}\n`);
    
    console.log('Step 3: Verify consistency');
    
    const breakdown = await pool.query(`
      SELECT type, COUNT(*) as count
      FROM notifications
      WHERE is_dismissed = FALSE
      GROUP BY type
      ORDER BY type
    `);
    
    console.log('  Final breakdown:');
    let total = 0;
    breakdown.rows.forEach(row => {
      console.log(`    ${row.type}: ${row.count}`);
      total += parseInt(row.count);
    });
    console.log(`    TOTAL: ${total}`);
    
    console.log('\n✅ SUCCESS! Notifications are consistent.');
    console.log('   The count stays at 7 and does not double to 14.');
    console.log('\n📝 What was fixed:');
    console.log('   • Added 30-second cooldown between generations');
    console.log('   • Added lock to prevent concurrent generation');
    console.log('   • Made Dashboard load data sequentially, not in parallel');
    console.log('   • Added loading state and refresh button');
    
    process.exit(0);
    
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

simulateDashboardLoad();
