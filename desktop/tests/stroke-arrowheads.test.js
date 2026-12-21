import test from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import {
  blankDocument,
  blankLayer,
  node,
  connect,
  evaluate,
  validate,
  validateStrokeStyle,
  serialize,
  deserialize,
  exportSVG,
  renderElement,
  CommandSession,
} from '../src/core.js';
import { importSVG } from '../src/svg-import.js';
import { STROKE_MARKERS, validateStrokeMarker } from '../src/stroke-markers.js';

const LEGACY_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540"><path  data-layer="Open curve" d="M120,300c100,-140 240,120 360,-50" fill="none" fill-rule="nonzero" stroke="#1f4e79" stroke-opacity="0.8" stroke-width="6" stroke-linecap="round" stroke-linejoin="bevel" stroke-miterlimit="4" stroke-dasharray="12 6" stroke-dashoffset="0"/><path  data-layer="Closed rect" d="M100,100h200v140h-200z" fill="none" fill-rule="nonzero" stroke="#1f4e79" stroke-opacity="0.8" stroke-width="6" stroke-linecap="round" stroke-linejoin="bevel" stroke-miterlimit="4" stroke-dasharray="12 6" stroke-dashoffset="0"/></svg>';

function legacyDocument(configure) {
  const doc = blankDocument();
  doc.schemaVersion = 54;
  doc.layers = [];
  function add(name, rawPath) {
    const layer = blankLayer(name),
      path = node('Imported Path', 40, 60),
      stroke = node('Stroke', 340, 60),
      output = layer.nodes[0];
    path.rawPath = rawPath;
    stroke.params.color.value = { hex: '#1f4e79', alpha: 0.8 };
    stroke.params.width.value = 6;
    stroke.strokeCap = 'round';
    stroke.strokeJoin = 'bevel';
    stroke.strokeDash = [12, 6];
    layer.nodes = [path, stroke, output];
    connect(layer, path.id, stroke.id, 'path');
    connect(layer, stroke.id, output.id, 'path');
    layer.output = output.id;
    doc.layers.push(layer);
    configure?.(layer, path, stroke);
    return { layer, path, stroke };
  }
  add('Open curve', 'M120 300 C 220 160 360 420 480 250');
  add('Closed rect', 'M100 100 L300 100 L300 240 L100 240 Z');
  return doc;
}

function openLineScene(rawPath = 'M100 100 L300 100', configure) {
  const doc = blankDocument(),
    layer = doc.layers[0],
    output = layer.nodes[0],
    path = node('Imported Path', 40, 60),
    stroke = node('Stroke', 340, 60);
  path.rawPath = rawPath;
  stroke.params.width.value = 10;
  stroke.params.color.value = { hex: '#1f4e79', alpha: 1 };
  layer.nodes = [path, stroke, output];
  connect(layer, path.id, stroke.id, 'path');
  connect(layer, stroke.id, output.id, 'path');
  layer.output = output.id;
  configure?.(layer, path, stroke);
  return { doc, layer, path, stroke };
}

function markerIds(svg) {
  return [...svg.matchAll(/<marker id="([^"]+)"/g)].map((match) => match[1]);
}

test('unset and None markers keep legacy SVG, JSON and evaluated paint bytes unchanged', () => {
  const doc = legacyDocument();
  assert.equal(exportSVG(doc), LEGACY_SVG);
  assert.equal(LEGACY_SVG.includes('marker'), false);
  assert.equal(LEGACY_SVG.includes('<defs>'), false);
  const saved = serialize(doc);
  assert.equal(saved.includes('markerStart'), false);
  assert.equal(saved.includes('markerEnd'), false);
  assert.equal(serialize(deserialize(saved)), saved);
  assert.deepEqual(evaluate(doc.layers[0]).path.stroke, {
    hex: '#1f4e79',
    alpha: 0.8,
    width: 6,
    cap: 'round',
    join: 'bevel',
    dash: [12, 6],
    miterLimit: 4,
    dashOffset: 0,
  });
  const explicitNone = legacyDocument((_, __, stroke) => {
    stroke.markerStart = 'none';
    stroke.markerEnd = 'none';
  });
  assert.equal(exportSVG(explicitNone), LEGACY_SVG);
  assert.deepEqual(
    evaluate(explicitNone.layers[0]).path.stroke,
    evaluate(doc.layers[0]).path.stroke,
  );
});

