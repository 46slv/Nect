import test from 'node:test';
import assert from 'node:assert/strict';
import { blankDocument, connect, evaluate, node } from '../src/core.js';
import { appendArtwork } from '../src/artwork-creation.js';
import {
  formatEyedropperPick,
  resolveEyedropperTarget,
  sampleArtworkPaint,
} from '../src/eyedropper.js';

function artworkDocument(type = 'Rectangle', { fill = '#e06a4b', alpha = 1 } = {}) {
  const doc = blankDocument();
  const { layerId } = appendArtwork(doc, type, { at: [240, 170], name: `${type} artwork` });
  const layer = doc.layers.find((entry) => entry.id === layerId);
  const generator = layer.nodes[0],
    fillNode = layer.nodes[1],
    output = layer.nodes[2];
  fillNode.params.color.value = { hex: fill, alpha };
  return { doc, layer, generator, fill: fillNode, output };
}

function addStroke(fixture, { only = false, color = '#1e2d3b', alpha = 0.75 } = {}) {
  const stroke = node('Stroke', 660, 50);
  stroke.params.color.value = { hex: color, alpha };
  stroke.params.width.value = 8;
  fixture.layer.nodes.push(stroke);
  if (only) connect(fixture.layer, fixture.generator.id, stroke.id, 'path');
  else connect(fixture.layer, fixture.fill.id, stroke.id, 'path');
  connect(fixture.layer, stroke.id, fixture.output.id, 'path');
  return { ...fixture, stroke };
}

const evaluatedPath = (fixture) => evaluate(fixture.layer).path;

test('sampleArtworkPaint extracts solid fill and stroke colors, including alpha', () => {
  const fixture = addStroke(artworkDocument('Rectangle', { fill: '#E06A4B', alpha: 0.8 }));
  const path = evaluatedPath(fixture);
  const fill = sampleArtworkPaint(path, { mode: 'fill' });
  assert.equal(fill.ok, true);
  assert.equal(fill.mode, 'fill');
  assert.equal(fill.hex, '#E06A4B');
  assert.equal(fill.alpha, 0.8);
  assert.deepEqual(fill.color, { hex: '#E06A4B', alpha: 0.8 });

  const stroke = sampleArtworkPaint(path, { mode: 'stroke' });
  assert.equal(stroke.ok, true);
  assert.equal(stroke.mode, 'stroke');
  assert.equal(stroke.hex, '#1e2d3b');
  assert.equal(stroke.alpha, 0.75);
  assert.deepEqual(stroke.color, { hex: '#1e2d3b', alpha: 0.75 });

  const direct = sampleArtworkPaint(
    { fill: { hex: '#264653', alpha: 1 }, stroke: { hex: '#f4a261', alpha: 0.25, width: 4 } },
    { mode: 'stroke' },
  );
  assert.equal(direct.ok, true);
  assert.equal(direct.hex, '#f4a261');
  assert.equal(direct.alpha, 0.25);
});

test('formatEyedropperPick keeps opaque picks simple and shows opacity for alpha below 1', () => {
  assert.equal(formatEyedropperPick('fill', { hex: '#e06a4b', alpha: 1 }), 'Picked fill #e06a4b');
  assert.equal(
    formatEyedropperPick('stroke', { hex: '#1e2d3b', alpha: 1 }),
    'Picked stroke #1e2d3b',
  );
  assert.equal(
    formatEyedropperPick('fill', { hex: '#e06a4b', alpha: 0.6 }),
    'Picked fill #e06a4b · 60%',
  );
  assert.equal(
    formatEyedropperPick('stroke', { hex: '#1e2d3b', alpha: 0.25 }),
    'Picked stroke #1e2d3b · 25%',
  );
  assert.equal(
    formatEyedropperPick('fill', { hex: '#e06a4b', alpha: 0 }),
    'Picked fill #e06a4b · 0%',
  );
});

