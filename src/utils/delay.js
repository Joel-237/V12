const env = require('../config/env');

function randomDelay() {
  const min = env.MIN_DELAY_MS;
  const max = env.MAX_DELAY_MS;
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = { randomDelay, sleep };
