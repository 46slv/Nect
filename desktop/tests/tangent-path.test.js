import test from 'node:test';
import assert from 'node:assert/strict';
import {
  blankDocument,
  CommandSession,
  connect,
  deserialize,
  evaluate,
  exportSVG,
  node,
  serialize,
} from '../src/core.js';
import { readTangentCircle, tangentCircleKey } from '../src/tangent-circles-protocol.js';
import { buildTangentPath } from '../src/tangent-path-geometry.js';
import { snapTangentCircleCenter, snapTangentCircleRadius } from '../src/tangent-path-snapping.js';

const circle = (id, x, y, radius, wrap = 'cw') => ({ id, center: [x, y], radius, wrap });
const sample = [
  [87, 128, 30, 'cw'],
  [267, 128, 30, 'cw'],
  [357, 327, 18, 'cw'],
  [233, 196, 15, 'ccw'],
  [202, 227, 18, 'cw'],
  [199, 268, 22, 'ccw'],
  [128, 296, 14, 'cw'],
  [185, 140, 12, 'ccw'],
  [137, 128, 30, 'cw'],
].map(([x, y, r, wrap], i) => circle('circle' + (i + 1), x, y, r, wrap));

function sessionWithPath() {
  const document = blankDocument();
  const layer = document.layers[0];
  const path = node('Tangent Path', 40, 60);
  const fill = node('Fill', 360, 60);
  layer.nodes.unshift(path, fill);
  layer.nodes.find((item) => item.id === layer.output).position = [670, 60];
  connect(layer, path.id, fill.id, 'path');
  connect(layer, fill.id, layer.output, 'path');
  return { session: new CommandSession(document), layerId: layer.id, nodeId: path.id };
}
function send(session, type, payload = {}) {
  return session.dispatch({ ...session.state, type, payload });
}
function readNode(session, nodeId) {
  return session.snapshot().layers[0].nodes.find((item) => item.id === nodeId);
}

test('Tangent Path produces closed, correctly directed cubic contours', () => {
  for (const wrap of ['cw', 'ccw']) {
    const { path } = buildTangentPath([circle('a', 2, 3, 10, wrap)], 'node');
    assert.equal(path.contours.length, 1);
    const contour = path.contours[0];
    assert.equal(contour.closed, true);
    assert.equal(contour.points.length, 4);
    assert.equal(new Set(contour.points.map((point) => point.id)).size, 4);
    for (const point of contour.points) {
      assert.ok(Math.abs(Math.hypot(point.position[0] - 2, point.position[1] - 3) - 10) < 1e-10);
      const cross =
        (point.position[0] - 2) * point.handleB[1] - (point.position[1] - 3) * point.handleB[0];
      assert.equal(Math.sign(cross), wrap === 'cw' ? 1 : -1);
    }
  }
  const source = structuredClone(sample);
  const mixed = buildTangentPath(sample, 'tangent');
  assert.equal(mixed.path.contours.length, 1);
  assert.equal(mixed.path.contours[0].closed, true);
  assert.ok(mixed.path.contours[0].points.length > 9);
  assert.deepEqual(sample, source);
  for (const join of mixed.guides.joins) {
    for (const [name, id] of [
      ['from', join.fromId],
      ['to', join.toId],
    ]) {
      const row = sample.find((item) => item.id === id);
      const radial = join[name].map((value, axis) => value - row.center[axis]);
      assert.ok(Math.abs(Math.hypot(...radial) - row.radius) < 1e-9);
      assert.ok(Math.abs(radial[0] * join.direction[0] + radial[1] * join.direction[1]) < 1e-9);
    }
  }
});