test('every marker kind emits deterministic defs and attrs driven by stroke color, alpha and width units', () => {
  const doc = blankDocument();
  doc.schemaVersion = 54;
  doc.layers = [];
  const specs = [
    ['triangle', 'open', '#1f4e79', 0.6, 6],
    ['circle', 'square', '#c2410c', 1, 10],
    ['diamond', 'bar', '#0f766e', 0.35, 4],
  ];
  for (const [index, [start, end, hex, alpha, width]] of specs.entries()) {
    const layer = blankLayer(`Line ${index}`),
      path = node('Imported Path', 40, 60),
      stroke = node('Stroke', 340, 60),
      output = layer.nodes[0];
    path.rawPath = `M${100 + index * 10} 100 L300 100`;
    stroke.params.width.value = width;
    stroke.params.color.value = { hex, alpha };
    stroke.markerStart = start;
    stroke.markerEnd = end;
    layer.nodes = [path, stroke, output];
    connect(layer, path.id, stroke.id, 'path');
    connect(layer, stroke.id, output.id, 'path');
    layer.output = output.id;
    doc.layers.push(layer);
  }
  const svg = exportSVG(doc);
  assert.equal(exportSVG(doc), svg, 'marker IDs and definitions are deterministic');
  const ids = markerIds(svg);
  assert.equal(ids.length, 6);
  assert.equal(new Set(ids).size, 6, 'marker IDs never collide');
  for (const [index, id] of ids.entries()) {
    const layerIndex = Math.floor(index / 2);
    assert.ok(id.startsWith(`nect-marker-nect-gradient-${layerIndex}-`), id);
  }
  assert.match(
    svg,
    /id="nect-marker-nect-gradient-0-triangle-1"[^>]*viewBox="0 0 10 10" markerWidth="4" markerHeight="4" refX="9" refY="5" orient="auto-start-reverse" markerUnits="strokeWidth"/,
  );
  assert.match(svg, /fill="#1f4e79" fill-opacity="0.6"/);
  assert.match(
    svg,
    /stroke="#1f4e79" stroke-opacity="0.6" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/,
  );
  assert.match(svg, /<circle cx="5" cy="5" r="4" fill="#c2410c" fill-opacity="1"\/>/);
  assert.match(svg, /<rect x="1" y="1" width="8" height="8" fill="#c2410c" fill-opacity="1"\/>/);
  assert.match(svg, /<path d="M5 1L9 5L5 9L1 5Z" fill="#0f766e" fill-opacity="0.35"\/>/);
  assert.match(svg, /<rect x="4" y="1" width="2" height="8" fill="#0f766e" fill-opacity="0.35"\/>/);
  assert.match(
    svg,
    /stroke-width="6"[^>]*marker-start="url\(#nect-marker-nect-gradient-0-triangle-1\)" marker-end="url\(#nect-marker-nect-gradient-0-open-2\)"/,
  );
  assert.match(
    svg,
    /stroke-width="10"[^>]*marker-start="url\(#nect-marker-nect-gradient-1-circle-1\)" marker-end="url\(#nect-marker-nect-gradient-1-square-2\)"/,
  );
  for (const id of ids)
    assert.ok(
      svg.includes(`marker-start="url(#${id})"`) || svg.includes(`marker-end="url(#${id})"`),
      id,
    );

  // Width changes keep the defs intact and the marker scales via markerUnits.
  const widthBefore = exportSVG(doc);
  doc.layers[0].nodes.find((n) => n.type === 'Stroke').params.width.value = 18;
  const widthAfter = exportSVG(doc);
  assert.notEqual(widthAfter, widthBefore);
  assert.match(widthAfter, /stroke-width="18"[^>]*marker-start=/);
  assert.equal(markerIds(widthAfter).join(), ids.join());

  // Dashes retain both the dash pattern and marker references.
  const dashed = openLineScene('M100 100 L300 100', (_, __, stroke) => {
    stroke.strokeDash = [12, 6];
    stroke.markerStart = 'triangle';
    stroke.markerEnd = 'open';
  });
  const dashedSvg = exportSVG(dashed.doc);
  assert.match(dashedSvg, /stroke-dasharray="12 6"/);
  assert.match(
    dashedSvg,
    /marker-start="url\(#nect-marker-[^)]+\)" marker-end="url\(#nect-marker-[^)]+\)"/,
  );
});

