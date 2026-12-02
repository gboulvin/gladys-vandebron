import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  consumerPrice,
  fetchMarketPrices,
  getMarketPrices,
  priceAt,
  resetPriceCache,
  summarize,
} from '../src/prices.js';
import { normalizeConfig } from '../src/config.js';
import { energyZeroBody, fakeFetch } from './helpers.js';

const HOUR = 3_600_000;
const config = normalizeConfig({ markup: 0.02, energy_tax: 0.1, vat: 20 });
const start = Date.UTC(2026, 0, 1, 0);

beforeEach(resetPriceCache);

test('consumerPrice adds markup and tax, then VAT', () => {
  assert.equal(consumerPrice(0.08, config), 0.24); // (0.08+0.02+0.1)*1.2
  assert.equal(consumerPrice(-0.12, config), 0); // negative market price
});

test('fetchMarketPrices parses and sorts the hourly prices', async () => {
  const body = energyZeroBody(start, 3, (i) => 0.1 * i);
  body.Prices.reverse();
  const prices = await fetchMarketPrices(start, fakeFetch(body));
  assert.deepEqual(
    prices.map((p) => p.start),
    [start, start + HOUR, start + 2 * HOUR],
  );
});

test('fetchMarketPrices asks for hourly electricity prices excluding VAT', async () => {
  let url;
  await fetchMarketPrices(start, async (u) => {
    url = u;
    return { ok: true, json: async () => energyZeroBody(start, 1, () => 0.1) };
  });
  assert.match(url, /interval=4/);
  assert.match(url, /usageType=1/);
  assert.match(url, /inclBtw=false/);
});

test('fetchMarketPrices throws on an HTTP error and on an empty answer', async () => {
  await assert.rejects(fetchMarketPrices(start, fakeFetch({}, false, 503)), /HTTP 503/);
  await assert.rejects(fetchMarketPrices(start, fakeFetch({ Prices: [] })), /no price/);
});

test('getMarketPrices reuses a fresh cache and falls back to it on failure', async () => {
  let calls = 0;
  const good = async () => {
    calls += 1;
    return { ok: true, json: async () => energyZeroBody(start, 4, () => 0.1) };
  };
  await getMarketPrices({ now: start, fetchFn: good });
  await getMarketPrices({ now: start + 60_000, fetchFn: good });
  assert.equal(calls, 1, 'second call served from the cache');
  const stale = await getMarketPrices({ now: start + HOUR, fetchFn: fakeFetch({}, false, 500) });
  assert.equal(stale.length, 4, 'a failing refresh keeps the previous prices');
});

test('summarize gives current, next, average, cheapest and priciest', () => {
  const prices = [0.1, 0.0, 0.2, 0.05].map((price, i) => ({ start: start + i * HOUR, price }));
  const s = summarize(prices, config, start + 10 * 60_000);
  assert.equal(s.current, consumerPrice(0.1, config));
  assert.equal(s.next, consumerPrice(0.0, config));
  assert.equal(s.cheapest.start, start + HOUR);
  assert.equal(s.priciest.start, start + 2 * HOUR);
  assert.equal(s.upcoming.length, 4);
  assert.equal(priceAt(prices, config, start + 9 * HOUR), null);
});
