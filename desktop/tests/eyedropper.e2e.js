import { ensureWorkspacePanel } from './helpers/workspace-panels.js';
import {
  loadArtworkProject,
  artworkDocumentSnapshot,
  artworkProjectSnapshot,
} from './helpers/artwork-project.js';
import { activateCommand } from './command-menu-actions.js';
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { blankDocument, connect, node } from '../src/core.js';
import { appendArtwork } from '../src/artwork-creation.js';

const output = 'test-results/eyedropper';
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (process.platform === 'win32'
      ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
      : '/usr/bin/chromium'),
  headless: true,
  chromiumSandbox: true,
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('dialog', (dialog) => dialog.accept());

function addStroke(layer, { color, alpha = 1, width = 8 }) {
  const stroke = node('Stroke', 660, 50);
  stroke.params.color.value = { hex: color, alpha };
  stroke.params.width.value = width;
  layer.nodes.push(stroke);
  const fill = layer.nodes.find((entry) => entry.type === 'Fill');
  connect(layer, fill.id, stroke.id, 'path');
  connect(layer, stroke.id, layer.output, 'path');
  return stroke;
}

function fixture() {
  const doc = blankDocument();
  doc.width = 960;
  doc.height = 540;
  doc.layers[0].name = 'Empty base';

  const palette = appendArtwork(doc, 'Rectangle', { at: [170, 170], name: 'Palette coral' });
  const paletteLayer = doc.layers.find((entry) => entry.id === palette.layerId);
  paletteLayer.nodes[0].params.size.value = [150, 110];
  paletteLayer.nodes[1].params.color.value = { hex: '#e06a4b', alpha: 1 };
  const paletteStroke = addStroke(paletteLayer, { color: '#1e2d3b', alpha: 1, width: 8 });

  const target = appendArtwork(doc, 'Rectangle', { at: [430, 240], name: 'Target card' });
  const targetLayer = doc.layers.find((entry) => entry.id === target.layerId);
  targetLayer.nodes[0].params.size.value = [200, 130];
  targetLayer.nodes[1].params.color.value = { hex: '#264653', alpha: 1 };
  const targetStroke = addStroke(targetLayer, { color: '#f4a261', alpha: 1, width: 6 });

  const gradient = appendArtwork(doc, 'Rectangle', { at: [250, 420], name: 'Gradient chip' });
  const gradientLayer = doc.layers.find((entry) => entry.id === gradient.layerId);
  gradientLayer.nodes[0].params.size.value = [160, 80];
  const gradientNode = node('Linear Gradient Fill', 650, 50);
  gradientLayer.nodes.push(gradientNode);
  connect(gradientLayer, gradientLayer.nodes[0].id, gradientNode.id, 'path');
  connect(gradientLayer, gradientNode.id, gradientLayer.output, 'path');

  return {
    doc,
    palette: {
      layerId: palette.layerId,
      fillId: paletteLayer.nodes[1].id,
      strokeId: paletteStroke.id,
    },
    target: {
      layerId: target.layerId,
      generatorId: targetLayer.nodes[0].id,
      fillId: targetLayer.nodes[1].id,
      strokeId: targetStroke.id,
    },
    gradient: { layerId: gradient.layerId, nodeId: gradientNode.id },
  };
}

const snapshot = () => artworkDocumentSnapshot(page),
  load = (doc) => loadArtworkProject(page, doc),
  exported = () => page.evaluate(() => window.nect.export()),
  documentState = () => page.evaluate(() => window.nect.document),
  commandState = () => page.evaluate(() => window.nect.commandState),
  settle = () => page.waitForTimeout(80),
  xy = (p) =>
    page.locator('.artboard').evaluate((svg, point) => {
      const q = new DOMPoint(...point).matrixTransform(svg.getScreenCTM());
      return [q.x, q.y];
    }, p),
  interiorPoint = (layerId) =>
    page.locator(`.shape[data-layer="${layerId}"]`).evaluate((path) => {
      const box = path.getBBox(),
        cx = box.x + box.width / 2,
        cy = box.y + box.height / 2,
        step = Math.max(2, Math.min(4, Math.min(box.width, box.height) / 8)),
        candidates = [];
      for (let y = box.y + step; y < box.y + box.height; y += step)
        for (let x = box.x + step; x < box.x + box.width; x += step)
          candidates.push([Math.hypot(x - cx, y - cy), x, y]);
      candidates.sort((a, b) => a[0] - b[0]);
      for (const [, x, y] of candidates)
        if (
          [
            [0, 0],
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].every(([dx, dy]) => path.isPointInFill(new DOMPoint(x + dx, y + dy)))
        )
          return [x, y];
      throw Error('Expected a filled artwork interior');
    }),
  clickLayer = async (layerId, { shift = false } = {}) => {
    const point = await xy(await interiorPoint(layerId));
    if (shift) await page.keyboard.down('Shift');
    await page.mouse.click(point[0], point[1]);
    if (shift) await page.keyboard.up('Shift');
    await settle();
  },
  status = () =>
    page.locator('.status').evaluate((element) => ({
      message: element.querySelector('.message')?.textContent || '',
      error: element.classList.contains('error'),
    })),
  swatch = (nodeId, key) =>
    page
      .locator(
        `.inspector-body .field[data-node="${nodeId}"][data-key="${key}"] [data-hsl-picker-open]`,
      )
      .evaluate((element) => ({
        inline: element.getAttribute('style') || '',
        computed: getComputedStyle(element).backgroundColor,
      })),
  shape = (layerId) => page.locator(`.shape[data-layer="${layerId}"]`),
  fillValue = (f) =>
    documentState().then(
      (doc) =>
        doc.layers
          .find((entry) => entry.id === f.target.layerId)
          .nodes.find((entry) => entry.id === f.target.fillId).params.color.value,
    ),
  strokeValue = (f) =>
    documentState().then(
      (doc) =>
        doc.layers
          .find((entry) => entry.id === f.target.layerId)
          .nodes.find((entry) => entry.id === f.target.strokeId).params.color.value,
    ),
  download = async (action, name, extension) => {
    const pending = page.waitForEvent('download');
    await activateCommand(page, action);
    const path = `${output}/${name}.${extension}`;
    await (await pending).saveAs(path);
    return fs.readFile(path);
  };

