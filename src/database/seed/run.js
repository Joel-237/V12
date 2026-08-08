const fs = require('fs');
const path = require('path');
const { getPool } = require('../connection');
const { logger } = require('../../utils/logger');

async function runSeed() {
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    const seedFile = path.join(__dirname, 'seed.sql');
    const sql = fs.readFileSync(seedFile, 'utf8');
    const statements = sql.split(';').filter(s => s.trim().length > 0);

    for (const statement of statements) {
      await connection.execute(statement + ';');
    }

    logger.info('Seed data applied successfully');
  } catch (err) {
    logger.error('Seed failed', { error: err.message });
    throw err;
  } finally {
    connection.release();
  }
}

runSeed()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
