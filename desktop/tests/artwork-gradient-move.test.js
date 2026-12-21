import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  CommandSession,
  blankDocument,
  connect,
  deserialize,
  evaluate,
  exportSVG,
  node,
  pathBounds,
  point,
  serialize,
} from '../src/core.js';
import { parseFont } from '../src/fonts.js';
import { appendArtwork } from '../src/artwork-creation.js';
import { resolveArtworkMoveTarget } from '../src/artwork-move-target.js';
import { resolveArtworkMoveSelection, translateArtworkTargets } from '../src/artwork-multi-move.js';
import { resolveArtworkQuickControls } from '../src/artwork-quick-controls.js';
import { resolveArtworkDuplicateTarget } from '../src/artwork-duplication.js';
import { resolveArtworkAlignment } from '../src/artwork-alignment.js';

const bytes = fs.readFileSync(new URL('../public/fonts/DejaVuSans.ttf', import.meta.url));
const fonts = {
  default: parseFont(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)),
};
const GRADIENTS = ['Linear Gradient Fill', 'Radial Gradient Fill', 'Angular Gradient Fill'];
const near = (a, b, message) => assert.ok(Math.abs(a - b) < 1e-6, message || `${a} != ${b}`);

function setGradientShape(gradient, at) {
  if (gradient.type === 'Linear Gradient Fill') {
    gradient.params.start.value = [at[0] - 85, at[1] - 35];
    gradient.params.end.value = [at[0] + 85, at[1] + 45];
    gradient.params.startColor.value = { hex: '#ff6b35', alpha: 1 };
    gradient.params.endColor.value = { hex: '#6554c0', alpha: 0.8 };
  } else if (gradient.type === 'Radial Gradient Fill') {
    gradient.params.center.value = [...at];
    gradient.params.radius.value = 95;
    gradient.params.startColor.value = { hex: '#fff3b0', alpha: 1 };
    gradient.params.endColor.value = { hex: '#d94862', alpha: 1 };
  } else {
    gradient.params.center.value = [...at];
    gradient.params.angle.value = 35;
    gradient.params.clockwise.value = true;
    gradient.params.startColor.value = { hex: '#ff0000', alpha: 1 };
    gradient.params.color1.value = { hex: '#00ff00', alpha: 1 };
    gradient.params.color2.value = { hex: '#0000ff', alpha: 1 };
    gradient.params.endColor.value = { hex: '#ff00ff', alpha: 0.9 };
  }
}

function gradientArtwork(
  doc,
  {
    gradientType = 'Linear Gradient Fill',
    type = 'Rectangle',
    at = [230, 180],
    name = `${gradientType} card`,
    transformed = false,
    fillBefore = false,
    strokeAfter = false,
    size = [180, 120],
  } = {},
) {
  const created = appendArtwork(doc, type, { at, name }),
    layer = doc.layers.find((entry) => entry.id === created.layerId),
    [generator, defaultFill, output] = layer.nodes;
  if (type === 'Text') generator.text = 'GRADIENT';
  if (generator.params.size && Array.isArray(generator.params.size.value))
    generator.params.size.value = [...size];
  const gradient = node(gradientType, 650, 50);
  gradient.name = gradientType;
  setGradientShape(gradient, at);
  let previous = generator;
  const nodes = [generator];
  let transform = null,
    fill = null,
    stroke = null;
  if (transformed) {
    transform = node('Transform', 340, 50);
    transform.params.anchor.value = [...at];
    transform.params.offset.value = [0, 0];
    transform.params.rotation.value = 24;
    transform.params.scale.value = 0.85;
    connect({ nodes: [...nodes, transform] }, previous.id, transform.id, 'path');
    nodes.push(transform);
    previous = transform;
  }
  if (fillBefore) {
    fill = defaultFill;
    fill.params.color.value = { hex: '#264653', alpha: 1 };
    fill.params.path.source = previous.id;
    nodes.push(fill);
    previous = fill;
  }
  gradient.params.path.source = previous.id;
  nodes.push(gradient);
  previous = gradient;
  if (strokeAfter) {
    stroke = node('Stroke', 940, 50);
    stroke.params.color.value = { hex: '#f4a261', alpha: 1 };
    stroke.params.width.value = 6;
    stroke.params.path.source = previous.id;
    nodes.push(stroke);
    previous = stroke;
  }
  output.params.path.source = previous.id;
  nodes.push(output);
  layer.nodes = nodes;
  layer.output = output.id;
  return { layer, generator, transform, fill, stroke, gradient, output };
}

