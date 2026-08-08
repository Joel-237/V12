const { EvolutionService } = require('./evolution.service');
const { randomDelay, sleep } = require('../utils/delay');
const { logger } = require('../utils/logger');

class TypingService {
  constructor() {
    this.evolution = new EvolutionService();
  }

  async simulateTyping(phone) {
    try {
      await this.evolution.sendTyping(phone, 'composing');
      const delay = randomDelay();
      await sleep(delay);
      await this.evolution.stopTyping(phone);
      return delay;
    } catch (err) {
      logger.warn('Typing simulation failed', { phone, error: err.message });
      // Fallback : juste attendre
      const delay = randomDelay();
      await sleep(delay);
      return delay;
    }
  }
}

module.exports = { TypingService };