try {
  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:5173');
  await page.waitForFunction(() => window.nect);
  await ensureWorkspacePanel(page, 'inspector');

  const f = fixture();
  await load(f.doc);
  await ensureWorkspacePanel(page, 'inspector');

  // Select the target card on the canvas through the normal Select tool.
  await clickLayer(f.target.layerId);
  assert.equal(
    await page.locator(`[data-select-layer="${f.target.layerId}"]`).getAttribute('aria-pressed'),
    'true',
  );
  const quick = page.locator(
    `.inspector-body [data-quick-controls][data-quick-layer="${f.target.layerId}"]`,
  );
  assert.equal(await quick.isVisible(), true);
  assert.deepEqual(
    await page
      .locator('.inspector-body [data-quick-section]')
      .evaluateAll((sections) => sections.map((section) => section.dataset.quickSection)),
    ['geometry', 'fill', 'stroke'],
  );

  // I activates Eyedropper; the toolbar reflects the active tool.
  await page.keyboard.press('i');
  await settle();
  assert.equal(await page.locator('[data-tool="eyedropper"]').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('[data-tool="select"]').getAttribute('aria-pressed'), 'false');
  assert.match(await page.locator('.canvas-selection-hint').innerText(), /Eyedropper/);

  const before = await snapshot();
  const beforeState = await commandState();

  // Normal click picks the palette Fill and applies it to the selected card.
  await clickLayer(f.palette.layerId);
  assert.deepEqual(await fillValue(f), { hex: '#e06a4b', alpha: 1 });
  assert.deepEqual(await strokeValue(f), { hex: '#f4a261', alpha: 1 });
  assert.deepEqual(await status(), { message: 'Picked fill #e06a4b', error: false });
  assert.equal(await shape(f.target.layerId).getAttribute('fill'), '#e06a4b');
  assert.equal(await shape(f.palette.layerId).getAttribute('fill'), '#e06a4b');
  assert.equal(
    await page.locator('[data-tool="eyedropper"]').getAttribute('aria-pressed'),
    'true',
    'Eyedropper stays active for the next pick',
  );
  assert.equal(await quick.isVisible(), true, 'Inspector keeps the selected artwork');
  let fillSwatch = await swatch(f.target.fillId, 'color');
  assert.ok(
    fillSwatch.inline.toLowerCase().includes('e06a4b') ||
      fillSwatch.computed === 'rgb(224, 106, 75)',
    `Inspector fill swatch updated: ${JSON.stringify(fillSwatch)}`,
  );
  assert.ok((await exported()).includes('fill="#e06a4b"'));
  const afterFill = await snapshot();
  assert.notEqual(afterFill, before);

  // Shift-click picks the palette Stroke and applies it to the selected card.
  await clickLayer(f.palette.layerId, { shift: true });
  assert.deepEqual(await fillValue(f), { hex: '#e06a4b', alpha: 1 });
  assert.deepEqual(await strokeValue(f), { hex: '#1e2d3b', alpha: 1 });
  assert.deepEqual(await status(), { message: 'Picked stroke #1e2d3b', error: false });
  assert.equal(await shape(f.target.layerId).getAttribute('fill'), '#e06a4b');
  assert.equal(await shape(f.target.layerId).getAttribute('stroke'), '#1e2d3b');
  assert.equal(
    await page.locator('[data-tool="eyedropper"]').getAttribute('aria-pressed'),
    'true',
    'Eyedropper stays active after Shift-click',
  );
  const strokeSwatch = await swatch(f.target.strokeId, 'color');
  assert.ok(
    strokeSwatch.inline.toLowerCase().includes('1e2d3b') ||
      strokeSwatch.computed === 'rgb(30, 45, 59)',
    `Inspector stroke swatch updated: ${JSON.stringify(strokeSwatch)}`,
  );
  const svg = await exported();
  assert.ok(svg.includes('fill="#e06a4b"'));
  assert.ok(svg.includes('stroke="#1e2d3b"'));
  const afterStroke = await snapshot();
  assert.notEqual(afterStroke, afterFill);

  // Each pick is one History step: two Undos restore the start, two Redos restore both picks.
  await activateCommand(page, 'undo');
  await settle();
  assert.deepEqual(await fillValue(f), { hex: '#e06a4b', alpha: 1 });
  assert.deepEqual(await strokeValue(f), { hex: '#f4a261', alpha: 1 });
  assert.equal(await shape(f.target.layerId).getAttribute('stroke'), '#f4a261');
  await activateCommand(page, 'undo');
  await settle();
  assert.equal(await snapshot(), before, 'two Undos restore the exact starting document');
  assert.equal(await shape(f.target.layerId).getAttribute('fill'), '#264653');
  assert.equal(await shape(f.target.layerId).getAttribute('stroke'), '#f4a261');
  await activateCommand(page, 'redo');
  await activateCommand(page, 'redo');
  await settle();
  assert.equal(await snapshot(), afterStroke, 'two Redos restore the exact picked document');
  assert.equal(await shape(f.target.layerId).getAttribute('fill'), '#e06a4b');
  assert.equal(await shape(f.target.layerId).getAttribute('stroke'), '#1e2d3b');
  assert.equal(await exported(), svg);

  // Gradient artwork is rejected explicitly and leaves the document and History untouched.
  const beforeReject = await snapshot(),
    stateBeforeReject = await commandState();
  await clickLayer(f.gradient.layerId);
  const rejected = await status();
  assert.equal(rejected.error, true);
  assert.match(rejected.message, /Gradient/);
  assert.equal(await snapshot(), beforeReject, 'gradient rejection changes no document state');
  assert.deepEqual(
    await commandState(),
    stateBeforeReject,
    'gradient rejection adds no History step',
  );
  assert.equal(await page.locator('[data-tool="eyedropper"]').getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await fillValue(f), { hex: '#e06a4b', alpha: 1 });

  // Blank canvas feedback is equally explicit and does not mutate anything.
  const blankPoint = await xy([700, 500]);
  await page.mouse.click(blankPoint[0], blankPoint[1]);
  await settle();
  const blank = await status();
  assert.equal(blank.error, true);
  assert.match(blank.message, /visible shape/i);
  assert.equal(await snapshot(), beforeReject);
  assert.deepEqual(await commandState(), stateBeforeReject);

  // Save JSON + exported SVG, reload the page and reopen the saved project.
  const project = await artworkProjectSnapshot(page);
  const saved = await download('save', 'eyedropper-project', 'json');
  const svgFile = await download('export', 'eyedropper-project', 'svg');
  assert.deepEqual(JSON.parse(saved), project, 'Save JSON matches the project');
  assert.equal(svgFile.toString(), await exported(), 'exported SVG matches the file');
  await page.reload();
  await page.waitForFunction(() => window.nect);
  await ensureWorkspacePanel(page, 'inspector');
  await load(JSON.parse(saved));
  await ensureWorkspacePanel(page, 'inspector');
  assert.deepEqual(await artworkProjectSnapshot(page), project, 'reopened project matches');
  assert.equal(await exported(), svgFile.toString(), 'reopened SVG output matches');
  assert.deepEqual(
    await documentState().then(
      (doc) =>
        doc.layers
          .find((entry) => entry.id === f.target.layerId)
          .nodes.find((entry) => entry.id === f.target.fillId).params.color.value,
    ),
    { hex: '#e06a4b', alpha: 1 },
  );
  assert.deepEqual(
    await documentState().then(
      (doc) =>
        doc.layers
          .find((entry) => entry.id === f.target.layerId)
          .nodes.find((entry) => entry.id === f.target.strokeId).params.color.value,
    ),
    { hex: '#1e2d3b', alpha: 1 },
  );

  // The reopened document renders the picked paint on the canvas.
  await clickLayer(f.target.layerId);
  assert.equal(await shape(f.target.layerId).getAttribute('fill'), '#e06a4b');
  assert.equal(await shape(f.target.layerId).getAttribute('stroke'), '#1e2d3b');
  assert.equal(await quick.isVisible(), true);

  assert.deepEqual(errors, []);
  console.log(
    'Eyedropper: I shortcut, fill/stroke picks, Inspector/canvas sync, SVG/JSON parity, one-step Undo/Redo and gradient rejection passed',
  );
} finally {
  await browser.close();
}