function gradientDocument(options = {}) {
  const doc = blankDocument();
  doc.width = 900;
  doc.height = 560;
  doc.layers[0].name = 'Empty base';
  doc.layers[0].visible = false;
  const artwork = gradientArtwork(doc, options);
  return { doc, ...artwork };
}

function command(session, type, payload = {}) {
  return session.dispatch({ ...session.state, type, payload });
}

function coordinates(gradient) {
  return gradient.type === 'Linear Gradient Fill'
    ? {
        start: [...gradient.params.start.value],
        end: [...gradient.params.end.value],
      }
    : { center: [...gradient.params.center.value] };
}

function expectedCoordinatesShifted(type, at, delta) {
  return type === 'Linear Gradient Fill'
    ? {
        start: [at[0] - 85 + delta[0], at[1] - 35 + delta[1]],
        end: [at[0] + 85 + delta[0], at[1] + 45 + delta[1]],
      }
    : { center: [at[0] + delta[0], at[1] + delta[1]] };
}

test('literal single Linear, Radial and Angular gradients resolve as one move capsule', () => {
  for (const gradientType of GRADIENTS) {
    for (const [variant, options, routeTypes, expectedKind] of [
      ['direct', {}, ['Rectangle', gradientType, 'Output'], 'shape-center'],
      [
        'transform',
        { transformed: true },
        ['Rectangle', 'Transform', gradientType, 'Output'],
        'terminal-transform-offset',
      ],
      [
        'fill-before',
        { fillBefore: true },
        ['Rectangle', 'Fill', gradientType, 'Output'],
        'shape-center',
      ],
      [
        'stroke-after',
        { strokeAfter: true },
        ['Rectangle', gradientType, 'Stroke', 'Output'],
        'shape-center',
      ],
      [
        'full',
        { transformed: true, fillBefore: true, strokeAfter: true },
        ['Rectangle', 'Transform', 'Fill', gradientType, 'Stroke', 'Output'],
        'terminal-transform-offset',
      ],
    ]) {
      const f = gradientDocument({ gradientType, ...options }),
        before = structuredClone(f.doc),
        resolved = resolveArtworkMoveTarget(f.doc, f.layer.id, { fonts });
      assert.equal(resolved.supported, true, `${gradientType} ${variant}: ${resolved.reason}`);
      assert.equal(resolved.target.kind, expectedKind, `${gradientType} ${variant}`);
      assert.equal(
        resolved.target.nodeId,
        (f.transform || f.generator).id,
        `${gradientType} ${variant}`,
      );
      assert.deepEqual(
        resolved.target.route.map((entry) => entry.type),
        routeTypes,
        `${gradientType} ${variant}`,
      );
      assert.equal(resolved.target.gradient.nodeId, f.gradient.id, `${gradientType} ${variant}`);
      assert.equal(resolved.target.gradient.type, gradientType, `${gradientType} ${variant}`);
      assert.equal(
        resolved.target.gradient.parameters.length,
        gradientType === 'Linear Gradient Fill' ? 2 : 1,
      );
      for (const parameter of resolved.target.gradient.parameters) {
        assert.deepEqual(
          parameter.value,
          f.gradient.params[parameter.key].value,
          `${gradientType} ${variant} ${parameter.key}`,
        );
      }
      assert.deepEqual(f.doc, before, 'resolution is pure');
    }
  }
});

