// -----------------------------------------------------------------------------
// Device type: EFFEKTAVGIFT (power-based grid fee tracker).
//
// One virtual device exposes the month in progress: mean power of the current
// hour, average of the monthly peaks, estimated fee. It is fed by readings of
// the household power (scene action `record_power`) and evaluated once a
// minute: states are published and the scene triggers fired from that timer
// only, never from the received action (a scene bound to a trigger could
// otherwise loop through the integration).
//
// State lives in /data (the only writable volume) so a restart keeps the month.
// -----------------------------------------------------------------------------

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
} from '@gladysassistant/integration-sdk';
import { normalizeConfig } from '../config.js';
import { emptyState, recordPower, summarize } from '../tariff.js';

const DEVICE_TYPE = 'effektavgift';
const logger = createLogger({ name: DEVICE_TYPE });

// The grid fee is tied to the household's connection point: one per install.
const PLATFORM_DEVICE_ID = 'connection-point';

const FEATURE = { HOUR_POWER: 'hour-power', PEAK_AVERAGE: 'peak-average', FEE: 'estimated-fee' };

// Scene trigger keys, as declared in the manifest `scene_triggers` field.
export const THRESHOLD_TRIGGER = 'power_threshold_exceeded';
export const NEW_PEAK_TRIGGER = 'monthly_peak_increased';

export const TICK_MS = 60_000;

// Module state: one household, one tracker.
let state = emptyState();
let config = normalizeConfig();
let dataDir = process.env.DATA_DIR ?? '/data';
// Edge detection of the triggers: one event per hour above the threshold, one
// per rise of the monthly peak average.
let alertedHourKey = null;
let notifiedPeakKw = null;
let notifiedMonth = null;

const stateFile = () => join(dataDir, 'effektavgift.json');

/** Point the tracker to another data directory (tests). */
export function setDataDir(dir) {
  dataDir = dir;
}

/** Apply a new (normalized) config. */
export function setTrackerConfig(newConfig) {
  config = newConfig;
}

/** Forget everything in memory (tests, month reset). */
export function resetTracker() {
  state = emptyState();
  alertedHourKey = null;
  notifiedPeakKw = null;
  notifiedMonth = null;
}

export async function loadTracker() {
  try {
    state = { ...emptyState(), ...JSON.parse(await readFile(stateFile(), 'utf8')) };
  } catch (err) {
    if (err.code !== 'ENOENT') logger.warn(`Unreadable state file, starting over: ${err.message}`);
    state = emptyState();
  }
}

async function saveTracker() {
  // Write then rename: a crash never leaves a half-written file.
  await mkdir(dataDir, { recursive: true });
  const tmp = `${stateFile()}.tmp`;
  await writeFile(tmp, JSON.stringify(state));
  await rename(tmp, stateFile());
}

/** Summary of the month in progress. */
export function getSummary(date = new Date()) {
  return summarize(state, config, date);
}

/** Record a household power reading in kW and persist it. */
export async function recordReading(powerKw, date = new Date()) {
  recordPower(state, powerKw, config, date);
  await saveTracker().catch((err) => logger.error(`Cannot save the state: ${err.message}`));
  return getSummary(date);
}

function ids(gladys) {
  return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
}

/** Publish the three states of the device. */
export async function publishSummary(gladys, date = new Date()) {
  const s = getSummary(date);
  const f = ids(gladys).feature;
  await gladys.publishStates([
    { device_feature_external_id: f(FEATURE.HOUR_POWER), state: s.hourAverageKw },
    { device_feature_external_id: f(FEATURE.PEAK_AVERAGE), state: s.peakAverageKw },
    { device_feature_external_id: f(FEATURE.FEE), state: s.estimatedFee },
  ]);
  return s;
}

/**
 * One evaluation: publish the states, then fire the triggers on their edges.
 */
export async function tick(gladys, date = new Date()) {
  const s = await publishSummary(gladys, date);
  const deviceId = ids(gladys).device;
  const hourKey = `${s.month}:${date.getTime() - (date.getTime() % 3_600_000)}`;

  if (s.hourWeightedKw > config.alert_threshold_kw && alertedHourKey !== hourKey) {
    alertedHourKey = hourKey;
    await gladys.publishSceneEvent(THRESHOLD_TRIGGER, {
      device: deviceId,
      power_kw: s.hourWeightedKw,
      threshold_kw: config.alert_threshold_kw,
    });
  }

  if (notifiedMonth !== s.month) {
    notifiedMonth = s.month;
    notifiedPeakKw = s.peakAverageKw; // a new month starts silent
  } else if (s.peakAverageKw > notifiedPeakKw + 0.001) {
    notifiedPeakKw = s.peakAverageKw;
    await gladys.publishSceneEvent(NEW_PEAK_TRIGGER, {
      device: deviceId,
      peak_average_kw: s.peakAverageKw,
      estimated_fee: s.estimatedFee,
    });
  }
  return s;
}

export const effektavgift = {
  key: DEVICE_TYPE,

  // Scene triggers this device fires (checked against the manifest by the tests).
  sceneTriggers: [THRESHOLD_TRIGGER, NEW_PEAK_TRIGGER],

  deviceExternalId(gladys) {
    return ids(gladys).device;
  },

  buildDevice(gladys) {
    const { device, feature } = ids(gladys);
    const common = { min: 0, max: 100_000, read_only: true, has_feedback: false };
    return {
      name: 'Effektavgift',
      external_id: device,
      features: [
        {
          ...common,
          name: 'Hourly mean power',
          external_id: feature(FEATURE.HOUR_POWER),
          category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
          type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.POWER,
          unit: DEVICE_FEATURE_UNITS.KILOWATT,
          keep_history: true,
        },
        {
          ...common,
          name: 'Monthly peak average',
          external_id: feature(FEATURE.PEAK_AVERAGE),
          category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
          type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.POWER,
          unit: DEVICE_FEATURE_UNITS.KILOWATT,
          keep_history: true,
        },
        {
          ...common,
          name: 'Estimated monthly fee (SEK)',
          external_id: feature(FEATURE.FEE),
          category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
          type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
          keep_history: true,
        },
      ],
    };
  },

  // Evaluate once a minute; the returned function stops the timer.
  startPush(gladys) {
    const run = () => tick(gladys).catch((err) => logger.error('Evaluation failed', err));
    run();
    const interval = setInterval(run, TICK_MS);
    return () => clearInterval(interval);
  },
};
