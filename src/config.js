// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// the manifest. Defaults MUST stay consistent with the manifest `default`s.
//
// The tariff defaults describe Ellevio's power fee (average of the 3 highest
// hourly peaks of distinct days, night hours counted at half). The price per kW
// changes every year: the user is expected to enter the one of their invoice.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  tariff_per_kw: 80, // SEK per kW and month
  peak_count: 3,
  night_factor: 0.5,
  night_start: 22,
  night_end: 6,
  alert_threshold_kw: 5,
};

function number(raw, key, { min, max, integer = false } = {}) {
  let value = Number(raw[key] ?? DEFAULT_CONFIG[key]);
  if (!Number.isFinite(value)) value = DEFAULT_CONFIG[key];
  if (integer) value = Math.round(value);
  if (min !== undefined) value = Math.max(min, value);
  if (max !== undefined) value = Math.min(max, value);
  return value;
}

/**
 * Merge the user config with the defaults and force the types (a form can send
 * strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    tariff_per_kw: number(raw, 'tariff_per_kw', { min: 0 }),
    peak_count: number(raw, 'peak_count', { min: 1, max: 10, integer: true }),
    night_factor: number(raw, 'night_factor', { min: 0, max: 1 }),
    night_start: number(raw, 'night_start', { min: 0, max: 23, integer: true }),
    night_end: number(raw, 'night_end', { min: 0, max: 23, integer: true }),
    alert_threshold_kw: number(raw, 'alert_threshold_kw', { min: 0 }),
  };
}
