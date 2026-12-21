import test from 'node:test';
import assert from 'node:assert/strict';
import {
  blankDocument,
  blankLayer,
  CommandSession,
  connect,
  deserialize,
  evaluate,
  exportSVG,
  node,
  serialize,
} from '../src/core.js';
import {
  RECTANGLE_CORNER_CUBIC_K,
  RECTANGLE_CORNER_HANDLE_HIT_RADIUS,
  clampRectangleCornerRadius,
  hitRectangleCornerHandle,
  rectangleCornerDragRadius,
  rectangleCornerMaxRadius,
  resolveRectangleCorners,
  roundedRectangleGeometry,
} from '../src/rectangle-corners.js';
import { rectangleDeclaration } from '../src/rectangle-node-declaration.js';
import { resolveArtworkQuickControls } from '../src/artwork-quick-controls.js';
import { resolveArtworkMoveTarget } from '../src/artwork-move-target.js';

const near = (actual, expected, message = '', tolerance = 1e-9) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message}${message ? ': ' : ''}${actual} != ${expected}`,
  );
const nearPoint = (actual, expected, message = '', tolerance = 1e-8) => {
  near(actual[0], expected[0], `${message} x`, tolerance);
  near(actual[1], expected[1], `${message} y`, tolerance);
};

function rectangleArtwork({ cornerRadius = 0, center = [300, 260], size = [240, 160] } = {}) {
  const doc = blankDocument(),
    layer = doc.layers[0],
    rectangle = node('Rectangle'),
    fill = node('Fill'),
    stroke = node('Stroke'),
    output = layer.nodes.find((entry) => entry.type === 'Output');
  rectangle.id = 'rectangle';
  rectangle.params.center.value = [...center];
  rectangle.params.size.value = [...size];
  rectangle.params.cornerRadius = {
    type: 'Scalar',
    value: cornerRadius,
    expression: '',
    locked: false,
  };
  fill.params.color.value = { hex: '#264653', alpha: 1 };
  stroke.params.color.value = { hex: '#f4a261', alpha: 1 };
  stroke.params.width.value = 6;
  layer.nodes = [rectangle, fill, stroke, output];
  layer.output = output.id;
  connect(layer, rectangle.id, fill.id, 'path');
  connect(layer, fill.id, stroke.id, 'path');
  connect(layer, stroke.id, output.id, 'path');
  return { doc, layer, rectangle, fill, stroke, output };
}

function withoutCornerRadius(doc) {
  const copy = JSON.parse(serialize(doc));
  for (const layer of copy.layers)
    for (const entry of layer.nodes)
      if (entry.type === 'Rectangle') delete entry.params.cornerRadius;
  return copy;
}

test('Rectangle declares a default-zero Scalar cornerRadius and validates its authored range', () => {
  assert.deepEqual(
    rectangleDeclaration.parameters.map(({ id, type, default: value }) => [id, type, value]),
    [
      ['center', 'Vector2', [460, 250]],
      ['size', 'Vector2', [180, 220]],
      ['cornerRadius', 'Scalar', 0],
    ],
  );
  const fresh = node('Rectangle');
  assert.equal(
    Object.hasOwn(fresh.params, 'cornerRadius'),
    false,
    'default zero stays implicit for legacy byte compatibility',
  );
  const { doc, rectangle } = rectangleArtwork({ cornerRadius: 12 });
  assert.equal(rectangle.params.cornerRadius.value, 12);
  assert.equal(rectangle.params.cornerRadius.locked, false);
  assert.equal(rectangle.params.cornerRadius.expression, '');
  const negative = JSON.parse(serialize(doc));
  negative.layers[0].nodes.find((entry) => entry.id === 'rectangle').params.cornerRadius.value = -1;
  assert.throws(() => deserialize(JSON.stringify(negative)), /corner radius/i);
  const excessive = JSON.parse(serialize(doc));
  excessive.layers[0].nodes.find((entry) => entry.id === 'rectangle').params.cornerRadius.value =
    100001;
  assert.throws(() => deserialize(JSON.stringify(excessive)), /corner radius/i);
  const maximum = JSON.parse(serialize(doc));
  maximum.layers[0].nodes.find((entry) => entry.id === 'rectangle').params.cornerRadius.value =
    100000;
  assert.equal(
    deserialize(JSON.stringify(maximum)).layers[0].nodes[0].params.cornerRadius.value,
    100000,
  );
});

test('legacy Rectangle documents without cornerRadius keep bytes, point IDs and SVG output unchanged', () => {
  const full = rectangleArtwork({ cornerRadius: 0 }),
    legacy = withoutCornerRadius(full.doc),
    legacyText = serialize(legacy),
    loaded = deserialize(legacyText),
    zero = rectangleArtwork({ cornerRadius: 0 }),
    expected = evaluate(zero.layer).run('rectangle');
  assert.equal(serialize(loaded), legacyText, 'loading and saving preserves exact legacy bytes');
  assert.equal(Object.hasOwn(loaded.layers[0].nodes[0].params, 'cornerRadius'), false);
  const result = evaluate(loaded.layers[0]).run('rectangle');
  assert.deepEqual(result, expected);
  assert.equal(result.contours.length, 1);
  assert.equal(result.contours[0].closed, true);
  assert.deepEqual(
    result.contours[0].points.map((point) => point.id),
    ['rectangle:c0:p0', 'rectangle:c0:p1', 'rectangle:c0:p2', 'rectangle:c0:p3'],
  );
  assert.ok(
    result.contours[0].points.every((point) => point.handleA[0] === 0 && point.handleB[0] === 0),
  );
  assert.equal(exportSVG(loaded), exportSVG(zero.doc), 'zero radius SVG is byte-identical');
  assert.equal(JSON.stringify(loaded).includes('cornerRadius'), false);
  assert.equal(
    resolveArtworkMoveTarget(loaded, loaded.layers[0].id).supported,
    true,
    'legacy Rectangle artwork keeps move and duplicate-in-place eligibility',
  );
});

test('positive cornerRadius produces deterministic eight-point quarter-circle cubics and clamps to half the shorter side', () => {
  const { doc, layer, rectangle } = rectangleArtwork({ cornerRadius: 30 }),
    result = evaluate(layer).run(rectangle.id),
    contour = result.contours[0],
    k = RECTANGLE_CORNER_CUBIC_K,
    handle = k * 30;
  near(k, 0.5522847498307936, 'standard cubic constant', 1e-15);
  assert.equal(contour.closed, true);
  assert.deepEqual(
    contour.points.map((point) => point.id),
    [
      'rectangle:c0:p0',
      'rectangle:c0:p1',
      'rectangle:c0:p2',
      'rectangle:c0:p3',
      'rectangle:c0:p4',
      'rectangle:c0:p5',
      'rectangle:c0:p6',
      'rectangle:c0:p7',
    ],
  );
  const expected = [
    [
      [210, 340],
      [0, 0],
      [-handle, 0],
    ],
    [
      [180, 310],
      [0, handle],
      [0, 0],
    ],
    [
      [180, 210],
      [0, 0],
      [0, -handle],
    ],
    [
      [210, 180],
      [-handle, 0],
      [0, 0],
    ],
    [
      [390, 180],
      [0, 0],
      [handle, 0],
    ],
    [
      [420, 210],
      [0, -handle],
      [0, 0],
    ],
    [
      [420, 310],
      [0, 0],
      [0, handle],
    ],
    [
      [390, 340],
      [handle, 0],
      [0, 0],
    ],
  ];
  contour.points.forEach((point, index) => {
    nearPoint(point.position, expected[index][0], `p${index} position`);
    nearPoint(point.handleA, expected[index][1], `p${index} handleA`);
    nearPoint(point.handleB, expected[index][2], `p${index} handleB`);
  });
  const svg = exportSVG(doc);
  assert.match(svg, /d="M210,340c-16\.56854,0 -30,-13\.43146 -30,-30/);
  assert.match(svg, /c0,-16\.56854 13\.43146,-30 30,-30h180/);

  // Radius above half the shorter side clamps geometrically and stays deterministic.
  const clamped = roundedRectangleGeometry('r', [0, 0], [200, 100], 500),
    clampedPoints = clamped.contours[0].points;
  assert.deepEqual(
    clampedPoints.map((point) => point.position),
    [
      [-50, 50],
      [-100, 0],
      [-100, 0],
      [-50, -50],
      [50, -50],
      [100, 0],
      [100, 0],
      [50, 50],
    ],
  );
  near(clampedPoints[0].handleB[0], -50 * k);
  near(clampedPoints[1].handleA[1], 50 * k);
  assert.equal(rectangleCornerMaxRadius([200, 100]), 50);
  assert.equal(rectangleCornerMaxRadius([-200, 100]), 50);
  assert.equal(clampRectangleCornerRadius(500, [200, 100]), 50);
  assert.equal(roundedRectangleGeometry('r', [0, 0], [100, 100], 0), null);
  assert.equal(roundedRectangleGeometry('r', [0, 0], [100, 100], -5), null);
  assert.equal(roundedRectangleGeometry('r', [0, 0], [0, 0], 20), null);
  assert.equal(roundedRectangleGeometry('r', [0, 0], [100, 100], Number.NaN), null);
});

test('rounded JSON save and reopen keeps geometry, SVG and point identities stable', () => {
  const { doc, layer, rectangle } = rectangleArtwork({ cornerRadius: 42 }),
    saved = serialize(doc),
    reopened = deserialize(saved),
    result = evaluate(layer).run(rectangle.id);
  assert.equal(serialize(reopened), saved);
  assert.deepEqual(evaluate(reopened.layers[0]).run(rectangle.id), result);
  assert.equal(exportSVG(reopened), exportSVG(doc));
  assert.equal(result.contours[0].points.length, 8);
});

test('legacy set-parameter and drag gestures author cornerRadius with one Undo and Escape rollback', () => {
  const full = rectangleArtwork({ cornerRadius: 0 }),
    legacy = withoutCornerRadius(full.doc),
    legacyText = serialize(legacy),
    session = new CommandSession(deserialize(legacyText)),
    layer = session.snapshot().layers[0],
    state = () => session.snapshot(),
    dispatch = (type, payload = {}) => session.dispatch({ ...session.state, type, payload });
  dispatch('set-parameter', {
    layerId: layer.id,
    nodeId: 'rectangle',
    key: 'cornerRadius',
    value: 18,
  });
  assert.equal(state().layers[0].nodes[0].params.cornerRadius.value, 18);
  assert.equal(evaluate(state().layers[0]).run('rectangle').contours[0].points.length, 8);
  dispatch('undo');
  assert.equal(serialize(state()), legacyText, 'undo returns exact legacy bytes');

  const started = dispatch('begin-gesture', {
    target: { kind: 'parameter', layerId: layer.id, nodeId: 'rectangle', key: 'cornerRadius' },
  });
  const gestureId = started.gestureId;
  const updated = dispatch('update-gesture', { ...started, update: { value: 27.25 } });
  assert.equal(
    session.previewSnapshot(gestureId).document.layers[0].nodes[0].params.cornerRadius.value,
    27.25,
  );
  assert.equal(serialize(state()), legacyText, 'live gesture preview leaves history untouched');
  dispatch('cancel-gesture', { gestureId });
  assert.equal(serialize(state()), legacyText, 'Escape cancel restores legacy bytes');
  assert.equal(session.gestureState, null);

  const second = dispatch('begin-gesture', {
    target: { kind: 'parameter', layerId: layer.id, nodeId: 'rectangle', key: 'cornerRadius' },
  });
  const secondId = second.gestureId;
  const advanced = dispatch('update-gesture', { ...second, update: { value: 31.5 } });
  dispatch('commit-gesture', { ...advanced });
  const committed = state();
  assert.equal(committed.layers[0].nodes[0].params.cornerRadius.value, 31.5);
  assert.equal(evaluate(committed.layers[0]).run('rectangle').contours[0].points.length, 8);
  dispatch('undo');
  assert.equal(serialize(state()), legacyText, 'one Undo restores legacy document');
  dispatch('redo');
  assert.equal(state().layers[0].nodes[0].params.cornerRadius.value, 31.5);
});

test('Quick Properties exposes and edits Corner radius on current and legacy Rectangle artwork', () => {
  const current = rectangleArtwork({ cornerRadius: 6 }),
    quick = resolveArtworkQuickControls(current.layer);
  assert.equal(quick.supported, true);
  assert.deepEqual(
    quick.geometry.map(({ key, label }) => [key, label]),
    [
      ['size', 'Width × height'],
      ['cornerRadius', 'Corner radius'],
    ],
  );
  const legacy = withoutCornerRadius(current.doc),
    legacyQuick = resolveArtworkQuickControls(deserialize(JSON.stringify(legacy)).layers[0]);
  assert.equal(legacyQuick.supported, true);
  assert.deepEqual(
    legacyQuick.geometry.map(({ key }) => key),
    ['size', 'cornerRadius'],
  );
});

test('canvas handles resolve at the four arc midpoints and collapse safely on small rectangles', () => {
  const { layer, rectangle } = rectangleArtwork({ cornerRadius: 24 }),
    resolved = resolveRectangleCorners(layer, { selectedNodeId: rectangle.id });
  assert.equal(resolved.supported, true);
  assert.equal(resolved.source, 'node');
  assert.equal(resolved.nodeId, rectangle.id);
  assert.equal(resolved.cornerRadius, 24);
  assert.equal(resolved.effectiveRadius, 24);
  assert.equal(resolved.maxRadius, 80);
  assert.equal(resolved.editable, true);
  assert.deepEqual(
    resolved.handles.map((handle) => handle.id),
    ['top-left', 'top-right', 'bottom-right', 'bottom-left'],
  );
  const offset = 24 * (1 - 1 / Math.SQRT2);
  nearPoint(resolved.handles[0].position, [180 + offset, 180 + offset], 'top-left arc midpoint');
  nearPoint(resolved.handles[1].position, [420 - offset, 180 + offset], 'top-right arc midpoint');
  nearPoint(
    resolved.handles[2].position,
    [420 - offset, 340 - offset],
    'bottom-right arc midpoint',
  );
  nearPoint(resolved.handles[3].position, [180 + offset, 340 - offset], 'bottom-left arc midpoint');
  assert.deepEqual(resolved.handles[0].inward, [1, 1]);
  assert.deepEqual(resolved.handles[2].inward, [-1, -1]);

  const artwork = resolveRectangleCorners(layer, { artworkTarget: layer.id });
  assert.equal(artwork.supported, true);
  assert.equal(artwork.source, 'artwork');
  assert.equal(artwork.nodeId, rectangle.id);
  assert.equal(artwork.handles.length, 4);

  const clamped = rectangleArtwork({ cornerRadius: 500 });
  clamped.rectangle.params.cornerRadius.value = 500;
  const clampedResolved = resolveRectangleCorners(clamped.layer, {
    selectedNodeId: clamped.rectangle.id,
  });
  assert.equal(clampedResolved.cornerRadius, 500);
  assert.equal(clampedResolved.effectiveRadius, 80);
  assert.equal(clampedResolved.maxRadius, 80);
  nearPoint(clampedResolved.handles[0].position, [
    180 + 80 * (1 - 1 / Math.SQRT2),
    180 + 80 * (1 - 1 / Math.SQRT2),
  ]);

  assert.equal(
    resolveRectangleCorners(layer, { selectedNodeId: rectangle.id, zoom: 0.4 }).handles.length,
    4,
  );
  const compact = resolveRectangleCorners(layer, { selectedNodeId: rectangle.id, zoom: 0.2 });
  assert.deepEqual(
    compact.handles.map((handle) => handle.id),
    ['top-left'],
  );
  assert.equal(
    resolveRectangleCorners(layer, { selectedNodeId: rectangle.id, zoom: 0.1 }).handles.length,
    0,
  );
  assert.equal(
    resolveRectangleCorners(layer, { artworkTarget: layer.id, zoom: 0.1 }).handles.length,
    0,
  );

  // Hit testing picks the nearest handle inside the hit radius only.
  const handlePoint = resolved.handles[1].position,
    nearPointHit = [handlePoint[0] + 4, handlePoint[1] - 3];
  assert.equal(
    hitRectangleCornerHandle(resolved, nearPointHit, RECTANGLE_CORNER_HANDLE_HIT_RADIUS).id,
    'top-right',
  );
  assert.equal(hitRectangleCornerHandle(resolved, [handlePoint[0] + 40, handlePoint[1]], 14), null);
  assert.equal(hitRectangleCornerHandle(resolved, [Number.NaN, 0], 14), null);
});

test('drag conversion tracks the inward diagonal, rounds hundredths and clamps 0..min(w,h)/2', () => {
  const { layer, rectangle } = rectangleArtwork({ cornerRadius: 24 }),
    resolved = resolveRectangleCorners(layer, { selectedNodeId: rectangle.id }),
    start = resolved.handles[0].position,
    diagonal = 1 - 1 / Math.SQRT2;
  // Moving the knob to a radius of 36.34 tracks the arc midpoint exactly.
  const tracked = rectangleCornerDragRadius(resolved, 'top-left', start, [
    start[0] + diagonal * 12.34,
    start[1] + diagonal * 12.34,
  ]);
  assert.equal(tracked, 36.34);
  // Values round to two decimals from the effective radius.
  const rounded = rectangleCornerDragRadius(resolved, 'top-left', start, [
    start[0] + diagonal * 1.236,
    start[1] + diagonal * 1.236,
  ]);
  assert.equal(rounded, 25.24);
  // Dragging outward clamps to zero and never yields negative zero.
  const zero = rectangleCornerDragRadius(resolved, 'top-left', start, [
    start[0] - 80,
    start[1] - 80,
  ]);
  assert.equal(zero, 0);
  assert.equal(Object.is(zero, -0), false);
  // Dragging far inward clamps to the shorter-side half.
  const maximum = rectangleCornerDragRadius(resolved, 'top-left', start, [
    start[0] + 500,
    start[1] + 500,
  ]);
  assert.equal(maximum, 80);
  // Every corner maps outward/inward through its own diagonal.
  const rightStart = resolved.handles[1].position;
  assert.equal(
    rectangleCornerDragRadius(resolved, 'top-right', rightStart, [
      rightStart[0] - diagonal * 5,
      rightStart[1] + diagonal * 5,
    ]),
    29,
  );
  // A clamped authored value starts from the rendered effective radius.
  const clampedFixture = rectangleArtwork({ cornerRadius: 500 });
  clampedFixture.rectangle.params.cornerRadius.value = 500;
  const clamped = resolveRectangleCorners(clampedFixture.layer, {
      selectedNodeId: clampedFixture.rectangle.id,
    }),
    clampedStart = clamped.handles[0].position;
  assert.equal(
    rectangleCornerDragRadius(clamped, 'top-left', clampedStart, [
      clampedStart[0] - diagonal * 10,
      clampedStart[1] - diagonal * 10,
    ]),
    70,
  );
  assert.equal(rectangleCornerDragRadius(resolved, 'top-left', start, [Number.NaN, 0]), null);
  assert.equal(rectangleCornerDragRadius(resolved, 'missing', start, start), null);
});

test('locked, connected and expression-driven cornerRadius resolves read-only with explicit reasons', () => {
  const cases = [];
  {
    const f = rectangleArtwork({ cornerRadius: 20 });
    f.rectangle.params.cornerRadius.locked = true;
    cases.push(['parameter lock', f, /Corner radius is locked/]);
  }
  {
    const f = rectangleArtwork({ cornerRadius: 20 }),
      value = node('Value');
    value.params.value.value = 22;
    f.layer.nodes.push(value);
    connect(f.layer, value.id, f.rectangle.id, 'cornerRadius');
    cases.push(['source', f, /Corner radius is connected to a source/]);
  }
  {
    const f = rectangleArtwork({ cornerRadius: 0 });
    f.rectangle.params.cornerRadius.expression = '22';
    cases.push(['expression', f, /Corner radius is driven by an expression/]);
  }
  {
    const f = rectangleArtwork({ cornerRadius: 20 });
    f.rectangle.locked = true;
    cases.push(['node lock', f, /Rectangle node is locked/]);
  }
  {
    const f = rectangleArtwork({ cornerRadius: 20 });
    f.layer.locked = true;
    cases.push(['layer lock', f, /Layer is locked/]);
  }
  for (const [label, fixture, reason] of cases) {
    for (const selection of [
      { selectedNodeId: fixture.rectangle.id },
      { artworkTarget: fixture.layer.id },
    ]) {
      const resolved = resolveRectangleCorners(fixture.layer, selection);
      assert.equal(resolved.supported, true, `${label}: still displayed`);
      assert.equal(resolved.editable, false, label);
      assert.match(resolved.reason, reason, label);
      assert.ok(resolved.handles.length > 0, label);
      assert.ok(
        resolved.handles.every(
          (handle) => handle.editable === false && handle.reason === resolved.reason,
        ),
      );
      const start = resolved.handles[0].position;
      assert.equal(
        rectangleCornerDragRadius(resolved, resolved.handles[0].id, start, [
          start[0] + 20,
          start[1] + 20,
        ]),
        null,
        `${label}: drag refused`,
      );
    }
  }
  // Evaluated driven values position read-only handles at the rendered roundness.
  const driven = rectangleArtwork({ cornerRadius: 0 });
  driven.rectangle.params.cornerRadius.expression = '45';
  const resolved = resolveRectangleCorners(driven.layer, {
    selectedNodeId: driven.rectangle.id,
    readCornerRadius: () => 45,
  });
  assert.equal(resolved.editable, false);
  assert.equal(resolved.cornerRadius, 45);
  assert.equal(resolved.effectiveRadius, 45);
  nearPoint(resolved.handles[0].position, [
    180 + 45 * (1 - 1 / Math.SQRT2),
    180 + 45 * (1 - 1 / Math.SQRT2),
  ]);
});

test('downstream Transform refuses live handles explicitly while Quick Properties still edits the radius', () => {
  const fixture = rectangleArtwork({ cornerRadius: 20 }),
    transform = node('Transform');
  fixture.layer.nodes.splice(1, 0, transform);
  connect(fixture.layer, fixture.rectangle.id, transform.id, 'path');
  connect(fixture.layer, transform.id, fixture.fill.id, 'path');
  for (const selection of [
    { selectedNodeId: fixture.rectangle.id },
    { artworkTarget: fixture.layer.id },
  ]) {
    const resolved = resolveRectangleCorners(fixture.layer, selection);
    assert.equal(resolved.supported, false);
    assert.equal(resolved.code, 'transform-route');
    assert.equal(resolved.rectangle, true);
    assert.match(resolved.reason, /Transform/);
    assert.ok(resolved.center && resolved.size);
  }
  const quick = resolveArtworkQuickControls(fixture.layer);
  assert.equal(quick.supported, true);
  assert.ok(quick.geometry.some((field) => field.key === 'cornerRadius'));
  // Non-rectangle selections report no candidate so overlays stay absent.
  const ellipseLayer = blankLayer('Ellipse');
  const ellipse = node('Ellipse');
  ellipseLayer.nodes.push(ellipse);
  const resolved = resolveRectangleCorners(ellipseLayer, { selectedNodeId: ellipse.id });
  assert.equal(resolved.supported, false);
  assert.equal(resolved.code, 'not-rectangle');
  assert.equal(
    resolveRectangleCorners(ellipseLayer, { artworkTarget: ellipseLayer.id }).supported,
    false,
  );
});
