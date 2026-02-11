const axios = require('axios');

async function testNotifications() {
  try {
    // First, login to get token
    console.log('Logging in...');
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@sanbri.edu',
      password: 'admin123'
    });
    
    const token = loginResponse.data.token;
    console.log('✓ Login successful\n');
    
    // Refresh notifications (force regenerate)
    console.log('Refreshing notifications...');
    await axios.post('http://localhost:5000/api/notifications/refresh', {}, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✓ Notifications refreshed\n');
    
    // Get notification counts
    console.log('Getting notification counts...');
    const countsResponse = await axios.get('http://localhost:5000/api/notifications/counts', {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('Notification Counts:');
    console.log(`  - Out of Stock: ${countsResponse.data.out_of_stock}`);
    console.log(`  - Low Stock: ${countsResponse.data.low_stock}`);
    console.log(`  - Poor Condition: ${countsResponse.data.poor_condition}`);
    console.log(`  - Overdue: ${countsResponse.data.overdue}`);
    console.log(`  - Due Soon: ${countsResponse.data.due_soon}`);
    console.log(`  - TOTAL: ${countsResponse.data.total}\n`);
    
    // Get all notifications
    console.log('Getting all notifications...');
    const notificationsResponse = await axios.get('http://localhost:5000/api/notifications/all', {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    const overdueNotifications = notificationsResponse.data.filter(n => n.type === 'overdue');
    console.log(`\nFound ${overdueNotifications.length} overdue notifications:`);
    overdueNotifications.forEach(n => {
      console.log(`  - ${n.title}: ${n.message}`);
      console.log(`    Transaction: ${n.metadata.transaction_code}`);
      console.log(`    Days overdue: ${n.metadata.days_overdue}`);
    });
    
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

testNotifications();