test('translation shifts shape and gradient coordinates together and keeps other gradient settings', () => {
  for (const gradientType of GRADIENTS) {
    for (const variant of ['direct', 'transform', 'full']) {
      const options =
        variant === 'direct'
          ? {}
          : variant === 'transform'
            ? { transformed: true }
            : { transformed: true, fillBefore: true, strokeAfter: true };
      const f = gradientDocument({ gradientType, ...options }),
        at = [230, 180],
        delta = [37.25, -18.5],
        before = serialize(f.doc),
        beforeValue = evaluate(f.layer, fonts, f.doc.imageAssets).path,
        beforeBounds = pathBounds(beforeValue),
        resolved = resolveArtworkMoveTarget(f.doc, f.layer.id, { fonts });
      assert.equal(resolved.supported, true, resolved.reason);
      translateArtworkTargets(f.doc, resolved.target, delta);
      const layer = f.doc.layers.find((entry) => entry.id === f.layer.id),
        gradient = layer.nodes.find((entry) => entry.id === f.gradient.id);
      assert.deepEqual(
        coordinates(gradient),
        expectedCoordinatesShifted(gradientType, at, delta),
        `${gradientType} ${variant} coordinate delta`,
      );
      if (gradientType === 'Radial Gradient Fill') assert.equal(gradient.params.radius.value, 95);
      if (gradientType === 'Angular Gradient Fill') {
        assert.equal(gradient.params.angle.value, 35);
        assert.equal(gradient.params.clockwise.value, true);
      }
      const afterValue = evaluate(layer, fonts, f.doc.imageAssets).path,
        afterBounds = pathBounds(afterValue);
      for (let axis = 0; axis < 2; axis++)
        afterBounds[axis].forEach((value, index) =>
          near(value, beforeBounds[axis][index] + delta[axis], `${gradientType} ${variant} bounds`),
        );
      // Evaluated paint follows the exact same artboard delta.
      assert.equal(afterValue.fill.kind, beforeValue.fill.kind);
      if (gradientType === 'Linear Gradient Fill') {
        beforeValue.fill.start.forEach((value, axis) =>
          near(afterValue.fill.start[axis], value + delta[axis]),
        );
        beforeValue.fill.end.forEach((value, axis) =>
          near(afterValue.fill.end[axis], value + delta[axis]),
        );
        assert.deepEqual(afterValue.fill.startColor, beforeValue.fill.startColor);
        assert.deepEqual(afterValue.fill.endColor, beforeValue.fill.endColor);
      } else {
        beforeValue.fill.center.forEach((value, axis) =>
          near(afterValue.fill.center[axis], value + delta[axis]),
        );
        if (gradientType === 'Radial Gradient Fill')
          assert.equal(afterValue.fill.radius, beforeValue.fill.radius);
        else {
          assert.equal(afterValue.fill.angle, beforeValue.fill.angle);
          assert.equal(afterValue.fill.clockwise, beforeValue.fill.clockwise);
        }
        assert.deepEqual(afterValue.fill.startColor, beforeValue.fill.startColor);
        assert.deepEqual(afterValue.fill.endColor, beforeValue.fill.endColor);
      }
      // Reversing from the live document restores every authored record.
      const reverse = resolveArtworkMoveTarget(f.doc, f.layer.id, { fonts });
      assert.equal(reverse.supported, true, reverse.reason);
      translateArtworkTargets(f.doc, reverse.target, [-delta[0], -delta[1]]);
      assert.equal(serialize(f.doc), before, `${gradientType} ${variant} round trip`);
    }
  }
});

test('Text and Curve gradient artwork move their primary position and anchors atomically', () => {
  {
    const f = gradientDocument({ gradientType: 'Radial Gradient Fill', type: 'Text' }),
      resolved = resolveArtworkMoveTarget(f.doc, f.layer.id, { fonts });
    assert.equal(resolved.supported, true, resolved.reason);
    assert.equal(resolved.target.kind, 'text-position');
    translateArtworkTargets(f.doc, resolved.target, [12, -9]);
    const layer = f.doc.layers.find((entry) => entry.id === f.layer.id);
    assert.deepEqual(layer.nodes[0].params.position.value, [242, 171]);
    assert.deepEqual(
      layer.nodes.find((entry) => entry.id === f.gradient.id).params.center.value,
      [242, 171],
    );
  }
  {
    const doc = blankDocument();
    doc.layers[0].nodes = [];
    const curve = node('Curve', 40, 50);
    curve.points = [point(120, 120), point(240, 150), point(210, 260)];
    curve.params.closed.value = true;
    const gradient = node('Angular Gradient Fill', 650, 50);
    setGradientShape(gradient, [190, 190]);
    const output = node('Output', 940, 50);
    const layer = doc.layers[0];
    layer.nodes = [curve, gradient, output];
    layer.output = output.id;
    connect(layer, curve.id, gradient.id, 'path');
    connect(layer, gradient.id, output.id, 'path');
    doc.width = 700;
    doc.height = 500;
    const resolved = resolveArtworkMoveTarget(doc, layer.id);
    assert.equal(resolved.supported, true, resolved.reason);
    assert.equal(resolved.target.kind, 'curve-point-positions');
    translateArtworkTargets(doc, resolved.target, [9, -4]);
    const moved = doc.layers.find((entry) => entry.id === layer.id);
    assert.deepEqual(moved.nodes[0].points[0].position.value, [129, 116]);
    assert.deepEqual(
      moved.nodes.find((entry) => entry.id === gradient.id).params.center.value,
      [199, 186],
    );
  }
});

