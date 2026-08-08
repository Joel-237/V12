const { logger } = require('../utils/logger');

class DecisionEngine {
  constructor() {
    this.rules = [];
  }

  addRule(name, condition, action) {
    this.rules.push({ name, condition, action });
  }

  async evaluate(context) {
    const { message, conversation, contact } = context;

    // Règle 1 : Statut HUMAN_ACTIVE = silence absolu
    if (conversation?.status === 'HUMAN_ACTIVE') {
      logger.info('Decision: HUMAN_ACTIVE silence', { conversationId: conversation.id });
      return { action: 'NO_REPLY', reason: 'human_active' };
    }

    // Règle 2 : Statut CLOSED = ne rien faire
    if (conversation?.status === 'CLOSED') {
      return { action: 'NO_REPLY', reason: 'closed' };
    }

    // Règle 3 : Message du bot lui-même
    if (message?.fromMe) {
      return { action: 'NO_REPLY', reason: 'bot_message' };
    }

    // Règle 4 : Message vide
    if (!message?.content || message.content.trim().length === 0) {
      return { action: 'NO_REPLY', reason: 'empty_message' };
    }

    // Règle 5 : Spam / flood (plus de 5 messages en 10 secondes)
    if (context.recentCount > 5) {
      logger.warn('Decision: flood detected', { conversationId: conversation.id });
      return { action: 'NO_REPLY', reason: 'flood' };
    }

    // Évaluer les règles personnalisées
    for (const rule of this.rules) {
      try {
        if (await rule.condition(context)) {
          logger.info('Decision: rule matched', { rule: rule.name });
          return { action: rule.action, reason: rule.name };
        }
      } catch (err) {
        logger.error('Rule evaluation error', { rule: rule.name, error: err.message });
      }
    }

    // Par défaut, passer à l'IA
    return { action: 'AI_PROCESS', reason: 'no_rule_matched' };
  }
}

module.exports = { DecisionEngine };
