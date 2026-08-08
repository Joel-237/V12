const { query, transaction } = require('../database/connection');
const { logger } = require('../utils/logger');

class ConversationService {
  async getOrCreateContact(phone, name = null) {
    let [contact] = await query('SELECT * FROM contacts WHERE phone = ?', [phone]);

    if (!contact) {
      const result = await query(
        'INSERT INTO contacts (phone, name, first_seen_at, last_seen_at) VALUES (?, ?, NOW(), NOW())',
        [phone, name]
      );
      contact = { id: result.insertId, phone, name };
      logger.info('Contact created', { phone });
    } else {
      await query('UPDATE contacts SET last_seen_at = NOW() WHERE id = ?', [contact.id]);
    }

    return contact;
  }

  async getOrCreateConversation(contactId, businessId = null) {
    let [conversation] = await query(
      'SELECT * FROM conversations WHERE contact_id = ? AND status != "CLOSED" ORDER BY created_at DESC LIMIT 1',
      [contactId]
    );

    if (!conversation) {
      const result = await query(
        'INSERT INTO conversations (contact_id, business_id, status, created_at) VALUES (?, ?, "BOT_ACTIVE", NOW())',
        [contactId, businessId]
      );
      conversation = { 
        id: result.insertId, 
        contact_id: contactId, 
        business_id: businessId,
        status: 'BOT_ACTIVE',
        lead_score: 0,
        human_requested: false,
      };
      logger.info('Conversation created', { conversationId: conversation.id });
    }

    return conversation;
  }

  async getConversationById(id) {
    const [conversation] = await query('SELECT * FROM conversations WHERE id = ?', [id]);
    return conversation;
  }

  async getRecentMessages(conversationId, limit = 15) {
    return query(
      'SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at DESC LIMIT ?',
      [conversationId, limit]
    );
  }

  async saveMessage(conversationId, direction, sender, content, metadata = null) {
    const result = await query(
      'INSERT INTO messages (conversation_id, direction, sender, content, message_type, metadata, created_at) VALUES (?, ?, ?, ?, "text", ?, NOW())',
      [conversationId, direction, sender, content, metadata ? JSON.stringify(metadata) : null]
    );

    // Mettre à jour last_message_at
    await query('UPDATE conversations SET last_message_at = NOW() WHERE id = ?', [conversationId]);

    return result.insertId;
  }

  async updateConversationStatus(conversationId, status) {
    const updates = { status };
    if (status === 'HUMAN_ACTIVE') {
      updates.human_takeover_at = new Date();
      updates.human_requested = true;
    }

    const fields = Object.keys(updates).map(k => `${k} = ?`).join(', ');
    const values = Object.values(updates);

    await query(`UPDATE conversations SET ${fields} WHERE id = ?`, [...values, conversationId]);
    logger.info('Conversation status updated', { conversationId, status });
  }

  async updateLeadScore(conversationId, delta) {
    await query(
      'UPDATE conversations SET lead_score = LEAST(100, GREATEST(0, lead_score + ?)) WHERE id = ?',
      [delta, conversationId]
    );
  }

  async updateIntent(conversationId, intent) {
    await query('UPDATE conversations SET intent = ? WHERE id = ?', [intent, conversationId]);
  }

  async resumeConversation(conversationId) {
    await this.updateConversationStatus(conversationId, 'BOT_ACTIVE');
    logger.info('Conversation resumed by bot', { conversationId });
  }

  async closeConversation(conversationId) {
    await this.updateConversationStatus(conversationId, 'CLOSED');
  }

  async getConversationCount(contactId, timeWindowMinutes = 10) {
    const [result] = await query(
      'SELECT COUNT(*) as count FROM messages WHERE conversation_id IN (SELECT id FROM conversations WHERE contact_id = ?) AND direction = "INBOUND" AND created_at > DATE_SUB(NOW(), INTERVAL ? MINUTE)',
      [contactId, timeWindowMinutes]
    );
    return result.count;
  }
}

module.exports = { ConversationService };