test('drag translation, alignment, distribution and duplicate in place each take one Undo/Redo', () => {
  const build = () => {
    const doc = blankDocument();
    doc.width = 900;
    doc.height = 560;
    doc.layers[0].name = 'Empty base';
    doc.layers[0].visible = false;
    const works = [
      gradientArtwork(doc, {
        gradientType: 'Linear Gradient Fill',
        at: [140, 170],
        name: 'Linear card',
        size: [120, 100],
      }),
      gradientArtwork(doc, {
        gradientType: 'Radial Gradient Fill',
        at: [390, 250],
        name: 'Radial card',
        size: [150, 90],
      }),
      gradientArtwork(doc, {
        gradientType: 'Angular Gradient Fill',
        at: [680, 190],
        name: 'Angular card',
        size: [130, 110],
      }),
    ];
    return { doc, works, ids: works.map((work) => work.layer.id) };
  };

  {
    const f = build(),
      session = new CommandSession(f.doc),
      before = serialize(session.snapshot()),
      target = resolveArtworkMoveSelection(session.snapshot(), [f.works[0].layer.id], { fonts });
    assert.equal(target.supported, true, target.reason);
    command(session, 'translate-artworks', {
      layerIds: [f.works[0].layer.id],
      delta: [23.5, -11.25],
    });
    const moved = session.snapshot(),
      layer = moved.layers.find((entry) => entry.id === f.works[0].layer.id);
    assert.deepEqual(layer.nodes[0].params.center.value, [163.5, 158.75]);
    assert.deepEqual(
      layer.nodes.find((entry) => entry.id === f.works[0].gradient.id).params.start.value,
      [78.5, 123.75],
    );
    assert.deepEqual(
      layer.nodes.find((entry) => entry.id === f.works[0].gradient.id).params.end.value,
      [248.5, 203.75],
    );
    const after = serialize(moved);
    assert.equal(session.historyView.past.length, 1, 'drag translation is one Undo step');
    command(session, 'undo');
    assert.equal(serialize(session.snapshot()), before);
    command(session, 'redo');
    assert.equal(serialize(session.snapshot()), after);
  }

  {
    const f = build(),
      session = new CommandSession(f.doc),
      before = serialize(session.snapshot()),
      beforeDoc = session.snapshot(),
      beforeMetrics = f.works.map((work) => {
        const layer = beforeDoc.layers.find((entry) => entry.id === work.layer.id),
          gradient = layer.nodes.find((entry) => entry.id === work.gradient.id);
        return {
          layerId: work.layer.id,
          bounds: pathBounds(evaluate(layer, fonts).path),
          coords: coordinates(gradient),
          radius: gradient.params.radius?.value,
          angle: gradient.params.angle?.value,
        };
      }),
      targetLeft = Math.min(...beforeMetrics.map((metric) => metric.bounds[0][0]));
    command(session, 'align-artworks', {
      layerIds: f.ids,
      action: 'left',
      reference: 'selection',
    });
    const aligned = session.snapshot();
    assert.equal(session.historyView.past.length, 1, 'alignment is one Undo step');
    for (const metric of beforeMetrics) {
      const layer = aligned.layers.find((entry) => entry.id === metric.layerId),
        bounds = pathBounds(evaluate(layer, fonts).path),
        gradient = layer.nodes.find((entry) => entry.type.includes('Gradient Fill')),
        dx = targetLeft - metric.bounds[0][0],
        coords = coordinates(gradient);
      near(bounds[0][0], targetLeft, 'shape moved to the shared left edge');
      if (coords.start) {
        near(coords.start[0], metric.coords.start[0] + dx, 'linear start follows alignment');
        near(coords.end[0], metric.coords.end[0] + dx, 'linear end follows alignment');
        near(coords.start[1], metric.coords.start[1]);
        near(coords.end[1], metric.coords.end[1]);
      } else {
        near(coords.center[0], metric.coords.center[0] + dx, 'gradient center follows alignment');
        near(coords.center[1], metric.coords.center[1]);
      }
      assert.equal(gradient.params.radius?.value, metric.radius);
      assert.equal(gradient.params.angle?.value, metric.angle);
    }
    const alignedSaved = serialize(aligned);
    command(session, 'undo');
    assert.equal(serialize(session.snapshot()), before);
    command(session, 'redo');
    assert.equal(serialize(session.snapshot()), alignedSaved);
  }

  {
    const f = build(),
      session = new CommandSession(f.doc),
      before = serialize(session.snapshot()),
      beforeDoc = session.snapshot(),
      middleBefore = beforeDoc.layers.find((entry) => entry.id === f.works[1].layer.id),
      middleBounds = pathBounds(evaluate(middleBefore, fonts).path),
      middleGradient = middleBefore.nodes.find((entry) => entry.id === f.works[1].gradient.id);
    command(session, 'distribute-artworks', {
      layerIds: [...f.ids].reverse(),
      action: 'center-x',
    });
    const distributed = session.snapshot();
    assert.equal(session.historyView.past.length, 1, 'distribution is one Undo step');
    const middle = distributed.layers.find((entry) => entry.id === f.works[1].layer.id),
      bounds = pathBounds(evaluate(middle, fonts).path),
      gradient = middle.nodes.find((entry) => entry.id === f.works[1].gradient.id);
    const endpoints = [0, 2].map((index) => {
      const layer = distributed.layers.find((entry) => entry.id === f.works[index].layer.id);
      return pathBounds(evaluate(layer, fonts).path)[0][1];
    });
    near(bounds[0][1], (endpoints[0] + endpoints[1]) / 2, 'center distributed');
    near(
      gradient.params.center.value[0],
      middleGradient.params.center.value[0] + (bounds[0][0] - middleBounds[0][0]),
      'angular center follows distribution',
    );
    assert.equal(gradient.params.radius.value, 95);
    const distributedSaved = serialize(distributed);
    command(session, 'undo');
    assert.equal(serialize(session.snapshot()), before);
    command(session, 'redo');
    assert.equal(serialize(session.snapshot()), distributedSaved);
  }

  {
    const f = build(),
      session = new CommandSession(f.doc),
      before = serialize(session.snapshot()),
      beforeDoc = session.snapshot();
    command(session, 'distribute-artwork-gaps', {
      layerIds: [...f.ids].reverse(),
      action: 'gap-x',
    });
    const spread = session.snapshot();
    assert.equal(session.historyView.past.length, 1, 'gap distribution is one Undo step');
    const middle = spread.layers.find((entry) => entry.id === f.works[1].layer.id),
      middleBefore = beforeDoc.layers.find((entry) => entry.id === f.works[1].layer.id);
    const bounds = pathBounds(evaluate(middle, fonts).path),
      oldBounds = pathBounds(evaluate(middleBefore, fonts).path),
      gradient = middle.nodes.find((entry) => entry.id === f.works[1].gradient.id),
      oldGradient = middleBefore.nodes.find((entry) => entry.id === f.works[1].gradient.id);
    near(
      gradient.params.center.value[0],
      oldGradient.params.center.value[0] + (bounds[0][0] - oldBounds[0][0]),
      'radial center follows gap distribution',
    );
    const spreadSaved = serialize(spread);
    command(session, 'undo');
    assert.equal(serialize(session.snapshot()), before);
    command(session, 'redo');
    assert.equal(serialize(session.snapshot()), spreadSaved);
  }

  for (const gradientType of GRADIENTS) {
    const f = gradientDocument({ gradientType }),
      session = new CommandSession(f.doc),
      before = serialize(session.snapshot()),
      beforeDoc = session.snapshot(),
      resolved = resolveArtworkMoveTarget(beforeDoc, f.layer.id, { fonts });
    assert.equal(resolved.supported, true, resolved.reason);
    command(session, 'duplicate-artworks', { layerIds: [f.layer.id] });
    const duplicated = session.snapshot(),
      copy = duplicated.layers.find((entry) => entry.name === `${f.layer.name} copy`),
      source = duplicated.layers.find((entry) => entry.id === f.layer.id);
    assert.ok(copy, `${gradientType} copy inserted`);
    assert.equal(session.historyView.past.length, 1, 'duplicate in place is one Undo step');
    assert.deepEqual(
      duplicated.layers.filter((entry) => entry.id !== copy.id),
      beforeDoc.layers,
    );
    const sourceGradient = source.nodes.find((entry) => entry.type === gradientType),
      copyGradient = copy.nodes.find((entry) => entry.type === gradientType);
    assert.notEqual(copyGradient.id, sourceGradient.id);
    for (const [key, parameter] of Object.entries(sourceGradient.params))
      if (key !== 'path')
        assert.deepEqual(copyGradient.params[key], parameter, `${gradientType} ${key} copied`);
    const copyGenerator = copy.nodes.find((entry) => entry.type === 'Rectangle');
    assert.equal(copyGradient.params.path.source, copyGenerator.id, 'copy route remapped');
    const duplicatedSaved = serialize(duplicated);
    command(session, 'undo');
    assert.equal(serialize(session.snapshot()), before);
    command(session, 'redo');
    assert.equal(serialize(session.snapshot()), duplicatedSaved);
  }
});

