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

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } }),
  errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('dialog', (dialog) => dialog.accept());

const snapshot = () => artworkDocumentSnapshot(page),
  load = (doc) => loadArtworkProject(page, doc),
  exported = () => page.evaluate(() => window.nect.export()),
  documentState = () => page.evaluate(() => window.nect.document),
  click = (action) => activateCommand(page, action),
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
      // Search from the interior center outward so the click never lands on a
      // selected-node resize handle at the bounding-box corner or edge.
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
  selectOnCanvas = async (layerId) => {
    await ensureWorkspacePanel(page, 'inspector');
    const point = await interiorPoint(layerId);
    await page.mouse.click(...(await xy(point)));
    await settle();
  },
  quickControls = (layerId) =>
    page.locator(`.inspector-body [data-quick-controls][data-quick-layer="${layerId}"]`),
  field = (nodeId, key) =>
    page.locator(`.inspector-body .field[data-node="${nodeId}"][data-key="${key}"]`),
  editNumber = async (nodeId, key, value, axis) => {
    const input = field(nodeId, key).locator(
      axis === undefined ? '[data-value]' : `[data-value][data-axis="${axis}"]`,
    );
    await input.fill(String(value));
    await input.blur();
    await settle();
  },
  editColor = async (nodeId, key, hex) => {
    await field(nodeId, key).locator('[data-hsl-picker-open]').click();
    await page.locator('[data-hsl-hex]').waitFor();
    await page.locator('[data-hsl-hex]').fill(hex);
    await page.locator('[data-hsl-close]').click();
    await settle();
  },
  download = async (action, name, extension) => {
    await fs.mkdir('test-results', { recursive: true });
    const pending = page.waitForEvent('download');
    await click(action);
    const path = `test-results/workflow-artwork-quick-controls-${name}.${extension}`;
    await (await pending).saveAs(path);
    return fs.readFile(path);
  },
  reopenAndCompare = async (label) => {
    const project = await artworkProjectSnapshot(page),
      svg = await exported(),
      saved = await download('save', label, 'json'),
      svgFile = await download('export', label, 'svg');
    assert.deepEqual(JSON.parse(saved), project, `${label} Save JSON matches the project`);
    assert.equal(svgFile.toString(), svg, `${label} exported SVG matches the file`);
    await page.reload();
    await page.waitForFunction(() => window.nect);
    await ensureWorkspacePanel(page, 'inspector');
    await load(JSON.parse(saved));
    assert.deepEqual(await artworkProjectSnapshot(page), project, `${label} reopened project`);
    assert.equal(await exported(), svg, `${label} reopened SVG output`);
    return { project, svg, saved };
  },
  createWithTool = async (type, at = [480, 270]) => {
    const blank = blankDocument();
    await load(blank);
    await ensureWorkspacePanel(page, 'inspector');
    await page.locator(`[data-tool="${type}"]`).click();
    if (type === 'Text') {
      const point = await xy(at);
      await page.mouse.click(point[0], point[1]);
    }
    await page.locator('.shape').first().waitFor();
    await page.locator('[data-tool="select"]').click();
    await settle();
    const current = await documentState(),
      layer = current.layers.at(-1),
      generator = layer.nodes.find((entry) => entry.type === type),
      fill = layer.nodes.find((entry) => entry.type === 'Fill');
    assert.ok(layer && generator && fill, `${type} artwork created`);
    await selectOnCanvas(layer.id);
    return { layer, generator, fill };
  },
  assertQuickField = async (nodeId, key, expected, label) => {
    const row = field(nodeId, key);
    assert.equal(await row.count(), 1, label);
    if (expected !== undefined) {
      const input = row.locator('[data-value]').first();
      assert.equal(await input.inputValue(), String(expected), label);
    }
  };

