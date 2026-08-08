const express = require('express');
const { WebhookController } = require('../controllers/webhook.controller');
const { logger } = require('../utils/logger');

const router = express.Router();
const webhookController = new WebhookController();

// POST /webhook/evolution
router.post('/evolution', express.json(), async (req, res) => {
  await webhookController.handleWebhook(req, res);
});

// GET /webhook/health
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// POST /webhook/ignore (admin - ajouter un numéro à ignorer)
router.post('/ignore', express.json(), async (req, res) => {
  try {
    const { phone, reason } = req.body;
    if (!phone) {
      return res.status(400).json({ error: 'Phone required' });
    }

    const { IgnoreService } = require('../services/ignore.service');
    const ignoreService = new IgnoreService();
    const success = await ignoreService.addIgnoredNumber(phone, reason);

    if (success) {
      res.json({ success: true, phone, reason });
    } else {
      res.status(500).json({ error: 'Failed to add ignored number' });
    }
  } catch (err) {
    logger.error('Ignore endpoint error', { error: err.message });
    res.status(500).json({ error: 'Internal error' });
  }
});

// DELETE /webhook/ignore/:phone (admin - retirer un numéro)
router.delete('/ignore/:phone', async (req, res) => {
  try {
    const { IgnoreService } = require('../services/ignore.service');
    const ignoreService = new IgnoreService();
    const success = await ignoreService.removeIgnoredNumber(req.params.phone);

    if (success) {
      res.json({ success: true, phone: req.params.phone });
    } else {
      res.status(500).json({ error: 'Failed to remove ignored number' });
    }
  } catch (err) {
    logger.error('Ignore delete error', { error: err.message });
    res.status(500).json({ error: 'Internal error' });
  }
});

// GET /webhook/ignore (admin - liste des numéros ignorés)
router.get('/ignore', async (req, res) => {
  try {
    const { IgnoreService } = require('../services/ignore.service');
    const ignoreService = new IgnoreService();
    const numbers = await ignoreService.getIgnoredNumbers();
    res.json({ count: numbers.length, numbers });
  } catch (err) {
    logger.error('Ignore list error', { error: err.message });
    res.status(500).json({ error: 'Internal error' });
  }
});

// POST /webhook/resume/:conversationId (admin - reprendre une conversation)
router.post('/resume/:conversationId', async (req, res) => {
  try {
    const { ConversationService } = require('../services/conversation.service');
    const conversationService = new ConversationService();
    await conversationService.resumeConversation(req.params.conversationId);
    res.json({ success: true, conversationId: req.params.conversationId, status: 'BOT_ACTIVE' });
  } catch (err) {
    logger.error('Resume error', { error: err.message });
    res.status(500).json({ error: 'Internal error' });
  }
});

// GET /webhook/handoffs (admin - liste des handoffs en attente)
router.get('/handoffs', async (req, res) => {
  try {
    const { HandoffService } = require('../services/handoff.service');
    const handoffService = new HandoffService();
    const handoffs = await handoffService.getPendingHandoffs();
    res.json({ count: handoffs.length, handoffs });
  } catch (err) {
    logger.error('Handoffs list error', { error: err.message });
    res.status(500).json({ error: 'Internal error' });
  }
});

module.exports = router;
