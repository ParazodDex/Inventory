require('dotenv').config();
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// First connect to postgres database to create our database
const adminPool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  database: 'postgres', // Connect to default postgres database
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'ryevinent12561',
});

// Then connect to our application database
const appPool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'sanbriimis',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

async function setupDatabase() {
  let client;
  
  try {
    console.log('🔄 Setting up complete database schema...\n');
    
    // Step 1: Create database if it doesn't exist
    client = await adminPool.connect();
    console.log('✅ Connected to PostgreSQL');
    
    const dbName = process.env.DB_NAME || 'sanbriimis';
    
    // Check if database exists
    const dbCheck = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [dbName]
    );
    
    if (dbCheck.rows.length === 0) {
      await client.query(`CREATE DATABASE ${dbName}`);
      console.log(`✅ Database '${dbName}' created successfully`);
    } else {
      console.log(`ℹ️  Database '${dbName}' already exists`);
    }
    
    client.release();
    
    // Step 2: Run complete schema file
    const appClient = await appPool.connect();
    console.log(`✅ Connected to database '${dbName}'`);
    
    // Read and execute complete schema
    const schemaPath = path.join(__dirname, '..', 'Database', 'complete_schema.sql');
    const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
    
    await appClient.query(schemaSQL);
    console.log('✅ Complete schema applied successfully');
    
    appClient.release();
    
    console.log('\n✨ Database setup completed successfully!\n');
    console.log('📋 Created tables:');
    console.log('   - users');
    console.log('   - categories');
    console.log('   - locations');
    console.log('   - item_conditions');
    console.log('   - items');
    console.log('   - item_history');
    console.log('   - supplies');
    console.log('   - supply_transactions');
    console.log('   - borrowers');
    console.log('   - borrow_transactions\n');
    
  } catch (error) {
    console.error('❌ Error setting up database:', error.message);
    process.exit(1);
  } finally {
    await adminPool.end();
    await appPool.end();
  }
}

setupDatabase();
