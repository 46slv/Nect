import test from 'node:test';
import assert from 'node:assert/strict';
import { blankDocument, connect, node, point, serialize } from '../src/core.js';
import { appendArtwork } from '../src/artwork-creation.js';
import { resolveArtworkQuickControls } from '../src/artwork-quick-controls.js';

function artworkDocument(type = 'Rectangle') {
  const doc = blankDocument();
  const { layerId } = appendArtwork(doc, type, { at: [240, 170], name: `${type} artwork` });
  const layer = doc.layers.find((entry) => entry.id === layerId);
  return { doc, layer, generator: layer.nodes[0], fill: layer.nodes[1], output: layer.nodes[2] };
}

function pathArtwork(type) {
  const fixture = artworkDocument('Rectangle');
  const generator = node(type, 40, 50);
  if (type === 'Curve') {
    generator.points = [point(80, 60), point(220, 90), point(190, 230)];
    generator.params.closed.value = true;
  }
  fixture.layer.nodes[0] = generator;
  fixture.fill.params.path.source = generator.id;
  return { ...fixture, generator };
}

function addStroke(fixture, { only = false } = {}) {
  const stroke = node('Stroke', 660, 50);
  stroke.params.color.value = { hex: '#ff5500', alpha: 0.8 };
  stroke.params.width.value = 7;
  stroke.strokeCap = 'round';
  stroke.strokeJoin = 'bevel';
  stroke.strokeDash = [12, 6];
  fixture.layer.nodes.push(stroke);
  if (only) {
    // The replaced Fill stays as an unrelated disconnected node; the output
    // route is generator -> Stroke -> Output.
    connect(fixture.layer, fixture.generator.id, stroke.id, 'path');
  } else connect(fixture.layer, fixture.fill.id, stroke.id, 'path');
  connect(fixture.layer, stroke.id, fixture.output.id, 'path');
  return { ...fixture, stroke };
}

function addTransform(fixture) {
  const transform = node('Transform', 350, 50);
  transform.params.rotation.value = 22;
  transform.params.scale.value = 0.75;
  fixture.layer.nodes.push(transform);
  connect(fixture.layer, fixture.generator.id, transform.id, 'path');
  connect(fixture.layer, transform.id, fixture.fill.id, 'path');
  return { ...fixture, transform };
}

const keys = (fields) => fields.map((field) => field.key);

test('generator routes expose only their safe dimension and typography fields', () => {
  const cases = [
    ['Rectangle', ['size', 'cornerRadius'], ['width', 'height']],
    ['Ellipse', ['size'], ['width', 'height']],
    ['Circle', ['radius']],
    ['Polygon', ['radius', 'sides']],
    ['Star', ['points', 'outerRadius', 'innerRadius']],
    ['Text', ['size', 'letterSpacing', 'lineSpacing']],
  ];
  for (const [type, expected, axes] of cases) {
    const fixture = artworkDocument(type),
      quick = resolveArtworkQuickControls(fixture.layer);
    assert.equal(quick.supported, true, type);
    assert.equal(quick.layerId, fixture.layer.id);
    assert.deepEqual(quick.generator, { nodeId: fixture.generator.id, type });
    assert.deepEqual(keys(quick.geometry), expected, type);
    assert.ok(
      quick.geometry.every(
        (field) => field.nodeId === fixture.generator.id && typeof field.label === 'string',
      ),
    );
    if (axes) {
      assert.deepEqual(quick.geometry[0].axisLabels, axes, type);
      assert.match(quick.geometry[0].label, /width/i);
      assert.match(quick.geometry[0].label, /height/i);
    }
    assert.deepEqual(
      quick.fill.fields.map((field) => [field.nodeId, field.key]),
      [[fixture.fill.id, 'color']],
    );
    assert.equal(quick.stroke, null);
    assert.equal(quick.transform, null);
    assert.deepEqual(
      quick.route.map((entry) => entry.type),
      [type, 'Fill', 'Output'],
    );
  }
});

