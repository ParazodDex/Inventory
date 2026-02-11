const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Read .env file manually
const envPath = path.join(__dirname, '..', 'Backend', '.env');
let envVars = {};

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const [key, value] = line.split('=');
    if (key && value) {
      envVars[key.trim()] = value.trim();
    }
  });
}

// First connect to postgres database to create our database
const adminPool = new Pool({
  host: envVars.DB_HOST || 'localhost',
  port: parseInt(envVars.DB_PORT) || 5432,
  database: 'postgres', // Connect to default postgres database
  user: envVars.DB_USER || 'postgres',
  password: envVars.DB_PASSWORD || 'postgres',
});

// Then connect to our application database
const appPool = new Pool({
  host: envVars.DB_HOST || 'localhost',
  port: parseInt(envVars.DB_PORT) || 5432,
  database: envVars.DB_NAME || 'sanbriimis',
  user: envVars.DB_USER || 'postgres',
  password: envVars.DB_PASSWORD || 'postgres',
});

async function setupDatabase() {
  let client;
  
  try {
    console.log('🔄 Setting up database...\n');
    
    // Step 1: Create database if it doesn't exist
    client = await adminPool.connect();
    console.log('✅ Connected to PostgreSQL');
    
    const dbName = envVars.DB_NAME || 'sanbriimis';
    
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
    
    // Step 2: Create tables and functions
    const appClient = await appPool.connect();
    console.log(`✅ Connected to database '${dbName}'`);
    
    // Create users table
    await appClient.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Table "users" created successfully');
    
    // Create function for updating timestamp
    await appClient.query(`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);
    console.log('✅ Trigger function created successfully');
    
    // Create trigger
    await appClient.query(`
      DROP TRIGGER IF EXISTS update_users_updated_at ON users
    `);
    
    await appClient.query(`
      CREATE TRIGGER update_users_updated_at
        BEFORE UPDATE ON users
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column()
    `);
    console.log('✅ Trigger created successfully');
    
    // Create indexes
    await appClient.query(`
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)
    `);
    
    await appClient.query(`
      CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)
    `);
    console.log('✅ Indexes created successfully');
    
    // Verify table
    const tableCheck = await appClient.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'users'
      ORDER BY ordinal_position
    `);
    
    console.log('\n📋 Table structure:');
    tableCheck.rows.forEach(col => {
      console.log(`   - ${col.column_name}: ${col.data_type}`);
    });
    
    appClient.release();
    
    console.log('\n✨ Database setup completed successfully!\n');
    
  } catch (error) {
    console.error('❌ Error setting up database:', error.message);
    process.exit(1);
  } finally {
    await adminPool.end();
    await appPool.end();
  }
}

setupDatabase();
