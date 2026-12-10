// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered per
// key by index.js. Fields arrive resolved; outputs are scalars; a throw fails
// this action only. No scene event is fired from here (see effektavgift.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { getSummary, publishSummary, recordReading } from './devices/effektavgift.js';

const logger = createLogger({ name: 'scenes' });

const outputs = (s) => ({
  hour_average_kw: s.hourAverageKw,
  peak_average_kw: s.peakAverageKw,
  estimated_fee: s.estimatedFee,
});

export const SCENE_ACTIONS = {
  // Feed the tracker with the household power (e.g. every minute from a meter).
  async record_power(gladys, { fields }) {
    const power = Number(fields.power_kw);
    logger.info(`Scene action record_power <- ${power} kW`);
    const summary = await recordReading(power);
    await publishSummary(gladys);
    return outputs(summary);
  },

  // Read the month's figures into the scene.
  async get_estimate(gladys) {
    await publishSummary(gladys);
    return outputs(getSummary());
  },
};
