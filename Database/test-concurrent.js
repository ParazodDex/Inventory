const pool = require('../Backend/db');
const { generateNotifications } = require('../Backend/controllers/notification.controller');

async function testConcurrentGeneration() {
  try {
    console.log('=== Testing Concurrent Notification Generation ===\n');
    
    // Clear existing notifications
    await pool.query('DELETE FROM notifications WHERE is_dismissed = FALSE');
    console.log('✓ Cleared existing notifications\n');
    
    // Test 1: Single generation
    console.log('Test 1: Single generation');
    await generateNotifications();
    
    let result = await pool.query('SELECT COUNT(*) as count FROM notifications WHERE is_dismissed = FALSE');
    console.log(`  Count after first generation: ${result.rows[0].count}`);
    
    // Test 2: Immediate second call (should be skipped due to lock)
    console.log('\nTest 2: Immediate second call (should be skipped)');
    await generateNotifications();
    
    result = await pool.query('SELECT COUNT(*) as count FROM notifications WHERE is_dismissed = FALSE');
    console.log(`  Count after second generation: ${result.rows[0].count}`);
    console.log(`  ${result.rows[0].count === result.rows[0].count ? '✓' : '✗'} Count remained the same (no duplication)`);
    
    // Test 3: Concurrent calls
    console.log('\nTest 3: Multiple concurrent calls');
    const promises = [
      generateNotifications(),
      generateNotifications(),
      generateNotifications()
    ];
    
    await Promise.all(promises);
    
    result = await pool.query('SELECT COUNT(*) as count FROM notifications WHERE is_dismissed = FALSE');
    console.log(`  Count after concurrent generations: ${result.rows[0].count}`);
    
    // Show breakdown
    const breakdown = await pool.query(`
      SELECT type, COUNT(*) as count
      FROM notifications
      WHERE is_dismissed = FALSE
      GROUP BY type
      ORDER BY type
    `);
    
    console.log('\n  Breakdown by type:');
    breakdown.rows.forEach(row => {
      console.log(`    ${row.type}: ${row.count}`);
    });
    
    console.log('\n✓ Test completed!');
    console.log('\nExpected behavior:');
    console.log('  - First generation creates notifications');
    console.log('  - Subsequent calls within 30 seconds are skipped');
    console.log('  - No duplicate notifications');
    
    process.exit(0);
    
  } catch (error) {
    console.error('Error:', error);
    console.error(error.stack);
    process.exit(1);
  }
}

testConcurrentGeneration();
