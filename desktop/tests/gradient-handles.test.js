import test from 'node:test';
import assert from 'node:assert/strict';
import { blankDocument, blankLayer, connect, guideDefaults, node } from '../src/core.js';
import {
  GRADIENT_HANDLE_ANGLE_KNOB_DISTANCE,
  GRADIENT_HANDLE_ANGLE_STEP,
  GRADIENT_HANDLE_MIN_RADIUS,
  dragGradientHandle,
  resolveGradientHandles,
} from '../src/gradient-handles.js';

const near = (actual, expected, message = '', tolerance = 1e-9) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message}${message ? ': ' : ''}${actual} != ${expected}`,
  );
const nearPoint = (actual, expected, message = '') => {
  assert.equal(actual.length, 2, message);
  near(actual[0], expected[0], `${message} x`, 1e-8);
  near(actual[1], expected[1], `${message} y`, 1e-8);
};
const handle = (resolved, kind) => resolved.handles.find((entry) => entry.kind === kind);
const rounded = (value) => {
  const result = Math.round(value * 100) / 100;
  return Object.is(result, -0) ? 0 : result;
};

function gradientLayer(type) {
  const layer = blankLayer(`${type} artwork`),
    generator = node('Rectangle', 40, 50),
    gradient = node(type, 350, 50),
    stroke = node('Stroke', 650, 50),
    output = node('Output', 940, 50);
  generator.params.center.value = [300, 260];
  generator.params.size.value = [240, 160];
  if (type === 'Linear Gradient Fill') {
    gradient.params.start.value = [180, 180];
    gradient.params.end.value = [420, 340];
  } else if (type === 'Radial Gradient Fill') {
    gradient.params.center.value = [300, 260];
    gradient.params.radius.value = 120;
  } else {
    gradient.params.center.value = [300, 260];
    gradient.params.angle.value = 30;
  }
  layer.nodes = [generator, gradient, stroke, output];
  layer.output = output.id;
  connect(layer, generator.id, gradient.id, 'path');
  connect(layer, gradient.id, stroke.id, 'path');
  connect(layer, stroke.id, output.id, 'path');
  return { layer, generator, gradient, stroke, output };
}

test('Linear Gradient handles resolve coordinates, guides and absolute drags', () => {
  const { layer, gradient } = gradientLayer('Linear Gradient Fill'),
    resolved = resolveGradientHandles(layer, { selectedNodeId: gradient.id });
  assert.equal(resolved.supported, true);
  assert.equal(resolved.source, 'node');
  assert.equal(resolved.nodeId, gradient.id);
  assert.equal(resolved.type, 'Linear Gradient Fill');
  assert.deepEqual(
    resolved.handles.map((entry) => entry.kind),
    ['start', 'end'],
  );
  nearPoint(handle(resolved, 'start').position, [180, 180], 'start handle');
  nearPoint(handle(resolved, 'end').position, [420, 340], 'end handle');
  assert.deepEqual(resolved.guides, [{ from: [180, 180], to: [420, 340] }]);
  assert.equal(handle(resolved, 'start').editable, true);
  assert.equal(handle(resolved, 'end').editable, true);

  // Dragged coordinates round to two decimals for clean Inspector / node-card values.
  const movedStart = dragGradientHandle(resolved, 'start', [150.126, 200.456]);
  assert.deepEqual(movedStart, { kind: 'start', key: 'start', value: [150.13, 200.46] });
  const movedEnd = dragGradientHandle(resolved, 'end', [499.996, 400.004]);
  assert.deepEqual(movedEnd, { kind: 'end', key: 'end', value: [500, 400] });
  assert.equal(dragGradientHandle(resolved, 'center', [350, 260]), null);
  assert.equal(dragGradientHandle(resolved, 'start', [Number.NaN, 200]), null);
  // Collapsing both endpoints is refused rather than sending a zero-length gradient.
  assert.equal(dragGradientHandle(resolved, 'start', [420, 340]), null);
  assert.equal(dragGradientHandle(resolved, 'start', [420.001, 340.002]), null);
});

test('Linear Shift-drag snaps the dragged endpoint to 15° from the opposite endpoint and Alt bypasses', () => {
  const { layer, gradient } = gradientLayer('Linear Gradient Fill'),
    resolved = resolveGradientHandles(layer, { selectedNodeId: gradient.id }),
    anchor = resolved.values.end;
  // Vector from end [420,340] to pointer [170,200]: distance preserved, angle snapped.
  const pointer = [170, 200],
    length = Math.hypot(pointer[0] - anchor[0], pointer[1] - anchor[1]),
    rawAngle = Math.atan2(pointer[1] - anchor[1], pointer[0] - anchor[0]),
    snappedAngle =
      Math.round(rawAngle / ((GRADIENT_HANDLE_ANGLE_STEP * Math.PI) / 180)) *
      ((GRADIENT_HANDLE_ANGLE_STEP * Math.PI) / 180);
  const snapped = dragGradientHandle(resolved, 'start', pointer, { shiftKey: true });
  nearPoint(
    snapped.value,
    [
      rounded(anchor[0] + Math.cos(snappedAngle) * length),
      rounded(anchor[1] + Math.sin(snappedAngle) * length),
    ],
    'snapped start',
  );
  const startAngle =
    (Math.atan2(snapped.value[1] - anchor[1], snapped.value[0] - anchor[0]) * 180) / Math.PI;
  near(
    startAngle / GRADIENT_HANDLE_ANGLE_STEP,
    Math.round(startAngle / GRADIENT_HANDLE_ANGLE_STEP),
    'snapped start angle',
    0.02,
  );
  near(
    Math.hypot(snapped.value[0] - anchor[0], snapped.value[1] - anchor[1]),
    length,
    'snap preserves radius',
    0.02,
  );

  // Dragging end snaps around the fixed start endpoint.
  const startAnchor = resolved.values.start,
    endPointer = [480.126, 190.444],
    endLength = Math.hypot(endPointer[0] - startAnchor[0], endPointer[1] - startAnchor[1]),
    endAngle = Math.atan2(endPointer[1] - startAnchor[1], endPointer[0] - startAnchor[0]),
    snappedEndAngle =
      Math.round(endAngle / ((GRADIENT_HANDLE_ANGLE_STEP * Math.PI) / 180)) *
      ((GRADIENT_HANDLE_ANGLE_STEP * Math.PI) / 180),
    snappedEnd = dragGradientHandle(resolved, 'end', endPointer, { shiftKey: true });
  nearPoint(
    snappedEnd.value,
    [
      rounded(startAnchor[0] + Math.cos(snappedEndAngle) * endLength),
      rounded(startAnchor[1] + Math.sin(snappedEndAngle) * endLength),
    ],
    'snapped end',
  );

  // Alt bypasses Shift snapping and keeps the rounded raw pointer value.
  assert.deepEqual(
    dragGradientHandle(resolved, 'end', endPointer, { shiftKey: true, altKey: true }),
    {
      kind: 'end',
      key: 'end',
      value: [480.13, 190.44],
    },
  );
});

test('Radial Gradient handles place center/radius, compute hypot radius and clamp to at least 1 px', () => {
  const { layer, gradient } = gradientLayer('Radial Gradient Fill'),
    resolved = resolveGradientHandles(layer, { selectedNodeId: gradient.id });
  assert.equal(resolved.supported, true);
  assert.deepEqual(
    resolved.handles.map((entry) => entry.kind),
    ['center', 'radius'],
  );
  nearPoint(handle(resolved, 'center').position, [300, 260], 'center handle');
  nearPoint(handle(resolved, 'radius').position, [420, 260], 'radius handle');
  assert.deepEqual(resolved.guides, [{ from: [300, 260], to: [420, 260] }]);

  assert.deepEqual(dragGradientHandle(resolved, 'center', [340.126, 300.456]), {
    kind: 'center',
    key: 'center',
    value: [340.13, 300.46],
  });
  // Radius is the absolute point-to-center distance, not a delta, rounded to 2 decimals.
  const radiusDrag = dragGradientHandle(resolved, 'radius', [300 + 55.555, 260 + 44.444]);
  assert.equal(radiusDrag.key, 'radius');
  assert.equal(radiusDrag.value, rounded(Math.hypot(55.555, 44.444)));
  assert.equal(dragGradientHandle(resolved, 'radius', [300 + 60, 260 + 80]).value, 100);

  // Pointer at/near the center clamps to the 1 px authored minimum.
  const atCenter = dragGradientHandle(resolved, 'radius', [300, 260]);
  assert.equal(atCenter.value, GRADIENT_HANDLE_MIN_RADIUS);
  const almost = dragGradientHandle(resolved, 'radius', [300.4, 260.2]);
  assert.equal(almost.value, GRADIENT_HANDLE_MIN_RADIUS);
  // Radial center stays inside the authored ±100000 px range and normalizes -0.
  assert.deepEqual(
    dragGradientHandle(resolved, 'center', [200000.126, -200000.456]).value,
    [100000, -100000],
  );
  const zeroCenter = dragGradientHandle(resolved, 'center', [-0.001, 0.001]);
  assert.deepEqual(zeroCenter.value, [0, 0]);
  assert.equal(Object.is(zeroCenter.value[0], -0), false);
});

test('Angular Gradient handles use zoom-independent knob distance, atan2 angle and Shift snapping', () => {
  const { layer, gradient } = gradientLayer('Angular Gradient Fill'),
    resolved = resolveGradientHandles(layer, { selectedNodeId: gradient.id, zoom: 2 });
  assert.equal(resolved.supported, true);
  assert.deepEqual(
    resolved.handles.map((entry) => entry.kind),
    ['center', 'angle'],
  );
  nearPoint(handle(resolved, 'center').position, [300, 260], 'center handle');
  const angular = (30 * Math.PI) / 180,
    distance = GRADIENT_HANDLE_ANGLE_KNOB_DISTANCE / 2;
  nearPoint(
    handle(resolved, 'angle').position,
    [300 + Math.cos(angular) * distance, 260 + Math.sin(angular) * distance],
    'angle knob on zoom-independent orbit',
  );
  near(
    Math.hypot(
      handle(resolved, 'angle').position[0] - 300,
      handle(resolved, 'angle').position[1] - 260,
    ),
    distance,
    'knob orbit radius',
  );
  assert.equal(resolved.guides.length, 1);
  nearPoint(resolved.guides[0].from, [300, 260]);
  nearPoint(resolved.guides[0].to, handle(resolved, 'angle').position);

  // 0° right, positive clockwise (SVG y-down): below the center is +90°.
  assert.equal(dragGradientHandle(resolved, 'angle', [300, 360]).value, 90);
  near(dragGradientHandle(resolved, 'angle', [-100, 260]).value, 180);
  near(
    dragGradientHandle(resolved, 'angle', [-100, 270]).value,
    rounded((Math.atan2(10, -400) * 180) / Math.PI),
  );
  // Shift snaps arbitrary pointer angles to 15° increments; Alt bypasses and rounds.
  const pointer = [300 + 42, 260 + 24],
    raw = (Math.atan2(24, 42) * 180) / Math.PI,
    snapped = dragGradientHandle(resolved, 'angle', pointer, { shiftKey: true });
  near(snapped.value, Math.round(raw / 15) * 15, 'snapped angle');
  near(
    dragGradientHandle(resolved, 'angle', pointer, { shiftKey: true, altKey: true }).value,
    rounded(raw),
    'Alt angle bypass',
  );
  assert.equal(
    dragGradientHandle(resolved, 'angle', pointer, { shiftKey: true, altKey: true }).value,
    29.74,
  );
  // A tiny negative angle normalizes -0 to 0.
  const zeroAngle = dragGradientHandle(resolved, 'angle', [300 + 100, 260 - 0.00001]);
  assert.equal(zeroAngle.value, 0);
  assert.equal(Object.is(zeroAngle.value, -0), false);
  // A pointer exactly on the center has no direction.
  assert.equal(dragGradientHandle(resolved, 'angle', [300, 260]), null);
  assert.deepEqual(
    dragGradientHandle(resolved, 'center', [320.126, 239.876]).value,
    [320.13, 239.88],
  );
  // Invalid zoom falls back to the default 56 px knob orbit.
  const unit = resolveGradientHandles(layer, { selectedNodeId: gradient.id, zoom: 0 });
  near(
    Math.hypot(handle(unit, 'angle').position[0] - 300, handle(unit, 'angle').position[1] - 260),
    GRADIENT_HANDLE_ANGLE_KNOB_DISTANCE,
  );
});

test('locked, connected, expression-driven and node/layer-locked parameters are read-only with reasons', () => {
  for (const kind of ['locked', 'source', 'expression']) {
    const { layer, gradient } = gradientLayer('Linear Gradient Fill');
    if (kind === 'locked') gradient.params.start.locked = true;
    if (kind === 'source') gradient.params.start.source = 'vector-driver';
    if (kind === 'expression') gradient.params.start.expression = '100; 200';
    const resolved = resolveGradientHandles(layer, { selectedNodeId: gradient.id }),
      start = handle(resolved, 'start'),
      end = handle(resolved, 'end');
    assert.equal(start.editable, false, kind);
    assert.match(
      start.reason,
      kind === 'locked' ? /locked/i : kind === 'source' ? /connected/i : /expression/i,
      `${kind}: reason`,
    );
    assert.equal(end.editable, true, `${kind}: other handles stay editable`);
    assert.equal(dragGradientHandle(resolved, 'start', [100, 100]), null, `${kind}: drag refused`);
    assert.deepEqual(dragGradientHandle(resolved, 'end', [500, 400]).value, [500, 400]);
  }

  for (const type of ['Radial Gradient Fill', 'Angular Gradient Fill']) {
    for (const kind of ['locked', 'source', 'expression']) {
      const { layer, gradient } = gradientLayer(type),
        key = type === 'Radial Gradient Fill' ? 'radius' : 'angle';
      if (kind === 'locked') gradient.params[key].locked = true;
      if (kind === 'source') gradient.params[key].source = 'scalar-driver';
      if (kind === 'expression') gradient.params[key].expression = '60';
      const resolved = resolveGradientHandles(layer, { selectedNodeId: gradient.id }),
        scalar = handle(resolved, key);
      assert.equal(scalar.editable, false, `${type} ${key} ${kind}`);
      assert.ok(scalar.reason, `${type} ${key} ${kind}: reason present`);
      assert.equal(dragGradientHandle(resolved, key, [350, 300]), null);
      assert.equal(handle(resolved, 'center').editable, true);
    }
  }

  const layerLocked = gradientLayer('Radial Gradient Fill');
  layerLocked.layer.locked = true;
  const lockedResolved = resolveGradientHandles(layerLocked.layer, {
    selectedNodeId: layerLocked.gradient.id,
  });
  assert.equal(lockedResolved.supported, true);
  assert.ok(lockedResolved.handles.every((entry) => entry.editable === false));
  assert.ok(lockedResolved.handles.every((entry) => /layer is locked/i.test(entry.reason)));
  assert.equal(dragGradientHandle(lockedResolved, 'center', [340, 300]), null);

  const nodeLocked = gradientLayer('Angular Gradient Fill');
  nodeLocked.gradient.locked = true;
  const nodeResolved = resolveGradientHandles(nodeLocked.layer, {
    selectedNodeId: nodeLocked.gradient.id,
  });
  assert.ok(nodeResolved.handles.every((entry) => entry.editable === false));
  assert.ok(nodeResolved.handles.every((entry) => /node is locked/i.test(entry.reason)));
});

test('artwork selection resolves the single simple gradient route; invalid routes stay unsupported', () => {
  for (const type of ['Linear Gradient Fill', 'Radial Gradient Fill', 'Angular Gradient Fill']) {
    const { layer, gradient } = gradientLayer(type),
      resolved = resolveGradientHandles(layer, { artworkTarget: layer.id });
    assert.equal(resolved.supported, true, type);
    assert.equal(resolved.source, 'artwork');
    assert.equal(resolved.nodeId, gradient.id);
    assert.equal(resolved.handles.length, 2);
    // Passing `true` is the boolean single-artwork form used by callers/tests.
    assert.equal(resolveGradientHandles(layer, { artworkTarget: true }).nodeId, gradient.id);
  }

  // Fill before Gradient and Stroke after it remain the accepted paint stack.
  {
    const layer = blankLayer('Fill + Gradient'),
      generator = node('Rectangle'),
      fill = node('Fill'),
      gradient = node('Linear Gradient Fill'),
      stroke = node('Stroke'),
      output = node('Output');
    gradient.params.start.value = [0, 0];
    gradient.params.end.value = [100, 100];
    layer.nodes = [generator, fill, gradient, stroke, output];
    layer.output = output.id;
    connect(layer, generator.id, fill.id, 'path');
    connect(layer, fill.id, gradient.id, 'path');
    connect(layer, gradient.id, stroke.id, 'path');
    connect(layer, stroke.id, output.id, 'path');
    assert.equal(
      resolveGradientHandles(layer, { artworkTarget: layer.id, selectedNodeId: null }).supported,
      true,
    );
  }

  // No gradient in the artwork route.
  {
    const layer = blankLayer('Solid artwork'),
      generator = node('Rectangle'),
      fill = node('Fill'),
      output = node('Output');
    layer.nodes = [generator, fill, output];
    layer.output = output.id;
    connect(layer, generator.id, fill.id, 'path');
    connect(layer, fill.id, output.id, 'path');
    const resolved = resolveGradientHandles(layer, { artworkTarget: layer.id });
    assert.equal(resolved.supported, false);
    assert.equal(resolved.code, 'no-gradient');
  }

  // Two gradients in the paint chain are refused explicitly.
  {
    const layer = blankLayer('Two gradients'),
      generator = node('Rectangle'),
      first = node('Linear Gradient Fill'),
      second = node('Radial Gradient Fill'),
      output = node('Output');
    first.params.start.value = [0, 0];
    first.params.end.value = [100, 100];
    layer.nodes = [generator, first, second, output];
    layer.output = output.id;
    connect(layer, generator.id, first.id, 'path');
    connect(layer, first.id, second.id, 'path');
    connect(layer, second.id, output.id, 'path');
    const resolved = resolveGradientHandles(layer, { artworkTarget: layer.id });
    assert.equal(resolved.supported, false);
    assert.equal(resolved.code, 'gradient-route');
  }

  // A paint-mode Transform after the gradient is outside this literal route:
  // its coordinates would be transformed further, so handles stay unsupported.
  {
    const layer = blankLayer('Paint mode transform'),
      generator = node('Rectangle'),
      gradient = node('Linear Gradient Fill'),
      transform = node('Transform'),
      output = node('Output');
    gradient.params.start.value = [0, 0];
    gradient.params.end.value = [100, 100];
    layer.nodes = [generator, gradient, transform, output];
    layer.output = output.id;
    connect(layer, generator.id, gradient.id, 'path');
    connect(layer, gradient.id, transform.id, 'path');
    connect(layer, transform.id, output.id, 'path');
    assert.equal(transform.paintMode, true);
    const resolved = resolveGradientHandles(layer, { artworkTarget: layer.id });
    assert.equal(resolved.supported, false);
    assert.equal(resolved.code, 'no-gradient');
  }

  // Bypassed gradients hide handles for both node and artwork selections.
  {
    const { layer, gradient } = gradientLayer('Linear Gradient Fill');
    gradient.bypassed = true;
    assert.equal(resolveGradientHandles(layer, { artworkTarget: layer.id }).supported, false);
    assert.equal(resolveGradientHandles(layer, { selectedNodeId: gradient.id }).supported, false);
  }

  // Non-gradient node selection and missing/graph selections stay unsupported.
  {
    const { layer, generator } = gradientLayer('Linear Gradient Fill');
    assert.equal(resolveGradientHandles(layer, { selectedNodeId: generator.id }).supported, false);
    assert.equal(resolveGradientHandles(layer, {}).supported, false);
    assert.equal(
      resolveGradientHandles(layer, { selectedNodeId: 'missing-node' }).supported,
      false,
    );
    assert.equal(resolveGradientHandles(null, {}).supported, false);
  }
});

test('artwork selection keeps locked parameters read-only per handle while other handles stay editable', () => {
  const doc = blankDocument();
  doc.layers = [];
  doc.editor = { ...guideDefaults(), snap: false };
  const { layer, gradient } = gradientLayer('Radial Gradient Fill');
  gradient.params.radius.locked = true;
  const resolved = resolveGradientHandles(layer, {
    artworkTarget: layer.id,
    zoom: 1.5,
  });
  assert.equal(resolved.supported, true);
  assert.equal(handle(resolved, 'radius').editable, false);
  assert.match(handle(resolved, 'radius').reason, /locked/i);
  assert.equal(handle(resolved, 'center').editable, true);
  assert.deepEqual(gradient.params.center.value, [300, 260]);
});