test('Curve and Multi Path have no dimensions and still expose Fill and Stroke', () => {
  for (const type of ['Curve', 'Multi Path']) {
    const fixture = pathArtwork(type);
    let quick = resolveArtworkQuickControls(fixture.layer);
    assert.equal(quick.supported, true, type);
    assert.deepEqual(quick.geometry, [], type);
    assert.equal(quick.fill.nodeId, fixture.fill.id, type);
    assert.ok(quick.stroke === null, type);

    const withStroke = addStroke(fixture, { only: true });
    quick = resolveArtworkQuickControls(withStroke.layer);
    assert.equal(quick.supported, true, `${type} stroke`);
    assert.deepEqual(quick.geometry, []);
    assert.equal(quick.fill, null);
    assert.equal(quick.stroke.nodeId, withStroke.stroke.id);
    assert.deepEqual(keys(quick.stroke.fields), ['color', 'width']);
    assert.equal(quick.stroke.style, true);
    assert.deepEqual(
      quick.route.map((entry) => entry.type),
      [type, 'Stroke', 'Output'],
    );
  }
});

test('Fill and/or Stroke chains resolve in either order without a Transform', () => {
  const fillOnly = artworkDocument('Circle');
  let quick = resolveArtworkQuickControls(fillOnly.layer);
  assert.equal(quick.supported, true);
  assert.equal(quick.fill.nodeId, fillOnly.fill.id);
  assert.equal(quick.stroke, null);

  const strokeOnly = addStroke(artworkDocument('Polygon'), { only: true });
  quick = resolveArtworkQuickControls(strokeOnly.layer);
  assert.equal(quick.supported, true);
  assert.equal(quick.fill, null);
  assert.equal(quick.stroke.nodeId, strokeOnly.stroke.id);
  assert.deepEqual(
    quick.route.map((entry) => entry.type),
    ['Polygon', 'Stroke', 'Output'],
  );

  const fillThenStroke = addStroke(artworkDocument('Rectangle'));
  quick = resolveArtworkQuickControls(fillThenStroke.layer);
  assert.equal(quick.supported, true);
  assert.equal(quick.fill.nodeId, fillThenStroke.fill.id);
  assert.equal(quick.stroke.nodeId, fillThenStroke.stroke.id);
  assert.deepEqual(
    quick.route.map((entry) => entry.type),
    ['Rectangle', 'Fill', 'Stroke', 'Output'],
  );
  assert.deepEqual(
    quick.route.map((entry) => entry.nodeId),
    [
      fillThenStroke.generator.id,
      fillThenStroke.fill.id,
      fillThenStroke.stroke.id,
      fillThenStroke.output.id,
    ],
  );
});

test('one optional Transform contributes rotation and scale to Geometry', () => {
  const fixture = addStroke(addTransform(artworkDocument('Star')));
  const quick = resolveArtworkQuickControls(fixture.layer);
  assert.equal(quick.supported, true);
  assert.equal(quick.transform.nodeId, fixture.transform.id);
  assert.deepEqual(keys(quick.transform.fields), ['rotation', 'scale']);
  assert.deepEqual(
    quick.transform.fields.map((field) => field.label),
    ['Rotation', 'Scale (%)'],
  );
  assert.ok(quick.transform.fields.every((field) => field.nodeId === fixture.transform.id));
  assert.deepEqual(
    quick.route.map((entry) => entry.type),
    ['Star', 'Transform', 'Fill', 'Stroke', 'Output'],
  );
});

test('disconnected extra nodes do not hide the resolved supported route', () => {
  const fixture = artworkDocument('Ellipse');
  fixture.layer.nodes.push(node('Null'), node('Value'));
  const quick = resolveArtworkQuickControls(fixture.layer);
  assert.equal(quick.supported, true);
  assert.deepEqual(
    quick.route.map((entry) => entry.type),
    ['Ellipse', 'Fill', 'Output'],
  );
});

