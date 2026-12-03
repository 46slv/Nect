import test from 'node:test';
import assert from 'node:assert/strict';
import {
  joystickVector,
  joystickMotion,
  joystickLayout,
  JOYSTICK_SPEED,
} from '../src/graph-pan-joystick.js';
const near = (actual, expected) =>
  actual.forEach((v, i) => assert.ok(Math.abs(v - expected[i]) < 1e-8, `${actual} vs ${expected}`));
test('joystick direction, radial bounds, dead zone and continuous speed', () => {
  assert.deepEqual(joystickVector(0, 0, 18), { knob: [0, 0], velocity: [0, 0] });
  assert.deepEqual(joystickVector(NaN, 0, 18).velocity, [0, 0]);
  assert.deepEqual(joystickVector(1, 1, 0).knob, [0, 0]);
  for (const [x, y] of [
    [18, 0],
    [-18, 0],
    [0, 18],
    [0, -18],
    [900, -900],
  ]) {
    const { knob, velocity } = joystickVector(x, y, 18);
    assert.ok(Math.hypot(...knob) <= 18 + 1e-8);
    near(
      velocity,
      [x, y].map((v) => v / Math.hypot(x, y)),
    );
  }
  assert.deepEqual(joystickVector(2, 0, 18).velocity, [0, 0]);
  near(joystickVector(9, 0, 18).velocity, [(0.5 - 0.12) / 0.88, 0]);
  assert.ok(joystickVector(10, 0, 18).velocity[0] > joystickVector(9, 0, 18).velocity[0]);
});
test('elapsed-time motion is equal at 30, 60 and 144 Hz with bounded stalled frames', () => {
  for (const hz of [30, 60, 144]) {
    const total = Array.from({ length: hz }, () => joystickMotion([1, -0.5], 1000 / hz)).reduce(
      (a, b) => a.map((v, i) => v + b[i]),
      [0, 0],
    );
    near(total, [JOYSTICK_SPEED, -JOYSTICK_SPEED / 2]);
  }
  near(joystickMotion([1, 1], 1000), [30, 30]);
  near(joystickMotion([1, 1], -10), [0, 0]);
});
test('toolbar joystick has a compact target and follows the available graph', () => {
  for (const [width, height] of [
    [800, 300],
    [400, 80],
    [180, 60],
    [120, 40],
    [0, 80],
    [80, 12],
  ]) {
    const { size } = joystickLayout(width, height);
    assert.equal(size, Math.min(28, width, height));
  }
});
