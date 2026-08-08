const axios = require('axios');
const env = require('../config/env');
const { logger } = require('../utils/logger');

class GroqService {
  constructor() {
    this.apiKey = env.GROQ_API_KEY;
    this.model = env.GROQ_MODEL;
    this.baseURL = 'https://api.groq.com/openai/v1';
  }

  async chatCompletion(systemPrompt, userMessage, history = []) {
    try {
      const messages = [
        { role: 'system', content: systemPrompt },
        ...history.map(m => ({ role: m.sender === 'CUSTOMER' ? 'user' : 'assistant', content: m.content })),
        { role: 'user', content: userMessage },
      ];

      logger.info('Groq: sending request', { model: this.model, messageCount: messages.length });

      const response = await axios.post(
        `${this.baseURL}/chat/completions`,
        {
          model: this.model,
          messages,
          temperature: 0.7,
          max_tokens: 512,
          response_format: { type: 'json_object' },
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 15000,
        }
      );

      const content = response.data.choices[0].message.content;
      logger.info('Groq: response received', { contentLength: content.length });

      return this.parseResponse(content);
    } catch (err) {
      logger.error('Groq: request failed', { error: err.message, status: err.response?.status });
      throw err;
    }
  }

  parseResponse(content) {
    try {
      const parsed = JSON.parse(content);

      // Normaliser les champs
      return {
        action: parsed.action || 'REPLY',
        intent: parsed.intent || 'OTHER',
        lead_score_delta: parseInt(parsed.lead_score_delta, 10) || 0,
        message: parsed.message || '',
        reason: parsed.reason || '',
      };
    } catch (err) {
      logger.error('Groq: JSON parse failed', { content, error: err.message });
      throw new Error('Invalid JSON response from Groq');
    }
  }
}

module.exports = { GroqService };
