const { logger } = require('../utils/logger');

class SafetyEngine {
  constructor() {
    this.blockedPatterns = [
      /rm -rf/i,
      /drop table/i,
      /delete from/i,
      /exec\s*\(/i,
      /eval\s*\(/i,
      /system\s*\(/i,
      /<script/i,
      /javascript:/i,
    ];
  }

  sanitizeInput(text) {
    if (!text) return '';

    // Limiter la taille
    const maxLength = 2000;
    let sanitized = text.substring(0, maxLength);

    // Détecter les patterns dangereux
    for (const pattern of this.blockedPatterns) {
      if (pattern.test(sanitized)) {
        logger.warn('Safety: dangerous pattern detected', { pattern: pattern.toString() });
        sanitized = sanitized.replace(pattern, '[BLOCKED]');
      }
    }

    return sanitized;
  }

  validateGroqResponse(response) {
    if (!response || typeof response !== 'object') {
      return { valid: false, error: 'Response is not an object' };
    }

    const required = ['action', 'message'];
    for (const field of required) {
      if (!(field in response)) {
        return { valid: false, error: `Missing field: ${field}` };
      }
    }

    const validActions = ['REPLY', 'HANDOFF', 'NO_REPLY'];
    if (!validActions.includes(response.action)) {
      return { valid: false, error: `Invalid action: ${response.action}` };
    }

    if (response.action === 'REPLY' && (!response.message || response.message.trim().length === 0)) {
      return { valid: false, error: 'Empty message for REPLY action' };
    }

    return { valid: true };
  }

  isSafeToReply(context) {
    const { conversation, message } = context;

    // Vérifier que la conversation est bien BOT_ACTIVE
    if (conversation?.status !== 'BOT_ACTIVE') {
      return { safe: false, reason: `conversation_status_${conversation?.status}` };
    }

    // Vérifier que le message n'est pas du bot
    if (message?.fromMe) {
      return { safe: false, reason: 'bot_message' };
    }

    // Vérifier que le message n'est pas vide
    if (!message?.content || message.content.trim().length === 0) {
      return { safe: false, reason: 'empty_message' };
    }

    return { safe: true };
  }
}

module.exports = { SafetyEngine };
