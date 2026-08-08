const assert = require('assert');
const { describe, it } = require('node:test');
const { HandoffService } = require('../src/services/handoff.service');

describe('Handoff Service', () => {
  const service = new HandoffService();

  it('should return correct handoff message for human request', () => {
    const msg = service.getHandoffMessage('human_request');
    assert.strictEqual(msg.includes("l'équipe"), true);
  });

  it('should return correct handoff message for complaint', () => {
    const msg = service.getHandoffMessage('complaint');
    assert.strictEqual(msg.includes("équipe"), true);
  });

  it('should return correct handoff message for negotiation', () => {
    const msg = service.getHandoffMessage('negotiation');
    assert.strictEqual(msg.includes("tarifaires"), true);
  });

  it('should return default message for unknown reason', () => {
    const msg = service.getHandoffMessage('unknown');
    assert.strictEqual(msg.includes("l'équipe"), true);
  });
});
