import { openDOMPanel } from './helpers/dom-workspace-controls.js';
import test from 'node:test';
import { resolveMainRelativeImports } from './helpers/main-data-url.js';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { Window } from 'happy-dom';
// Load geometry before a synthetic browser global exists: geometry remains headless.
import { blankDocument, blankLayer, node, connect, serialize } from '../src/core.js';

test('stroke marker controls: graph card, Inspector, presets, Undo/Redo, lock, Quick Properties and Expand Stroke warning', async () => {
  const win = new Window({ url: 'http://localhost:5173' });
  win.document.body.innerHTML = '<div id="app"></div>';
  let pending = [];
  for (const key of ['window', 'document', 'HTMLElement', 'DOMPoint', 'MutationObserver'])
    globalThis[key] = win[key];
  globalThis.requestAnimationFrame = (fn) => {
    pending.push(fn);
    return pending.length;
  };
  const flush = () => {
    const jobs = pending;
    pending = [];
    jobs.forEach((fn) => fn(0));
  };
  globalThis.DOMPoint = class {
    constructor(x, y) {
      this.x = x;
      this.y = y;
    }
    matrixTransform() {
      return this;
    }
  };
  win.SVGElement.prototype.getScreenCTM = () => ({ inverse: () => ({}) });
  globalThis.fetch = async () => ({
    ok: true,
    arrayBuffer: async () => {
      let b = await fs.readFile(new URL('../public/fonts/DejaVuSans.ttf', import.meta.url));
      return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
    },
  });
  let source = await fs.readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  source = source
    .replace("import './style.css';", '')
    .replace(
      /from '(\.\/[^']+)'/g,
      (_, path) => `from '${new URL('../src/' + path.slice(2), import.meta.url)}'`,
    );
  source = resolveMainRelativeImports(source);
  await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  await new Promise((r) => setTimeout(r, 100));
  flush();
  const tick = async (ms = 12) => {
    await new Promise((r) => setTimeout(r, ms));
    flush();
  };
  const change = async (el, value) => {
    el.value = value;
    el.dispatchEvent(new win.Event('change', { bubbles: true }));
    await tick();
  };
  const add = async (type) => {
    const select = document.querySelector('#add-node');
    await change(select, type);
    return win.nect.document.layers[0].nodes.at(-1).id;
  };
  const stroke = await add('Stroke');
  const currentStroke = () => win.nect.document.layers[0].nodes.find((n) => n.id === stroke);
  const control = (key, scope = '.graph') =>
    document.querySelector(`${scope} [data-stroke-marker-${key}="${stroke}"]`);

  assert.ok(control('start'), 'graph card has a Start marker select');
  assert.ok(control('end'), 'graph card has an End marker select');
  assert.deepEqual(
    [...control('start').options].map((option) => option.value),
    ['none', 'triangle', 'open', 'circle', 'square', 'diamond', 'bar'],
  );
  assert.equal(control('start').value, 'none');
  assert.equal(control('end').value, 'none');
  assert.equal(control('start').getAttribute('aria-label'), 'Stroke start marker');
  assert.equal(control('end').getAttribute('aria-label'), 'Stroke end marker');

  await change(control('start'), 'triangle');
  assert.equal(currentStroke().markerStart, 'triangle');
  assert.equal(currentStroke().markerEnd, undefined);
  await change(control('end'), 'open');
  assert.equal(currentStroke().markerEnd, 'open');
  const withMarkers = serialize(win.nect.document);

  // Presets change dash/cap only and never clear arrowheads.
  const preset = () => document.querySelector(`.graph [data-stroke-preset="${stroke}"]`);
  await change(preset(), 'dashed');
  assert.deepEqual(currentStroke().strokeDash, [12, 6]);
  assert.equal(currentStroke().markerStart, 'triangle');
  assert.equal(currentStroke().markerEnd, 'open');
  await change(preset(), 'dotted');
  assert.deepEqual(currentStroke().strokeDash, [0, 8]);
  assert.equal(currentStroke().markerStart, 'triangle');
  assert.equal(currentStroke().markerEnd, 'open');
  await change(preset(), 'solid');
  assert.equal(currentStroke().markerStart, 'triangle');
  assert.equal(currentStroke().markerEnd, 'open');

  // Each preset and marker change is one Undo/Redo command.
  document.querySelector('[data-action="undo"]').click();
  await tick();
  assert.deepEqual(currentStroke().strokeDash, [0, 8]);
  assert.equal(currentStroke().markerStart, 'triangle');
  assert.equal(currentStroke().markerEnd, 'open');
  document.querySelector('[data-action="redo"]').click();
  await tick();
  assert.deepEqual(currentStroke().strokeDash, []);
  assert.equal(currentStroke().markerStart, 'triangle');
  assert.equal(currentStroke().markerEnd, 'open');
  // Undo the solid, dotted and dashed presets, then the marker edits.
  for (let index = 0; index < 3; index++) {
    document.querySelector('[data-action="undo"]').click();
    await tick();
  }
  assert.equal(currentStroke().markerStart, 'triangle');
  assert.equal(currentStroke().markerEnd, 'open');
  assert.equal(currentStroke().markerEnd, 'open');
  assert.equal(currentStroke().markerStart, 'triangle');
  document.querySelector('[data-action="undo"]').click();
  await tick();
  assert.equal(currentStroke().markerEnd, undefined);
  assert.equal(currentStroke().markerStart, 'triangle');
  document.querySelector('[data-action="undo"]').click();
  await tick();
  assert.equal(currentStroke().markerStart, undefined);
  assert.equal(serialize(win.nect.document).includes('markerStart'), false);
  document.querySelector('[data-action="redo"]').click();
  await tick();
  assert.equal(currentStroke().markerStart, 'triangle');

  // The Inspector mirrors the same controls.
  openDOMPanel(document, 'inspector');
  await tick();
  const strokeHeader = document.querySelector(`.graph .node[data-id="${stroke}"] .node-head`);
  strokeHeader?.click();
  await tick();
  const inspectorStart = control('start', '.inspector-body');
  const inspectorEnd = control('end', '.inspector-body');
  assert.ok(inspectorStart && inspectorEnd, 'Inspector exposes both marker selects');
  assert.equal(inspectorStart.querySelector('option[selected]').value, 'triangle');
  await change(inspectorEnd, 'diamond');
  assert.equal(currentStroke().markerEnd, 'diamond');

  // Layer lock blocks marker edits.
  const layer = win.nect.document.layers[0].id;
  openDOMPanel(document, 'layers');
  document.querySelector(`[data-layer-lock="${layer}"]`).click();
  await tick();
  openDOMPanel(document, 'inspector');
  await tick();
  const lockedMarkers = [currentStroke().markerStart, currentStroke().markerEnd];
  await change(control('start', '.graph'), 'circle');
  assert.deepEqual([currentStroke().markerStart, currentStroke().markerEnd], lockedMarkers);
  document.querySelector(`[data-layer-lock="${layer}"]`).click();
  await tick();

  // Quick Properties on selected artwork exposes the same Stroke marker controls.
  const artwork = blankDocument();
  artwork.schemaVersion = 54;
  const artLayer = blankLayer('Arrow artwork');
  const curve = node('Curve', 40, 80);
  const artStroke = node('Stroke', 340, 80);
  const artOutput = artLayer.nodes[0];
  curve.params.closed.value = false;
  curve.points = [
    { ...curve.points[0], position: { ...curve.points[0].position, value: [120, 300] } },
    { ...curve.points[1], position: { ...curve.points[1].position, value: [300, 140] } },
    { ...curve.points[2], position: { ...curve.points[2].position, value: [480, 280] } },
  ];
  artStroke.params.color.value = { hex: '#1f4e79', alpha: 1 };
  artStroke.params.width.value = 8;
  artStroke.markerStart = 'diamond';
  artStroke.markerEnd = 'bar';
  artLayer.nodes = [curve, artStroke, artOutput];
  connect(artLayer, curve.id, artStroke.id, 'path');
  connect(artLayer, artStroke.id, artOutput.id, 'path');
  artLayer.output = artOutput.id;
  artwork.layers = [artLayer];
  win.nect.load(serialize(artwork));
  await tick(30);
  openDOMPanel(document, 'layers');
  await tick();
  document.querySelector(`[data-select-layer="${artLayer.id}"]`).click();
  await tick(30);
  openDOMPanel(document, 'inspector');
  await tick(30);
  const quickSection = () =>
    document.querySelector('.inspector-body [data-quick-section="stroke"]');
  const quick = document.querySelector('.inspector-body [data-quick-controls="supported"]');
  assert.ok(quick, 'Quick Properties supports the Curve + Stroke route');
  const section = quickSection();
  assert.ok(section, 'Quick Properties renders the Stroke section');
  const quickStart = section.querySelector(`[data-stroke-marker-start="${artStroke.id}"]`);
  const quickEnd = section.querySelector(`[data-stroke-marker-end="${artStroke.id}"]`);
  assert.ok(quickStart && quickEnd, 'Quick Properties includes Start/End marker selects');
  assert.equal(quickStart.querySelector('option[selected]').value, 'diamond');
  assert.equal(quickEnd.querySelector('option[selected]').value, 'bar');
  const artNode = () =>
    win.nect.document.layers
      .find((l) => l.id === artLayer.id)
      .nodes.find((n) => n.id === artStroke.id);
  await change(quickStart, 'square');
  assert.equal(artNode().markerStart, 'square');
  assert.equal(artNode().markerEnd, 'bar');
  assert.equal(
    quickSection().querySelector(`[data-stroke-marker-start="${artStroke.id}"] option[selected]`)
      .value,
    'square',
  );
  const quickStartBeforePreset = artNode().markerStart;
  await change(quickSection().querySelector(`[data-stroke-preset="${artStroke.id}"]`), 'dashed');
  assert.deepEqual(artNode().strokeDash, [12, 6]);
  assert.equal(artNode().markerStart, quickStartBeforePreset);
  assert.equal(artNode().markerEnd, 'bar');
  document.querySelector('[data-action="undo"]').click();
  await tick(30);
  assert.equal(artNode().markerStart, 'square');
  assert.equal(artNode().strokeDash, undefined);
  document.querySelector('[data-action="undo"]').click();
  await tick(30);
  assert.equal(artNode().markerStart, 'diamond');

  // Expand Stroke guard message is rendered in the Inspector warnings.
  const guard = blankDocument();
  guard.schemaVersion = 54;
  const guardLayer = blankLayer('Arrow guard');
  const guardPath = node('Imported Path', 40, 80);
  const guardStroke = node('Stroke', 340, 80);
  const guardExpand = node('Expand Stroke', 640, 80);
  const guardFill = node('Fill', 940, 80);
  const guardOutput = guardLayer.nodes[0];
  guardPath.rawPath = 'M100 200 L300 200';
  guardStroke.params.width.value = 8;
  guardStroke.markerStart = 'triangle';
  guardLayer.nodes = [guardPath, guardStroke, guardExpand, guardFill, guardOutput];
  connect(guardLayer, guardPath.id, guardStroke.id, 'path');
  connect(guardLayer, guardStroke.id, guardExpand.id, 'path');
  connect(guardLayer, guardExpand.id, guardFill.id, 'path');
  connect(guardLayer, guardFill.id, guardOutput.id, 'path');
  guardLayer.output = guardOutput.id;
  guard.layers = [guardLayer];
  win.nect.load(serialize(guard));
  await tick(40);
  openDOMPanel(document, 'inspector');
  await tick(30);
  const warning = [...document.querySelectorAll('.inspector-body .warning')]
    .map((node) => node.textContent)
    .join('\n');
  assert.match(warning, /Expand Stroke does not support arrowhead markers/);
  assert.equal(
    serialize(win.nect.document).includes('"markerStart": "triangle"'),
    true,
    'invalid expansion is diagnosed without mutating authored marker state',
  );
  win.happyDOM.abort();
});
