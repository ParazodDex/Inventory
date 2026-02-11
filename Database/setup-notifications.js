const pool = require('../Backend/db');
const fs = require('fs');
const path = require('path');

async function setupNotificationsTable() {
  const client = await pool.connect();
  
  try {
    console.log('Setting up notifications table...');

    // Read the SQL file
    const sqlPath = path.join(__dirname, 'create_notifications_table.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    // Execute the SQL
    await client.query(sql);

    console.log('✓ Notifications table created successfully');
    console.log('✓ Indexes created');
    console.log('✓ Triggers set up');
    
  } catch (error) {
    console.error('Error setting up notifications table:', error);
    throw error;
  } finally {
    client.release();
  }
}

// Run if executed directly
if (require.main === module) {
  setupNotificationsTable()
    .then(() => {
      console.log('\nNotifications table setup complete!');
      process.exit(0);
    })
    .catch(error => {
      console.error('\nSetup failed:', error);
      process.exit(1);
    });
}

module.exports = { setupNotificationsTable };
