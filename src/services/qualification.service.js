const { query } = require('../database/connection');
const { logger } = require('../utils/logger');

class QualificationService {
  async getOrCreateLead(conversationId, businessId = null) {
    let [lead] = await query(
      'SELECT * FROM leads WHERE conversation_id = ? ORDER BY created_at DESC LIMIT 1',
      [conversationId]
    );

    if (!lead) {
      const result = await query(
        'INSERT INTO leads (conversation_id, business_id, status, created_at) VALUES (?, ?, "NEW", NOW())',
        [conversationId, businessId]
      );
      lead = { id: result.insertId, conversation_id: conversationId, status: 'NEW' };
      logger.info('Lead created', { leadId: lead.id, conversationId });
    }

    return lead;
  }

  async updateLead(leadId, data) {
    const fields = Object.keys(data).map(k => `${k} = ?`).join(', ');
    const values = Object.values(data);

    await query(`UPDATE leads SET ${fields}, updated_at = NOW() WHERE id = ?`, [...values, leadId]);
    logger.info('Lead updated', { leadId, fields: Object.keys(data) });
  }

  async updateLeadScore(leadId, delta) {
    await query(
      'UPDATE leads SET lead_score = LEAST(100, GREATEST(0, lead_score + ?)) WHERE id = ?',
      [delta, leadId]
    );
  }

  async updateLeadStatus(leadId, status) {
    await query('UPDATE leads SET status = ? WHERE id = ?', [status, leadId]);
  }

  getQualificationQuestion(lead) {
    const missing = [];
    if (!lead.sector) missing.push({ field: 'sector', question: 'Vous êtes dans quel secteur d\'activité ?' });
    else if (!lead.company) missing.push({ field: 'company', question: 'Quel est le nom de votre entreprise ?' });
    else if (!lead.volume) missing.push({ field: 'volume', question: 'À peu près, combien de messages WhatsApp vous recevez par jour ?' });
    else if (!lead.problem) missing.push({ field: 'problem', question: 'Quel est le principal problème que vous rencontrez avec vos conversations ?' });
    else if (!lead.interest_level) missing.push({ field: 'interest_level', question: 'Sur une échelle de 1 à 10, quel est votre intérêt pour l\'automatisation ?' });
    else if (!lead.budget) missing.push({ field: 'budget', question: 'Avez-vous un budget défini pour cette solution ?' });

    return missing[0] || null;
  }

  shouldQualify(conversation, lead) {
    // Ne pas qualifier si la conversation est trop courte
    if (conversation.lead_score < 10) return false;

    // Ne pas qualifier si déjà toutes les infos
    if (lead.sector && lead.company && lead.volume && lead.problem) return false;

    return true;
  }
}

module.exports = { QualificationService };