test('closed contours never get markers and mixed paths mark only their open contours', () => {
  const closed = openLineScene('M100 100 L300 100 L300 240 L100 240 Z', (_, __, stroke) => {
    stroke.markerStart = 'triangle';
    stroke.markerEnd = 'open';
  });
  const closedWithMarkers = exportSVG(closed.doc);
  closed.stroke.markerStart = 'none';
  delete closed.stroke.markerStart;
  delete closed.stroke.markerEnd;
  assert.equal(closedWithMarkers, exportSVG(closed.doc));
  assert.equal(closedWithMarkers.includes('<marker'), false);
  assert.equal(closedWithMarkers.includes('marker-start'), false);
  assert.equal(closedWithMarkers.includes('marker-end'), false);
  closed.stroke.markerStart = 'triangle';
  closed.stroke.markerEnd = 'open';
  assert.match(evaluate(closed.layer).path.stroke.markerStart, /triangle/);

  const doc = blankDocument();
  doc.schemaVersion = 54;
  doc.layers = [];
  const layer = blankLayer('Mixed'),
    path = node('Multi Path'),
    stroke = node('Stroke'),
    output = layer.nodes[0],
    point = (id, x, y) => ({
      id,
      position: { type: 'Vector2', value: [x, y], expression: '', locked: false },
      handleA: { type: 'Vector2', value: [0, 0], expression: '', locked: false },
      handleB: { type: 'Vector2', value: [0, 0], expression: '', locked: false },
      handleType: 'corner',
    });
  path.points = [
    point('p1', 100, 50),
    point('p2', 300, 50),
    point('p3', 100, 120),
    point('p4', 220, 120),
    point('p5', 220, 180),
    point('p6', 100, 180),
  ];
  path.contours = [
    { id: 'c1', closed: false, points: ['p1', 'p2'] },
    { id: 'c2', closed: true, points: ['p3', 'p4', 'p5', 'p6'] },
  ];
  path.units = [{ id: 'u1', contours: ['c1', 'c2'] }];
  stroke.params.width.value = 10;
  stroke.params.color.value = { hex: '#c2410c', alpha: 1 };
  stroke.markerStart = 'triangle';
  stroke.markerEnd = 'open';
  layer.nodes = [path, stroke, output];
  connect(layer, path.id, stroke.id, 'path');
  connect(layer, stroke.id, output.id, 'path');
  layer.output = output.id;
  doc.layers.push(layer);
  const svg = exportSVG(doc);
  assert.equal(markerIds(svg).length, 2);
  assert.match(
    svg,
    /<path  data-layer="Mixed" d="M100,50h200M100,120h120v60h-120z"[^>]*stroke-width="10"[^>]*\/><path d="M100,50h200" fill="none" stroke="none" stroke-width="10" marker-start="url\(#nect-marker-[^)]+\)" marker-end="url\(#nect-marker-[^)]+\)" pointer-events="none"\/>/,
  );
  assert.equal((svg.match(/marker-start="url/g) || []).length, 1);
  assert.equal((svg.match(/marker-end="url/g) || []).length, 1);
});

test('marker settings validate strictly, roundtrip, undo atomically and refresh cached evaluation', () => {
  for (const value of [null, '', 'arrow', 3, 'Triangle', '<script>']) {
    assert.throws(() => validateStrokeMarker(value, 'start'), /Invalid stroke start marker/);
  }
  assert.equal(validateStrokeMarker(undefined, 'start'), 'none');
  for (const marker of STROKE_MARKERS) {
    assert.equal(
      validateStrokeStyle({ markerStart: marker, markerEnd: marker }).markerStart ?? 'none',
      marker,
    );
  }
  const invalid = openLineScene();
  invalid.stroke.markerStart = 'arrow';
  assert.throws(() => validate(invalid.doc), /start marker/);
  assert.match(evaluate(invalid.layer).error, /start marker/);
  assert.throws(() => exportSVG(invalid.doc), /start marker/);
  const rendered = evaluate(openLineScene().layer).path;
  assert.throws(
    () =>
      renderElement(
        { ...rendered, stroke: { ...rendered.stroke, markerStart: 'arrow' } },
        { name: 'L' },
        {},
        '',
        'g',
      ),
    /Invalid stroke start marker/,
  );

  const { doc, layer, stroke } = openLineScene();
  const session = new CommandSession(doc),
    send = (type, payload = {}) => session.dispatch({ ...session.state, type, payload }),
    settings = (value) =>
      send('set-node-settings', { layerId: layer.id, nodeId: stroke.id, settings: value }),
    currentStroke = () => session.snapshot().layers[0].nodes.find((n) => n.id === stroke.id);
  const before = serialize(session.snapshot());
  settings({ markerStart: 'triangle', markerEnd: 'diamond' });
  assert.equal(currentStroke().markerStart, 'triangle');
  assert.equal(currentStroke().markerEnd, 'diamond');
  const edited = serialize(session.snapshot());
  assert.deepEqual(evaluate(session.snapshot().layers[0]).path.stroke.markerStart, 'triangle');
  assert.deepEqual(evaluate(session.snapshot().layers[0]).path.stroke.markerEnd, 'diamond');
  assert.equal(serialize(deserialize(edited)), edited);
  assert.match(
    exportSVG(session.snapshot()),
    /marker-start="url\(#nect-marker-nect-gradient-0-triangle-1\)" marker-end="url\(#nect-marker-nect-gradient-0-diamond-2\)"/,
  );
  send('undo');
  assert.equal(serialize(session.snapshot()), before, 'one Undo restores exact legacy bytes');
  send('redo');
  assert.equal(serialize(session.snapshot()), edited);
  settings({ markerStart: 'none', markerEnd: 'none' });
  assert.equal(Object.hasOwn(currentStroke(), 'markerStart'), false);
  assert.equal(Object.hasOwn(currentStroke(), 'markerEnd'), false);
  assert.equal(serialize(session.snapshot()), before, 'None removes the authored keys exactly');
  assert.throws(() => settings({ markerStart: 'arrow' }), /start marker/);
  assert.equal(serialize(session.snapshot()), before);
  assert.throws(
    () =>
      send('set-node-settings', {
        layerId: layer.id,
        nodeId: layer.nodes.find((n) => n.type === 'Imported Path').id,
        settings: { markerStart: 'triangle' },
      }),
    /Stroke settings require a Stroke node/,
  );
  assert.equal(serialize(session.snapshot()), before);

  const warm = openLineScene();
  assert.equal(evaluate(warm.layer).path.stroke.markerStart, undefined);
  warm.stroke.markerStart = 'triangle';
  assert.equal(evaluate(warm.layer).path.stroke.markerStart, 'triangle');
});

test('Expand Stroke rejects active markers explicitly while accepting None', () => {
  const doc = blankDocument(),
    layer = doc.layers[0],
    output = layer.nodes[0],
    path = node('Imported Path', 40, 60),
    stroke = node('Stroke', 340, 60),
    expand = node('Expand Stroke', 640, 60),
    fill = node('Fill', 940, 60);
  path.rawPath = 'M100 200 L300 200 L400 250';
  stroke.params.width.value = 10;
  layer.nodes = [path, stroke, expand, fill, output];
  connect(layer, path.id, stroke.id, 'path');
  connect(layer, stroke.id, expand.id, 'path');
  connect(layer, expand.id, fill.id, 'path');
  connect(layer, fill.id, output.id, 'path');
  layer.output = output.id;

  assert.equal(evaluate(layer).error, null);
  assert.ok(evaluate(layer).run(expand.id).contours.length);

  const session = new CommandSession(doc),
    send = (type, payload = {}) => session.dispatch({ ...session.state, type, payload }),
    before = serialize(session.snapshot());
  assert.throws(
    () =>
      send('set-node-settings', {
        layerId: layer.id,
        nodeId: stroke.id,
        settings: { markerStart: 'triangle' },
      }),
    /Expand Stroke does not support arrowhead markers/,
  );
  assert.equal(serialize(session.snapshot()), before);

  stroke.markerStart = 'triangle';
  assert.match(evaluate(layer).error, /arrowhead markers/);
  assert.throws(() => evaluate(layer).run(expand.id), /arrowhead markers/);
  assert.throws(() => exportSVG(doc), /arrowhead markers/);
  stroke.markerStart = 'none';
  stroke.markerEnd = 'bar';
  assert.match(evaluate(layer).error, /arrowhead markers/);
  delete stroke.markerStart;
  delete stroke.markerEnd;
  assert.equal(evaluate(layer).error, null);
});

test('SVG import keeps rejecting marker attributes and marker elements', () => {
  const parser = () => new Window().DOMParser;
  assert.throws(
    () => importSVG('<svg><path d="M0 0L10 0" marker-start="url(#m)"/></svg>', parser()),
    /Unsupported SVG attribute: marker-start/,
  );
  assert.throws(
    () => importSVG('<svg><path d="M0 0L10 0" marker-end="url(#m)"/></svg>', parser()),
    /Unsupported SVG attribute: marker-end/,
  );
  assert.throws(
    () =>
      importSVG(
        '<svg><defs><marker id="m"><path d="M0 0L10 5L0 10Z"/></marker></defs><path d="M0 0L10 0"/></svg>',
        parser(),
      ),
    /Unsupported SVG/,
  );
});
