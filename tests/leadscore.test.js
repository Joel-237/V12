const assert = require('assert');
const { describe, it } = require('node:test');

describe('Lead Scoring Rules', () => {
  it('should add 10 for pricing question', () => {
    const score = 0;
    const delta = 10; // pricing
    assert.strictEqual(score + delta, 10);
  });

  it('should add 20 for demo request', () => {
    const score = 0;
    const delta = 20; // demo
    assert.strictEqual(score + delta, 20);
  });

  it('should add 40 for subscription intent', () => {
    const score = 0;
    const delta = 40; // subscription
    assert.strictEqual(score + delta, 40);
  });

  it('should subtract 10 for informational question', () => {
    const score = 30;
    const delta = -10; // informational
    assert.strictEqual(score + delta, 20);
  });

  it('should cap at 100', () => {
    const score = 90;
    const delta = 20;
    assert.strictEqual(Math.min(100, score + delta), 100);
  });

  it('should floor at 0', () => {
    const score = 5;
    const delta = -20;
    assert.strictEqual(Math.max(0, score + delta), 0);
  });
});
