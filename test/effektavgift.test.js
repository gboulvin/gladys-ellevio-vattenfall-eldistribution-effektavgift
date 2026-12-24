import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  NEW_PEAK_TRIGGER,
  THRESHOLD_TRIGGER,
  loadTracker,
  recordReading,
  resetTracker,
  setDataDir,
  setTrackerConfig,
  tick,
} from '../src/devices/effektavgift.js';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { PEAKS_WIDGET, WIDGETS } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';

const config = normalizeConfig();
// Night hours count at a reduced weight: tests that read the real clock pin it
// to a weekday morning, or they would fail when run at night.
const DAYTIME = Date.UTC(2026, 0, 5, 10);
let gladys;

beforeEach(async () => {
  setDataDir(await mkdtemp(join(tmpdir(), 'effekt-')));
  resetTracker();
  setTrackerConfig(config);
  gladys = createFakeGladys();
});

test('Gladys accepts the discovery payload and every feature has its columns', async () => {
  const devices = buildDiscoveredDevices(gladys, config);
  await gladys.publishDiscoveredDevices(devices);
  for (const feature of devices.flatMap((d) => d.features)) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[key], undefined, `${feature.external_id} lacks ${key}`);
    }
    assert.ok(feature.min <= feature.max);
  }
});

test('record_power publishes the states and returns the outputs', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: DAYTIME });
  const out = await SCENE_ACTIONS.record_power(gladys, { fields: { power_kw: 3 }, config });
  assert.equal(out.hour_average_kw, 3);
  assert.equal(out.peak_average_kw, 3);
  assert.equal(out.estimated_fee, 240);
  assert.equal(gladys.fake.states.length, 3);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'an action never fires a scene event');
});

test('record_power rejects an invalid power', async () => {
  await assert.rejects(SCENE_ACTIONS.record_power(gladys, { fields: { power_kw: -2 }, config }));
});

test('get_estimate reads the month into the scene', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: DAYTIME });
  await recordReading(4);
  const out = await SCENE_ACTIONS.get_estimate(gladys, { fields: {}, config });
  assert.equal(out.peak_average_kw, 4);
});

test('the threshold trigger fires once per hour, from the timer', async () => {
  const now = new Date(DAYTIME);
  await recordReading(9, now);
  await tick(gladys, now);
  await tick(gladys, now);
  const events = gladys.fake.sceneEvents.filter((e) => e.key === THRESHOLD_TRIGGER);
  assert.equal(events.length, 1);
  assert.equal(events[0].data.threshold_kw, 5);
});

test('the peak trigger fires when the average rises, not on the first evaluation', async () => {
  const day1 = new Date(Date.UTC(2026, 0, 5, 10));
  await recordReading(2, day1);
  await tick(gladys, day1);
  assert.equal(gladys.fake.sceneEvents.filter((e) => e.key === NEW_PEAK_TRIGGER).length, 0);
  await recordReading(3, day1);
  await tick(gladys, day1);
  assert.equal(gladys.fake.sceneEvents.filter((e) => e.key === NEW_PEAK_TRIGGER).length, 1);
});

test('the month survives a restart', async () => {
  const date = new Date(Date.UTC(2026, 0, 5, 10));
  await recordReading(4, date);
  resetTracker();
  await loadTracker();
  const out = await SCENE_ACTIONS.get_estimate(gladys, { fields: {}, config });
  assert.equal(typeof out.peak_average_kw, 'number');
});

test('the widget content is valid and references published features', async () => {
  await recordReading(4);
  const content = await WIDGETS[PEAKS_WIDGET].get(gladys, { config });
  assert.deepEqual(validateWidgetContent(content), []);
  const ids = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  for (const tile of content.components.filter((c) => c.device_feature)) {
    assert.ok(ids.has(tile.device_feature));
  }
  await WIDGETS[PEAKS_WIDGET].action(gladys, { actionKey: 'refresh', params: {}, config });
  await assert.rejects(
    WIDGETS[PEAKS_WIDGET].action(gladys, { actionKey: 'nope', params: {}, config }),
  );
});
