// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`. Fields arrive resolved; the
// returned object holds the declared scalar `outputs`. Never fire a scene
// event as a consequence of an action: a scene bound to it would loop.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { getMarketPrices, priceAt, summarize } from './prices.js';
import { publishSummary } from './devices/electricity.js';

const logger = createLogger({ name: 'scenes' });
const HOUR_MS = 3_600_000;

export const SCENE_ACTIONS = {
  // The price of the hour `hours_ahead` hours from now, and whether it is the
  // cheapest of the next 24 hours.
  async get_price(gladys, { fields, config }) {
    const hoursAhead = Math.min(Math.max(Math.trunc(Number(fields.hours_ahead ?? 0)), 0), 24);
    logger.info(`Scene action get_price <- +${hoursAhead} h`);
    const prices = await getMarketPrices();
    const now = Date.now();
    const hourStart = Math.floor(now / HOUR_MS) * HOUR_MS;
    const price = priceAt(prices, config, hourStart + hoursAhead * HOUR_MS);
    const { cheapest } = summarize(prices, config, now);
    return {
      price,
      is_cheapest: price !== null && cheapest !== null && price <= cheapest.price,
    };
  },

  // Re-read the prices now and publish them to the device.
  async refresh_prices(gladys, { config }) {
    logger.info('Scene action refresh_prices');
    const summary = summarize(await getMarketPrices({ force: true }), config);
    await publishSummary(gladys, summary, config);
    return { current_price: summary.current };
  },
};
