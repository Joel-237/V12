const { EvolutionService } = require('./evolution.service');
const { TypingService } = require('./typing.service');
const { ConversationService } = require('./conversation.service');
const { logger } = require('../utils/logger');

class ResponseService {
  constructor() {
    this.evolution = new EvolutionService();
    this.typing = new TypingService();
    this.conversation = new ConversationService();
  }

  async sendReply(phone, message, conversationId) {
    try {
      // Simuler la frappe
      await this.typing.simulateTyping(phone);

      // Envoyer le message
      await this.evolution.sendText(phone, message);

      // Sauvegarder le message
      await this.conversation.saveMessage(conversationId, 'OUTBOUND', 'BOT', message);

      logger.info('Reply sent', { phone, conversationId, messageLength: message.length });
    } catch (err) {
      logger.error('Failed to send reply', { phone, error: err.message });
      throw err;
    }
  }

  async sendHandoffMessage(phone, message, conversationId) {
    try {
      await this.typing.simulateTyping(phone);
      await this.evolution.sendText(phone, message);
      await this.conversation.saveMessage(conversationId, 'OUTBOUND', 'BOT', message);
      logger.info('Handoff message sent', { phone, conversationId });
    } catch (err) {
      logger.error('Failed to send handoff message', { phone, error: err.message });
      throw err;
    }
  }
}

module.exports = { ResponseService };
