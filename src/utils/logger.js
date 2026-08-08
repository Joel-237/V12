const winston = require('winston');
const env = require('../config/env');

const logger = winston.createLogger({
  level: env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  defaultMeta: { service: 'chatflow' },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    }),
  ],
});

// Ne jamais logger de secrets
const sanitize = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  const clone = { ...obj };
  const sensitive = ['apiKey', 'apikey', 'token', 'password', 'secret', 'GROQ_API_KEY', 'EVOLUTION_API_KEY'];
  for (const key of Object.keys(clone)) {
    if (sensitive.some(s => key.toLowerCase().includes(s))) {
      clone[key] = '[REDACTED]';
    }
  }
  return clone;
};

module.exports = { logger, sanitize };
