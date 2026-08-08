const { logger, sanitize } = require('../utils/logger');
const { normalizePhone } = require('../utils/phone');
const { DecisionEngine } = require('../engine/decision.engine');
const { IntentEngine } = require('../engine/intent.engine');
const { SafetyEngine } = require('../engine/safety.engine');
const { ConversationService } = require('../services/conversation.service');
const { FAQService } = require('../services/faq.service');
const { GroqService } = require('../services/groq.service');
const { HandoffService } = require('../services/handoff.service');
const { ResponseService } = require('../services/response.service');
const { QualificationService } = require('../services/qualification.service');
const { IgnoreService } = require('../services/ignore.service');
const { buildSystemPrompt } = require('../prompts/system.prompt');
const { buildSalesPrompt } = require('../prompts/sales.prompt');
const env = require('../config/env');

class WebhookController {
  constructor() {
    this.decisionEngine = new DecisionEngine();
    this.intentEngine = new IntentEngine();
    this.safetyEngine = new SafetyEngine();
    this.conversationService = new ConversationService();
    this.faqService = new FAQService();
    this.groqService = new GroqService();
    this.handoffService = new HandoffService();
    this.responseService = new ResponseService();
    this.qualificationService = new QualificationService();
    this.ignoreService = new IgnoreService();

    // Initialiser le cache des numéros ignorés
    this.ignoreService.loadIgnoredNumbers();
  }