test('literal single Linear, Radial and Angular gradients expose Geometry, Gradient and optional Stroke', () => {
  const expectedKeys = {
    'Linear Gradient Fill': ['startColor', 'endColor'],
    'Radial Gradient Fill': ['startColor', 'endColor', 'radius'],
    'Angular Gradient Fill': [
      'startColor',
      'color1',
      'position1',
      'color2',
      'position2',
      'endColor',
      'angle',
      'clockwise',
    ],
  };
  for (const type of ['Linear Gradient Fill', 'Radial Gradient Fill', 'Angular Gradient Fill']) {
    const fixture = artworkDocument('Rectangle'),
      gradient = node(type, 650, 50);
    fixture.layer.nodes.push(gradient);
    connect(fixture.layer, fixture.generator.id, gradient.id, 'path');
    connect(fixture.layer, gradient.id, fixture.output.id, 'path');
    const quick = resolveArtworkQuickControls(fixture.layer);
    assert.equal(quick.supported, true, `${type}: ${quick.reason}`);
    assert.equal(quick.generator.type, 'Rectangle');
    assert.deepEqual(keys(quick.geometry), ['size', 'cornerRadius']);
    assert.equal(quick.fill, null, type);
    assert.equal(quick.gradient.nodeId, gradient.id, type);
    assert.equal(quick.gradient.type, type, type);
    assert.deepEqual(keys(quick.gradient.fields), expectedKeys[type], type);
    assert.ok(
      quick.gradient.fields.every((field) => field.nodeId === gradient.id),
      type,
    );
    assert.equal(quick.stroke, null, type);
    assert.deepEqual(
      quick.route.map((entry) => entry.type),
      ['Rectangle', type, 'Output'],
      type,
    );

    // Fill before the gradient and Stroke after it remain on the safe route.
    const full = artworkDocument('Circle'),
      fullGradient = node(type, 650, 50),
      fullStroke = node('Stroke', 900, 50);
    full.layer.nodes.push(fullGradient, fullStroke);
    connect(full.layer, full.generator.id, full.fill.id, 'path');
    connect(full.layer, full.fill.id, fullGradient.id, 'path');
    connect(full.layer, fullGradient.id, fullStroke.id, 'path');
    connect(full.layer, fullStroke.id, full.output.id, 'path');
    const resolvedFull = resolveArtworkQuickControls(full.layer);
    assert.equal(resolvedFull.supported, true, `${type} full: ${resolvedFull.reason}`);
    assert.equal(resolvedFull.fill, null, `${type} gradient replaces the solid fill`);
    assert.equal(resolvedFull.gradient.nodeId, fullGradient.id, type);
    assert.equal(resolvedFull.stroke.nodeId, fullStroke.id, type);
    assert.deepEqual(
      resolvedFull.route.map((entry) => entry.type),
      ['Circle', 'Fill', type, 'Stroke', 'Output'],
      type,
    );
  }
});

test('driven, locked or expression gradient coordinates fall back to the gradient node', () => {
  for (const type of ['Linear Gradient Fill', 'Radial Gradient Fill', 'Angular Gradient Fill']) {
    const coordinate = type === 'Linear Gradient Fill' ? 'start' : 'center';
    for (const [kind, code] of [
      ['locked', 'locked-gradient'],
      ['source', 'driven-gradient'],
      ['expression', 'expression-gradient'],
    ]) {
      const fixture = artworkDocument('Rectangle'),
        gradient = node(type, 650, 50);
      fixture.layer.nodes.push(gradient);
      connect(fixture.layer, fixture.generator.id, gradient.id, 'path');
      connect(fixture.layer, gradient.id, fixture.output.id, 'path');
      if (kind === 'locked') gradient.params[coordinate].locked = true;
      if (kind === 'source') gradient.params[coordinate].source = fixture.generator.id;
      if (kind === 'expression') gradient.params[coordinate].expression = '10; 20';
      const quick = resolveArtworkQuickControls(fixture.layer);
      assert.equal(quick.supported, false, `${type} ${kind}`);
      assert.equal(quick.code, code, `${type} ${kind}`);
      assert.equal(quick.focusNodeId, gradient.id, `${type} ${kind}`);
      assert.match(quick.reason, /^[^\n]+$/, `${type} ${kind}`);
      assert.match(quick.reason, new RegExp(type), `${type} ${kind}`);
      assert.match(quick.reason, new RegExp(coordinate), `${type} ${kind}`);
      assert.match(quick.reason, /graph/i, `${type} ${kind}`);
    }
  }
});

