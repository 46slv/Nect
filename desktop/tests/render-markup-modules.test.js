import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createCanvasOverlays } from '../src/canvas-overlays.js';
import { createGraphRender } from '../src/graph-render.js';
import { createInspectorFields } from '../src/inspector-fields.js';
import { createInspectorMarkup } from '../src/inspector-markup.js';

const sourceDir = fileURLToPath(new URL('../src/', import.meta.url));
const read = (name) => fs.readFileSync(sourceDir + name, 'utf8');

test('extracted render modules declare their injected ctx export contract', () => {
  const canvas = createCanvasOverlays({});
  for (const name of [
    'gridOverlay',
    'gridPanel',
    'layoutPanel',
    'guidesPanel',
    'angledGridDisplay',
    'updateAngledGridView',
    'layoutOverlay',
    'guidesOverlay',
    'characterOverlay',
    'textWrapResizeOverlay',
    'objectResizeOverlay',
    'transformOverlay',
    'gradientOverlay',
    'cornerOverlay',
    'canvasOverlay',
    'canvasTextOverlay',
    'canvasSelectionHintMarkup',
    'paintMeasureOverlay',
  ])
    assert.equal(typeof canvas[name], 'function', `canvas-overlays export ${name}`);
  for (const value of Object.values(canvas)) assert.equal(typeof value, 'function');

  const graph = createGraphRender({});
  for (const name of [
    'mountGraphPanJoystick',
    'scheduleWireDraw',
    'drawWires',
    'updateGraphBounds',
    'graphPoint',
    'graphAutoPan',
    'graphOverviewGeometry',
    'updateGraphOverview',
    'moveGraphOverview',
  ])
    assert.equal(typeof graph[name], 'function', `graph-render export ${name}`);
  for (const value of Object.values(graph)) assert.equal(typeof value, 'function');

  const fields = createInspectorFields({});
  for (const name of [
    'booleanField',
    'field',
    'pointBoundsSummary',
    'pointBoundsRow',
    'pointPanel',
    'ownedHandlePolarFields',
    'ownedPointFields',
    'remapFields',
    'maintainedAxis',
  ])
    assert.equal(typeof fields[name], 'function', `inspector-fields export ${name}`);
  for (const value of Object.values(fields)) assert.equal(typeof value, 'function');

  const markup = createInspectorMarkup({});
  for (const name of [
    'nodeHeader',
    'nodeHTML',
    'inspectorMarkup',
    'artworkQuickControlsMarkup',
    'characterControls',
    'nameInput',
    'alignmentPanel',
    'exportPresetPanelMarkup',
    'sourceNavigationPanel',
    'field',
    'pointPanel',
    'remapFields',
  ])
    assert.equal(typeof markup[name], 'function', `inspector-markup export ${name}`);
  for (const value of Object.values(markup)) assert.equal(typeof value, 'function');
});

test('canvas overlays render empty markup safely from minimal read-only ctx', () => {
  const doc = { width: 400, height: 300, layers: [] };
  const layer = { id: 'l1', name: 'Layer', nodes: [], locked: false };
  const ctx = {
    current: () => layer,
    displayDocument: () => doc,
    displayLayer: () => layer,
    history: { doc },
    esc: (s) => String(s ?? ''),
    layerShown: () => true,
    guideSettings: () => ({
      visible: false,
      guides: [],
      locked: false,
      layoutGrid: null,
      gridVisible: false,
      gridSize: 10,
      gridAnchor: 'origin',
      gridAngle: 0,
      gridOpacity: 0.5,
    }),
    resolveGridBasis: () => ({ angle: 0 }),
    layoutGridLines: () => [],
    layoutConfig: () => ({}),
    layoutOpen: false,
    layoutPreview: false,
    snapMatches: [],
    selectedGuide: null,
    tool: 'select',
    penDraft: null,
    canvasTextEdit: null,
    characterEdit: null,
    artworkTarget: null,
    artworkSelection: new Set(),
    selection: new Set(),
    selected: null,
    pointFocus: null,
    pointHover: null,
    penSegmentHover: null,
    drag: null,
    fonts: {},
    renderEvaluation: null,
    characterContext: () => null,
    cornerHandleContext: () => null,
    gradientHandleContext: () => null,
    wrapResizeContext: () => null,
    objectResizeContext: () => [],
    characterOverlay: () => '',
    gradientOverlay: () => '',
    cornerOverlay: () => '',
    textWrapResizeOverlay: () => '',
    objectResizeOverlay: () => '',
  };
  const canvas = createCanvasOverlays(ctx);
  assert.equal(canvas.gridOverlay(), '');
  assert.equal(canvas.guidesOverlay(), '');
  assert.equal(canvas.characterOverlay(null), '');
  assert.equal(canvas.cornerOverlay(null), '');
  assert.equal(canvas.gradientOverlay(), '');
  assert.equal(canvas.canvasOverlay(null, {}), '');
});

