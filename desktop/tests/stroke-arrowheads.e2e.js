import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { blankDocument, blankLayer, node, connect, serialize, exportSVG } from '../src/core.js';
import { ensureWorkspacePanel } from './helpers/workspace-panels.js';
import { activateCommand } from './command-menu-actions.js';

function styledStrokeStroke(name, rawPath, style) {
  const layer = blankLayer(name),
    path = node('Imported Path', 40, 60),
    stroke = node('Stroke', 340, 60),
    output = layer.nodes[0];
  path.rawPath = rawPath;
  stroke.params.width.value = style.width;
  stroke.params.color.value = { hex: style.hex, alpha: style.alpha ?? 1 };
  if (style.cap) stroke.strokeCap = style.cap;
  if (style.join) stroke.strokeJoin = style.join;
  if (style.dash) stroke.strokeDash = style.dash;
  if (style.markerStart) stroke.markerStart = style.markerStart;
  if (style.markerEnd) stroke.markerEnd = style.markerEnd;
  layer.nodes = [path, stroke, output];
  connect(layer, path.id, stroke.id, 'path');
  connect(layer, stroke.id, output.id, 'path');
  layer.output = output.id;
  return { layer, path, stroke, output };
}

function multiPathLayer(name, style) {
  const layer = blankLayer(name),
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
    point('m1', 560, 70),
    point('m2', 800, 70),
    point('m3', 620, 130),
    point('m4', 740, 130),
    point('m5', 740, 230),
    point('m6', 620, 230),
  ];
  path.contours = [
    { id: 'mc1', closed: false, points: ['m1', 'm2'] },
    { id: 'mc2', closed: true, points: ['m3', 'm4', 'm5', 'm6'] },
  ];
  path.units = [{ id: 'mu1', contours: ['mc1', 'mc2'] }];
  stroke.params.width.value = style.width;
  stroke.params.color.value = { hex: style.hex, alpha: style.alpha ?? 1 };
  if (style.markerStart) stroke.markerStart = style.markerStart;
  if (style.markerEnd) stroke.markerEnd = style.markerEnd;
  layer.nodes = [path, stroke, output];
  connect(layer, path.id, stroke.id, 'path');
  connect(layer, stroke.id, output.id, 'path');
  layer.output = output.id;
  return { layer, path, stroke, output };
}

// Visual composition: open curve / straight / dashed with distinct markers,
// plus closed-only and mixed paths that must not mark closed contours.
const mainDoc = blankDocument();
mainDoc.schemaVersion = 54;
mainDoc.layers = [];
const curveLayer = styledStrokeStroke('Arrow curve', 'M110 300 C 210 150 330 380 450 220', {
  width: 8,
  hex: '#1f4e79',
  alpha: 0.9,
  cap: 'round',
  join: 'round',
  markerStart: 'triangle',
  markerEnd: 'open',
});
const lineLayer = styledStrokeStroke('Arrow line', 'M110 400 L450 400', {
  width: 6,
  hex: '#c2410c',
  markerStart: 'circle',
  markerEnd: 'bar',
});
const dashedLayer = styledStrokeStroke('Arrow dashed', 'M110 470 L450 470', {
  width: 5,
  hex: '#0f766e',
  alpha: 0.65,
  cap: 'round',
  dash: [16, 10],
  markerStart: 'square',
  markerEnd: 'diamond',
});
const closedLayer = styledStrokeStroke('Closed only', 'M560 300 L800 300 L800 460 L560 460 Z', {
  width: 8,
  hex: '#1f4e79',
  alpha: 0.9,
  markerStart: 'triangle',
  markerEnd: 'open',
});
const mixedLayer = multiPathLayer('Mixed path', {
  width: 8,
  hex: '#7c3aed',
  markerStart: 'triangle',
  markerEnd: 'open',
});
mainDoc.layers = [
  curveLayer.layer,
  lineLayer.layer,
  dashedLayer.layer,
  closedLayer.layer,
  mixedLayer.layer,
];

