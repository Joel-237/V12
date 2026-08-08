const fs = require('fs');
const path = require('path');
const { getPool } = require('../connection');
const { logger } = require('../../utils/logger');

async function runMigrations() {
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    const migrationFile = path.join(__dirname, '001_init.sql');
    const sql = fs.readFileSync(migrationFile, 'utf8');
    const statements = sql.split(';').filter(s => s.trim().length > 0);

    for (const statement of statements) {
      await connection.execute(statement + ';');
    }

    logger.info('Migrations applied successfully');
  } catch (err) {
    logger.error('Migration failed', { error: err.message });
    throw err;
  } finally {
    connection.release();
  }
}

runMigrations()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
