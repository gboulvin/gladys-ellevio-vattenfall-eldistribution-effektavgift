// -----------------------------------------------------------------------------
// Dashboard widget: the month's power fee at a glance. Live tiles follow the
// device features; the computed rows (top peaks, tariff) are served from the
// core cache until the TTL or a nudge.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { effektavgift, getSummary, publishSummary } from './devices/effektavgift.js';

const logger = createLogger({ name: 'widgets' });

export const PEAKS_WIDGET = 'peaks_overview';
const ACTIONS = { REFRESH: 'refresh' };

const featureIdByName = (gladys, name) =>
  effektavgift.buildDevice(gladys).features.find((f) => f.name === name).external_id;

export const WIDGETS = {
  [PEAKS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${PEAKS_WIDGET}`);
      const summary = getSummary();
      const peaks = summary.topPeaks.map((p) => `${p.day.slice(5)}: ${p.kw.toFixed(2)} kW`);
      return {
        ttl_seconds: 300,
        components: [
          {
            type: 'value',
            label: {
              en: 'Monthly peak average',
              fr: 'Moyenne des pics du mois',
              de: 'Spitzenmittel des Monats',
              es: 'Media de picos del mes',
            },
            icon: 'trending-up',
            device_feature: featureIdByName(gladys, 'Monthly peak average'),
          },
          {
            type: 'value',
            label: {
              en: 'Estimated fee (SEK)',
              fr: 'Frais estimés (SEK)',
              de: 'Geschätzte Gebühr (SEK)',
              es: 'Tarifa estimada (SEK)',
            },
            icon: 'dollar-sign',
            device_feature: featureIdByName(gladys, 'Estimated monthly fee (SEK)'),
          },
          {
            type: 'status',
            items: [
              {
                label: {
                  en: 'Highest daily peaks',
                  fr: 'Plus hauts pics journaliers',
                  de: 'Höchste Tagesspitzen',
                  es: 'Picos diarios más altos',
                },
                icon: 'bar-chart-2',
                value: peaks.length > 0 ? peaks.join(' · ') : '-',
                color: WIDGET_COLORS.NEUTRAL,
              },
              {
                label: {
                  en: 'Tariff',
                  fr: 'Tarif',
                  de: 'Tarif',
                  es: 'Tarifa',
                },
                icon: 'tag',
                value: `${config.tariff_per_kw} SEK/kW`,
                color: WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          {
            type: 'button',
            label: { en: 'Refresh', fr: 'Rafraîchir', de: 'Aktualisieren', es: 'Actualizar' },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey }) {
      if (actionKey === ACTIONS.REFRESH) {
        await publishSummary(gladys);
        return {
          en: 'Figures refreshed.',
          fr: 'Chiffres rafraîchis.',
          de: 'Werte aktualisiert.',
          es: 'Cifras actualizadas.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