test('coincident rows are kept in authored data and tangency at zero length is valid', () => {
  const a = circle('a', 0, 0, 20);
  const b = circle('b', 25, 0, 5);
  const equivalent = circle('seam', 0, 0, 20);
  assert.deepEqual(
    buildTangentPath([a, b, equivalent], 'node').path.contours[0].points.map((p) => p.position),
    buildTangentPath([a, b], 'node').path.contours[0].points.map((p) => p.position),
  );
  const touching = circle('touch', 15, 0, 5);
  const third = circle('third', 40, 40, 8);
  const result = buildTangentPath([a, touching, third], 'node');
  assert.ok(result.path.contours[0].closed);
  assert.deepEqual(result.guides.joins[0].from, result.guides.joins[0].to);
  assert.throws(() => buildTangentPath([a, circle('inside', 4, 0, 5)], 'node'), {
    code: 'TANGENT_PATH_NO_TANGENT',
  });
  assert.throws(() => buildTangentPath([a, touching], 'node'), {
    code: 'TANGENT_PATH_DEGENERATE',
  });
  assert.throws(() => buildTangentPath([a, circle('opposite', 25, 0, 5, 'ccw')], 'node'), {
    code: 'TANGENT_PATH_DEGENERATE',
  });
  assert.throws(() => buildTangentPath([circle('bad', 0, 0, 0)], 'node'), /radius/i);
});

test('internal snaps support full center, independent axes, equal radius and exterior contact', () => {
  const moved = circle('moving', 14, 14, 5);
  const a = circle('a', 10, 10, 3);
  const b = circle('b', 20, 22, 3);
  assert.deepEqual(snapTangentCircleCenter([11, 11], moved, [a, b], 2).center, a.center);
  assert.deepEqual(snapTangentCircleCenter([11, 21], moved, [a, b], 2).center, [10, 22]);
  assert.equal(snapTangentCircleRadius(2.9, moved, [a, b], 1).radius, 3);
  const exterior = snapTangentCircleCenter([15.5, 15.5], moved, [a], 1);
  assert.ok(Math.abs(Math.hypot(exterior.center[0] - 10, exterior.center[1] - 10) - 8) < 1e-9);
});

test('node creation installs the standard Tangent Path circle', () => {
  const doc = blankDocument();
  const session = new CommandSession(doc);
  const result = send(session, 'create-node', {
    layerId: doc.layers[0].id,
    nodeType: 'Tangent Path',
  });
  const created = readNode(session, result.nodeId);
  assert.equal(created.tangentCircleIds.length, 1);
  const row = readTangentCircle(created.tangentCircleIds[0], (key) => created.params[key].value);
  assert.deepEqual(row.center, [350, 250]);
  assert.equal(row.radius, 120);
  assert.equal(row.wrap, 'cw');
});

test('Tangent Path commands keep authored IDs and expressions through history and save/reopen', () => {
  const { session, layerId, nodeId } = sessionWithPath();
  const target = { layerId, nodeId };
  const get = () => readNode(session, nodeId);
  const original = get().tangentCircleIds[0];
  const key = tangentCircleKey(original, 'radius');
  assert.deepEqual(
    readTangentCircle(original, (key) => get().params[key].value).center,
    [350, 250],
  );
  send(session, 'set-parameter-expression', { ...target, key, expression: 'value + 5' });
  const add = send(session, 'add-tangent-circle', target).circleId;
  assert.notEqual(add, original);
  assert.equal(get().params[tangentCircleKey(add, 'radius')].value, 125);
  assert.deepEqual(get().params[tangentCircleKey(add, 'center')].value, [725, 250]);
  const duplicate = send(session, 'duplicate-tangent-circle', {
    ...target,
    circleId: original,
  }).circleId;
  assert.deepEqual(get().tangentCircleIds, [original, duplicate, add]);
  assert.equal(get().params[tangentCircleKey(duplicate, 'radius')].expression, 'value + 5');
  send(session, 'reorder-tangent-circles', { ...target, circleIds: [add, original, duplicate] });
  assert.deepEqual(get().tangentCircleIds, [add, original, duplicate]);
  send(session, 'undo');
  assert.deepEqual(get().tangentCircleIds, [original, duplicate, add]);
  send(session, 'redo');
  assert.deepEqual(get().tangentCircleIds, [add, original, duplicate]);
  assert.throws(() =>
    send(session, 'reorder-tangent-circles', { ...target, circleIds: [original, add, add] }),
  );
  assert.throws(
    () =>
      send(session, 'set-parameter', { ...target, key: tangentCircleKey(add, 'radius'), value: 0 }),
    /positive/i,
  );
  send(session, 'delete-tangent-circle', { ...target, circleId: duplicate });
  assert.equal(get().params[tangentCircleKey(duplicate, 'radius')], undefined);
  const serialized = serialize(session.snapshot());
  const reopened = deserialize(serialized);
  assert.deepEqual(reopened, session.snapshot());
  assert.match(exportSVG(reopened), /<path\b/);
  assert.equal(evaluate(reopened.layers[0], {}, {}, reopened).parameterValue(nodeId, key), 125);
});