// Pixel-level document for geometry, direction, alpha and width scaling.
const pixelDoc = blankDocument();
pixelDoc.schemaVersion = 54;
pixelDoc.width = 400;
pixelDoc.height = 400;
pixelDoc.layers = [];
const alphaLine = styledStrokeStroke('Alpha triangle', 'M100 100 L300 100', {
  width: 10,
  hex: '#000000',
  alpha: 0.5,
  markerStart: 'triangle',
  markerEnd: 'open',
});
const wideLine = styledStrokeStroke('Wide red', 'M100 200 L300 200', {
  width: 20,
  hex: '#d62828',
  markerStart: 'triangle',
  markerEnd: 'triangle',
});
const dashedMarkers = styledStrokeStroke('Dashed teal', 'M100 300 L300 300', {
  width: 6,
  hex: '#0f766e',
  dash: [12, 6],
  markerStart: 'square',
  markerEnd: 'bar',
});
const pixelClosed = styledStrokeStroke('Pixel closed', 'M60 340 L160 340 L160 390 L60 390 Z', {
  width: 8,
  hex: '#1f4e79',
  markerStart: 'triangle',
  markerEnd: 'open',
});
pixelDoc.layers = [alphaLine.layer, wideLine.layer, dashedMarkers.layer, pixelClosed.layer];

// UI Quick Properties + Inspector interaction document.
const uiDoc = blankDocument();
uiDoc.schemaVersion = 54;
const uiLayer = blankLayer('Arrow artwork');
const uiCurve = node('Curve', 40, 80);
const uiStroke = node('Stroke', 340, 80);
const uiOutput = uiLayer.nodes[0];
uiCurve.params.closed.value = false;
uiCurve.points = [
  { ...uiCurve.points[0], position: { ...uiCurve.points[0].position, value: [120, 300] } },
  { ...uiCurve.points[1], position: { ...uiCurve.points[1].position, value: [300, 140] } },
  { ...uiCurve.points[2], position: { ...uiCurve.points[2].position, value: [480, 280] } },
];
uiStroke.params.color.value = { hex: '#1f4e79', alpha: 1 };
uiStroke.params.width.value = 8;
uiLayer.nodes = [uiCurve, uiStroke, uiOutput];
connect(uiLayer, uiCurve.id, uiStroke.id, 'path');
connect(uiLayer, uiStroke.id, uiOutput.id, 'path');
uiLayer.output = uiOutput.id;
uiDoc.layers = [uiLayer];

// Expand Stroke guard document.
const guardDoc = blankDocument();
guardDoc.schemaVersion = 54;
const guardLayer = blankLayer('Expand guard');
const guardPath = node('Imported Path', 40, 80);
const guardStroke = node('Stroke', 340, 80);
const guardExpand = node('Expand Stroke', 640, 80);
const guardFill = node('Fill', 940, 80);
const guardOutput = guardLayer.nodes[0];
guardPath.rawPath = 'M100 200 L300 200';
guardStroke.params.width.value = 8;
guardStroke.params.color.value = { hex: '#1f4e79', alpha: 1 };
guardLayer.nodes = [guardPath, guardStroke, guardExpand, guardFill, guardOutput];
connect(guardLayer, guardPath.id, guardStroke.id, 'path');
connect(guardLayer, guardStroke.id, guardExpand.id, 'path');
connect(guardLayer, guardExpand.id, guardFill.id, 'path');
connect(guardLayer, guardFill.id, guardOutput.id, 'path');
guardLayer.output = guardOutput.id;
guardDoc.layers = [guardLayer];

const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (process.platform === 'win32'
      ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
      : '/usr/bin/chromium'),
  headless: true,
  chromiumSandbox: true,
});
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } }),
  errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('dialog', (dialog) => dialog.accept());

