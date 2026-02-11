const pool = require('../Backend/db');
const { generateNotifications } = require('../Backend/controllers/notification.controller');

async function refreshAndCheck() {
  try {
    console.log('=== Generating Notifications ===\n');
    
    await generateNotifications();
    
    console.log('✓ Notifications generated\n');
    
    // Check what notifications were created
    const result = await pool.query(`
      SELECT 
        type,
        severity,
        title,
        message
      FROM notifications
      WHERE is_dismissed = FALSE
      ORDER BY 
        CASE severity 
          WHEN 'critical' THEN 1
          WHEN 'warning' THEN 2
          WHEN 'info' THEN 3
        END,
        created_at DESC
    `);
    
    console.log(`Found ${result.rows.length} active notifications:\n`);
    
    const countByType = {};
    result.rows.forEach(row => {
      countByType[row.type] = (countByType[row.type] || 0) + 1;
    });
    
    console.log('Breakdown by type:');
    console.log(`  Out of Stock: ${countByType.out_of_stock || 0}`);
    console.log(`  Low Stock: ${countByType.low_stock || 0}`);
    console.log(`  Poor Condition: ${countByType.poor_condition || 0}`);
    console.log(`  Overdue: ${countByType.overdue || 0}`);
    console.log(`  Due Soon: ${countByType.due_soon || 0}`);
    
    console.log('\n=== Due Soon Notifications ===\n');
    const dueSoonNotifs = result.rows.filter(r => r.type === 'due_soon');
    
    if (dueSoonNotifs.length === 0) {
      console.log('❌ No due soon notifications found!');
    } else {
      dueSoonNotifs.forEach(notif => {
        console.log(`✓ [${notif.severity.toUpperCase()}] ${notif.title}`);
        console.log(`  ${notif.message}`);
        console.log('');
      });
    }
    
    process.exit(0);
    
  } catch (error) {
    console.error('Error:', error);
    console.error(error.stack);
    process.exit(1);
  }
}

refreshAndCheck();