test('an invalid arrangement stays editable and a circle gesture can cancel without a commit', () => {
  const { session, layerId, nodeId } = sessionWithPath();
  const target = { layerId, nodeId };
  const add = send(session, 'add-tangent-circle', target).circleId;
  const center = tangentCircleKey(add, 'center');
  const radius = tangentCircleKey(add, 'radius');
  send(session, 'set-parameter', { ...target, key: radius, value: 35 });
  send(session, 'set-parameter', { ...target, key: center, value: [350, 250] });
  const snapshot = session.snapshot();
  const evaluation = evaluate(snapshot.layers[0], {}, {}, snapshot);
  assert.equal(evaluation.errorCode, 'TANGENT_PATH_NO_TANGENT');
  assert.match(evaluation.error, /tangent/i);
  assert.doesNotThrow(() => deserialize(serialize(snapshot)));
  const draft = send(session, 'begin-gesture', {
    target: { ...target, kind: 'parameter', key: center },
  });
  const updated = send(session, 'update-gesture', { ...draft, update: { value: [650, 250] } });
  assert.deepEqual(session.snapshot(), snapshot);
  const preview = session.previewSnapshot(updated.gestureId).document;
  assert.equal(evaluate(preview.layers[0], {}, {}, preview).error, null);
  send(session, 'cancel-gesture', { gestureId: updated.gestureId });
  assert.deepEqual(session.snapshot(), snapshot);
  assert.throws(() =>
    send(session, 'reorder-tangent-circles', { ...target, circleIds: ['foreign'] }),
  );
});

test('blurred Mask allows a diagnosed Tangent Path intermediate and its repair', () => {
  const { session: source, layerId, nodeId } = sessionWithPath();
  const document = source.snapshot();
  document.schemaVersion = 35;
  const layer = document.layers[0];
  const mask = node('Mask');
  const rectangle = node('Rectangle');
  rectangle.params.size.value = [3000, 3000];
  const fill = layer.nodes.find((item) => item.type === 'Fill');
  layer.nodes.push(rectangle, mask);
  connect(layer, rectangle.id, fill.id, 'path');
  connect(layer, fill.id, mask.id, 'path');
  connect(layer, nodeId, mask.id, 'mask');
  connect(layer, mask.id, layer.output, 'path');
  const session = new CommandSession(document);
  send(session, 'set-parameter', { layerId, nodeId: mask.id, key: 'feather', value: 6 });
  const target = { layerId, nodeId };
  const add = send(session, 'add-tangent-circle', target).circleId;
  const center = tangentCircleKey(add, 'center');
  send(session, 'set-parameter', { ...target, key: tangentCircleKey(add, 'radius'), value: 35 });
  send(session, 'set-parameter', { ...target, key: center, value: [350, 250] });
  const invalid = session.snapshot();
  assert.equal(evaluate(invalid.layers[0], {}, {}, invalid).errorCode, 'TANGENT_PATH_NO_TANGENT');
  assert.doesNotThrow(() => deserialize(serialize(invalid)));
  assert.throws(
    () => send(session, 'set-parameter', { layerId, nodeId: mask.id, key: 'feather', value: 256 }),
    /Filtered mask region/,
  );
  assert.deepEqual(session.snapshot(), invalid);
  send(session, 'set-parameter', { ...target, key: center, value: [650, 250] });
  const valid = session.snapshot();
  assert.equal(evaluate(valid.layers[0], {}, {}, valid).error, null);
});
