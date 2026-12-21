import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { activateCommand } from './command-menu-actions.js';
import { blankDocument, blankLayer, connect, guideDefaults, node } from '../src/core.js';

function rectangleLayer({
  name = 'Shape',
  x = 100,
  y = 100,
  width = 200,
  height = 100,
  color = '#264653',
} = {}) {
  const layer = {
      ...blankLayer(name),
      name,
      nodes: [],
      locked: false,
      visible: true,
    },
    rectangle = node('Rectangle', 40, 50),
    fill = node('Fill', 340, 50),
    output = node('Output', 640, 50);
  rectangle.name = name;
  rectangle.params.center.value = [x + width / 2, y + height / 2];
  rectangle.params.size.value = [width, height];
  fill.params.color.value = { hex: color, alpha: 1 };
  layer.nodes = [rectangle, fill, output];
  layer.output = output.id;
  connect(layer, rectangle.id, fill.id, 'path');
  connect(layer, fill.id, output.id, 'path');
  return { layer, rectangle, fill, output };
}

function makeDocument() {
  const doc = blankDocument();
  doc.name = 'Measurement overlay review';
  doc.width = 900;
  doc.height = 600;
  doc.layers = [];
  doc.editor = {
    ...guideDefaults(),
    snap: true,
    snapGuides: false,
    snapGrid: false,
    snapArtboard: false,
    snapArtwork: true,
  };
  const a = rectangleLayer({ name: 'Left card', x: 120, y: 120, width: 200, height: 120 }),
    b = rectangleLayer({
      name: 'Right card',
      x: 460,
      y: 150,
      width: 140,
      height: 90,
      color: '#e76f51',
    }),
    c = rectangleLayer({
      name: 'Overlap card',
      x: 170,
      y: 160,
      width: 100,
      height: 60,
      color: '#2a9d8f',
    });
  doc.layers.push(a.layer, b.layer, c.layer);
  return { doc, a, b, c };
}

const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (process.platform === 'win32'
      ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
      : '/usr/bin/chromium'),
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }),
  errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('dialog', (dialog) => dialog.accept());
const settle = (ms = 120) => page.waitForTimeout(ms),
  snapshot = () => page.evaluate(() => JSON.stringify(window.nect.document)),
  exported = () => page.evaluate(() => window.nect.export()),
  xy = (point) =>
    page.locator('.artboard').evaluate((svg, value) => {
      const q = new DOMPoint(...value).matrixTransform(svg.getScreenCTM());
      return [q.x, q.y];
    }, point),
  overlayCount = () => page.locator('[data-measure-overlay]').count(),
  chipText = (id) => page.locator(`[data-measure-chip="${id}"]`).innerText(),
  waitChip = (id) => page.locator(`[data-measure-chip="${id}"]`).waitFor({ timeout: 5000 }),
  moveToDoc = async (point, options = {}) => {
    const screen = await xy(point);
    await page.mouse.move(screen[0], screen[1], options);
    await settle(60);
    return screen;
  },
  clearOverlay = async () => {
    await page.keyboard.up('Alt').catch(() => {});
    await page.mouse.move(5, 5);
    await settle(80);
  },
  sourceNow = () =>
    page.evaluate(() => window.nect.document.layers[0].nodes[0].params.center.value);

