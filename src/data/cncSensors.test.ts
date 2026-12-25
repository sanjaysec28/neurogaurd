import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CNC_SENSOR_HOTSPOTS,
  OUT_OF_DISTRIBUTION_WARNING,
  evaluateTrainingDistribution,
  formatSensorValue,
} from './cncSensors';

test('defines all 5 required AI4I 2020 sensor hotspots in exact order', () => {
  assert.deepEqual(
    CNC_SENSOR_HOTSPOTS.map((h) => h.key),
    ['air_temperature', 'process_temperature', 'rotational_speed', 'torque', 'tool_wear']
  );
  const toolWear = CNC_SENSOR_HOTSPOTS.find((h) => h.key === 'tool_wear');
  assert.equal(toolWear?.isControllerCounter, true);
});

test('marks typical in-distribution AI4I 2020 sample as in-distribution', () => {
  const result = evaluateTrainingDistribution({
    air_temperature: 300.0,
    process_temperature: 310.0,
    rotational_speed: 1500.0,
    torque: 40.0,
    tool_wear: 100.0,
  });
  assert.equal(result.isOutOfDistribution, false);
  assert.equal(result.outliers.length, 0);
  assert.equal(result.warningMessage, null);
});

test('flags substantial deviations from AI4I 2020 training distribution with required message', () => {
  const result = evaluateTrainingDistribution({
    air_temperature: 325.0,
    process_temperature: 310.0,
    rotational_speed: 1500.0,
    torque: 95.0,
    tool_wear: 100.0,
  });
  assert.equal(result.isOutOfDistribution, true);
  assert.equal(result.warningMessage, OUT_OF_DISTRIBUTION_WARNING);
  assert.deepEqual(
    result.outliers.map((o) => o.key),
    ['air_temperature', 'torque']
  );
});

test('formats sensor values safely when prediction is absent or present', () => {
  assert.equal(formatSensorValue('torque', null), 'Not evaluated yet');
  assert.equal(
    formatSensorValue('rotational_speed', {
      air_temperature: 300,
      process_temperature: 310,
      rotational_speed: 1450,
      torque: 42.5,
      tool_wear: 80,
    }),
    '1450 rpm'
  );
});
