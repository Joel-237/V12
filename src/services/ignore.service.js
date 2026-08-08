const { query } = require('../database/connection');
const env = require('../config/env');
const { logger } = require('../utils/logger');
const { normalizePhone } = require('../utils/phone');

class IgnoreService {
  constructor() {
    // Cache des numéros ignorés depuis l'env
    this.ignoredFromEnv = new Set(env.IGNORED_NUMBERS.map(normalizePhone));
    // Cache mémoire des numéros de la DB
    this.ignoredFromDB = new Set();
    this.lastCacheUpdate = 0;
  }

  async loadIgnoredNumbers() {
    try {
      const rows = await query('SELECT phone FROM ignored_numbers');
      this.ignoredFromDB = new Set(rows.map(r => normalizePhone(r.phone)));
      this.lastCacheUpdate = Date.now();
      logger.info('Ignored numbers loaded', { count: this.ignoredFromDB.size });
    } catch (err) {
      logger.error('Failed to load ignored numbers', { error: err.message });
    }
  }

  async isIgnored(phone) {
    const normalized = normalizePhone(phone);

    // Vérifier le cache env
    if (this.ignoredFromEnv.has(normalized)) {
      return true;
    }

    // Vérifier le cache DB (rafraîchir toutes les 5 minutes)
    if (Date.now() - this.lastCacheUpdate > 5 * 60 * 1000) {
      await this.loadIgnoredNumbers();
    }

    if (this.ignoredFromDB.has(normalized)) {
      return true;
    }

    // Vérification directe en DB (fallback)
    const [row] = await query('SELECT id FROM ignored_numbers WHERE phone = ?', [normalized]);
    return !!row;
  }

  async addIgnoredNumber(phone, reason = '') {
    const normalized = normalizePhone(phone);

    try {
      await query(
        'INSERT INTO ignored_numbers (phone, reason, created_at) VALUES (?, ?, NOW()) ON DUPLICATE KEY UPDATE reason = ?',
        [normalized, reason, reason]
      );
      this.ignoredFromDB.add(normalized);
      logger.info('Number added to ignore list', { phone: normalized, reason });
      return true;
    } catch (err) {
      logger.error('Failed to add ignored number', { phone: normalized, error: err.message });
      return false;
    }
  }

  async removeIgnoredNumber(phone) {
    const normalized = normalizePhone(phone);

    try {
      await query('DELETE FROM ignored_numbers WHERE phone = ?', [normalized]);
      this.ignoredFromDB.delete(normalized);
      logger.info('Number removed from ignore list', { phone: normalized });
      return true;
    } catch (err) {
      logger.error('Failed to remove ignored number', { phone: normalized, error: err.message });
      return false;
    }
  }

  async getIgnoredNumbers() {
    return query('SELECT * FROM ignored_numbers ORDER BY created_at DESC');
  }
}

module.exports = { IgnoreService };