test('gradient, image, composite group, missing paint and invalid input are rejected explicitly', () => {
  for (const kind of ['linear-gradient', 'radial-gradient', 'angular-gradient']) {
    const result = sampleArtworkPaint({ fill: { kind }, stroke: undefined }, { mode: 'fill' });
    assert.equal(result.ok, false, kind);
    assert.equal(result.code, 'gradient-fill', kind);
    assert.match(result.reason, /Gradient/, kind);
    assert.doesNotMatch(result.reason, /\n/, kind);
  }
  const gradientDoc = artworkDocument('Rectangle');
  const gradient = node('Linear Gradient Fill', 650, 50);
  gradientDoc.layer.nodes.push(gradient);
  connect(gradientDoc.layer, gradientDoc.generator.id, gradient.id, 'path');
  connect(gradientDoc.layer, gradient.id, gradientDoc.output.id, 'path');
  const realGradient = sampleArtworkPaint(evaluatedPath(gradientDoc), { mode: 'fill' });
  assert.equal(realGradient.ok, false);
  assert.equal(realGradient.code, 'gradient-fill');
  assert.match(realGradient.reason, /Gradient/);

  {
    const result = sampleArtworkPaint({}, { mode: 'fill' });
    assert.equal(result.ok, false);
    assert.equal(result.code, 'no-fill');
    assert.match(result.reason, /no fill/);
  }
  {
    const result = sampleArtworkPaint({ fill: { hex: '#112233', alpha: 1 } }, { mode: 'stroke' });
    assert.equal(result.ok, false);
    assert.equal(result.code, 'no-stroke');
    assert.match(result.reason, /no stroke/);
  }
  for (const value of [
    { kind: 'image', asset: 'a' },
    { kind: 'painted-group', children: [] },
    { children: [] },
    null,
    undefined,
    'shape',
  ]) {
    const result = sampleArtworkPaint(value, { mode: 'fill' });
    assert.equal(result.ok, false);
    assert.match(result.reason, /^[^\n]+$/);
  }
  assert.equal(sampleArtworkPaint({}, { mode: 'both' }).code, 'invalid-mode');
  assert.equal(
    sampleArtworkPaint({ fill: { hex: 'red', alpha: 1 } }, { mode: 'fill' }).code,
    'invalid-fill',
  );
  assert.equal(
    sampleArtworkPaint({ stroke: { hex: '#112233', alpha: 2 } }, { mode: 'stroke' }).code,
    'invalid-stroke',
  );
  const unsupportedStroke = sampleArtworkPaint(
    { stroke: { kind: 'linear-gradient' } },
    { mode: 'stroke' },
  );
  assert.equal(unsupportedStroke.ok, false);
  assert.equal(unsupportedStroke.code, 'unsupported-stroke');
});

test('sampleArtworkPaint is pure and real evaluated paths expose exact paint', () => {
  const fixture = addStroke(artworkDocument('Ellipse', { fill: '#2a9d8f', alpha: 0.5 }), {
    color: '#e9c46a',
    alpha: 1,
  });
  const path = evaluatedPath(fixture);
  const before = JSON.stringify(path);
  assert.deepEqual(
    sampleArtworkPaint(path, { mode: 'fill' }),
    sampleArtworkPaint(path, { mode: 'fill' }),
  );
  assert.equal(JSON.stringify(path), before);
  assert.deepEqual(sampleArtworkPaint(path, { mode: 'fill' }).color, {
    hex: '#2a9d8f',
    alpha: 0.5,
  });
  assert.deepEqual(sampleArtworkPaint(path, { mode: 'stroke' }).color, {
    hex: '#e9c46a',
    alpha: 1,
  });
});

test('resolveEyedropperTarget resolves the Fill and Stroke color nodes on the Quick Properties route', () => {
  const fixture = addStroke(artworkDocument('Rectangle', { fill: '#264653' }));
  const fill = resolveEyedropperTarget(fixture.layer, { mode: 'fill' });
  assert.equal(fill.ok, true);
  assert.equal(fill.mode, 'fill');
  assert.equal(fill.layerId, fixture.layer.id);
  assert.equal(fill.nodeId, fixture.fill.id);
  assert.equal(fill.nodeType, 'Fill');
  assert.equal(fill.key, 'color');
  assert.deepEqual(fill.color, { hex: '#264653', alpha: 1 });

  const stroke = resolveEyedropperTarget(fixture.layer, { mode: 'stroke' });
  assert.equal(stroke.ok, true);
  assert.equal(stroke.mode, 'stroke');
  assert.equal(stroke.layerId, fixture.layer.id);
  assert.equal(stroke.nodeId, fixture.stroke.id);
  assert.equal(stroke.nodeType, 'Stroke');
  assert.equal(stroke.key, 'color');
  assert.deepEqual(stroke.color, { hex: '#1e2d3b', alpha: 0.75 });

  // Optional Transform stays on the same safe route.
  const transformed = artworkDocument('Circle');
  const transform = node('Transform', 350, 50);
  transformed.layer.nodes.push(transform);
  connect(transformed.layer, transformed.generator.id, transform.id, 'path');
  connect(transformed.layer, transform.id, transformed.fill.id, 'path');
  assert.equal(
    resolveEyedropperTarget(transformed.layer, { mode: 'fill' }).nodeId,
    transformed.fill.id,
  );
});

