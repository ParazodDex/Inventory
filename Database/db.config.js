// Database configuration
module.exports = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'sanbriimis',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'ryevinent12561',
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};
