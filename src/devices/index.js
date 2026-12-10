// -----------------------------------------------------------------------------
// Device registry. Each device lives in its own file and exposes:
//   - key, deviceExternalId(gladys)
//   - buildDevice(gladys, config): the discovery payload. Every feature carries
//     `name`, `min`, `max`, `read_only` and `has_feedback`
//   - startPush(gladys, config) (optional): start a timer, returns its cleanup
//   - sceneTriggers (optional): keys of the manifest `scene_triggers` it fires
// -----------------------------------------------------------------------------

import { effektavgift } from './effektavgift.js';

export const DEVICE_BLUEPRINTS = [effektavgift];

// Every scene trigger key the devices fire: each must be declared in the
// manifest `scene_triggers`, or the core answers 404 (see the tests).
export const SCENE_TRIGGER_KEYS = DEVICE_BLUEPRINTS.flatMap((bp) => bp.sceneTriggers ?? []);

export function buildDiscoveredDevices(gladys, config) {
  return DEVICE_BLUEPRINTS.map((bp) => bp.buildDevice(gladys, config));
}
