import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, isNightHour, localParts, recordPower, summarize } from '../src/tariff.js';
import { DEFAULT_CONFIG, normalizeConfig } from '../src/config.js';

const config = normalizeConfig();
// Winter dates: Stockholm is UTC+1, so 12:00Z is 13:00 local.
const at = (day, hour, minute = 0) => new Date(Date.UTC(2026, 0, day, hour, minute));

test('normalizeConfig returns the defaults and coerces form strings', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
  const c = normalizeConfig({ tariff_per_kw: '81.5', peak_count: '2', night_start: '23' });
  assert.equal(c.tariff_per_kw, 81.5);
  assert.equal(c.peak_count, 2);
  assert.equal(c.night_start, 23);
  assert.equal(normalizeConfig({ peak_count: 99 }).peak_count, 10);
});

test('localParts uses the Stockholm time zone', () => {
  assert.equal(localParts(at(5, 23, 30)).day, '2026-01-06');
  assert.equal(localParts(at(5, 23, 30)).hour, 0);
});

test('isNightHour handles a window crossing midnight', () => {
  assert.equal(isNightHour(23, config), true);
  assert.equal(isNightHour(5, config), true);
  assert.equal(isNightHour(6, config), false);
  assert.equal(isNightHour(12, config), false);
});

test('readings of one hour are averaged and the top days are averaged', () => {
  const state = emptyState();
  recordPower(state, 2, config, at(5, 10, 0));
  recordPower(state, 4, config, at(5, 10, 30)); // day 5, 11h local: mean 3
  recordPower(state, 6, config, at(6, 10, 0)); // day 6: 6
  recordPower(state, 5, config, at(7, 10, 0)); // day 7: 5
  recordPower(state, 1, config, at(8, 10, 0)); // day 8: 1 (current, provisional)
  const s = summarize(state, config, at(8, 10, 30));
  assert.equal(s.hourAverageKw, 1);
  // Top 3 of {3, 6, 5, 1} = (6 + 5 + 3) / 3
  assert.equal(s.peakAverageKw, 4.667);
  assert.equal(s.estimatedFee, Math.round((14 / 3) * 80 * 100) / 100);
});

test('two peaks the same day count once, and night hours are halved', () => {
  const state = emptyState();
  recordPower(state, 8, config, at(5, 10)); // 11h local: 8
  recordPower(state, 7, config, at(5, 12)); // same day, lower: ignored
  recordPower(state, 10, config, at(5, 22)); // 23h local, night: 10 * 0.5 = 5
  recordPower(state, 1, config, at(6, 10));
  const s = summarize(state, config, at(6, 10, 5));
  assert.deepEqual(
    s.topPeaks.map((p) => p.kw),
    [8, 1],
  );
});

test('a new month archives the previous one and starts from zero', () => {
  const state = emptyState();
  recordPower(state, 6, config, at(5, 10));
  recordPower(state, 3, config, new Date(Date.UTC(2026, 1, 2, 10)));
  assert.equal(state.previousMonth.month, '2026-01');
  assert.equal(state.previousMonth.peakAverageKw, 6);
  assert.deepEqual(state.dailyPeaks, {});
});

test('recordPower refuses a negative or non-numeric power', () => {
  assert.throws(() => recordPower(emptyState(), -1, config, at(5, 10)), RangeError);
  assert.throws(() => recordPower(emptyState(), NaN, config, at(5, 10)), RangeError);
});
