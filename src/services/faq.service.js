const { query } = require('../database/connection');
const { logger } = require('../utils/logger');
const env = require('../config/env');

class FAQService {
  async findExactMatch(message, businessId = null) {
    const text = message.toLowerCase().trim();

    let sql = 'SELECT * FROM faq_rules WHERE active = TRUE';
    let params = [];

    if (businessId) {
      sql += ' AND (business_id = ? OR business_id IS NULL)';
      params.push(businessId);
    }

    sql += ' ORDER BY priority DESC';

    const rules = await query(sql, params);

    for (const rule of rules) {
      if (rule.question && rule.question.toLowerCase() === text) {
        logger.info('FAQ: exact match found', { ruleId: rule.id });
        return this.formatAnswer(rule.answer);
      }
    }

    return null;
  }

  async findKeywordMatch(message, businessId = null) {
    const text = message.toLowerCase().trim();
    const words = text.split(/\s+/);

    let sql = 'SELECT * FROM faq_rules WHERE active = TRUE';
    let params = [];

    if (businessId) {
      sql += ' AND (business_id = ? OR business_id IS NULL)';
      params.push(businessId);
    }

    sql += ' ORDER BY priority DESC';

    const rules = await query(sql, params);

    for (const rule of rules) {
      if (!rule.keywords) continue;

      const keywords = rule.keywords.toLowerCase().split(',').map(k => k.trim());
      const matched = keywords.filter(k => text.includes(k) || words.some(w => w.includes(k) || k.includes(w)));

      if (matched.length > 0) {
        logger.info('FAQ: keyword match found', { ruleId: rule.id, matched });
        return this.formatAnswer(rule.answer);
      }
    }

    return null;
  }

  formatAnswer(answer) {
    return answer.replace(/\[DEMO_URL\]/g, env.DEMO_URL);
  }

  async getAllRules(businessId = null) {
    let sql = 'SELECT * FROM faq_rules WHERE active = TRUE';
    let params = [];

    if (businessId) {
      sql += ' AND (business_id = ? OR business_id IS NULL)';
      params.push(businessId);
    }

    sql += ' ORDER BY priority DESC';
    return query(sql, params);
  }
}

module.exports = { FAQService };
