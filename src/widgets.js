// -----------------------------------------------------------------------------
// Dashboard widgets, declared in the manifest `widgets` and registered by
// index.js. Contents are declarative (no HTML): see the SDK README.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { getMarketPrices, summarize } from './prices.js';
import { featureExternalId, publishSummary } from './devices/electricity.js';

const logger = createLogger({ name: 'widgets' });

export const PRICES_WIDGET = 'prices';
const ACTIONS = { REFRESH: 'refresh' };

const hourLabel = (entry) =>
  entry
    ? `${new Date(entry.start).toISOString().slice(11, 16)} UTC (${entry.price.toFixed(3)} €/kWh)`
    : '-';

export const WIDGETS = {
  [PRICES_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${PRICES_WIDGET}`);
      const components = [
        {
          type: 'value',
          label: {
            en: 'Current price',
            fr: 'Prix actuel',
            de: 'Aktueller Preis',
            es: 'Precio actual',
          },
          icon: 'zap',
          device_feature: featureExternalId(gladys, 'current_price'),
        },
        {
          type: 'value',
          label: {
            en: 'Next hour',
            fr: 'Heure suivante',
            de: 'Nächste Stunde',
            es: 'Próxima hora',
          },
          icon: 'clock',
          device_feature: featureExternalId(gladys, 'next_price'),
        },
      ];
      try {
        const summary = summarize(await getMarketPrices(), config);
        if (summary.upcoming.length > 0) {
          components.push({
            type: 'chart',
            title: {
              en: 'Next 24 hours',
              fr: '24 prochaines heures',
              de: 'Nächste 24 Stunden',
              es: 'Próximas 24 horas',
            },
            unit: '€/kWh',
            now_marker: true,
            series: [
              {
                points: summary.upcoming.map((e) => ({
                  t: new Date(e.start).toISOString(),
                  v: e.price,
                })),
              },
            ],
          });
          components.push({
            type: 'status',
            items: [
              {
                label: {
                  en: 'Cheapest hour',
                  fr: 'Heure la moins chère',
                  de: 'Günstigste Stunde',
                  es: 'Hora más barata',
                },
                icon: 'trending-down',
                value: hourLabel(summary.cheapest),
                color: WIDGET_COLORS.SUCCESS,
              },
              {
                label: {
                  en: 'Priciest hour',
                  fr: 'Heure la plus chère',
                  de: 'Teuerste Stunde',
                  es: 'Hora más cara',
                },
                icon: 'trending-up',
                value: hourLabel(summary.priciest),
                color: WIDGET_COLORS.WARNING,
              },
            ],
          });
        }
      } catch (err) {
        logger.warn('Widget prices unavailable', err);
        components.push({
          type: 'text',
          text: {
            en: 'Prices are unavailable right now.',
            fr: 'Les tarifs sont indisponibles pour le moment.',
            de: 'Die Preise sind derzeit nicht verfügbar.',
            es: 'Los precios no están disponibles ahora.',
          },
        });
      }
      components.push({
        type: 'button',
        label: {
          en: 'Refresh prices',
          fr: 'Rafraîchir les tarifs',
          de: 'Preise aktualisieren',
          es: 'Actualizar precios',
        },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH },
      });
      // Prices change on the hour: a short TTL keeps the chart current.
      return { ttl_seconds: 600, components };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${PRICES_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const summary = summarize(await getMarketPrices({ force: true }), config);
        await publishSummary(gladys, summary, config);
        return {
          en: 'Prices refreshed.',
          fr: 'Tarifs rafraîchis.',
          de: 'Preise aktualisiert.',
          es: 'Precios actualizados.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
