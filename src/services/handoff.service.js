const { query } = require('../database/connection');
const { logger } = require('../utils/logger');
const { EvolutionService } = require('./evolution.service');

class HandoffService {
  constructor() {
    this.evolution = new EvolutionService();
  }

  async triggerHandoff(conversationId, reason, triggeredBy = 'AI') {
    // Créer l'entrée handoff
    await query(
      'INSERT INTO handoffs (conversation_id, reason, triggered_by, status, created_at) VALUES (?, ?, ?, "PENDING", NOW())',
      [conversationId, reason, triggeredBy]
    );

    // Mettre à jour la conversation
    await query(
      'UPDATE conversations SET status = "HUMAN_ACTIVE", human_requested = TRUE, human_takeover_at = NOW() WHERE id = ?',
      [conversationId]
    );

    logger.info('Handoff triggered', { conversationId, reason, triggeredBy });
  }

  async resolveHandoff(conversationId) {
    await query(
      'UPDATE handoffs SET status = "RESOLVED", resolved_at = NOW() WHERE conversation_id = ? AND status = "PENDING"',
      [conversationId]
    );

    logger.info('Handoff resolved', { conversationId });
  }

  async getPendingHandoffs() {
    return query(
      'SELECT h.*, c.contact_id, co.phone, co.name FROM handoffs h JOIN conversations c ON h.conversation_id = c.id JOIN contacts co ON c.contact_id = co.id WHERE h.status = "PENDING" ORDER BY h.created_at DESC'
    );
  }

  getHandoffMessage(reason) {
    const messages = {
      human_request: "Bien sûr 👍 Je laisse quelqu'un de l'équipe prendre le relais.",
      complaint: "Je comprends. Je fais appel à quelqu'un de l'équipe pour vous aider immédiatement.",
      negotiation: "Pour les discussions tarifaires, je préfère vous mettre en relation avec quelqu'un de l'équipe.",
      complex: "Cette demande nécessite une expertise particulière. Je vous mets en relation avec l'équipe.",
      error: "Je rencontre un petit problème technique. Je fais appel à l'équipe pour vous répondre.",
      default: "Bien sûr 👍 Je laisse quelqu'un de l'équipe prendre le relais.",
    };

    return messages[reason] || messages.default;
  }
}

module.exports = { HandoffService };
