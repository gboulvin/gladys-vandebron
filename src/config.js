// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the received
// object, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  // Supplier markup on the market price, in EUR/kWh excluding VAT.
  markup: 0.02,
  // Dutch energy tax on electricity, in EUR/kWh excluding VAT (changes every
  // January: the user can adjust it).
  energy_tax: 0.0916,
  // VAT, in percent.
  vat: 21,
  // A price under this threshold (EUR/kWh, all taxes included) fires the
  // `price_below_threshold` scene trigger.
  threshold: 0.15,
  // Seconds between two reads of the prices. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createPoller).
  poll_frequency: 900,
};

const toNumber = (value, fallback) => {
  const number = Number(value ?? fallback);
  return Number.isFinite(number) ? number : fallback;
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    // Force the types: config may arrive as strings from a form.
    markup: toNumber(raw.markup, DEFAULT_CONFIG.markup),
    energy_tax: toNumber(raw.energy_tax, DEFAULT_CONFIG.energy_tax),
    vat: toNumber(raw.vat, DEFAULT_CONFIG.vat),
    threshold: toNumber(raw.threshold, DEFAULT_CONFIG.threshold),
    poll_frequency: toNumber(raw.poll_frequency, DEFAULT_CONFIG.poll_frequency),
  };
}
