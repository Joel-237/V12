const mysql = require('mysql2/promise');
const env = require('../config/env');
const { logger } = require('../utils/logger');

let pool;

function getPool() {
  if (!pool) {
    const config = env.DATABASE_URL
      ? { uri: env.DATABASE_URL }
      : {
          host: env.MYSQL_HOST,
          port: env.MYSQL_PORT,
          database: env.MYSQL_DATABASE,
          user: env.MYSQL_USER,
          password: env.MYSQL_PASSWORD,
        };

    pool = mysql.createPool({
      ...config,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0,
    });

    logger.info('MySQL pool created');
  }
  return pool;
}

async function query(sql, params) {
  const connection = await getPool().getConnection();
  try {
    const [rows] = await connection.execute(sql, params);
    return rows;
  } finally {
    connection.release();
  }
}

async function transaction(queries) {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const results = [];
    for (const { sql, params } of queries) {
      const [rows] = await connection.execute(sql, params);
      results.push(rows);
    }
    await connection.commit();
    return results;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

module.exports = { getPool, query, transaction };
