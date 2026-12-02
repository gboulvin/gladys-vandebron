// -----------------------------------------------------------------------------
// Device: the dynamic electricity contract. Read-only price sensors refreshed
// by polling, plus the `price_below_threshold` scene trigger.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { getMarketPrices, summarize } from '../prices.js';

const DEVICE_TYPE = 'electricity';
// One contract, one device: the id never changes.
const PLATFORM_DEVICE_ID = 'dynamic-contract';

const logger = createLogger({ name: DEVICE_TYPE });

export const PRICE_BELOW_THRESHOLD_TRIGGER = 'price_below_threshold';

const FEATURE = { CURRENT: 'current_price', NEXT: 'next_price', AVERAGE: 'average_price' };

const priceFeature = (ids, key, name) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
  type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
  unit: DEVICE_FEATURE_UNITS.EURO,
  min: -5,
  max: 5,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

// Was the current price under the threshold at the previous poll? The trigger
// fires on the crossing only, not at every poll while the price stays low.
let wasBelow = null;

export function resetThresholdState() {
  wasBelow = null;
}

export function featureExternalId(gladys, key) {
  return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).feature(key);
}

/**
 * Publish the price states of a summary, and fire the trigger on a crossing.
 */
export async function publishSummary(gladys, summary, config) {
  const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
  const states = [
    [FEATURE.CURRENT, summary.current],
    [FEATURE.NEXT, summary.next],
    [FEATURE.AVERAGE, summary.average],
  ]
    .filter(([, state]) => state !== null)
    .map(([key, state]) => ({ device_feature_external_id: ids.feature(key), state }));
  if (states.length > 0) {
    await gladys.publishStates(states);
  }
  if (summary.current === null) {
    return;
  }
  const below = summary.current < config.threshold;
  if (below && wasBelow === false) {
    await gladys.publishSceneEvent(PRICE_BELOW_THRESHOLD_TRIGGER, {
      device: ids.device,
      price: summary.current,
      threshold: config.threshold,
    });
  }
  wasBelow = below;
}

export const electricity = {
  key: DEVICE_TYPE,
  sceneTriggers: [PRICE_BELOW_THRESHOLD_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'Vandebron dynamic electricity',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        priceFeature(ids, FEATURE.CURRENT, 'Current price (EUR/kWh)'),
        priceFeature(ids, FEATURE.NEXT, 'Next hour price (EUR/kWh)'),
        priceFeature(ids, FEATURE.AVERAGE, 'Average price, next 24 h (EUR/kWh)'),
      ],
    };
  },

  // Manifest action: a button in the Configuration screen.
  actions: {
    async test_prices(gladys, { config }) {
      const summary = summarize(await getMarketPrices({ force: true }), config);
      const price = summary.current?.toFixed(3) ?? '?';
      return {
        en: `Prices OK: ${price} EUR/kWh right now.`,
        fr: `Tarifs OK : ${price} EUR/kWh actuellement.`,
        de: `Preise OK: derzeit ${price} EUR/kWh.`,
        es: `Precios OK: ahora ${price} EUR/kWh.`,
      };
    },
  },

  async onPoll(gladys, config) {
    logger.info('Polling prices...');
    const summary = summarize(await getMarketPrices(), config);
    await publishSummary(gladys, summary, config);
  },
};
