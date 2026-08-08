const assert = require('assert');
const { describe, it } = require('node:test');
const { IgnoreService } = require('../src/services/ignore.service');
const { normalizePhone } = require('../src/utils/phone');

describe('Ignore Service', () => {
  it('should normalize phone correctly', () => {
    assert.strictEqual(normalizePhone('225 01 02 03 04'), '22501020304');
    assert.strictEqual(normalizePhone('22501020304@s.whatsapp.net'), '22501020304');
    assert.strictEqual(normalizePhone('+225 01-02-03-04'), '22501020304');
  });

  it('should validate phone format', () => {
    const { isValidPhone } = require('../src/utils/phone');
    assert.strictEqual(isValidPhone('22501020304'), true);
    assert.strictEqual(isValidPhone('123'), false);
    assert.strictEqual(isValidPhone(''), false);
  });

  it('should check ignored numbers from env', async () => {
    const service = new IgnoreService();
    // Le service charge les numéros de l'env au démarrage
    // Si IGNORED_NUMBERS est vide, aucun numéro ne devrait être ignoré
    const isIgnored = await service.isIgnored('22501020304');
    // Ce test dépend de la config, on vérifie juste que ça ne plante pas
    assert.strictEqual(typeof isIgnored, 'boolean');
  });
});