test('driven, locked, expression and malformed gradient coordinates refuse every edit path explicitly', () => {
  for (const gradientType of GRADIENTS) {
    const keys = gradientType === 'Linear Gradient Fill' ? ['start', 'end'] : ['center'];
    for (const key of keys) {
      for (const [kind, code] of [
        ['locked', 'locked-position'],
        ['source', 'driven-position'],
        ['expression', 'expression-position'],
        ['invalid', 'invalid-position'],
      ]) {
        const f = gradientDocument({ gradientType }),
          other = appendArtwork(f.doc, 'Circle', { at: [620, 300], name: 'Other card' }),
          g = f.layer.nodes.find((entry) => entry.id === f.gradient.id);
        if (kind === 'locked') g.params[key].locked = true;
        if (kind === 'source') {
          const control = node('Vector');
          control.params.value.value = [10, 20];
          f.layer.nodes.unshift(control);
          g.params[key].source = control.id;
        }
        if (kind === 'expression') g.params[key].expression = '12; 34';
        if (kind === 'invalid') g.params[key].value = [NaN, 0];
        const before = serialize(f.doc);
        const resolved = resolveArtworkMoveTarget(f.doc, f.layer.id, { fonts });
        assert.equal(resolved.supported, false, `${gradientType} ${key} ${kind}`);
        assert.equal(resolved.code, code, `${gradientType} ${key} ${kind}`);
        assert.match(
          resolved.reason,
          new RegExp(gradientType.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
        );
        assert.match(resolved.reason, new RegExp(key));
        assert.match(resolved.reason, /^[^\n]+$/);
        assert.equal(serialize(f.doc), before, `${gradientType} ${key} ${kind} untouched`);
        const duplicate = resolveArtworkDuplicateTarget(f.doc, f.layer.id, { fonts });
        assert.equal(duplicate.supported, false, `${gradientType} ${key} ${kind} duplicate`);
        assert.equal(duplicate.code, code);
        const alignment = resolveArtworkAlignment(f.doc, [f.layer.id, other.layerId], { fonts });
        assert.equal(alignment.supported, false);
        assert.match(alignment.reason, /No selected artwork aligned/);
        // Quick Properties hands the exact gradient node back to the graph.
        const quick = resolveArtworkQuickControls(f.layer);
        assert.equal(quick.supported, false, `${gradientType} ${key} ${kind} quick`);
        assert.equal(quick.focusNodeId, f.gradient.id);
        assert.match(quick.reason, /^[^\n]+$/);
        assert.match(quick.reason, new RegExp(gradientType.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
        assert.match(quick.reason, new RegExp(key));
        if (kind === 'locked') assert.equal(quick.code, 'locked-gradient');
        if (kind === 'source') assert.equal(quick.code, 'driven-gradient');
        if (kind === 'expression') assert.equal(quick.code, 'expression-gradient');
      }
    }
  }
});

test('multiple gradients, shared consumers and unsupported gradient order stay refused', () => {
  {
    const f = gradientDocument({ gradientType: 'Linear Gradient Fill' }),
      g = f.layer.nodes.find((entry) => entry.id === f.gradient.id),
      second = node('Radial Gradient Fill', 650, 300);
    second.params.path.source = g.id;
    setGradientShape(second, [420, 230]);
    f.output.params.path.source = second.id;
    f.layer.nodes.push(second);
    const before = serialize(f.doc),
      resolved = resolveArtworkMoveTarget(f.doc, f.layer.id, { fonts });
    assert.equal(resolved.supported, false);
    assert.equal(resolved.code, 'gradient-route');
    assert.match(resolved.reason, /only one Gradient Fill/i);
    assert.equal(resolveArtworkQuickControls(f.layer).supported, false);
    assert.equal(serialize(f.doc), before);
  }
  {
    const f = gradientDocument({ gradientType: 'Radial Gradient Fill' }),
      consumer = node('Stroke', 650, 300);
    consumer.params.path.source = f.gradient.id;
    f.layer.nodes.push(consumer);
    const before = serialize(f.doc),
      resolved = resolveArtworkMoveTarget(f.doc, f.layer.id, { fonts });
    assert.equal(resolved.supported, false);
    assert.equal(resolved.code, 'shared-route');
    assert.match(resolved.reason, /used elsewhere/);
    const duplicate = resolveArtworkDuplicateTarget(f.doc, f.layer.id, { fonts });
    assert.equal(duplicate.supported, false);
    assert.equal(duplicate.code, 'shared-route');
    assert.equal(serialize(f.doc), before);
  }
  {
    const f = gradientDocument({ gradientType: 'Angular Gradient Fill' }),
      g = f.layer.nodes.find((entry) => entry.id === f.gradient.id);
    // Move the default Fill after the gradient: unsupported order.
    const fill = node('Fill', 650, 300);
    fill.params.path.source = g.id;
    f.output.params.path.source = fill.id;
    f.layer.nodes.push(fill);
    const resolved = resolveArtworkMoveTarget(f.doc, f.layer.id, { fonts });
    assert.equal(resolved.supported, false);
    assert.equal(resolved.code, 'gradient-route');
    const quick = resolveArtworkQuickControls(f.layer);
    assert.equal(quick.supported, false);
    assert.equal(quick.code, 'gradient-route');
  }
  {
    const f = gradientDocument({ gradientType: 'Linear Gradient Fill' }),
      stroke = node('Stroke', 650, 300);
    stroke.params.path.source = f.generator.id;
    f.gradient.params.path.source = stroke.id;
    f.layer.nodes.splice(1, 0, stroke);
    const resolved = resolveArtworkMoveTarget(f.doc, f.layer.id, { fonts });
    assert.equal(resolved.supported, false);
    assert.equal(resolved.code, 'gradient-route');
  }
});

test('Quick Properties exposes Geometry, Gradient and Stroke with editable gradient fields', () => {
  for (const gradientType of GRADIENTS) {
    const f = gradientDocument({
        gradientType,
        transformed: true,
        fillBefore: true,
        strokeAfter: true,
      }),
      before = serialize(f.doc),
      quick = resolveArtworkQuickControls(f.layer);
    assert.equal(quick.supported, true, `${gradientType}: ${quick.reason}`);
    assert.equal(quick.layerId, f.layer.id);
    assert.deepEqual(
      quick.route.map((entry) => entry.type),
      ['Rectangle', 'Transform', 'Fill', gradientType, 'Stroke', 'Output'],
    );
    assert.deepEqual(
      quick.geometry.map((entry) => entry.key),
      ['size', 'cornerRadius'],
    );
    assert.deepEqual(
      quick.transform.fields.map((entry) => entry.key),
      ['rotation', 'scale'],
    );
    assert.equal(quick.fill, null, 'the gradient is the visible fill');
    assert.equal(quick.gradient.nodeId, f.gradient.id);
    assert.equal(quick.gradient.type, gradientType);
    assert.deepEqual(
      quick.gradient.fields.map((entry) => entry.key),
      gradientType === 'Linear Gradient Fill'
        ? ['startColor', 'endColor']
        : gradientType === 'Radial Gradient Fill'
          ? ['startColor', 'endColor', 'radius']
          : [
              'startColor',
              'color1',
              'position1',
              'color2',
              'position2',
              'endColor',
              'angle',
              'clockwise',
            ],
    );
    assert.ok(
      quick.gradient.fields.every(
        (entry) => entry.nodeId === f.gradient.id && typeof entry.label === 'string',
      ),
    );
    assert.deepEqual(
      quick.stroke.fields.map((entry) => [entry.nodeId, entry.key]),
      [
        [f.stroke.id, 'color'],
        [f.stroke.id, 'width'],
      ],
    );
    assert.equal(quick.stroke.style, true);
    assert.equal(serialize(f.doc), before, 'Quick Properties resolution is pure');
  }
  // A gradient under a Repeater still falls back to the repeater node.
  {
    const f = gradientDocument({ gradientType: 'Linear Gradient Fill' }),
      repeater = node('Geometry Repeater', 340, 50);
    repeater.params.path.source = f.generator.id;
    f.gradient.params.path.source = repeater.id;
    f.layer.nodes.splice(1, 0, repeater);
    const quick = resolveArtworkQuickControls(f.layer);
    assert.equal(quick.supported, false);
    assert.equal(quick.code, 'repeater');
    assert.equal(quick.focusNodeId, repeater.id);
  }
});

test('SVG export and evaluated paint follow the moved gradient numerically', () => {
  for (const gradientType of GRADIENTS) {
    const f = gradientDocument({ gradientType, at: [210, 190] }),
      beforeSvg = exportSVG(f.doc, fonts);
    const session = new CommandSession(f.doc);
    command(session, 'translate-artworks', { layerIds: [f.layer.id], delta: [20, -10] });
    const afterDoc = session.snapshot(),
      afterSvg = exportSVG(afterDoc, fonts);
    assert.notEqual(afterSvg, beforeSvg, `${gradientType} SVG changed`);
    const expected = expectedCoordinatesShifted(gradientType, [210, 190], [20, -10]);
    if (gradientType === 'Linear Gradient Fill') {
      assert.ok(
        afterSvg.includes(
          `x1="${expected.start[0]}" y1="${expected.start[1]}" x2="${expected.end[0]}" y2="${expected.end[1]}"`,
        ),
        'linear gradient endpoints follow the artwork',
      );
    } else if (gradientType === 'Radial Gradient Fill') {
      assert.ok(
        afterSvg.includes(
          `cx="${expected.center[0]}" cy="${expected.center[1]}" r="95" fx="${expected.center[0]}" fy="${expected.center[1]}" fr="0"`,
        ),
        'radial center follows and radius stays fixed',
      );
    } else {
      const apex = (svg) => {
        const match =
          /<pattern[^>]*x="([^"]+)" y="([^"]+)"[^>]*><g[^>]*><path d="M([^ ]+) ([^ ]+)L/.exec(svg);
        assert.ok(match, 'angular pattern and first sector exist');
        return match.slice(1, 5).map(Number);
      };
      const beforeApex = apex(beforeSvg),
        afterApex = apex(afterSvg);
      near(afterApex[0], beforeApex[0] + 20, 'angular pattern x shifted');
      near(afterApex[1], beforeApex[1] - 10, 'angular pattern y shifted');
      near(afterApex[2], beforeApex[2] + 20, 'angular sector center x shifted');
      near(afterApex[3], beforeApex[3] - 10, 'angular sector center y shifted');
    }
    const reopened = deserialize(serialize(afterDoc));
    assert.equal(exportSVG(reopened, fonts), afterSvg, 'JSON save/reopen keeps SVG output');
    const evaluated = evaluate(
      afterDoc.layers.find((entry) => entry.id === f.layer.id),
      fonts,
    ).path.fill;
    if (gradientType === 'Linear Gradient Fill') {
      assert.deepEqual(evaluated.start, expected.start);
      assert.deepEqual(evaluated.end, expected.end);
    } else {
      assert.deepEqual(evaluated.center, expected.center);
      assert.equal(
        evaluated.kind,
        gradientType === 'Radial Gradient Fill' ? 'radial-gradient' : 'angular-gradient',
      );
    }
  }
});
