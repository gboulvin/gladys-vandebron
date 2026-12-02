// -----------------------------------------------------------------------------
// Dynamic electricity prices.
//
// A Vandebron dynamic contract charges the hourly day-ahead market price plus
// the supplier markup, the energy tax and the VAT. Vandebron publishes no open
// API, so the market price comes from the public EnergyZero API (no account, no
// key) and the consumer price is computed from the user's own contract values.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'prices' });

const API_URL = 'https://api.energyzero.nl/v1/energyprices';
const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
// A fetch younger than this is reused (poll, widget and actions share it).
const CACHE_MS = 5 * 60_000;

const round = (value) => Math.round(value * 100000) / 100000;

/**
 * Price the user pays for one kWh, from the market price (EUR/kWh excl. VAT).
 */
export function consumerPrice(market, config) {
  return round((market + config.markup + config.energy_tax) * (1 + config.vat / 100));
}

/**
 * Fetch the hourly market prices around `now` (yesterday to tomorrow).
 * @returns {Promise<{ start: number, price: number }[]>} sorted, `start` in ms
 */
export async function fetchMarketPrices(now = Date.now(), fetchFn = globalThis.fetch) {
  const params = new URLSearchParams({
    fromDate: new Date(now - DAY_MS).toISOString(),
    tillDate: new Date(now + 2 * DAY_MS).toISOString(),
    interval: '4', // hourly
    usageType: '1', // electricity
    inclBtw: 'false',
  });
  logger.debug('EnergyZero request ->', `${API_URL}?${params}`);
  const response = await fetchFn(`${API_URL}?${params}`, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) {
    throw new Error(`EnergyZero HTTP ${response.status}`);
  }
  const body = await response.json();
  const prices = (body.Prices ?? [])
    .map((entry) => ({ start: Date.parse(entry.readingDate), price: Number(entry.price) }))
    .filter((entry) => Number.isFinite(entry.start) && Number.isFinite(entry.price))
    .sort((a, b) => a.start - b.start);
  if (prices.length === 0) {
    throw new Error('EnergyZero returned no price');
  }
  return prices;
}

let cache = { fetchedAt: 0, prices: [] };

/**
 * Market prices, from the cache when fresh. Resolves the stale cache if the
 * API fails and a cache exists, so a hiccup does not blank the dashboard.
 */
export async function getMarketPrices({ now = Date.now(), fetchFn, force = false } = {}) {
  if (!force && cache.prices.length > 0 && now - cache.fetchedAt < CACHE_MS) {
    return cache.prices;
  }
  try {
    cache = { fetchedAt: now, prices: await fetchMarketPrices(now, fetchFn) };
  } catch (err) {
    if (cache.prices.length === 0) {
      throw err;
    }
    logger.warn('Price refresh failed, using the previous prices', err);
  }
  return cache.prices;
}

export function resetPriceCache() {
  cache = { fetchedAt: 0, prices: [] };
}

/**
 * Consumer price of the hour containing `at` (ms), or null when unknown.
 */
export function priceAt(prices, config, at) {
  const slot = prices.find((entry) => at >= entry.start && at < entry.start + HOUR_MS);
  return slot ? consumerPrice(slot.price, config) : null;
}

/**
 * Summary used by the device, the scene action and the widget.
 * `today` is the next 24 hours window starting at the current hour, which is
 * what matters for planning consumption.
 */
export function summarize(prices, config, now = Date.now()) {
  const hourStart = Math.floor(now / HOUR_MS) * HOUR_MS;
  const upcoming = prices
    .filter((entry) => entry.start >= hourStart)
    .slice(0, 24)
    .map((entry) => ({ start: entry.start, price: consumerPrice(entry.price, config) }));
  const sum = upcoming.reduce((total, entry) => total + entry.price, 0);
  const cheapest = upcoming.reduce((best, e) => (!best || e.price < best.price ? e : best), null);
  const priciest = upcoming.reduce((best, e) => (!best || e.price > best.price ? e : best), null);
  return {
    current: priceAt(prices, config, now),
    next: priceAt(prices, config, hourStart + HOUR_MS),
    average: upcoming.length > 0 ? round(sum / upcoming.length) : null,
    cheapest,
    priciest,
    upcoming,
  };
}