const load = async (doc) => {
  await page.evaluate((text) => window.nect.load(text), serialize(doc));
  await page.waitForTimeout(80);
};
const settle = () => page.waitForTimeout(80);
const exported = () => page.evaluate(() => window.nect.export());
const docState = () => page.evaluate(() => window.nect.document);
const downloadBytes = async (action) => {
  const pending = page.waitForEvent('download');
  await activateCommand(page, action);
  const download = await pending;
  return fs.readFile(await download.path());
};
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const probePixels = async (bytes, points) =>
  page.evaluate(
    async ({ base64, points }) => {
      const binary = atob(base64),
        data = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index++) data[index] = binary.charCodeAt(index);
      const url = URL.createObjectURL(new Blob([data], { type: 'image/png' })),
        image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0);
      try {
        return {
          size: [canvas.width, canvas.height],
          pixels: points.map(([x, y]) => Array.from(context.getImageData(x, y, 1, 1).data)),
        };
      } finally {
        URL.revokeObjectURL(url);
      }
    },
    { base64: bytes.toString('base64'), points },
  );

try {
  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:5173');
  await page.waitForFunction(() => typeof window.nect?.load === 'function');

  // 1. Canvas DOM, SVG export and deterministic marker definitions agree.
  await load(mainDoc);
  await settle();
  const canvas = await page.evaluate(() => ({
    markers: [...document.querySelectorAll('.artboard marker')].map((marker) => ({
      id: marker.id,
      markerUnits: marker.getAttribute('markerUnits'),
      orient: marker.getAttribute('orient'),
      viewBox: marker.getAttribute('viewBox'),
      html: marker.outerHTML,
    })),
    shapes: [...document.querySelectorAll('.artboard .shape')].map((shape) => ({
      layer: shape.getAttribute('data-layer'),
      d: shape.getAttribute('d'),
      markerStart: shape.getAttribute('marker-start'),
      markerEnd: shape.getAttribute('marker-end'),
      strokeWidth: shape.getAttribute('stroke-width'),
    })),
    overlays: [...document.querySelectorAll('.artboard path[marker-start]:not(.shape)')].map(
      (shape) => ({
        d: shape.getAttribute('d'),
        fill: shape.getAttribute('fill'),
        stroke: shape.getAttribute('stroke'),
        strokeWidth: shape.getAttribute('stroke-width'),
        markerStart: shape.getAttribute('marker-start'),
        markerEnd: shape.getAttribute('marker-end'),
      }),
    ),
  }));
  assert.equal(canvas.markers.length, 8, 'two markers per open-marked layer');
  const canvasIds = canvas.markers.map((marker) => marker.id);
  assert.equal(new Set(canvasIds).size, 8, 'canvas marker IDs are unique');
  for (const marker of canvas.markers) {
    assert.equal(marker.markerUnits, 'strokeWidth');
    assert.equal(marker.orient, 'auto-start-reverse');
    assert.equal(marker.viewBox, '0 0 10 10');
  }
  const shape = (layer) => canvas.shapes.find((entry) => entry.layer === layer.id);
  for (const marked of [curveLayer, lineLayer, dashedLayer]) {
    const rendered = shape(marked.layer);
    assert.ok(rendered, `${marked.layer.name} rendered on canvas`);
    assert.match(rendered.markerStart, /^url\(#nect-marker-/);
    assert.match(rendered.markerEnd, /^url\(#nect-marker-/);
    for (const reference of [rendered.markerStart, rendered.markerEnd])
      assert.ok(canvasIds.includes(reference.slice(5, -1)), `${reference} resolves`);
  }
  assert.equal(shape(curveLayer.layer).strokeWidth, '8');
  assert.equal(shape(lineLayer.layer).strokeWidth, '6');
  assert.equal(shape(dashedLayer.layer).strokeWidth, '5');
  const closedShape = shape(closedLayer.layer);
  assert.ok(closedShape, 'closed-only path still renders');
  assert.equal(closedShape.markerStart, null, 'closed-only contour has no start marker');
  assert.equal(closedShape.markerEnd, null, 'closed-only contour has no end marker');
  const mixedShape = shape(mixedLayer.layer);
  assert.equal(mixedShape.markerStart, null, 'mixed main path carries no marker attributes');
  assert.equal(mixedShape.markerEnd, null);
  assert.equal(canvas.overlays.length, 1, 'only the open contour of the mixed path is marked');
  assert.equal(canvas.overlays[0].d, 'M560,70h240');
  assert.equal(canvas.overlays[0].fill, 'none');
  assert.equal(canvas.overlays[0].stroke, 'none');
  assert.equal(canvas.overlays[0].strokeWidth, '8');
  assert.match(canvas.overlays[0].markerStart, /^url\(#nect-marker-/);
  assert.match(canvas.overlays[0].markerEnd, /^url\(#nect-marker-/);
  assert.match(
    canvas.markers.find((marker) => marker.id === canvasIds[0]).html,
    /fill="#1f4e79" fill-opacity="0.9"/,
  );
  assert.match(
    canvas.markers.find((marker) => marker.id === canvasIds[1]).html,
    /stroke="#1f4e79" stroke-opacity="0.9"/,
  );

  const mainSvg = await exported();
  assert.equal(mainSvg, exportSVG(mainDoc), 'exported SVG matches the headless renderer bytes');
  const svgIds = [...mainSvg.matchAll(/<marker id="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(svgIds, canvasIds, 'canvas and SVG use identical marker IDs');
  assert.equal(svgIds.length, 8);
  assert.equal((mainSvg.match(/marker-start="url/g) || []).length, 4, '3 paths + 1 overlay');
  assert.equal((mainSvg.match(/marker-end="url/g) || []).length, 4);
  assert.match(
    mainSvg,
    /id="nect-marker-nect-gradient-2-square-\d+"[^>]*>.*?fill="#0f766e" fill-opacity="0.65"/,
  );
  assert.match(
    mainSvg,
    /stroke-dasharray="16 10" stroke-dashoffset="0" marker-start="url\(#nect-marker-nect-gradient-2-square-\d+\)" marker-end="url\(#nect-marker-nect-gradient-2-diamond-\d+\)"/,
  );
  assert.equal(new RegExp(`<path  data-layer="Closed only"`).test(mainSvg), true);
  assert.match(
    mainSvg,
    /<path  data-layer="Closed only" d="[^"]+" fill="none" fill-rule="nonzero" stroke="#1f4e79"[^>]*\/>/,
  );
  const closedTag = mainSvg.match(/<path  data-layer="Closed only"[^>]*\/>/)[0];
  assert.equal(closedTag.includes('marker-start'), false);
  assert.equal(closedTag.includes('marker-end'), false);

  // 2. Save JSON / reopen keeps marker settings and exact SVG bytes.
  const savedState = await page.evaluate(() => JSON.stringify(window.nect.snapshot()));
  await page.reload();
  await page.waitForFunction(() => typeof window.nect?.load === 'function');
  await page.evaluate((text) => window.nect.load(text), savedState);
  await page.waitForTimeout(100);
  assert.equal(await exported(), mainSvg, 'reopened JSON exports identical SVG bytes');
  const reopened = await docState();
  assert.equal(
    reopened.layers[0].nodes.find((entry) => entry.type === 'Stroke').markerStart,
    'triangle',
  );
  assert.equal(reopened.layers[0].nodes.find((entry) => entry.type === 'Stroke').markerEnd, 'open');
  assert.ok((await page.locator('.artboard marker').count()) === 8);

  // 3. SVG / PNG export parity and marker geometry, direction, alpha, width scaling.
  await load(pixelDoc);
  await settle();
  const pixelSvg = await exported();
  assert.equal(pixelSvg, exportSVG(pixelDoc));
  const expectedPng = await page.evaluate(async (svg) => {
    const { rasterizeSVG } = await import('/src/raster.js');
    const blob = await rasterizeSVG(svg, { width: 400, height: 400 });
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  }, pixelSvg);
  const actualPng = await downloadBytes('export-png');
  assert.equal(
    sha256(actualPng),
    sha256(Buffer.from(expectedPng)),
    'PNG export bytes match rasterizing the exported SVG',
  );
  const probes = await probePixels(actualPng, [
    [105, 92],
    [125, 92],
    [285, 93],
    [285, 107],
    [310, 100],
    [140, 86],
    [140, 186],
    [100, 292],
    [300, 292],
    [290, 292],
    [50, 340],
  ]);
  assert.deepEqual(probes.size, [400, 400]);
  const [
    startNarrow,
    startWide,
    endArmTop,
    endArmBottom,
    endBeyond,
    narrowSmall,
    wideLarge,
    squareStart,
    barEnd,
    barNeighbor,
    closedOutside,
  ] = probes.pixels;
  assert.equal(startNarrow[3], 0, 'start triangle narrows toward its outward tip');
  assert.ok(startWide[3] > 90 && startWide[3] < 170, `start triangle follows alpha: ${startWide}`);
  assert.equal(startWide[0], 0, 'marker fill uses the stroke color');
  assert.ok(endArmTop[3] > 90, `end open arrow arm is drawn behind the endpoint: ${endArmTop}`);
  assert.ok(endArmBottom[3] > 90, `end open arrow lower arm is drawn: ${endArmBottom}`);
  assert.equal(endBeyond[3], 0, 'end marker never points beyond the path endpoint');
  assert.equal(narrowSmall[3], 0, 'width 10 triangle does not reach far from the tip');
  assert.ok(wideLarge[3] > 240, 'width 20 triangle scales with strokeWidth');
  assert.deepEqual(wideLarge.slice(0, 3), [214, 40, 40], 'marker adopts changed stroke color');
  assert.deepEqual(squareStart.slice(0, 3), [15, 118, 110], 'square marker follows teal stroke');
  assert.equal(squareStart[3], 255);
  assert.deepEqual(barEnd.slice(0, 3), [15, 118, 110], 'bar marker follows teal stroke');
  assert.equal(barNeighbor[3], 0, 'bar marker is narrow around its center');
  assert.equal(closedOutside[3], 0, 'closed-only path draws no arrowhead outside the contour');

  // 4. Real UI: Quick Properties / Inspector selects, presets, Undo/Redo.
  await load(uiDoc);
  await ensureWorkspacePanel(page, 'layers');
  await settle();
  await page.locator(`[data-select-layer="${uiLayer.id}"]`).click();
  await settle();
  await ensureWorkspacePanel(page, 'inspector');
  await settle();
  const quickSelect = (key) =>
    page.locator(
      `.inspector-body [data-quick-section="stroke"] [data-stroke-marker-${key}="${uiStroke.id}"]`,
    );
  await quickSelect('start').selectOption('triangle');
  await page.waitForFunction(
    (id) =>
      window.nect.document.layers[0].nodes.find((entry) => entry.id === id)?.markerStart ===
      'triangle',
    uiStroke.id,
  );
  await quickSelect('end').selectOption('open');
  await page.waitForFunction(
    (id) =>
      window.nect.document.layers[0].nodes.find((entry) => entry.id === id)?.markerEnd === 'open',
    uiStroke.id,
  );
  assert.equal(await page.locator('.artboard marker').count(), 2);
  assert.ok(
    (await page.locator('.artboard path[marker-start][marker-end]').count()) === 1,
    'Quick Properties edit immediately renders arrowheads on canvas',
  );
  const quickSvg = await exported();
  assert.match(quickSvg, /marker-start="url\(#nect-marker-nect-gradient-0-triangle-1\)"/);
  assert.match(quickSvg, /marker-end="url\(#nect-marker-nect-gradient-0-open-2\)"/);
  await page.locator('[data-quick-section="stroke"] [data-stroke-preset]').selectOption('dashed');
  await page.waitForFunction((id) => {
    const stroke = window.nect.document.layers[0].nodes.find((entry) => entry.id === id);
    return (
      stroke?.strokeDash?.length === 2 &&
      stroke.markerStart === 'triangle' &&
      stroke.markerEnd === 'open'
    );
  }, uiStroke.id);
  await page.locator('[data-action="undo"]').click();
  await settle();
  assert.equal(
    (await docState()).layers[0].nodes.find((n) => n.id === uiStroke.id).strokeDash,
    undefined,
  );
  assert.equal(
    (await docState()).layers[0].nodes.find((n) => n.id === uiStroke.id).markerStart,
    'triangle',
  );
  await page.locator('[data-action="redo"]').click();
  await settle();
  assert.deepEqual(
    (await docState()).layers[0].nodes.find((n) => n.id === uiStroke.id).strokeDash,
    [12, 6],
  );
  assert.equal(
    (await docState()).layers[0].nodes.find((n) => n.id === uiStroke.id).markerEnd,
    'open',
  );

  // Inspector node controls mirror the quick controls and remain one-Undo edits.
  await page.locator(`.graph .node[data-id="${uiStroke.id}"] .node-head`).click();
  await settle();
  const inspectorStart = page.locator(
    `.inspector-body [data-stroke-marker-start="${uiStroke.id}"]`,
  );
  const inspectorEnd = page.locator(`.inspector-body [data-stroke-marker-end="${uiStroke.id}"]`);
  assert.ok((await inspectorStart.count()) === 1);
  assert.ok((await inspectorEnd.count()) === 1);
  assert.equal(await inspectorStart.inputValue(), 'triangle');
  assert.equal(await inspectorEnd.inputValue(), 'open');
  await inspectorEnd.selectOption('diamond');
  await page.waitForFunction(
    (id) =>
      window.nect.document.layers[0].nodes.find((entry) => entry.id === id)?.markerEnd ===
      'diamond',
    uiStroke.id,
  );
  await page.locator('[data-action="undo"]').click();
  await settle();
  assert.equal(
    (await docState()).layers[0].nodes.find((n) => n.id === uiStroke.id).markerEnd,
    'open',
  );

  // 5. Expand Stroke guard: rejected edit from a valid graph, visible warning
  // for a pre-existing marker state, and recovery by clearing markers.
  await load(guardDoc);
  await ensureWorkspacePanel(page, 'inspector');
  await settle();
  assert.equal(await page.evaluate(() => window.nect.evaluate().error), null);
  const guardBefore = await page.evaluate(() => JSON.stringify(window.nect.document));
  const guardEnd = page.locator(`.graph [data-stroke-marker-end="${guardStroke.id}"]`);
  await guardEnd.selectOption('bar');
  await settle();
  assert.equal(
    await page.evaluate(
      (id) =>
        window.nect.document.layers.flatMap((layer) => layer.nodes).find((entry) => entry.id === id)
          .markerEnd,
      guardStroke.id,
    ),
    undefined,
    'rejected marker edit does not mutate the document',
  );
  assert.match(
    await page.locator('.status .message').textContent(),
    /Expand Stroke does not support arrowhead markers/,
  );
  assert.equal(
    JSON.stringify(
      JSON.parse(await page.evaluate(() => JSON.stringify(window.nect.document))).layers,
    ),
    JSON.stringify(JSON.parse(guardBefore).layers),
  );
  const guardErrorDoc = structuredClone(guardDoc);
  guardErrorDoc.layers[0].nodes.find((entry) => entry.id === guardStroke.id).markerStart =
    'triangle';
  await load(guardErrorDoc);
  await settle();
  assert.match(
    await page.evaluate(() => window.nect.evaluate().error || ''),
    /Expand Stroke does not support arrowhead markers/,
  );
  const warningText = (await page.locator('.inspector-body .warning').allTextContents()).join('\n');
  assert.match(warningText, /Expand Stroke does not support arrowhead markers/);
  await page.locator(`.graph [data-stroke-marker-start="${guardStroke.id}"]`).selectOption('none');
  await page.waitForFunction(() => window.nect.evaluate().error === null);
  assert.equal(
    await page.evaluate(
      (id) =>
        window.nect.document.layers.flatMap((layer) => layer.nodes).find((entry) => entry.id === id)
          .markerStart,
      guardStroke.id,
    ),
    undefined,
    'clearing markers deletes the authored key',
  );
  assert.equal(await page.locator('.artboard path[marker-start]').count(), 0);
  assert.equal(
    await page.locator('.inspector-body .warning').count(),
    0,
    'Expand Stroke with cleared markers renders without the arrowhead warning',
  );
  assert.match(await exported(), /<path  data-layer="Expand guard"/);

  assert.deepEqual(errors, []);
  console.log(
    'PASS Stroke arrowheads canvas, SVG/PNG, Quick Properties, Inspector, save/reopen, Undo and Expand guard',
  );
} finally {
  await browser.close();
}