try {
  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:5173');
  await page.waitForFunction(() => window.nect);
  await ensureWorkspacePanel(page, 'inspector');

  // 1. Rectangle from the toolbar: canvas selection + Quick Properties only.
  {
    const { layer, generator, fill } = await createWithTool('Rectangle');
    assert.equal(await quickControls(layer.id).isVisible(), true);
    assert.equal(await page.locator('.inspector-body [data-duplicate-artwork]').count(), 1);
    assert.deepEqual(
      await page
        .locator('.inspector-body [data-quick-section]')
        .evaluateAll((sections) => sections.map((section) => section.dataset.quickSection)),
      ['geometry', 'fill'],
    );
    await assertQuickField(generator.id, 'size', undefined, 'Rectangle size field');
    const width = field(generator.id, 'size').locator('[data-value][data-axis="0"]');
    assert.match(await width.getAttribute('aria-label'), /width$/);
    assert.match(
      await field(generator.id, 'size')
        .locator('[data-value][data-axis="1"]')
        .getAttribute('aria-label'),
      /height$/,
    );
    assert.equal(
      await page.locator(`.inspector-body [data-key="size"] label`).innerText(),
      'Width × height',
    );

    // One dimension edit is exactly one Undo/Redo step and keeps canvas selection.
    const beforeWidth = await snapshot();
    await editNumber(generator.id, 'size', 360, 0);
    const afterWidth = await snapshot();
    assert.notEqual(afterWidth, beforeWidth);
    assert.deepEqual(
      (await documentState()).layers
        .find((entry) => entry.id === layer.id)
        .nodes.find((entry) => entry.id === generator.id).params.size.value,
      [360, 220],
    );
    assert.equal(await quickControls(layer.id).isVisible(), true);
    await click('undo');
    assert.equal(await snapshot(), beforeWidth, 'one Undo restores the width');
    await click('redo');
    assert.equal(await snapshot(), afterWidth, 'one Redo restores the width');
    assert.equal(await quickControls(layer.id).isVisible(), true);

    await editNumber(generator.id, 'size', 220, 1);
    // Fill color edited through the shared HSL popover.
    const beforeColor = await snapshot();
    await editColor(fill.id, 'color', '#264653');
    const afterColor = await snapshot();
    assert.deepEqual(
      (await documentState()).layers
        .find((entry) => entry.id === layer.id)
        .nodes.find((entry) => entry.id === fill.id).params.color.value,
      { hex: '#264653', alpha: 1 },
    );
    await click('undo');
    assert.equal(await snapshot(), beforeColor, 'one Undo restores the fill color');
    await click('redo');
    assert.equal(await snapshot(), afterColor);
    assert.equal(await quickControls(layer.id).isVisible(), true);

    const svg = await exported();
    assert.match(svg, /fill="#264653"/);
    assert.ok(svg.includes(`data-layer="${layer.name}"`));
    await reopenAndCompare('rectangle');
  }

  // 2. Circle from the toolbar: radius + fill edit, SVG/JSON parity and Undo/Redo.
  {
    const { layer, generator, fill } = await createWithTool('Circle');
    assert.equal(await quickControls(layer.id).isVisible(), true);
    assert.deepEqual(
      await page
        .locator('.inspector-body [data-quick-section]')
        .evaluateAll((sections) => sections.map((section) => section.dataset.quickSection)),
      ['geometry', 'fill'],
    );
    await assertQuickField(generator.id, 'radius', 120, 'Circle radius field');
    const before = await snapshot();
    await editNumber(generator.id, 'radius', 74);
    await editColor(fill.id, 'color', '#e76f51');
    const edited = await snapshot();
    assert.deepEqual(
      (await documentState()).layers
        .find((entry) => entry.id === layer.id)
        .nodes.find((entry) => entry.id === generator.id).params.radius.value,
      74,
    );
    const svg = await exported();
    assert.match(svg, /fill="#e76f51"/);
    assert.ok(svg.includes(`data-layer="${layer.name}"`));
    await click('undo');
    await click('undo');
    assert.equal(await snapshot(), before, 'Undo restores Circle radius and fill');
    await click('redo');
    await click('redo');
    assert.equal(await snapshot(), edited, 'Redo restores Circle radius and fill');
    await reopenAndCompare('circle');
  }

  // 3. Text from the toolbar and canvas: typography + fill edit, SVG/JSON parity.
  {
    const { layer, generator, fill } = await createWithTool('Text', [380, 300]);
    assert.equal(await quickControls(layer.id).isVisible(), true);
    assert.deepEqual(
      await page
        .locator('.inspector-body [data-quick-section]')
        .evaluateAll((sections) => sections.map((section) => section.dataset.quickSection)),
      ['geometry', 'fill'],
    );
    await assertQuickField(generator.id, 'size', 100, 'Text size field');
    await assertQuickField(generator.id, 'letterSpacing', 0, 'Text letter spacing field');
    await assertQuickField(generator.id, 'lineSpacing', 1.2, 'Text line spacing field');
    assert.equal(await field(generator.id, 'size').locator('label').innerText(), 'Size');
    assert.equal(
      await field(generator.id, 'letterSpacing').locator('label').innerText(),
      'Letter spacing',
    );
    await editNumber(generator.id, 'size', 64);
    await editNumber(generator.id, 'letterSpacing', 2);
    await editColor(fill.id, 'color', '#f4efe6');
    const textNode = (await documentState()).layers
      .find((entry) => entry.id === layer.id)
      .nodes.find((entry) => entry.id === generator.id);
    assert.equal(textNode.params.size.value, 64);
    assert.equal(textNode.params.letterSpacing.value, 2);
    assert.deepEqual(
      (await documentState()).layers
        .find((entry) => entry.id === layer.id)
        .nodes.find((entry) => entry.id === fill.id).params.color.value,
      { hex: '#f4efe6', alpha: 1 },
    );
    const svg = await exported();
    assert.match(svg, /fill="#f4efe6"/);
    assert.ok(svg.includes(`data-layer="${layer.name}"`));
    await reopenAndCompare('text');
  }

  // 4. Fill + Stroke route: width, color and existing stroke style settings.
  {
    const doc = blankDocument(),
      added = appendArtwork(doc, 'Rectangle', { at: [480, 270], name: 'Stroked card' }),
      layer = doc.layers.find((entry) => entry.id === added.layerId),
      [generator, fill, output] = layer.nodes,
      stroke = node('Stroke', 650, 380);
    generator.params.size.value = [320, 200];
    layer.nodes.push(stroke);
    connect(layer, generator.id, fill.id, 'path');
    connect(layer, fill.id, stroke.id, 'path');
    connect(layer, stroke.id, output.id, 'path');
    await load(doc);
    await ensureWorkspacePanel(page, 'inspector');
    await selectOnCanvas(layer.id);
    assert.equal(await quickControls(layer.id).isVisible(), true);
    assert.deepEqual(
      await page
        .locator('.inspector-body [data-quick-section]')
        .evaluateAll((sections) => sections.map((section) => section.dataset.quickSection)),
      ['geometry', 'fill', 'stroke'],
    );
    await assertQuickField(stroke.id, 'width', 2, 'Stroke width field');
    const before = await snapshot();
    await editNumber(stroke.id, 'width', 10);
    const afterWidth = await snapshot();
    assert.notEqual(afterWidth, before);
    await click('undo');
    assert.equal(await snapshot(), before, 'Stroke width Undo is one step');
    await click('redo');
    assert.equal(await snapshot(), afterWidth);
    await editColor(stroke.id, 'color', '#e76f51');
    await editColor(fill.id, 'color', '#f4efe6');
    await page
      .locator(`.inspector-body [data-stroke-preset="${stroke.id}"]`)
      .selectOption('dashed');
    await settle();
    const styled = (await documentState()).layers
      .find((entry) => entry.id === layer.id)
      .nodes.find((entry) => entry.id === stroke.id);
    assert.equal(styled.params.width.value, 10);
    assert.deepEqual(styled.params.color.value, { hex: '#e76f51', alpha: 1 });
    assert.deepEqual(styled.strokeDash, [12, 6]);
    assert.equal(styled.strokeCap, 'butt');
    const svg = await exported();
    assert.match(svg, /fill="#f4efe6"/);
    assert.match(svg, /stroke="#e76f51"/);
    assert.match(svg, /stroke-width="10"/);
    assert.match(svg, /stroke-dasharray="12 6"/);

    // Fill + Stroke is inside the safe move capsule: canvas drag, Undo/Redo
    // and Duplicate in place all work from the canvas selection.
    assert.equal(await page.locator('[data-duplicate-artwork]').isEnabled(), true);
    assert.equal(await page.locator('.artwork-duplicate-status').innerText(), '');
    assert.equal(await page.locator('.artwork-move-status').innerText(), 'Drag artwork to move');
    const beforeMove = await snapshot(),
      dragPoint = await interiorPoint(layer.id),
      dragFrom = await xy(dragPoint),
      dragTo = await xy([dragPoint[0] + 40, dragPoint[1] + 25]);
    await page.mouse.move(...dragFrom);
    await page.mouse.down();
    await page.mouse.move(...dragTo, { steps: 6 });
    await page.mouse.up();
    await settle(200);
    const movedState = await documentState(),
      movedLayer = movedState.layers.find((entry) => entry.id === layer.id),
      movedGenerator = movedLayer.nodes.find((entry) => entry.id === generator.id);
    assert.ok(
      movedGenerator.params.center.value[0] > 480 && movedGenerator.params.center.value[1] > 270,
      'canvas drag moves the stroked Fill + Stroke card',
    );
    assert.equal(
      movedLayer.nodes.find((entry) => entry.id === stroke.id).params.width.value,
      10,
      'moving preserves stroke settings',
    );
    const movedSnapshot = await snapshot();
    assert.notEqual(movedSnapshot, beforeMove);
    assert.equal(await quickControls(layer.id).isVisible(), true);
    await click('undo');
    assert.equal(await snapshot(), beforeMove, 'one Undo restores the dragged card');
    await click('redo');
    assert.equal(await snapshot(), movedSnapshot);

    const priorLayerCount = movedState.layers.length;
    await page.locator('[data-duplicate-artwork]').click();
    await settle(250);
    const duplicated = await documentState(),
      copy = duplicated.layers.find((entry) => entry.name === 'Stroked card copy');
    assert.ok(copy, 'Duplicate in place inserts the independent copy above the source');
    assert.equal(duplicated.layers.length, priorLayerCount + 1);
    assert.deepEqual(
      copy.nodes
        .filter((entry) => ['Fill', 'Stroke'].includes(entry.type))
        .map((entry) => entry.type),
      ['Fill', 'Stroke'],
    );
    assert.deepEqual(
      copy.nodes.find((entry) => entry.type === 'Rectangle').params.center.value,
      movedGenerator.params.center.value,
      'copy sits at the same moved coordinates',
    );
    assert.equal(
      copy.nodes.find((entry) => entry.type === 'Stroke').params.width.value,
      10,
      'copy keeps the authored stroke width',
    );
    const duplicatedSnapshot = await snapshot();
    assert.equal(await quickControls(copy.id).isVisible(), true);
    await click('undo');
    assert.equal(await snapshot(), movedSnapshot, 'Duplicate in place is one Undo');
    await click('redo');
    assert.equal(await snapshot(), duplicatedSnapshot);
    await reopenAndCompare('stroke');
  }

  // 5. Unsupported routes: one-line reason + Select node in graph.
  for (const kind of ['gradient', 'repeater']) {
    const doc = blankDocument(),
      added = appendArtwork(doc, 'Rectangle', { at: [480, 270], name: `${kind} artwork` }),
      layer = doc.layers.find((entry) => entry.id === added.layerId),
      [generator, fill, output] = layer.nodes,
      unsupported = node(
        kind === 'gradient' ? 'Linear Gradient Fill' : 'Geometry Repeater',
        650,
        50,
      );
    generator.params.size.value = [320, 200];
    layer.nodes.push(unsupported);
    if (kind === 'gradient') {
      connect(layer, generator.id, unsupported.id, 'path');
      connect(layer, unsupported.id, output.id, 'path');
    } else {
      connect(layer, generator.id, unsupported.id, 'path');
      connect(layer, unsupported.id, fill.id, 'path');
    }
    await load(doc);
    await ensureWorkspacePanel(page, 'inspector');
    await selectOnCanvas(layer.id);
    const fallback = quickControls(layer.id);
    assert.equal(await fallback.isVisible(), true, `${kind} fallback visible`);
    assert.equal(await fallback.getAttribute('data-quick-controls'), 'unsupported');
    // Duplicate in place delegates to artwork-move eligibility: the shared
    // reason is shown once (move status), not repeated in a second paragraph.
    assert.equal(
      await page.locator('.artwork-duplicate-status').evaluate((el) => el.hidden),
      true,
      `${kind} duplicate status collapses into the shared reason`,
    );
    assert.match(
      await page.locator('.artwork-move-status').innerText(),
      kind === 'gradient' ? /artboard-space gradient is not supported/ : /Whole-artwork Move/,
    );
    const fallbackBox = await fallback.boundingBox(),
      viewport = page.viewportSize();
    assert.ok(
      fallbackBox && fallbackBox.y + fallbackBox.height <= viewport.height,
      `${kind} Quick Properties fallback sits in the initial viewport`,
    );
    const reason = await fallback.locator('.artwork-quick-reason').innerText();
    assert.match(
      reason,
      kind === 'gradient'
        ? /Gradient Fill is not supported in Quick Properties\./
        : /Geometry Repeater is not supported in Quick Properties\./,
    );
    assert.doesNotMatch(reason, /\n/);
    assert.equal(await field(generator.id, 'size').count(), 0, `${kind} has no quick fields`);
    const before = await snapshot();
    const button = fallback.locator('[data-select-artwork-node]');
    assert.equal(await button.innerText(), 'Select node in graph');
    assert.equal(await button.getAttribute('data-select-artwork-node'), unsupported.id);
    await button.click();
    await page.locator(`.node.selected[data-id="${unsupported.id}"]`).waitFor();
    await settle();
    assert.equal(await quickControls(layer.id).count(), 0, `${kind} leaves artwork mode`);
    assert.equal(
      await page.locator('.inspector-body .inspector-node-title').innerText(),
      unsupported.name,
    );
    assert.equal(
      await page.evaluate(() => document.activeElement?.matches('.graph-scroll')),
      true,
      'Select node in graph moves focus to the graph',
    );
    assert.equal(await snapshot(), before, `${kind} navigation leaves the document untouched`);
  }

  assert.deepEqual(errors, []);
  console.log('Artwork Quick Properties browser checks passed');
} finally {
  await browser.close();
}
