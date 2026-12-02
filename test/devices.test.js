import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  PRICE_BELOW_THRESHOLD_TRIGGER,
  electricity,
  publishSummary,
  resetThresholdState,
} from '../src/devices/electricity.js';
import { resetPriceCache } from '../src/prices.js';
import { normalizeConfig } from '../src/config.js';
import { energyZeroBody, fakeFetch } from './helpers.js';

const config = normalizeConfig();

beforeEach(() => {
  resetPriceCache();
  resetThresholdState();
});

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const f of device.features) {
      assert.ok(f.name, 'name');
      assert.ok(Number.isFinite(f.min) && Number.isFinite(f.max) && f.min <= f.max, 'min/max');
      assert.equal(typeof f.read_only, 'boolean');
      assert.equal(typeof f.has_feedback, 'boolean');
    }
  }
});

test('the device is polled every minute and routed back to its blueprint', () => {
  const gladys = createFakeGladys();
  const device = electricity.buildDevice(gladys, config);
  assert.equal(device.should_poll, true);
  assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(findBlueprintByDevice(gladys, device), electricity);
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'nope' }), undefined);
});

test('the poller applies the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const gladys = createFakeGladys();
  let reads = 0;
  t.mock.method(electricity, 'onPoll', async () => {
    reads += 1;
  });
  const poll = createPoller();
  const device = { external_id: electricity.deviceExternalId(gladys) };
  const cfg = normalizeConfig({ poll_frequency: 300 });
  assert.equal(await poll(gladys, device, cfg), true);
  t.mock.timers.tick(60_000);
  assert.equal(await poll(gladys, device, cfg), false);
  t.mock.timers.tick(240_000);
  assert.equal(await poll(gladys, device, cfg), true);
  assert.equal(reads, 2);
});

test('onPoll publishes the three price states', async (t) => {
  const now = Date.now();
  const hour = Math.floor(now / 3_600_000) * 3_600_000;
  t.mock.method(globalThis, 'fetch', fakeFetch(energyZeroBody(hour, 24, () => 0.1)));
  const gladys = createFakeGladys();
  await electricity.onPoll(gladys, config);
  assert.equal(gladys.fake.states.length, 3);
  assert.ok(gladys.fake.states.every((s) => s.state > 0));
});

test('the trigger fires once when the price crosses under the threshold', async () => {
  const gladys = createFakeGladys();
  const cfg = normalizeConfig({ threshold: 0.2 });
  const summary = (current) => ({ current, next: null, average: null });
  await publishSummary(gladys, summary(0.3), cfg); // first read: no event
  await publishSummary(gladys, summary(0.1), cfg); // crossing: event
  await publishSummary(gladys, summary(0.05), cfg); // still low: no event
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, PRICE_BELOW_THRESHOLD_TRIGGER);
  assert.equal(gladys.fake.sceneEvents[0].data.price, 0.1);
});