test('missing Fill or Stroke targets return explicit reasons', () => {
  const fillOnly = artworkDocument('Rectangle');
  const noStroke = resolveEyedropperTarget(fillOnly.layer, { mode: 'stroke' });
  assert.equal(noStroke.ok, false);
  assert.equal(noStroke.code, 'no-stroke');
  assert.match(noStroke.reason, /no Stroke node/);

  const strokeOnly = addStroke(artworkDocument('Polygon'), { only: true });
  const noFill = resolveEyedropperTarget(strokeOnly.layer, { mode: 'fill' });
  assert.equal(noFill.ok, false);
  assert.equal(noFill.code, 'no-fill');
  assert.match(noFill.reason, /no Fill node/);
  assert.equal(resolveEyedropperTarget(strokeOnly.layer, { mode: 'stroke' }).ok, true);

  assert.equal(resolveEyedropperTarget(fillOnly.layer, { mode: 'both' }).code, 'invalid-mode');
  for (const invalid of [null, undefined, {}, { id: 'x' }]) {
    const result = resolveEyedropperTarget(invalid, { mode: 'fill' });
    assert.equal(result.ok, false);
    assert.match(result.reason, /^[^\n]+$/);
  }
});

test('locked, bypassed, driven, shared-color and unsupported routes are rejected without mutation', () => {
  const lockedLayer = artworkDocument('Circle');
  lockedLayer.layer.locked = true;
  assert.equal(resolveEyedropperTarget(lockedLayer.layer, { mode: 'fill' }).code, 'locked-artwork');

  const hiddenLayer = artworkDocument('Circle');
  hiddenLayer.layer.visible = false;
  assert.equal(resolveEyedropperTarget(hiddenLayer.layer, { mode: 'fill' }).code, 'hidden-artwork');

  const lockedFill = artworkDocument('Rectangle');
  lockedFill.fill.locked = true;
  let result = resolveEyedropperTarget(lockedFill.layer, { mode: 'fill' });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'locked-node');
  assert.equal(result.focusNodeId, lockedFill.fill.id);

  const bypassedFill = artworkDocument('Rectangle');
  bypassedFill.fill.bypassed = true;
  result = resolveEyedropperTarget(bypassedFill.layer, { mode: 'fill' });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'bypassed-route');
  assert.match(result.reason, /bypassed Fill/);

  const lockedParameter = artworkDocument('Rectangle');
  lockedParameter.fill.params.color.locked = true;
  result = resolveEyedropperTarget(lockedParameter.layer, { mode: 'fill' });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'locked-parameter');
  assert.match(result.reason, /locked/);

  const connected = addStroke(artworkDocument('Rectangle'));
  connected.fill.params.color.source = connected.generator.id;
  result = resolveEyedropperTarget(connected.layer, { mode: 'fill' });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'driven-color');
  assert.match(result.reason, /connection/);

  const expression = artworkDocument('Rectangle');
  expression.fill.params.color.expression = '"#000000"';
  result = resolveEyedropperTarget(expression.layer, { mode: 'fill' });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'driven-color');
  assert.match(result.reason, /expression/);

  const shared = artworkDocument('Rectangle');
  shared.fill.params.color.colorSlotId = 'studio-coral';
  const beforeShared = JSON.stringify(shared.layer);
  result = resolveEyedropperTarget(shared.layer, { mode: 'fill' });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'shared-color');
  assert.match(result.reason, /shared Color/);
  assert.equal(JSON.stringify(shared.layer), beforeShared);
  assert.equal(shared.fill.params.color.colorSlotId, 'studio-coral');

  for (const type of ['Linear Gradient Fill', 'Radial Gradient Fill', 'Angular Gradient Fill']) {
    const fixture = artworkDocument('Rectangle');
    const gradient = node(type, 650, 50);
    fixture.layer.nodes.push(gradient);
    connect(fixture.layer, fixture.generator.id, gradient.id, 'path');
    connect(fixture.layer, gradient.id, fixture.output.id, 'path');
    const before = JSON.stringify(fixture.layer);
    result = resolveEyedropperTarget(fixture.layer, { mode: 'fill' });
    assert.equal(result.ok, false, type);
    assert.equal(result.code, 'gradient-fill', type);
    assert.match(result.reason, /Gradient/, type);
    assert.doesNotMatch(result.reason, /Quick Properties/, type);
    assert.equal(JSON.stringify(fixture.layer), before, `${type} stays untouched`);
  }

  const repeater = artworkDocument('Circle');
  const repeaterNode = node('Geometry Repeater', 340, 50);
  repeater.layer.nodes.push(repeaterNode);
  connect(repeater.layer, repeater.generator.id, repeaterNode.id, 'path');
  connect(repeater.layer, repeaterNode.id, repeater.fill.id, 'path');
  result = resolveEyedropperTarget(repeater.layer, { mode: 'fill' });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'repeater');
});

test('resolution is pure and leaves every target parameter and node untouched', () => {
  const fixture = addStroke(artworkDocument('Star'));
  const before = JSON.stringify(fixture.doc);
  const first = resolveEyedropperTarget(fixture.layer, { mode: 'fill' }),
    second = resolveEyedropperTarget(fixture.layer, { mode: 'fill' });
  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(fixture.doc), before);
  assert.equal(
    fixture.layer.nodes.find((entry) => entry.id === fixture.stroke.id).bypassed,
    undefined,
  );
});
