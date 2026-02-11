require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'sanbriimis',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

async function seedData() {
  const client = await pool.connect();
  
  try {
    console.log('🌱 Seeding sample data for school inventory...\n');
    
    await client.query('BEGIN');
    
    // Insert Categories (Major Categories with Sub-categories)
    console.log('📁 Creating categories...');
    
    // Non-Consumable Categories
    const categories = [
      { name: 'Non-Consumable - Electronics', description: 'Electronic devices and equipment' },
      { name: 'Non-Consumable - Tools', description: 'Hand tools and equipment' },
      { name: 'Non-Consumable - Furniture', description: 'Chairs, tables, cabinets' },
      { name: 'Non-Consumable - Sports Equipment', description: 'Sports and PE equipment' },
      { name: 'Non-Consumable - Laboratory Equipment', description: 'Science lab equipment' },
      // Consumable Categories
      { name: 'Consumable - Office Supplies', description: 'Paper, pens, markers, etc.' },
      { name: 'Consumable - Cleaning Supplies', description: 'Cleaning materials and chemicals' },
      { name: 'Consumable - Art Supplies', description: 'Paint, brushes, canvas, etc.' },
      { name: 'Consumable - Laboratory Supplies', description: 'Chemicals, test tubes, etc.' },
      { name: 'Consumable - Maintenance Supplies', description: 'Repair and maintenance items' }
    ];
    
    for (const cat of categories) {
      await client.query(
        'INSERT INTO categories (name, description) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING',
        [cat.name, cat.description]
      );
    }
    console.log('✅ Categories created\n');
    
    // Insert Locations
    console.log('📍 Creating locations...');
    const locations = [
      { name: 'Main Building - Room 101', building: 'Main Building', room: '101' },
      { name: 'Main Building - Room 102', building: 'Main Building', room: '102' },
      { name: 'Science Lab A', building: 'Science Building', room: 'Lab A' },
      { name: 'Science Lab B', building: 'Science Building', room: 'Lab B' },
      { name: 'Computer Lab', building: 'Technology Building', room: 'CL-01' },
      { name: 'Library Storage', building: 'Library', room: 'Storage' },
      { name: 'Gymnasium Storage', building: 'Gymnasium', room: 'Storage' },
      { name: 'Art Room', building: 'Arts Building', room: '201' },
      { name: 'Maintenance Office', building: 'Main Building', room: 'Basement' },
      { name: 'Central Storage', building: 'Main Building', room: 'Ground Floor' }
    ];
    
    for (const loc of locations) {
      await client.query(
        'INSERT INTO locations (name, building, room, description) VALUES ($1, $2, $3, $4) ON CONFLICT (name) DO NOTHING',
        [loc.name, loc.building, loc.room, '']
      );
    }
    console.log('✅ Locations created\n');
    
    // Get category and location IDs
    const catResult = await client.query('SELECT id, name FROM categories');
    const locResult = await client.query('SELECT id, name FROM locations');
    const condResult = await client.query('SELECT id, name FROM item_conditions');
    
    const catMap = {};
    catResult.rows.forEach(row => catMap[row.name] = row.id);
    
    const locMap = {};
    locResult.rows.forEach(row => locMap[row.name] = row.id);
    
    const condMap = {};
    condResult.rows.forEach(row => condMap[row.name] = row.id);
    
    // Insert Sample Items
    console.log('📦 Creating sample items...\n');
    
    const items = [
      // Non-Consumable - Electronics
      { code: 'ELEC-001', name: 'Desktop Computer', category: 'Non-Consumable - Electronics', location: 'Computer Lab', condition: 'Good', quantity: 30, price: 45000, status: 'Available' },
      { code: 'ELEC-002', name: 'Laptop', category: 'Non-Consumable - Electronics', location: 'Library Storage', condition: 'Excellent', quantity: 15, price: 35000, status: 'Available' },
      { code: 'ELEC-003', name: 'Projector', category: 'Non-Consumable - Electronics', location: 'Main Building - Room 101', condition: 'Good', quantity: 8, price: 25000, status: 'Available' },
      { code: 'ELEC-004', name: 'Smart TV 55"', category: 'Non-Consumable - Electronics', location: 'Main Building - Room 102', condition: 'Excellent', quantity: 5, price: 40000, status: 'Available' },
      { code: 'ELEC-005', name: 'Printer (Laser)', category: 'Non-Consumable - Electronics', location: 'Main Building - Room 101', condition: 'Good', quantity: 10, price: 15000, status: 'Available' },
      
      // Non-Consumable - Tools
      { code: 'TOOL-001', name: 'Screwdriver Set', category: 'Non-Consumable - Tools', location: 'Maintenance Office', condition: 'Good', quantity: 12, price: 500, status: 'Available' },
      { code: 'TOOL-002', name: 'Hammer', category: 'Non-Consumable - Tools', location: 'Maintenance Office', condition: 'Good', quantity: 8, price: 300, status: 'Available' },
      { code: 'TOOL-003', name: 'Power Drill', category: 'Non-Consumable - Tools', location: 'Maintenance Office', condition: 'Excellent', quantity: 4, price: 3500, status: 'Available' },
      
      // Non-Consumable - Furniture
      { code: 'FURN-001', name: 'Student Chair', category: 'Non-Consumable - Furniture', location: 'Central Storage', condition: 'Good', quantity: 200, price: 1200, status: 'Available' },
      { code: 'FURN-002', name: 'Student Desk', category: 'Non-Consumable - Furniture', location: 'Central Storage', condition: 'Good', quantity: 150, price: 2500, status: 'Available' },
      { code: 'FURN-003', name: 'Teacher Desk', category: 'Non-Consumable - Furniture', location: 'Central Storage', condition: 'Excellent', quantity: 20, price: 8000, status: 'Available' },
      { code: 'FURN-004', name: 'Filing Cabinet', category: 'Non-Consumable - Furniture', location: 'Central Storage', condition: 'Good', quantity: 15, price: 5000, status: 'Available' },
      
      // Non-Consumable - Sports Equipment
      { code: 'SPRT-001', name: 'Basketball', category: 'Non-Consumable - Sports Equipment', location: 'Gymnasium Storage', condition: 'Good', quantity: 25, price: 800, status: 'Available' },
      { code: 'SPRT-002', name: 'Volleyball', category: 'Non-Consumable - Sports Equipment', location: 'Gymnasium Storage', condition: 'Good', quantity: 20, price: 700, status: 'Available' },
      { code: 'SPRT-003', name: 'Soccer Ball', category: 'Non-Consumable - Sports Equipment', location: 'Gymnasium Storage', condition: 'Excellent', quantity: 30, price: 600, status: 'Available' },
      { code: 'SPRT-004', name: 'Badminton Racket', category: 'Non-Consumable - Sports Equipment', location: 'Gymnasium Storage', condition: 'Good', quantity: 40, price: 450, status: 'Available' },
      
      // Non-Consumable - Laboratory Equipment
      { code: 'LAB-001', name: 'Microscope', category: 'Non-Consumable - Laboratory Equipment', location: 'Science Lab A', condition: 'Excellent', quantity: 15, price: 12000, status: 'Available' },
      { code: 'LAB-002', name: 'Bunsen Burner', category: 'Non-Consumable - Laboratory Equipment', location: 'Science Lab A', condition: 'Good', quantity: 20, price: 2500, status: 'Available' },
      { code: 'LAB-003', name: 'Digital Scale', category: 'Non-Consumable - Laboratory Equipment', location: 'Science Lab B', condition: 'Excellent', quantity: 10, price: 3500, status: 'Available' },
      
      // Consumable - Office Supplies
      { code: 'CONS-001', name: 'Bond Paper (Ream)', category: 'Consumable - Office Supplies', location: 'Central Storage', condition: 'Excellent', quantity: 100, price: 250, status: 'Available' },
      { code: 'CONS-002', name: 'Ballpen (Box of 12)', category: 'Consumable - Office Supplies', location: 'Central Storage', condition: 'Excellent', quantity: 50, price: 150, status: 'Available' },
      { code: 'CONS-003', name: 'Whiteboard Marker (Set)', category: 'Consumable - Office Supplies', location: 'Central Storage', condition: 'Excellent', quantity: 80, price: 180, status: 'Available' },
      { code: 'CONS-004', name: 'Chalk (Box)', category: 'Consumable - Office Supplies', location: 'Central Storage', condition: 'Excellent', quantity: 60, price: 120, status: 'Available' },
      
      // Consumable - Cleaning Supplies
      { code: 'CLEN-001', name: 'Floor Mop', category: 'Consumable - Cleaning Supplies', location: 'Maintenance Office', condition: 'Good', quantity: 15, price: 350, status: 'Available' },
      { code: 'CLEN-002', name: 'Disinfectant (Gallon)', category: 'Consumable - Cleaning Supplies', location: 'Maintenance Office', condition: 'Excellent', quantity: 40, price: 280, status: 'Available' },
      { code: 'CLEN-003', name: 'Garbage Bags (Roll)', category: 'Consumable - Cleaning Supplies', location: 'Maintenance Office', condition: 'Excellent', quantity: 100, price: 150, status: 'Available' },
      
      // Consumable - Art Supplies
      { code: 'ART-001', name: 'Acrylic Paint Set', category: 'Consumable - Art Supplies', location: 'Art Room', condition: 'Excellent', quantity: 30, price: 450, status: 'Available' },
      { code: 'ART-002', name: 'Paint Brushes (Set)', category: 'Consumable - Art Supplies', location: 'Art Room', condition: 'Excellent', quantity: 40, price: 200, status: 'Available' },
      { code: 'ART-003', name: 'Canvas Board (A3)', category: 'Consumable - Art Supplies', location: 'Art Room', condition: 'Excellent', quantity: 60, price: 180, status: 'Available' },
      
      // Consumable - Laboratory Supplies
      { code: 'LSUP-001', name: 'Test Tubes (Pack)', category: 'Consumable - Laboratory Supplies', location: 'Science Lab A', condition: 'Excellent', quantity: 50, price: 300, status: 'Available' },
      { code: 'LSUP-002', name: 'Petri Dishes (Pack)', category: 'Consumable - Laboratory Supplies', location: 'Science Lab B', condition: 'Excellent', quantity: 40, price: 250, status: 'Available' },
      { code: 'LSUP-003', name: 'Litmus Paper (Pack)', category: 'Consumable - Laboratory Supplies', location: 'Science Lab A', condition: 'Excellent', quantity: 35, price: 150, status: 'Available' }
    ];
    
    let itemCount = 0;
    for (const item of items) {
      const categoryId = catMap[item.category];
      const locationId = locMap[item.location];
      const conditionId = condMap[item.condition];
      
      if (!categoryId || !locationId || !conditionId) {
        console.log(`⚠️  Skipping ${item.name} - missing reference`);
        continue;
      }
      
      await client.query(
        `INSERT INTO items (item_code, name, description, category_id, location_id, condition_id, 
         quantity, unit_price, total_value, status, acquisition_date, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 1)
         ON CONFLICT (item_code) DO NOTHING`,
        [
          item.code,
          item.name,
          `School ${item.name}`,
          categoryId,
          locationId,
          conditionId,
          item.quantity,
          item.price,
          item.price * item.quantity,
          item.status,
          new Date()
        ]
      );
      itemCount++;
      console.log(`  ✓ ${item.name} (${item.code})`);
    }
    
    await client.query('COMMIT');
    
    console.log(`\n✨ Successfully seeded ${itemCount} items!\n`);
    
    // Display summary
    const stats = await client.query(`
      SELECT 
        (SELECT COUNT(*) FROM categories) as categories,
        (SELECT COUNT(*) FROM locations) as locations,
        (SELECT COUNT(*) FROM items) as items
    `);
    
    console.log('📊 Database Summary:');
    console.log(`   Categories: ${stats.rows[0].categories}`);
    console.log(`   Locations: ${stats.rows[0].locations}`);
    console.log(`   Items: ${stats.rows[0].items}\n`);
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error seeding data:', error.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seedData();