try {
  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:5173');
  await page.waitForFunction(() => window.nect);
  await page.waitForFunction(() => window.nect.evaluate().error === null);
  const { doc, a, b } = makeDocument();
  await page.evaluate((value) => window.nect.load(value), JSON.stringify(doc));
  await page.waitForFunction(() => document.querySelectorAll('.shape').length === 3);
  await settle(160);
  const before = await snapshot(),
    baselineSvg = await exported(),
    pastDisabled = await page.locator('[data-action="undo"]').isDisabled();

  // 1. Alt-hover without selection: W × H and X/Y size chip plus outline.
  await activateCommand(page, 'actual-size');
  await settle(160);
  await moveToDoc([530, 195]);
  await page.keyboard.down('Alt');
  await waitChip('size');
  assert.equal(await chipText('size'), 'W 140 px × H 90 px');
  assert.equal(await chipText('position'), 'X 460 px · Y 150 px');
  assert.equal(await page.locator('[data-measure-outline="target"]').count(), 1);
  assert.equal(await page.locator('[data-measure-overlay]').getAttribute('aria-hidden'), 'true');
  assert.equal(
    await page
      .locator('[data-measure-overlay]')
      .evaluate((el) => getComputedStyle(el).pointerEvents),
    'none',
  );
  assert.equal(
    await page.locator('[data-measure-overlay]').evaluate((el) => !!el.closest('.artboard')),
    false,
    'measurement overlay lives outside the exported artboard',
  );
  const chipBox = await page.locator('[data-measure-chip="size"]').boundingBox();
  assert.equal(
    await page.evaluate(
      ([x, y]) => !!document.elementFromPoint(x, y)?.closest('[data-measure-overlay]'),
      [chipBox.x + chipBox.width / 2, chipBox.y + chipBox.height / 2],
    ),
    false,
    'chips never intercept pointer hit testing',
  );
  await page.keyboard.up('Alt');
  await settle(80);
  assert.equal(await overlayCount(), 0, 'Alt keyup clears the overlay');

  // 2. Selected artwork: gap between shapes, ΔX/ΔY when overlapping, and artboard edges.
  const clickA = await xy([290, 200]);
  await page.mouse.click(clickA[0], clickA[1]);
  await settle(200);
  assert.equal(
    await page.locator('[data-artwork-selection]').getAttribute('data-artwork-selection'),
    a.layer.id,
  );
  await moveToDoc([530, 195]);
  await page.keyboard.down('Alt');
  await waitChip('gap-x');
  assert.equal(await chipText('gap-x'), 'X gap 140 px');
  assert.equal(await page.locator('[data-measure-guide="gap-x"]').count(), 1);
  assert.equal(await page.locator('[data-measure-guide="gap-y"]').count(), 0);
  assert.equal(await page.locator('[data-measure-outline="selected"]').count(), 1);
  assert.equal(await page.locator('[data-measure-outline="target"]').count(), 1);
  assert.equal(await snapshot(), before, 'hover measurements never mutate the document');
  assert.equal(await exported(), baselineSvg, 'hover measurements never alter SVG output');
  assert.equal(await page.locator('[data-action="undo"]').isDisabled(), pastDisabled);

  await moveToDoc([200, 180]);
  await waitChip('offset-x');
  assert.equal(await chipText('offset-x'), 'ΔX 50 px');
  assert.equal(await chipText('offset-y'), 'ΔY 40 px');
  assert.equal(await page.locator('[data-measure-guide="offset-x"]').count(), 1);
  assert.equal(await page.locator('[data-measure-guide="offset-y"]').count(), 1);

  await moveToDoc([760, 460]);
  await waitChip('edge-left');
  assert.equal(await chipText('edge-left'), 'Left 120 px');
  assert.equal(await chipText('edge-right'), 'Right 580 px');
  assert.equal(await chipText('edge-top'), 'Top 120 px');
  assert.equal(await chipText('edge-bottom'), 'Bottom 360 px');
  assert.equal(await page.locator('[data-measure-guide]').count(), 4);
  await page.keyboard.up('Alt');
  await settle(80);
  assert.equal(await overlayCount(), 0);

  // 3. Escape, blur and pointer leave all dismiss immediately while Alt stays held.
  await moveToDoc([530, 195]);
  await page.keyboard.down('Alt');
  await waitChip('gap-x');
  await page.keyboard.press('Escape');
  await settle(80);
  assert.equal(await overlayCount(), 0, 'Escape clears the hover overlay immediately');
  await moveToDoc([531, 196]);
  assert.equal(await overlayCount(), 0, 'dismissed hover waits for a fresh Alt press');
  await page.keyboard.up('Alt');
  await page.keyboard.down('Alt');
  await moveToDoc([532, 197]);
  await waitChip('gap-x');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await settle(80);
  assert.equal(await overlayCount(), 0, 'window blur clears the overlay');
  await page.keyboard.up('Alt');
  await moveToDoc([530, 195]);
  await page.keyboard.down('Alt');
  await waitChip('gap-x');
  await page.mouse.move(10, 10);
  await settle(100);
  assert.equal(await overlayCount(), 0, 'leaving the canvas clears the overlay');
  await page.keyboard.up('Alt');

  // 4. Dialogs suppress Alt-hover.
  await page.locator('[data-action="help"]').click();
  await settle(120);
  assert.ok(await page.locator('dialog[open]').count());
  const shapeScreen = await xy([530, 195]);
  await page.evaluate(
    ([x, y, id]) =>
      document
        .querySelector(`.shape[data-layer="${id}"]`)
        ?.dispatchEvent(
          new PointerEvent('pointermove', { bubbles: true, clientX: x, clientY: y, altKey: true }),
        ),
    [...shapeScreen, b.layer.id],
  );
  await settle(100);
  assert.equal(await overlayCount(), 0, 'an open dialog suppresses the Alt hover overlay');
  await page.locator('dialog[open] button').click();
  await settle(120);
  await page.mouse.move(5, 5);
  await page
    .locator('[data-measure-overlay]')
    .waitFor({ state: 'detached' })
    .catch(() => {});

  // 5. Drag chip with snapping, Alt snap bypass and Alt-hover separation.
  const restored = await snapshot();
  await moveToDoc([290, 200]);
  await page.mouse.down();
  await page.mouse.move(...(await xy([426, 200])), { steps: 8 });
  await settle(120);
  await waitChip('drag');
  assert.equal(await chipText('drag'), 'ΔX 140 px · ΔY 0 px', 'chip reflects snapped delta');
  assert.equal(
    await page.locator('[data-measure-overlay]').getAttribute('data-measure-mode'),
    'drag',
  );
  assert.equal(await page.locator('[data-measure-chip="gap-x"]').count(), 0);
  await page.keyboard.down('Alt');
  await page.mouse.move(...(await xy([427, 200])), { steps: 2 });
  await settle(120);
  assert.equal(await chipText('drag'), 'ΔX 137 px · ΔY 0 px', 'Alt bypasses snapping during drag');
  assert.equal(
    await page.locator('[data-measure-overlay]').getAttribute('data-measure-mode'),
    'drag',
  );
  assert.equal(await page.locator('[data-measure-chip="size"]').count(), 0);
  assert.equal(await overlayCount(), 1);
  await page.keyboard.up('Alt');
  await page.mouse.move(...(await xy([426, 200])), { steps: 2 });
  await settle(120);
  assert.equal(await chipText('drag'), 'ΔX 140 px · ΔY 0 px', 'releasing Alt restores snapping');
  await page.mouse.up();
  await settle(220);
  assert.equal(await overlayCount(), 0, 'pointerup clears the drag chip');
  assert.equal((await sourceNow())[0], 220 + 140, 'snapped drag commits its preview delta');
  await page.keyboard.press('Control+z');
  await settle(200);
  assert.equal(await snapshot(), restored, 'Undo restores the pre-drag document');

  // 6. 200% zoom keeps document-unit values for hover and drag, plus a clean undo stack.
  await activateCommand(page, 'actual-size');
  await settle(160);
  const zoomAnchor = await moveToDoc([290, 200]);
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, -347);
  await page.keyboard.up('Control');
  await settle(220);
  assert.equal(
    (await page.locator('[data-zoom="canvas"]').innerText()).trim(),
    '200%',
    'Ctrl+wheel reaches 200% zoom',
  );
  const zoomStart = await xy([290, 200]);
  assert.ok(
    Math.hypot(zoomStart[0] - zoomAnchor[0], zoomStart[1] - zoomAnchor[1]) < 2,
    'zoom keeps the pointer world point anchored',
  );
  await moveToDoc([530, 195]);
  await page.keyboard.down('Alt');
  await waitChip('gap-x');
  assert.equal(await chipText('gap-x'), 'X gap 140 px', 'gap stays in document units at 200%');
  await page.keyboard.up('Alt');
  await settle(80);
  await page.mouse.move(zoomStart[0], zoomStart[1]);
  await settle(80);
  await page.mouse.down();
  await page.mouse.move(...(await xy([327, 219.5])), { steps: 8 });
  await settle(120);
  await waitChip('drag');
  assert.equal(
    await chipText('drag'),
    'ΔX 37 px · ΔY 19.5 px',
    'drag delta stays in document units at 200%',
  );
  await page.mouse.up();
  await settle(220);
  assert.notEqual(await snapshot(), restored, 'the 200% drag committed one change');
  await page.keyboard.press('Control+z');
  await settle(200);
  assert.equal(await snapshot(), restored, 'the 200% drag is one Undo step');
  await activateCommand(page, 'actual-size');
  await settle(160);

  // 7. Overlay content never enters SVG/PNG output and does not alter the artboard DOM.
  await moveToDoc([530, 195]);
  await page.keyboard.down('Alt');
  await waitChip('gap-x');
  assert.equal(
    await exported(),
    baselineSvg,
    'SVG export while the overlay is visible is unchanged',
  );
  assert.equal(
    await page.locator('.artboard').evaluate((el) => /measure-|data-measure/.test(el.innerHTML)),
    false,
    'overlay markup never enters the artboard DOM',
  );
  await fs.mkdir('test-results', { recursive: true });
  const svgPending = page.waitForEvent('download', { timeout: 5000 });
  await page.evaluate(() => document.querySelector('[data-action="export"]').click());
  const svgDownload = await svgPending;
  await svgDownload.saveAs('test-results/measure-guides-overlay.svg');
  const svgFile = await fs.readFile('test-results/measure-guides-overlay.svg', 'utf8');
  assert.equal(svgFile, baselineSvg, 'downloaded SVG contains no overlay markup');
  assert.doesNotMatch(svgFile, /measure-overlay|measure-chip|data-measure|ΔX/);
  await page.keyboard.up('Alt');
  await settle(120);

  // Baseline and post-overlay PNG exports are byte-identical.
  await clearOverlay();
  const basePngPending = page.waitForEvent('download', { timeout: 5000 });
  await activateCommand(page, 'export-png');
  const basePng = await basePngPending;
  await basePng.saveAs('test-results/measure-guides-baseline.png');
  const baselinePng = await fs.readFile('test-results/measure-guides-baseline.png');
  assert.equal(baselinePng.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  await moveToDoc([530, 195]);
  await page.keyboard.down('Alt');
  await waitChip('gap-x');
  const overlayPngPending = page.waitForEvent('download', { timeout: 5000 });
  await page.evaluate(() => document.querySelector('[data-action="export-png"]').click());
  const overlayPng = await overlayPngPending;
  await overlayPng.saveAs('test-results/measure-guides-while-overlay.png');
  const overlayPngBytes = await fs.readFile('test-results/measure-guides-while-overlay.png');
  assert.ok(
    overlayPngBytes.equals(baselinePng),
    'PNG rasterize output is byte-identical while the overlay is visible',
  );
  await page.keyboard.up('Alt');
  await settle(80);
  assert.equal(await snapshot(), restored);

  assert.deepEqual(errors, []);
  console.log('Measurement Overlay browser checks passed');
} finally {
  await clearOverlay().catch(() => {});
  await browser.close();
}
