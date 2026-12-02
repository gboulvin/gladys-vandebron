import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { PRICE_BELOW_THRESHOLD_TRIGGER, resetThresholdState } from '../src/devices/electricity.js';
import { consumerPrice, resetPriceCache } from '../src/prices.js';
import { normalizeConfig } from '../src/config.js';
import { energyZeroBody, fakeFetch } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig();
const declared = (list, key) => manifest[list].find((e) => e.key === key);

beforeEach(() => {
  resetPriceCache();
  resetThresholdState();
});

function mockPrices(t) {
  const hour = Math.floor(Date.now() / 3_600_000) * 3_600_000;
  // Hour +2 is the cheapest of the window.
  const market = (i) => (i === 2 ? 0.01 : 0.1);
  t.mock.method(globalThis, 'fetch', fakeFetch(energyZeroBody(hour, 30, market)));
}

test('get_price returns the declared outputs', async (t) => {
  mockPrices(t);
  const gladys = createFakeGladys();
  const now = await SCENE_ACTIONS.get_price(gladys, { fields: {}, config });
  assert.equal(now.price, consumerPrice(0.1, config));
  assert.equal(now.is_cheapest, false);
  const later = await SCENE_ACTIONS.get_price(gladys, { fields: { hours_ahead: 2 }, config });
  assert.equal(later.price, consumerPrice(0.01, config));
  assert.equal(later.is_cheapest, true);
  const keys = declared('scene_actions', 'get_price').outputs.map((o) => o.key);
  for (const key of Object.keys(now)) assert.ok(keys.includes(key), `output ${key}`);
});

test('refresh_prices publishes the states and returns the current price', async (t) => {
  mockPrices(t);
  const gladys = createFakeGladys();
  const out = await SCENE_ACTIONS.refresh_prices(gladys, { fields: {}, config });
  assert.equal(out.current_price, consumerPrice(0.1, config));
  assert.ok(gladys.fake.states.length >= 2);
});

test('price_below_threshold data only carries declared keys', async (t) => {
  mockPrices(t);
  const gladys = createFakeGladys();
  const cfg = normalizeConfig({ threshold: 0.2 });
  // First read above, then below: the crossing fires the event.
  const { publishSummary } = await import('../src/devices/electricity.js');
  await publishSummary(gladys, { current: 0.5, next: null, average: null }, cfg);
  await publishSummary(gladys, { current: 0.1, next: null, average: null }, cfg);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, PRICE_BELOW_THRESHOLD_TRIGGER);
  const trigger = declared('scene_triggers', PRICE_BELOW_THRESHOLD_TRIGGER);
  const keys = [...trigger.fields, ...trigger.variables].map((e) => e.key);
  for (const key of Object.keys(event.data)) assert.ok(keys.includes(key), `data.${key}`);
});