test('repeater, mask, Boolean, Join, multi-paint and non-paint routes point at the node to inspect', () => {
  {
    const fixture = artworkDocument('Circle');
    const repeater = node('Geometry Repeater', 340, 50);
    fixture.layer.nodes.push(repeater);
    connect(fixture.layer, fixture.generator.id, repeater.id, 'path');
    connect(fixture.layer, repeater.id, fixture.fill.id, 'path');
    const quick = resolveArtworkQuickControls(fixture.layer);
    assert.equal(quick.supported, false);
    assert.equal(quick.code, 'repeater');
    assert.equal(quick.focusNodeId, repeater.id);
    assert.match(quick.reason, /Geometry Repeater/);
  }

  {
    const fixture = artworkDocument('Rectangle');
    const mask = node('Mask', 650, 50);
    fixture.layer.nodes.push(mask);
    connect(fixture.layer, fixture.generator.id, mask.id, 'path');
    connect(fixture.layer, mask.id, fixture.output.id, 'path');
    const quick = resolveArtworkQuickControls(fixture.layer);
    assert.equal(quick.supported, false);
    assert.equal(quick.code, 'mask');
    assert.equal(quick.focusNodeId, mask.id);
    assert.match(quick.reason, /Mask/);
  }

  {
    const fixture = artworkDocument('Rectangle');
    const second = node('Ellipse', 40, 350);
    const boolean = node('Boolean', 350, 150);
    fixture.layer.nodes.push(second, boolean);
    connect(fixture.layer, fixture.generator.id, boolean.id, 'a');
    connect(fixture.layer, second.id, boolean.id, 'b');
    connect(fixture.layer, boolean.id, fixture.fill.id, 'path');
    const quick = resolveArtworkQuickControls(fixture.layer);
    assert.equal(quick.supported, false);
    assert.equal(quick.code, 'boolean');
    assert.equal(quick.focusNodeId, boolean.id);
    assert.match(quick.reason, /Boolean/);
  }

  {
    const fixture = artworkDocument('Rectangle');
    const second = node('Circle', 40, 350);
    const join = node('Join Geometry', 350, 150);
    join.joinInputOrder = ['a', 'b'];
    fixture.layer.nodes.push(second, join);
    connect(fixture.layer, fixture.generator.id, join.id, 'a');
    connect(fixture.layer, second.id, join.id, 'b');
    connect(fixture.layer, join.id, fixture.fill.id, 'path');
    const quick = resolveArtworkQuickControls(fixture.layer);
    assert.equal(quick.supported, false);
    assert.equal(quick.code, 'join');
    assert.equal(quick.focusNodeId, join.id);
  }

  {
    const fixture = artworkDocument('Rectangle');
    const stroke = node('Stroke', 650, 200),
      extraFill = node('Fill', 950, 200);
    fixture.layer.nodes.push(stroke, extraFill);
    connect(fixture.layer, fixture.fill.id, stroke.id, 'path');
    connect(fixture.layer, stroke.id, extraFill.id, 'path');
    connect(fixture.layer, extraFill.id, fixture.output.id, 'path');
    const quick = resolveArtworkQuickControls(fixture.layer);
    assert.equal(quick.supported, false);
    assert.equal(quick.code, 'paint-stack');
    assert.equal(quick.focusNodeId, fixture.fill.id);
    assert.match(quick.reason, /Multiple Fill/);
  }

  {
    const fixture = artworkDocument('Rectangle');
    connect(fixture.layer, fixture.generator.id, fixture.output.id, 'path');
    const quick = resolveArtworkQuickControls(fixture.layer);
    assert.equal(quick.supported, false);
    assert.equal(quick.code, 'missing-paint');
    assert.equal(quick.focusNodeId, fixture.generator.id);
    assert.match(quick.reason, /Fill or Stroke/);
  }

  {
    const fixture = artworkDocument('Rectangle');
    fixture.output.type = 'Image Output';
    const quick = resolveArtworkQuickControls(fixture.layer);
    assert.equal(quick.supported, false);
    assert.equal(quick.code, 'image-output');
    assert.equal(quick.focusNodeId, fixture.output.id);
  }
});