test('canvas guide markup preserves existing data attributes', () => {
  const doc = {
    width: 200,
    height: 120,
    layers: [],
    imageAssets: {},
    editor: { visible: true, guides: [{ id: 'g1', axis: 'x', position: 40, locked: false }] },
  };
  const ctx = {
    esc: (s) =>
      String(s ?? '').replace(
        /[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
      ),
    history: { doc },
    displayDocument: () => doc,
    selectedGuide: 'g1',
    layoutOpen: false,
    layoutPreview: false,
    snapMatches: [],
    app: { querySelector: () => null },
  };
  const canvas = createCanvasOverlays(ctx);
  const guides = canvas.guidesOverlay();
  assert.match(guides, /data-guide="g1"/);
  assert.match(guides, /class="editing-guide selected /);
  assert.equal(canvas.gridOverlay(), '');
});

test('graph render reads live viewport state through ctx', () => {
  const previousDocument = globalThis.document;
  const previousWindow = globalThis.window;
  globalThis.document = {
    querySelector: (selector) =>
      selector === '.graph'
        ? { getBoundingClientRect: () => ({ x: 10, y: 20, left: 10, top: 20 }) }
        : null,
  };
  try {
    const ctx = { graphZoom: 2, esc: (s) => String(s ?? ''), current: () => ({ nodes: [] }) };
    const graph = createGraphRender(ctx);
    assert.deepEqual(graph.graphPoint(30, 60), [10, 20]);
    ctx.graphZoom = 4;
    assert.deepEqual(graph.graphPoint(30, 60), [5, 10]);
    assert.equal(graph.graphPoint(10, 20).length, 2);
    assert.equal(graph.edgeVelocity(0, 0, 100), -720);
    assert.equal(graph.edgeVelocity(50, 0, 100), 0);
    assert.equal(graph.edgeVelocity(100, 0, 100), 720);
  } finally {
    globalThis.document = previousDocument;
    globalThis.window = previousWindow;
  }
});

test('inspector fields use numeric registry schema helpers directly', () => {
  const node = {
    id: 'n1',
    type: 'Circle',
    name: 'Circle',
    params: { radius: { type: 'Scalar', value: 12 } },
    points: [],
    contours: [],
    units: [],
  };
  const fields = createInspectorFields({
    current: () => ({ ...node, id: 'layer', nodes: [node], locked: false }),
    esc: (s) =>
      String(s ?? '').replace(
        /[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
      ),
    isTransform: () => false,
    workspaceIcon: () => '<svg/>',
    renderEvaluation: null,
  });
  const control = fields.booleanField(
    { id: 'n1', type: 'Circle', name: 'Circle' },
    'visible',
    { type: 'Boolean', value: true },
    'Visible',
    false,
  );
  assert.match(control, /data-value type="checkbox" checked/);
  const numeric = fields.field(node, 'radius', node.params.radius);
  assert.match(numeric, /class="field "/);
  assert.match(numeric, /data-node="n1" data-key="radius" data-type="Scalar"/);
  assert.match(numeric, /data-scrub-step="1"/);
  assert.match(numeric, /data-value data-axis="0" value="12"/);
  const bounds = fields.pointBoundsRow(node, {
    state: 'ready',
    count: 1,
    values: { minX: 1, maxX: 2, width: 1, minY: 3, maxY: 4, height: 1 },
  });
  assert.match(bounds, /data-point-bounds="n1"/);
  assert.match(bounds, /data-point-bound="minX"/);
});

test('inspector markup renders the empty composition and layer name from ctx', () => {
  const output = {
    id: 'output-1',
    type: 'Output',
    params: { path: { type: 'PaintedPath', value: null, expression: '' } },
  };
  const layer = {
    id: 'layer-1',
    name: 'Layer <1>',
    nodes: [output],
    output: 'output-1',
    allowEmptyOutput: true,
    locked: false,
  };
  const ctx = {
    esc: (s) =>
      String(s ?? '').replace(
        /[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
      ),
    current: () => layer,
    history: { doc: { layers: [layer] } },
    displayLayer: () => layer,
    nodeDisplayName: (n) => n.name,
    nodeTypeLabel: (type) => type,
    outputType: () => 'Path',
    sourceRoot: () => null,
    sameSourceRoot: () => true,
    sourcePicker: null,
    sourceReturn: null,
    selectedNode: () => undefined,
    penDraft: null,
    artworkTarget: null,
    artworkSelection: new Set(),
    selection: new Set(),
    nameEdit: { value: 'Layer 1' },
  };
  const markup = createInspectorMarkup(ctx);
  assert.equal(
    markup.nameInput('layer', 'layer-1'),
    '<input class="inline-name" data-rename-name="layer-1" aria-label="Layer name" value="Layer 1" maxlength="100000" spellcheck="false">',
  );
  const html = markup.inspectorMarkup(null, layer, null, [], null, null);
  assert.match(html, /<h3>Empty composition<\/h3>/);
  assert.match(html, /data-layer-name/);
  assert.match(html, /value="Layer &lt;1&gt;"/);
  assert.match(html, /aria-label="Source editing"/);
});

test('extracted modules never import main.js and the import graph has no new cycles', () => {
  for (const file of [
    'canvas-overlays.js',
    'graph-render.js',
    'inspector-fields.js',
    'inspector-markup.js',
  ]) {
    assert.doesNotMatch(read(file), /from\s+['"](?:\.\/)?main\.js['"]/);
  }
  const script = fileURLToPath(new URL('../scripts/check-import-cycles.mjs', import.meta.url));
  const output = execFileSync(process.execPath, [script], { encoding: 'utf8' });
  assert.match(output, /0 new cycles/);
});
