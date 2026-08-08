# Chatflow — Automatisation Commerciale WhatsApp

Chatflow est un assistant commercial WhatsApp complet, conçu pour accueillir les prospects, répondre aux questions fréquentes, qualifier les leads et transférer intelligemment les conversations à un humain.

## Stack

- **Node.js** + **Express**
- **MySQL**
- **Redis** (optionnel)
- **Groq API** (LLM)
- **Evolution API** (WhatsApp)

## Installation

```bash
npm install
```

## Variables d'environnement

Copier `.env.example` vers `.env` et remplir :

```bash
cp .env.example .env
```

| Variable | Description |
|----------|-------------|
| `PORT` | Port du serveur |
| `MYSQL_*` | Connexion MySQL |
| `GROQ_API_KEY` | Clé API Groq |
| `GROQ_MODEL` | Modèle Groq (défaut: llama3-70b-8192) |
| `EVOLUTION_API_URL` | URL de votre instance Evolution |
| `EVOLUTION_API_KEY` | Clé API Evolution |
| `EVOLUTION_INSTANCE` | Nom de l'instance (défaut: chatflow) |
| `WEBHOOK_SECRET` | Secret pour valider les webhooks |
| `OWNER_PHONE` | Numéro de l'administrateur |
| `MIN_DELAY_MS` / `MAX_DELAY_MS` | Latence réponse |
| `TYPING_ENABLED` | Activer l'indicateur de saisie |
| `DEMO_URL` | Lien vers la démo |
| `IGNORED_NUMBERS` | Numéros à ignorer (séparés par virgule) |

## Configuration MySQL

Créer la base de données :

```sql
CREATE DATABASE chatflow CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Lancer les migrations :

```bash
npm run migrate
```

## Configuration Groq

Obtenir une clé API sur [console.groq.com](https://console.groq.com).

## Configuration Evolution API

Votre instance Evolution est déjà connectée. Configurer le webhook dans Evolution :

```
POST https://votre-app.railway.app/webhook/evolution
```

Avec le header `x-webhook-secret` correspondant à `WEBHOOK_SECRET`.

## Lancement local

```bash
npm run dev
```

## Déploiement Railway

1. Pousser le code sur GitHub
2. Connecter Railway au repo
3. Ajouter les variables d'environnement dans Railway
4. Railway déploie automatiquement

## Migrations

```bash
npm run migrate
```

## Tests

```bash
npm test
```

## Fonctionnement du Handoff

Quand Chatflow détecte une demande humaine, une négociation, une plainte ou une incertitude :

1. Il envoie un message de transfert unique
2. La conversation passe en `HUMAN_ACTIVE`
3. Le bot cesse immédiatement toute réponse
4. Un humain peut reprendre la conversation
5. La reprise du bot nécessite un appel explicite à `resumeConversation()`

## Système d'ignoration de numéros

Ajouter des numéros à ignorer dans `IGNORED_NUMBERS` (format: 22501020304,22505060708).

Les messages provenant de ces numéros sont reçus mais jamais traités ni stockés.

## Architecture

```
chatflow/
├── src/
│   ├── server.js
│   ├── config/
│   ├── routes/
│   ├── controllers/
│   ├── services/
│   ├── engine/
│   ├── database/
│   ├── prompts/
│   └── utils/
├── package.json
├── .env.example
└── README.md
```

## Critères de réussite

- [x] Webhook Evolution API fonctionnel
- [x] Identification du contact et création conversation
- [x] Réponses naturelles via Groq
- [x] FAQ déterministe avant IA
- [x] Qualification progressive
- [x] Lead scoring
- [x] Handoff intelligent
- [x] Silence absolu après transfert
- [x] Anti-boucle
- [x] Anti-prompt-injection
- [x] Ignoration de numéros
- [x] Logs structurés
- [x] Tests

## Licence

MIT