test('layer, node and parameter locks and bypass keep existing field() safety boundaries', () => {
  const fixture = artworkDocument('Rectangle');

  // Parameter-level lock/expression/driver is still resolved: field() renders
  // those individual controls read-only and preserves their Base value.
  fixture.generator.params.size.locked = true;
  fixture.fill.params.color.expression = 'value';
  const driven = resolveArtworkQuickControls(fixture.layer);
  assert.equal(driven.supported, true);
  assert.deepEqual(keys(driven.geometry), ['size', 'cornerRadius']);
  assert.equal(driven.fill.nodeId, fixture.fill.id);

  // Layer-level and route-node locks prevent the whole quick edit surface.
  const lockedLayer = artworkDocument('Circle');
  lockedLayer.layer.locked = true;
  let quick = resolveArtworkQuickControls(lockedLayer.layer);
  assert.equal(quick.supported, false);
  assert.equal(quick.code, 'locked-artwork');
  assert.equal(quick.focusNodeId, undefined);
  assert.match(quick.reason, /Unlock/);

  const hiddenLayer = artworkDocument('Circle');
  hiddenLayer.layer.visible = false;
  quick = resolveArtworkQuickControls(hiddenLayer.layer);
  assert.equal(quick.supported, false);
  assert.equal(quick.code, 'hidden-artwork');

  const guideLayer = artworkDocument('Circle');
  guideLayer.layer.guide = true;
  quick = resolveArtworkQuickControls(guideLayer.layer);
  assert.equal(quick.supported, false);
  assert.equal(quick.code, 'hidden-artwork');

  const lockedGenerator = artworkDocument('Circle');
  lockedGenerator.generator.locked = true;
  quick = resolveArtworkQuickControls(lockedGenerator.layer);
  assert.equal(quick.supported, false);
  assert.equal(quick.code, 'locked-node');
  assert.equal(quick.focusNodeId, lockedGenerator.generator.id);
  assert.match(quick.reason, /Unlock the Circle node/);

  const lockedFill = artworkDocument('Circle');
  lockedFill.fill.locked = true;
  quick = resolveArtworkQuickControls(lockedFill.layer);
  assert.equal(quick.supported, false);
  assert.equal(quick.code, 'locked-node');
  assert.equal(quick.focusNodeId, lockedFill.fill.id);

  const bypassedFill = artworkDocument('Circle');
  bypassedFill.fill.bypassed = true;
  quick = resolveArtworkQuickControls(bypassedFill.layer);
  assert.equal(quick.supported, false);
  assert.equal(quick.code, 'bypassed-route');
  assert.equal(quick.focusNodeId, bypassedFill.fill.id);
  assert.match(quick.reason, /bypassed Fill/);

  const broken = artworkDocument('Circle');
  broken.generator.params.radius = undefined;
  quick = resolveArtworkQuickControls(broken.layer);
  assert.equal(quick.supported, false);
  assert.equal(quick.code, 'invalid-parameters');
  assert.equal(quick.focusNodeId, broken.generator.id);

  for (const invalid of [null, undefined, {}, { id: 'x', nodes: 'bad', output: 'o' }]) {
    quick = resolveArtworkQuickControls(invalid);
    assert.equal(quick.supported, false);
    assert.match(quick.reason, /^[^\n]+$/);
  }
});

test('resolution is pure and leaves layer state, parameters and routing untouched', () => {
  const fixture = addStroke(addTransform(artworkDocument('Text')));
  const before = serialize(fixture.doc);
  const first = resolveArtworkQuickControls(fixture.layer),
    second = resolveArtworkQuickControls(fixture.layer);
  assert.deepEqual(first, second);
  assert.equal(serialize(fixture.doc), before);
  assert.equal(fixture.layer.nodes.find((n) => n.id === fixture.transform.id).bypassed, undefined);
});
