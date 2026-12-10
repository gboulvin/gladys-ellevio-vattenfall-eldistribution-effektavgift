// -----------------------------------------------------------------------------
// Swedish "effektavgift" (power-based grid fee) arithmetic. Pure functions, no
// I/O, no clock: every function receives the date it works on, so the tests
// stay deterministic.
//
// The model, shared by Ellevio and Vattenfall Eldistribution: the grid fee of a
// month is a price per kW times the AVERAGE of the N highest hourly mean powers
// of the month, one per day (two peaks on the same day count once). Some grid
// operators weigh the night hours down (Ellevio counts 22:00-06:00 at half).
// Every parameter is configurable, because tariffs change from one year to the
// next and between operators.
// -----------------------------------------------------------------------------

// Sweden has one time zone: hours of the tariff are local hours.
export const TARIFF_TIME_ZONE = 'Europe/Stockholm';

const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TARIFF_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
});

/**
 * Calendar parts of a date in the tariff time zone.
 * @param {Date} date
 * @returns {{ month: string, day: string, hour: number, hourKey: string }}
 */
export function localParts(date) {
  const p = Object.fromEntries(formatter.formatToParts(date).map((x) => [x.type, x.value]));
  const day = `${p.year}-${p.month}-${p.day}`;
  const hour = Number(p.hour);
  return { month: `${p.year}-${p.month}`, day, hour, hourKey: `${day}T${p.hour}` };
}

/** Whether a local hour (0-23) is a night hour of the config. */
export function isNightHour(hour, config) {
  const { night_start: start, night_end: end } = config;
  if (start === end) return false;
  return start < end ? hour >= start && hour < end : hour >= start || hour < end;
}

/** Weight of a local hour: the night factor at night, 1 otherwise. */
export function hourWeight(hour, config) {
  return isNightHour(hour, config) ? config.night_factor : 1;
}

export function emptyState() {
  return { month: null, hour: null, dailyPeaks: {}, previousMonth: null };
}

function round(value, digits = 3) {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}

// Close the hour being accumulated: its mean, weighted, becomes the peak of its
// day when it beats the ones already seen.
function closeHour(state, config) {
  const { hour } = state;
  if (!hour || hour.count === 0) {
    state.hour = null;
    return;
  }
  const weighted = (hour.sum / hour.count) * hourWeight(hour.h, config);
  if (weighted > (state.dailyPeaks[hour.day] ?? 0)) {
    state.dailyPeaks[hour.day] = weighted;
  }
  state.hour = null;
}

/** Average of the `count` highest values (or of all of them when fewer). */
export function averageOfTop(values, count) {
  const top = [...values].sort((a, b) => b - a).slice(0, count);
  return top.length === 0 ? 0 : top.reduce((a, b) => a + b, 0) / top.length;
}

/**
 * Compute the summary of the month: peaks of the days, their average and the
 * fee. The hour being accumulated counts as a provisional peak.
 */
export function summarize(state, config, date) {
  const now = localParts(date);
  const peaks = { ...(state.month === now.month ? state.dailyPeaks : {}) };
  let hourAverageKw = 0;
  if (state.hour && state.hour.count > 0 && state.month === now.month) {
    hourAverageKw = state.hour.sum / state.hour.count;
    const weighted = hourAverageKw * hourWeight(state.hour.h, config);
    if (weighted > (peaks[state.hour.day] ?? 0)) peaks[state.hour.day] = weighted;
  }
  const sorted = Object.entries(peaks)
    .sort(([, a], [, b]) => b - a)
    .slice(0, config.peak_count);
  const peakAverageKw = averageOfTop(Object.values(peaks), config.peak_count);
  return {
    month: now.month,
    hourAverageKw: round(hourAverageKw),
    hourWeightedKw: round(hourAverageKw * hourWeight(now.hour, config)),
    peakAverageKw: round(peakAverageKw),
    estimatedFee: round(peakAverageKw * config.tariff_per_kw, 2),
    topPeaks: sorted.map(([day, kw]) => ({ day, kw: round(kw) })),
  };
}

/**
 * Record an instantaneous power reading (kW). Mutates and returns the state:
 * readings of the same local hour are averaged, a new hour closes the previous
 * one, a new month archives the finished one and starts from zero.
 */
export function recordPower(state, powerKw, config, date) {
  if (!Number.isFinite(powerKw) || powerKw < 0) {
    throw new RangeError('The power must be a positive number of kW.');
  }
  const now = localParts(date);
  if (state.hour && state.hour.key !== now.hourKey) closeHour(state, config);
  if (state.month !== now.month) {
    if (state.month !== null) {
      state.previousMonth = {
        month: state.month,
        peakAverageKw: round(averageOfTop(Object.values(state.dailyPeaks), config.peak_count)),
      };
    }
    state.month = now.month;
    state.dailyPeaks = {};
  }
  if (!state.hour) state.hour = { key: now.hourKey, day: now.day, h: now.hour, sum: 0, count: 0 };
  state.hour.sum += powerKw;
  state.hour.count += 1;
  return state;
}
