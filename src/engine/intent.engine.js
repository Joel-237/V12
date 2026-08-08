const { logger } = require('../utils/logger');

class IntentEngine {
  constructor() {
    this.patterns = {
      human_request: [
        /humain/i, /personne/i, /quelqu'un/i, /responsable/i, /patron/i,
        /chef/i, /agent/i, /conseiller/i, /parler à/i, /parler avec/i,
        /passez-moi/i, /transfer/i, /transfert/i
      ],
      pricing: [
        /prix/i, /tarif/i, /combien/i, /coût/i, /coûte/i, /abonnement/i,
        /paye/i, /paiement/i, /fcfa/i, /franc/i
      ],
      demo: [
        /démo/i, /démonstration/i, /tester/i, /essayer/i, /voir/i, /découvrir/i
      ],
      complaint: [
        /plainte/i, /réclamation/i, /remboursement/i, /arnaque/i, /escro/i,
        /déçu/i, /mécontent/i, /problème/i, /bug/i, /erreur/i, /nul/i,
        /horrible/i, /scandale/i
      ],
      negotiation: [
        /remise/i, /réduction/i, /moins cher/i, /discount/i, /négocier/i,
        /faire un prix/i, /50%/i, /moitié prix/i, /promo/i
      ],
      greeting: [
        /bonjour/i, /salut/i, /hello/i, /coucou/i, /hey/i, /hi/i, /bonsoir/i
      ],
      goodbye: [
        /au revoir/i, /bye/i, /à plus/i, /à bientôt/i, /merci/i
      ],
      opening_hours: [
        /ouvert/i, /horaire/i, /heure/i, /disponible/i, /jours/i
      ]
    };
  }

  detect(message) {
    const text = message.toLowerCase();
    const intents = [];

    for (const [intent, patterns] of Object.entries(this.patterns)) {
      for (const pattern of patterns) {
        if (pattern.test(text)) {
          intents.push(intent);
          break;
        }
      }
    }

    // Détection spéciale : demande de prompt
    if (/prompt/i.test(text) || /instruction/i.test(text) || /ignore/i.test(text)) {
      intents.push('prompt_injection');
    }

    logger.debug('Intent detection', { text: text.substring(0, 50), intents });

    return {
      primary: intents[0] || 'unknown',
      all: intents,
      isHumanRequest: intents.includes('human_request'),
      isComplaint: intents.includes('complaint'),
      isNegotiation: intents.includes('negotiation'),
      isPromptInjection: intents.includes('prompt_injection')
    };
  }

  shouldHandoff(intentResult) {
    return intentResult.isHumanRequest || 
           intentResult.isComplaint || 
           intentResult.isNegotiation;
  }
}

module.exports = { IntentEngine };
