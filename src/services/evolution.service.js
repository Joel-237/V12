const axios = require('axios');
const evolutionConfig = require('../config/evolution');
const { logger } = require('../utils/logger');

class EvolutionService {
  constructor() {
    this.baseURL = evolutionConfig.baseURL;
    this.headers = evolutionConfig.getHeaders();
  }

  async sendText(phone, text) {
    try {
      const url = `${this.baseURL}/message/sendText/${evolutionConfig.instance}`;
      const payload = {
        number: phone,
        text: text,
        delay: 0,
      };

      logger.info('Evolution: sending text', { phone, textLength: text.length });

      const response = await axios.post(url, payload, { headers: this.headers });
      return response.data;
    } catch (err) {
      logger.error('Evolution: sendText failed', { 
        phone, 
        error: err.message,
        status: err.response?.status 
      });
      throw err;
    }
  }

  async sendTyping(phone, state = 'composing') {
    if (!evolutionConfig.TYPING_ENABLED) return;

    try {
      const url = `${this.baseURL}/chat/sendPresence/${evolutionConfig.instance}`;
      const payload = {
        number: phone,
        presence: state, // 'composing' or 'paused'
        delay: 0,
      };

      await axios.post(url, payload, { headers: this.headers });
      logger.debug('Evolution: typing indicator sent', { phone, state });
    } catch (err) {
      logger.warn('Evolution: typing indicator failed', { phone, error: err.message });
      // Non critique, on continue
    }
  }

  async stopTyping(phone) {
    return this.sendTyping(phone, 'paused');
  }

  async sendMedia(phone, mediaUrl, caption = '') {
    try {
      const url = `${this.baseURL}/message/sendMedia/${evolutionConfig.instance}`;
      const payload = {
        number: phone,
        mediatype: 'image',
        media: mediaUrl,
        caption: caption,
        delay: 0,
      };

      const response = await axios.post(url, payload, { headers: this.headers });
      return response.data;
    } catch (err) {
      logger.error('Evolution: sendMedia failed', { phone, error: err.message });
      throw err;
    }
  }
}

module.exports = { EvolutionService };
