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

test('keeps all 5 hotspot component anchors and labels tightly bound to normalized GLB CNC geometry', () => {
  for (const spot of CNC_SENSOR_HOTSPOTS) {
    assert.equal(spot.position.length, 3);
    assert.equal(spot.labelPosition.length, 3);
    for (const coord of [...spot.position, ...spot.labelPosition]) {
      assert.equal(Number.isFinite(coord), true);
    }
    // Normalized CNC GLB bounds: x in [-1.3, 1.3], y in [0, 1.688], z in [-0.9, 0.9]
    const [ax, ay, az] = spot.position;
    const [lx, ly, lz] = spot.labelPosition;
    assert.ok(ax >= -0.75 && ax <= 0.6, `anchor x out of bounds for ${spot.key}: ${ax}`);
    assert.ok(ay >= 0.4 && ay <= 1.6, `anchor y out of bounds for ${spot.key}: ${ay}`);
    assert.ok(az >= -0.6 && az <= 0.45, `anchor z out of bounds for ${spot.key}: ${az}`);
    assert.ok(lx >= -1.0 && lx <= 0.75, `label x out of bounds for ${spot.key}: ${lx}`);
    assert.ok(ly >= 0.4 && ly <= 1.7, `label y out of bounds for ${spot.key}: ${ly}`);
    assert.ok(lz >= -0.6 && lz <= 0.55, `label z out of bounds for ${spot.key}: ${lz}`);
  }
});