  async handleWebhook(req, res) {
    const startTime = Date.now();

    try {
      // 1. Vérifier le secret webhook
      const secret = req.headers['x-webhook-secret'];
      if (env.WEBHOOK_SECRET && secret !== env.WEBHOOK_SECRET) {
        logger.warn('Webhook: invalid secret');
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const payload = req.body;
      logger.info('Webhook received', { 
        event: payload.event,
        instance: payload.instance,
      });

      // 2. Vérifier l'instance
      if (payload.instance && payload.instance !== env.EVOLUTION_INSTANCE) {
        logger.warn('Webhook: wrong instance', { expected: env.EVOLUTION_INSTANCE, received: payload.instance });
        return res.status(200).json({ ignored: 'wrong_instance' });
      }

      // 3. Extraire les données du message
      const messageData = this.extractMessageData(payload);
      if (!messageData) {
        return res.status(200).json({ ignored: 'not_a_message' });
      }

      const { phone, content, fromMe, messageId } = messageData;
      const normalizedPhone = normalizePhone(phone);

      logger.info('Webhook: message extracted', { phone: normalizedPhone, fromMe, contentLength: content?.length });

      // 4. Vérifier si le numéro est ignoré
      const isIgnored = await this.ignoreService.isIgnored(normalizedPhone);
      if (isIgnored) {
        logger.info('Webhook: ignored number', { phone: normalizedPhone });
        return res.status(200).json({ ignored: 'number_ignored' });
      }

      // 5. Vérifier si c'est un message du bot (anti-boucle)
      if (fromMe) {
        logger.info('Webhook: bot message ignored', { phone: normalizedPhone });
        return res.status(200).json({ ignored: 'bot_message' });
      }

      // 6. Vérifier les doublons
      const isDuplicate = await this.checkDuplicate(messageId);
      if (isDuplicate) {
        logger.info('Webhook: duplicate message', { messageId });
        return res.status(200).json({ ignored: 'duplicate' });
      }

      // 7. Récupérer ou créer le contact
      const contact = await this.conversationService.getOrCreateContact(normalizedPhone);

      // 8. Récupérer ou créer la conversation
      const conversation = await this.conversationService.getOrCreateConversation(contact.id);

      // 9. Sauvegarder le message entrant
      await this.conversationService.saveMessage(
        conversation.id, 
        'INBOUND', 
        'CUSTOMER', 
        content,
        { messageId, raw: sanitize(payload) }
      );

      // 10. Vérifier le statut de la conversation
      if (conversation.status === 'HUMAN_ACTIVE') {
        logger.info('Webhook: human active, no reply', { conversationId: conversation.id });
        return res.status(200).json({ status: 'human_active_silence' });
      }

      if (conversation.status === 'CLOSED') {
        // Rouvrir une nouvelle conversation
        const newConversation = await this.conversationService.getOrCreateConversation(contact.id);
        logger.info('Webhook: new conversation opened', { conversationId: newConversation.id });
        return this.processMessage(newConversation, contact, content, res, startTime);
      }

      // 11. Traiter le message
      return this.processMessage(conversation, contact, content, res, startTime);

    } catch (err) {
      logger.error('Webhook error', { error: err.message, stack: err.stack });
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  extractMessageData(payload) {
    // Format Evolution API v2
    if (payload.data?.message) {
      const msg = payload.data.message;
      return {
        phone: msg.key?.remoteJid || msg.remoteJid,
        content: msg.message?.conversation || msg.message?.extendedTextMessage?.text || '',
        fromMe: msg.key?.fromMe || false,
        messageId: msg.key?.id || msg.messageId,
        type: msg.messageType || 'text',
      };
    }

    // Format alternatif
    if (payload.message) {
      return {
        phone: payload.remoteJid || payload.phone,
        content: payload.message.conversation || payload.message.text || '',
        fromMe: payload.fromMe || false,
        messageId: payload.messageId || payload.id,
        type: payload.type || 'text',
      };
    }

    return null;
  }

  async checkDuplicate(messageId) {
    if (!messageId) return false;
    const [existing] = await require('../database/connection').query(
      'SELECT id FROM messages WHERE JSON_EXTRACT(metadata, "$.messageId") = ? LIMIT 1',
      [messageId]
    );
    return !!existing;
  }

  async processMessage(conversation, contact, content, res, startTime) {
    try {
      // Sanitiser le contenu
      const safeContent = this.safetyEngine.sanitizeInput(content);

      // Vérifier flood
      const recentCount = await this.conversationService.getConversationCount(contact.id, 2);
      if (recentCount > 5) {
        logger.warn('Flood detected', { contactId: contact.id, count: recentCount });
        return res.status(200).json({ status: 'flood_protection' });
      }

      // Étape 1 : Détection d'intention
      const intentResult = this.intentEngine.detect(safeContent);
      logger.info('Intent detected', { intent: intentResult.primary, all: intentResult.all });

      // Étape 2 : Handoff par règles (niveau 1)
      if (this.intentEngine.shouldHandoff(intentResult)) {
        const reason = intentResult.isComplaint ? 'complaint' : 
                       intentResult.isNegotiation ? 'negotiation' : 'human_request';

        await this.handoffService.triggerHandoff(conversation.id, reason, 'RULE');
        const handoffMessage = this.handoffService.getHandoffMessage(reason);
        await this.responseService.sendHandoffMessage(contact.phone, handoffMessage, conversation.id);

        logger.info('Handoff by rule', { conversationId: conversation.id, reason });
        return res.status(200).json({ action: 'HANDOFF', reason, latency: Date.now() - startTime });
      }

      // Étape 3 : Prompt injection
      if (intentResult.isPromptInjection) {
        logger.warn('Prompt injection detected', { phone: contact.phone });
        await this.responseService.sendReply(
          contact.phone,
          "Je peux surtout vous aider à découvrir Chatflow 😊 Vous voulez voir comment il fonctionne ?",
          conversation.id
        );
        return res.status(200).json({ action: 'REPLY', reason: 'prompt_injection_handled' });
      }

      // Étape 4 : FAQ exacte
      const exactFaq = await this.faqService.findExactMatch(safeContent);
      if (exactFaq) {
        await this.responseService.sendReply(contact.phone, exactFaq, conversation.id);
        await this.updateLeadScoreFromIntent(conversation.id, intentResult);
        return res.status(200).json({ action: 'REPLY', source: 'faq_exact', latency: Date.now() - startTime });
      }

      // Étape 5 : FAQ par mots-clés
      const keywordFaq = await this.faqService.findKeywordMatch(safeContent);
      if (keywordFaq) {
        await this.responseService.sendReply(contact.phone, keywordFaq, conversation.id);
        await this.updateLeadScoreFromIntent(conversation.id, intentResult);
        return res.status(200).json({ action: 'REPLY', source: 'faq_keyword', latency: Date.now() - startTime });
      }

      // Étape 6 : IA (Groq)
      const recentMessages = await this.conversationService.getRecentMessages(conversation.id, 10);
      const systemPrompt = buildSystemPrompt({
        conversation,
        contact,
        recentMessages: recentMessages.reverse(),
      });

      const salesPrompt = buildSalesPrompt({ conversation });
      const fullSystemPrompt = `${systemPrompt}\n\n${salesPrompt}`;

      let groqResponse;
      try {
        groqResponse = await this.groqService.chatCompletion(
          fullSystemPrompt,
          safeContent,
          recentMessages.reverse()
        );
      } catch (err) {
        logger.error('Groq failed, fallback to handoff', { error: err.message });
        await this.handoffService.triggerHandoff(conversation.id, 'error', 'AI');
        await this.responseService.sendHandoffMessage(
          contact.phone,
          this.handoffService.getHandoffMessage('error'),
          conversation.id
        );
        return res.status(200).json({ action: 'HANDOFF', reason: 'groq_error', latency: Date.now() - startTime });
      }

      // Étape 7 : Validation de la réponse Groq
      const validation = this.safetyEngine.validateGroqResponse(groqResponse);
      if (!validation.valid) {
        logger.error('Groq response invalid', { error: validation.error, response: groqResponse });
        await this.handoffService.triggerHandoff(conversation.id, 'error', 'AI');
        await this.responseService.sendHandoffMessage(
          contact.phone,
          this.handoffService.getHandoffMessage('error'),
          conversation.id
        );
        return res.status(200).json({ action: 'HANDOFF', reason: 'invalid_response', latency: Date.now() - startTime });
      }

      // Étape 8 : Garde-fou backend
      const safetyCheck = this.safetyEngine.isSafeToReply({ conversation, message: { content: safeContent, fromMe: false } });
      if (!safetyCheck.safe) {
        logger.warn('Safety check failed', { reason: safetyCheck.reason });
        return res.status(200).json({ action: 'NO_REPLY', reason: safetyCheck.reason });
      }

      // Étape 9 : Traiter l'action Groq
      if (groqResponse.action === 'HANDOFF') {
        await this.handoffService.triggerHandoff(conversation.id, groqResponse.reason || 'ai_decision', 'AI');
        const handoffMessage = groqResponse.message || this.handoffService.getHandoffMessage('default');
        await this.responseService.sendHandoffMessage(contact.phone, handoffMessage, conversation.id);
        return res.status(200).json({ action: 'HANDOFF', reason: groqResponse.reason, latency: Date.now() - startTime });
      }

      if (groqResponse.action === 'NO_REPLY') {
        return res.status(200).json({ action: 'NO_REPLY', latency: Date.now() - startTime });
      }

      // REPLY
      if (groqResponse.message) {
        await this.responseService.sendReply(contact.phone, groqResponse.message, conversation.id);
      }

      // Mettre à jour le lead score
      if (groqResponse.lead_score_delta) {
        await this.conversationService.updateLeadScore(conversation.id, groqResponse.lead_score_delta);
      }

      // Mettre à jour l'intent
      if (groqResponse.intent) {
        await this.conversationService.updateIntent(conversation.id, groqResponse.intent);
      }

      // Qualification si pertinent
      await this.handleQualification(conversation, contact, groqResponse.intent);

      logger.info('Message processed', { 
        conversationId: conversation.id, 
        action: groqResponse.action,
        latency: Date.now() - startTime 
      });

      return res.status(200).json({ 
        action: groqResponse.action, 
        intent: groqResponse.intent,
        latency: Date.now() - startTime 
      });

    } catch (err) {
      logger.error('Process message error', { error: err.message, stack: err.stack });
      return res.status(500).json({ error: 'Processing error' });
    }
  }

  async updateLeadScoreFromIntent(conversationId, intentResult) {
    let delta = 0;
    if (intentResult.all.includes('pricing')) delta += 10;
    if (intentResult.all.includes('demo')) delta += 20;
    if (intentResult.all.includes('greeting')) delta -= 5;

    if (delta !== 0) {
      await this.conversationService.updateLeadScore(conversationId, delta);
    }
  }

  async handleQualification(conversation, contact, intent) {
    try {
      const lead = await this.qualificationService.getOrCreateLead(conversation.id);

      if (!this.qualificationService.shouldQualify(conversation, lead)) {
        return;
      }

      const question = this.qualificationService.getQualificationQuestion(lead);
      if (question && intent !== 'QUALIFICATION') {
        // On ne pose pas la question ici, on laisse l'IA gérer la fluidité
        // Mais on marque que la qualification est en cours
        logger.debug('Qualification question available', { question: question.question });
      }
    } catch (err) {
      logger.error('Qualification error', { error: err.message });
    }
  }
}

module.exports = { WebhookController };
