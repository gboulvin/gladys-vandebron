import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { PRICES_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { resetPriceCache } from '../src/prices.js';
import { normalizeConfig } from '../src/config.js';
import { energyZeroBody, fakeFetch } from './helpers.js';

const gladys = createFakeGladys();
const config = normalizeConfig();
const widget = WIDGETS[PRICES_WIDGET];
const getContent = () =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });

beforeEach(resetPriceCache);

function mockPrices(t) {
  const hour = Math.floor(Date.now() / 3_600_000) * 3_600_000;
  t.mock.method(globalThis, 'fetch', fakeFetch(energyZeroBody(hour, 30, (i) => 0.05 + i / 100)));
}

test('the widget content is valid, chart included', async (t) => {
  mockPrices(t);
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(content.components.some((c) => c.type === 'chart'));
});

test('the widget degrades to a text when the prices are unavailable', async (t) => {
  t.mock.method(globalThis, 'fetch', fakeFetch({}, false, 500));
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(content.components.some((c) => c.type === 'text'));
});

test('the live tiles reference features the integration publishes', async (t) => {
  mockPrices(t);
  const ids = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) assert.ok(ids.has(tile.device_feature));
});

test('the refresh button is handled and answers a short toast', async (t) => {
  mockPrices(t);
  const buttons = (await getContent()).components.filter((c) => c.type === 'button');
  for (const { action } of buttons) {
    const message = await widget.action(gladys, { actionKey: action.key, params: {}, config });
    assert.ok(message.en && message.en.length <= 200);
  }
});

test('an unknown widget action fails', async () => {
  await assert.rejects(widget.action(gladys, { actionKey: 'x', params: {}, config }), /Unknown/);
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
