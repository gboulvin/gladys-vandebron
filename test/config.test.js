import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps user values and coerces numeric strings', () => {
  const config = normalizeConfig({ markup: '0.03', vat: 9, poll_frequency: '600' });
  assert.equal(config.markup, 0.03);
  assert.equal(config.vat, 9);
  assert.equal(config.poll_frequency, 600);
});

test('normalizeConfig falls back to the default for an invalid number', () => {
  assert.equal(normalizeConfig({ threshold: 'abc' }).threshold, DEFAULT_CONFIG.threshold);
});
