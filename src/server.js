const express = require('express');
const env = require('./config/env');
const { logger } = require('./utils/logger');
const webhookRoutes = require('./routes/webhook.routes');

const app = express();

// Middleware
app.use(express.json());
app.use((req, res, next) => {
  logger.info('Request', { method: req.method, path: req.path, ip: req.ip });
  next();
});

// Routes
app.use('/webhook', webhookRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    instance: env.EVOLUTION_INSTANCE,
  });
});

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled error', { error: err.message, stack: err.stack });
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
const PORT = process.env.PORT || env.PORT;
app.listen(PORT, () => {
  logger.info(`Chatflow server started on port ${PORT}`);
  logger.info(`Environment: ${env.NODE_ENV}`);
  logger.info(`Instance: ${env.EVOLUTION_INSTANCE}`);
  logger.info(`Ignored numbers from env: ${env.IGNORED_NUMBERS.length}`);
});

module.exports = app;
