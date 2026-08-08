const env = require('./env');

module.exports = {
  baseURL: env.EVOLUTION_API_URL,
  apiKey: env.EVOLUTION_API_KEY,
  instance: env.EVOLUTION_INSTANCE,

  getHeaders() {
    return {
      'Content-Type': 'application/json',
      'apikey': this.apiKey,
    };
  },

  getInstancePath() {
    return `/message/sendText/${this.instance}`;
  },

  getTypingPath() {
    return `/chat/sendPresence/${this.instance}`;
  },
};
