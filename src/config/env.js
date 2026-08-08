const dotenv = require('dotenv');

dotenv.config();

module.exports = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT, 10) || 3000,

  // MySQL
  DATABASE_URL: process.env.DATABASE_URL,
  MYSQL_HOST: process.env.MYSQL_HOST || 'localhost',
  MYSQL_PORT: parseInt(process.env.MYSQL_PORT, 10) || 3306,
  MYSQL_DATABASE: process.env.MYSQL_DATABASE || 'chatflow',
  MYSQL_USER: process.env.MYSQL_USER || 'root',
  MYSQL_PASSWORD: process.env.MYSQL_PASSWORD || '',

  // Groq
  GROQ_API_KEY: process.env.GROQ_API_KEY,
  GROQ_MODEL: process.env.GROQ_MODEL || 'llama3-70b-8192',

  // Evolution
  EVOLUTION_API_URL: process.env.EVOLUTION_API_URL,
  EVOLUTION_API_KEY: process.env.EVOLUTION_API_KEY,
  EVOLUTION_INSTANCE: process.env.EVOLUTION_INSTANCE || 'chatflow',

  // Webhook
  WEBHOOK_SECRET: process.env.WEBHOOK_SECRET,

  // Owner
  OWNER_PHONE: process.env.OWNER_PHONE,

  // Latence
  MIN_DELAY_MS: parseInt(process.env.MIN_DELAY_MS, 10) || 700,
  MAX_DELAY_MS: parseInt(process.env.MAX_DELAY_MS, 10) || 1800,
  TYPING_ENABLED: process.env.TYPING_ENABLED === 'true',

  // Demo
  DEMO_URL: process.env.DEMO_URL || 'https://chatflow.io/demo',

  // Ignored numbers
  IGNORED_NUMBERS: (process.env.IGNORED_NUMBERS || '')
    .split(',')
    .map(n => n.trim())
    .filter(Boolean),
};
