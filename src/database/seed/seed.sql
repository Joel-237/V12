-- Seed data for Chatflow

INSERT INTO businesses (name, sector, description, phone, opening_hours, address, website) VALUES
('Chatflow', 'Technologie', 'Automatisation des conversations WhatsApp pour PME', '22500000000', 'Lun-Ven 9h-18h', 'Abidjan, Côte d'Ivoire', 'https://chatflow.io');

INSERT INTO faq_rules (business_id, category, question, keywords, answer, priority, active) VALUES
(1, 'general', 'Qu'est-ce que Chatflow ?', 'chatflow,qu'est-ce,c'est quoi,produit,solution', 'Chatflow automatise les questions fréquentes de vos clients sur WhatsApp. Il répond naturellement selon les règles de votre entreprise et sait laisser la conversation à un humain lorsqu'une intervention est nécessaire.', 10, TRUE),
(1, 'pricing', 'Quels sont les tarifs ?', 'prix,tarif,combien,coût,abonnement', 'Nos tarifs :\n- STARTER : 20 000 FCFA/mois\n- BUSINESS : 50 000 FCFA/mois\n- PREMIUM : 100 000 FCFA/mois', 10, TRUE),
(1, 'hours', 'Vous êtes ouverts ?', 'ouvert,horaire,heure,disponible', 'Nous sommes ouverts du lundi au vendredi de 9h à 18h.', 5, TRUE),
(1, 'demo', 'Comment tester ?', 'démo,tester,essayer,démonstration', 'Bien sûr 👍 Vous pouvez tester la démo ici : [DEMO_URL]', 10, TRUE);
