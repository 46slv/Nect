import { ensureWorkspacePanel } from './helpers/workspace-panels.js';
import {
  loadArtworkProject,
  artworkProjectSnapshot,
  artworkDocumentSnapshot,
} from './helpers/artwork-project.js';
import { activateCommand } from './command-menu-actions.js';
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { blankDocument, blankLayer, connect, guideDefaults, node } from '../src/core.js';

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

const settle = (ms = 110) => page.waitForTimeout(ms),
  snapshot = () => artworkDocumentSnapshot(page),
  load = (doc) => loadArtworkProject(page, doc),
  exported = () => page.evaluate(() => window.nect.export()),
  clickCommand = (action) => activateCommand(page, action),
  xy = (point) =>
    page.locator('.artboard').evaluate((svg, value) => {
      const q = new DOMPoint(...value).matrixTransform(svg.getScreenCTM());
      return [q.x, q.y];
    }, point),
  interiorPoint = (layerId) =>
    page.locator(`.shape[data-layer="${layerId}"]`).evaluate((path) => {
      const box = path.getBBox(),
        cx = box.x + box.width / 2,
        cy = box.y + box.height / 2,
        step = Math.max(2, Math.min(4, Math.min(box.width, box.height) / 10)),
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
      throw Error(`Expected a filled rectangle interior for ${layerId}`);
    }),
  selectArtworkOnCanvas = async (layerId) => {
    await ensureWorkspacePanel(page, 'inspector');
    const point = await interiorPoint(layerId);
    await page.mouse.click(...(await xy(point)));
    await settle(160);
  },
  selectArtworkInPanel = async (layerId) => {
    await ensureWorkspacePanel(page, 'layers');
    await page.locator(`[data-select-layer="${layerId}"]`).click();
    await settle(140);
    await ensureWorkspacePanel(page, 'inspector');
  },
  inspectNode = async (nodeId) => {
    await page.locator(`.graph .node[data-id="${nodeId}"] .node-head strong`).click();
    await settle(140);
  },
  cornerHandle = (id = 'top-left') => page.locator(`[data-corner-handle="${id}"]`),
  cornerHandleScreen = (id = 'top-left') =>
    cornerHandle(id).evaluate((element) => {
      const p = new DOMPoint(0, 0).matrixTransform(element.getScreenCTM());
      return [p.x, p.y];
    }),
  cornerHandlePoint = (id = 'top-left') =>
    cornerHandle(id).evaluate((element) => {
      const match = /translate\(([^)]+)\)/.exec(element.getAttribute('transform'));
      return match[1].trim().split(/\s+/).map(Number);
    }),
  beginCornerDrag = async (id = 'top-left') => {
    const from = await cornerHandleScreen(id);
    await page.mouse.move(...from);
    await page.mouse.down();
    return from;
  },
  moveToArtboard = async (point, { steps = 8, modifiers = [] } = {}) => {
    const target = await xy(point);
    for (const modifier of modifiers) await page.keyboard.down(modifier);
    await page.mouse.move(...target, { steps });
    await settle(70);
    return target;
  },
  endCornerDrag = async (modifiers = []) => {
    await page.mouse.up();
    for (const modifier of [...modifiers].reverse()) await page.keyboard.up(modifier);
    await settle(220);
  },
  dragCorner = async (id, target, { modifiers = [] } = {}) => {
    const start = await cornerHandlePoint(id),
      diagonal = 1 - 1 / Math.SQRT2,
      point = [start[0] + diagonal * target[0], start[1] + diagonal * target[1]];
    await beginCornerDrag(id);
    await moveToArtboard(point, { modifiers });
    await endCornerDrag(modifiers);
    return point;
  },
  fieldValues = (nodeId, key) =>
    page
      .locator(`.field[data-node="${nodeId}"][data-key="${key}"] input[data-value][data-axis]`)
      .evaluateAll((inputs) => inputs.map((input) => Number(input.value))),
  quickField = (nodeId, key) =>
    page
      .locator(
        `.inspector-body .artwork-quick-properties .field[data-node="${nodeId}"][data-key="${key}"]`,
      )
      .first(),
  statusText = () => page.locator('.status .message').innerText(),
  rectangleState = (id) =>
    page.evaluate((nodeId) => {
      const doc = window.nect.document,
        rect = doc.layers[0].nodes.find((n) => n.id === nodeId),
        geometry = window.nect.evaluate().run(nodeId);
      return {
        radius: rect.params.cornerRadius?.value,
        hasRadius: Object.hasOwn(rect.params, 'cornerRadius'),
        points: geometry.contours[0].points.map((p) => ({ id: p.id, position: p.position })),
      };
    }, id),
  download = async (action, name, extension) => {
    await fs.mkdir('test-results', { recursive: true });
    const pending = page.waitForEvent('download');
    await clickCommand(action);
    const path = `test-results/rectangle-live-corners-${name}.${extension}`;
    await (await pending).saveAs(path);
    return fs.readFile(path);
  },
  pngPixels = (bytes, probePoints) =>
    page.evaluate(
      async ({ base64, points }) => {
        const response = await fetch(`data:image/png;base64,${base64}`),
          blob = await response.blob(),
          url = URL.createObjectURL(blob),
          image = new Image();
        image.src = url;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0);
        const pixels = points.map(([x, y]) => [...context.getImageData(x, y, 1, 1).data]);
        URL.revokeObjectURL(url);
        return { width: image.naturalWidth, height: image.naturalHeight, pixels };
      },
      { base64: bytes.toString('base64'), points: probePoints },
    );

const near = (actual, expected, message = '', tolerance = 0.08) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message}${message ? ': ' : ''}${actual} != ${expected}`,
  );

function cardDocument({
  radius = 12,
  center = [360, 300],
  size = [260, 170],
  name = 'Rounded card',
  fill = '#d94862',
  stroke = '#263238',
  strokeWidth = 4,
  noStroke = false,
  transform = false,
  locked = false,
  expression = null,
  source = null,
  width = 900,
  height = 600,
} = {}) {
  const doc = blankDocument();
  doc.width = width;
  doc.height = height;
  doc.layers = [];
  doc.editor = {
    ...guideDefaults(),
    snap: false,
    snapGuides: false,
    snapGrid: false,
    snapArtboard: false,
    snapArtwork: false,
  };
  const layer = blankLayer(name),
    rectangle = node('Rectangle', 40, 50),
    fillNode = node('Fill', 340, 50),
    output = node('Output', 940, 50);
  rectangle.name = 'Rectangle';
  rectangle.params.center.value = [...center];
  rectangle.params.size.value = [...size];
  rectangle.params.cornerRadius = {
    type: 'Scalar',
    value: radius,
    expression: '',
    locked: false,
  };
  if (locked) rectangle.params.cornerRadius.locked = true;
  if (expression !== null) rectangle.params.cornerRadius.expression = expression;
  fillNode.params.color.value = { hex: fill, alpha: 1 };
  let previous = rectangle;
  const nodes = [rectangle, fillNode];
  layer.nodes = nodes;
  if (transform) {
    const transformNode = node('Transform', 340, 300);
    transformNode.params.rotation.value = 12;
    transformNode.params.offset.value = [10, -8];
    nodes.push(transformNode);
    connect(layer, previous.id, transformNode.id, 'path');
    previous = transformNode;
  }
  connect(layer, previous.id, fillNode.id, 'path');
  previous = fillNode;
  if (!noStroke) {
    const strokeNode = node('Stroke', 640, 50);
    strokeNode.params.color.value = { hex: stroke, alpha: 1 };
    strokeNode.params.width.value = strokeWidth;
    nodes.push(strokeNode);
    connect(layer, previous.id, strokeNode.id, 'path');
    previous = strokeNode;
  }
  if (source !== null) {
    const valueNode = node('Value', 640, 300);
    valueNode.params.value.value = source;
    nodes.push(valueNode);
    connect(layer, valueNode.id, rectangle.id, 'cornerRadius');
  }
  nodes.push(output);
  connect(layer, previous.id, output.id, 'path');
  layer.nodes = nodes;
  layer.output = output.id;
  doc.layers.push(layer);
  return { doc, layer, rectangle, fill: fillNode, output };
}

try {
  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:5173');
  await page.waitForFunction(() => typeof window.nect?.load === 'function');
  await ensureWorkspacePanel(page, 'inspector');

  // 1. Rectangle node selection: four arc-midpoint handles beside Object Resize,
  //    live preview, one Undo/Redo, Escape rollback and drag clamping.
  {
    const f = cardDocument({ radius: 12 });
    await load(f.doc);
    await ensureWorkspacePanel(page, 'inspector');
    await inspectNode(f.rectangle.id);
    const overlay = page.locator('[data-corner-overlay]');
    assert.equal(await overlay.count(), 1, 'node selection shows corner overlay');
    assert.equal(await overlay.getAttribute('data-corner-source'), 'node');
    assert.equal(await overlay.getAttribute('data-corner-node'), f.rectangle.id);
    assert.equal(await page.locator('[data-corner-handle]').count(), 4);
    assert.equal(
      await page.locator('[data-object-resize]').count(),
      2,
      'existing Object Resize handles remain',
    );
    const offset = 12 * (1 - 1 / Math.SQRT2),
      expected = [
        ['top-left', [230 + offset, 215 + offset]],
        ['top-right', [490 - offset, 215 + offset]],
        ['bottom-right', [490 - offset, 385 - offset]],
        ['bottom-left', [230 + offset, 385 - offset]],
      ];
    for (const [id, point] of expected) {
      const actual = await cornerHandlePoint(id);
      near(actual[0], point[0], `${id} x`);
      near(actual[1], point[1], `${id} y`);
      assert.equal(await cornerHandle(id).getAttribute('data-corner-editable'), 'true');
      assert.equal(
        await cornerHandle(id).getAttribute('aria-label'),
        {
          'top-left': 'Top left corner',
          'top-right': 'Top right corner',
          'bottom-right': 'Bottom right corner',
          'bottom-left': 'Bottom left corner',
        }[id],
      );
    }
    assert.equal(
      await cornerHandle('top-left').locator('.corner-handle-hit').getAttribute('r'),
      '14',
    );
    assert.equal(
      await page.locator('[data-corner-overlay] .corner-status').count(),
      0,
      'idle editable handles stay uncluttered',
    );
    const original = await snapshot(),
      originalState = await rectangleState(f.rectangle.id),
      before = await page.evaluate(() => window.nect.document);

    // Live preview while dragging: document and committed geometry stay unchanged.
    const start = await cornerHandlePoint('top-left'),
      diagonal = 1 - 1 / Math.SQRT2,
      previewPoint = [start[0] + diagonal * 18, start[1] + diagonal * 18];
    await beginCornerDrag('top-left');
    await moveToArtboard(previewPoint);
    assert.equal(await snapshot(), original, 'live preview leaves the history document untouched');
    assert.equal(
      JSON.stringify(await page.evaluate(() => window.nect.document)),
      JSON.stringify(before),
    );
    assert.ok(
      (await fieldValues(f.rectangle.id, 'cornerRadius')).every(
        (value) => Math.abs(value - 30) < 1e-6,
      ),
      'node card radius field updates live',
    );
    assert.equal(await page.locator('[data-corner-status]').textContent(), 'Corner radius 30 / 85');
    assert.deepEqual(
      (await rectangleState(f.rectangle.id)).points,
      originalState.points,
      'committed geometry waits for release',
    );
    const livePath = await page.locator('.artboard .shape').first().getAttribute('d');
    assert.match(livePath, /c-/, 'canvas renders the rounded preview');
    // Continue the drag from the preview value.
    await moveToArtboard([previewPoint[0] + 2, previewPoint[1] + 2]);
    await endCornerDrag();
    const afterDragState = await rectangleState(f.rectangle.id);
    near(afterDragState.radius, 36.83, 'second move continues from the preview radius');
    assert.equal(afterDragState.points.length, 8);
    assert.notEqual(JSON.stringify(afterDragState.points), JSON.stringify(originalState.points));
    assert.equal(
      await page.evaluate(
        () =>
          window.nect.document.layers[0].nodes.find((n) => n.type === 'Rectangle').params
            .cornerRadius.value,
      ),
      afterDragState.radius,
    );
    const afterDrag = await snapshot();
    assert.ok((await exported()).includes('c-'), 'rounded SVG carries cubic corner commands');
    assert.equal((await exported()).includes('data-corner-handle'), false, 'overlay never exports');
    await page.locator('[data-action="undo"]').click();
    await settle(140);
    assert.equal(await snapshot(), original, 'one Undo restores the pre-drag document');
    assert.deepEqual((await rectangleState(f.rectangle.id)).points, originalState.points);
    await page.locator('[data-action="redo"]').click();
    await settle(140);
    assert.equal(await snapshot(), afterDrag, 'Redo restores the committed drag');
    await page.locator('[data-action="undo"]').click();
    await settle(140);
    assert.equal(await snapshot(), original);

    // Escape rolls back an active corner drag.
    await beginCornerDrag('top-left');
    await moveToArtboard([start[0] + diagonal * 20, start[1] + diagonal * 20]);
    assert.ok((await page.locator('.artboard .shape').first().getAttribute('d')).includes('c-'));
    await page.keyboard.press('Escape');
    await settle(100);
    await endCornerDrag();
    assert.equal(await snapshot(), original, 'Escape restores the pre-drag document');
    near((await cornerHandlePoint('top-left'))[0], start[0], 'knob returns after Escape', 0.02);

    // Dragging far inward clamps at half the shorter side.
    const clampPoint = [start[0] + 300, start[1] + 300];
    await beginCornerDrag('top-left');
    await moveToArtboard(clampPoint);
    assert.match(
      await page.locator('[data-corner-status]').textContent(),
      /Corner radius 85 \/ 85/,
    );
    await endCornerDrag();
    near((await rectangleState(f.rectangle.id)).radius, 85, 'maximum radius clamps to min(w,h)/2');
    await page.locator('[data-action="undo"]').click();
    await settle(140);
    assert.equal(await snapshot(), original);

    // Dragging outward clamps to zero and keeps a clean non-negative value.
    await beginCornerDrag('top-left');
    await moveToArtboard([start[0] - 300, start[1] - 300]);
    await endCornerDrag();
    assert.equal((await rectangleState(f.rectangle.id)).radius, 0);
    assert.equal((await rectangleState(f.rectangle.id)).points.length, 4);
    assert.equal(Object.is((await rectangleState(f.rectangle.id)).radius, -0), false);
    await page.locator('[data-action="undo"]').click();
    await settle(140);
    assert.equal(await snapshot(), original);
  }

  // 2. Artwork selection: canvas handles, Quick Properties Corner radius edit,
  //    artwork move coexistence, and save/reopen roundtrip.
  {
    const f = cardDocument({ radius: 12, name: 'Quick Properties card' });
    await load(f.doc);
    await selectArtworkOnCanvas(f.layer.id);
    assert.equal(
      await page.locator('[data-corner-overlay]').getAttribute('data-corner-source'),
      'artwork',
    );
    assert.equal(await page.locator('[data-corner-handle]').count(), 4);
    assert.equal(await page.locator('[data-object-resize]').count(), 0);
    const geometry = page.locator(
      `.inspector-body [data-quick-section="geometry"] .field[data-node="${f.rectangle.id}"][data-key="cornerRadius"]`,
    );
    assert.equal(await geometry.count(), 1, 'Quick Properties exposes Corner radius');
    assert.equal(await geometry.locator('label').innerText(), 'Corner radius');
    assert.equal(await geometry.locator('input[data-value]').inputValue(), '12');

    const original = await snapshot(),
      originalState = await rectangleState(f.rectangle.id);
    await geometry.locator('input[data-value]').fill('44.5');
    await geometry.locator('input[data-value]').press('Tab');
    await settle(180);
    const editedState = await rectangleState(f.rectangle.id);
    near(editedState.radius, 44.5, 'Quick Properties commits Corner radius');
    assert.equal(editedState.points.length, 8);
    assert.equal(await geometry.locator('input[data-value]').inputValue(), '44.5');
    assert.match(
      (await exported()).match(/d="([^"]*)"/)[1],
      /c-/,
      'edited SVG carries cubic corners',
    );
    await page.locator('[data-action="undo"]').click();
    await settle(140);
    assert.equal(await snapshot(), original);
    assert.deepEqual((await rectangleState(f.rectangle.id)).points, originalState.points);
    await page.locator('[data-action="redo"]').click();
    await settle(140);
    near((await rectangleState(f.rectangle.id)).radius, 44.5);

    // A corner handle drag previews into Quick Properties and commits one Undo.
    await page.locator('[data-action="undo"]').click();
    await settle(140);
    assert.equal(await snapshot(), original);
    const tip = await cornerHandlePoint('top-right'),
      diagonal = 1 - 1 / Math.SQRT2,
      beforeDrag = await snapshot();
    await beginCornerDrag('top-right');
    await moveToArtboard([tip[0] - diagonal * 20, tip[1] + diagonal * 20]);
    assert.ok(
      (await fieldValues(f.rectangle.id, 'cornerRadius')).some(
        (value) => Math.abs(value - 32) < 1e-6,
      ),
      'Quick Properties field follows the corner drag preview',
    );
    await endCornerDrag();
    near((await rectangleState(f.rectangle.id)).radius, 32);
    assert.equal((await rectangleState(f.rectangle.id)).points.length, 8);
    await page.locator('[data-action="undo"]').click();
    await settle(140);
    assert.equal(await snapshot(), beforeDrag);

    // Dragging the artwork interior still moves shape and corner radius together.
    const shape = page.locator(`.shape[data-layer="${f.layer.id}"]`);
    const interior = await interiorPoint(f.layer.id),
      startScreen = await xy(interior);
    await page.mouse.move(...startScreen);
    await page.mouse.down();
    await moveToArtboard([interior[0] + 30, interior[1] + 20]);
    await page.mouse.up();
    await settle(220);
    const moved = (await rectangleState(f.rectangle.id)).radius;
    near(moved, 12, 'artwork move keeps corner radius');
    const movedCenter = await page.evaluate(
      (id) => window.nect.document.layers[0].nodes.find((n) => n.id === id).params.center.value,
      f.rectangle.id,
    );
    near(movedCenter[0], 360 + 30, 'artwork move shifts center x', 0.5);
    near(movedCenter[1], 300 + 20, 'artwork move shifts center y', 0.5);
    await page.locator('[data-action="undo"]').click();
    await settle(140);
    assert.equal(await snapshot(), original);

    // Save JSON / export SVG, reload, and reopen with identical geometry.
    const saved = await download('save', 'roundtrip', 'json'),
      svgFile = await download('export', 'roundtrip', 'svg');
    assert.deepEqual(JSON.parse(saved), await artworkProjectSnapshot(page));
    assert.equal(svgFile.toString(), await exported());
    const beforeReloadState = await rectangleState(f.rectangle.id);
    await page.reload();
    await page.waitForFunction(() => typeof window.nect?.load === 'function');
    await ensureWorkspacePanel(page, 'inspector');
    await load(JSON.parse(saved));
    assert.deepEqual(await artworkProjectSnapshot(page), JSON.parse(saved));
    assert.equal(await exported(), svgFile.toString());
    assert.deepEqual(await rectangleState(f.rectangle.id), beforeReloadState);
    assert.equal(beforeReloadState.points.length, 8);
  }

  // 3. SVG and PNG agree for rounded and sharp rectangles (transparent artboard pixels).
  {
    const rounded = cardDocument({
        radius: 40,
        center: [120, 70],
        size: [160, 90],
        width: 240,
        height: 140,
        noStroke: true,
        fill: '#d94862',
      }),
      sharp = cardDocument({
        radius: 0,
        center: [120, 70],
        size: [160, 90],
        width: 240,
        height: 140,
        noStroke: true,
        fill: '#d94862',
      });
    await load(rounded.doc);
    const svg = await exported();
    assert.match(svg.match(/d="([^"]*)"/)[1], /c-/, 'SVG path uses cubic corner segments');
    const roundedPng = await download('export-png', 'rounded', 'png'),
      roundedPixels = await pngPixels(roundedPng, [
        [2, 2],
        [45, 30],
        [120, 70],
      ]);
    assert.deepEqual(
      [roundedPixels.width, roundedPixels.height],
      [240, 140],
      'PNG keeps the artboard pixel size',
    );
    assert.equal(roundedPixels.pixels[0][3], 0, 'outside the rounded corner stays transparent');
    assert.equal(roundedPixels.pixels[1][3], 0, 'rounded corner cut stays transparent in PNG');
    assert.deepEqual(roundedPixels.pixels[2], [217, 72, 98, 255], 'center fill matches SVG color');

    await load(sharp.doc);
    const sharpSvg = await exported();
    assert.equal(
      sharpSvg.match(/d="([^"]*)"/)[1].includes('c'),
      false,
      'sharp SVG has no cubic corner',
    );
    const sharpPng = await download('export-png', 'sharp', 'png'),
      sharpPixels = await pngPixels(sharpPng, [
        [2, 2],
        [45, 30],
        [120, 70],
      ]);
    assert.deepEqual(sharpPixels.pixels[1], [217, 72, 98, 255], 'sharp corner is filled in PNG');
    assert.deepEqual([sharpPixels.width, sharpPixels.height], [240, 140]);
  }

  // 4. Read-only guards: locked (clamped pill), expression-driven and connected radius.
  {
    for (const kind of ['locked', 'expression', 'source']) {
      const options = { radius: 24, name: `${kind} card` };
      if (kind === 'locked') {
        options.radius = 60;
        options.center = [360, 300];
        options.size = [300, 100];
        options.locked = true;
      } else if (kind === 'expression') options.expression = '24';
      else options.source = 30;
      const f = cardDocument(options);
      await load(f.doc);
      await inspectNode(f.rectangle.id);
      const overlay = page.locator('[data-corner-overlay]');
      assert.equal(await overlay.count(), 1, `${kind}: overlay remains visible`);
      assert.equal(await overlay.getAttribute('data-corner-editable'), 'false', kind);
      const status = await page.locator('[data-corner-status]').textContent();
      assert.match(
        status,
        kind === 'locked'
          ? /Corner radius 60 · clamped to 50/
          : kind === 'expression'
            ? /Corner radius 24/
            : /Corner radius 30/,
        `${kind}: status pill shows the radius`,
      );
      assert.match(
        status,
        kind === 'locked'
          ? /Read-only · Corner radius is locked/
          : kind === 'expression'
            ? /Read-only · Corner radius is driven by an expression/
            : /Read-only · Corner radius is connected to a source/,
        `${kind}: status pill names the exact reason`,
      );
      assert.equal(await page.locator('[data-corner-handle].readonly').count(), 4, kind);
      const before = await snapshot(),
        point = await cornerHandlePoint('top-left'),
        screen = await cornerHandleScreen('top-left');
      if (kind === 'locked') {
        near(point[0], 210 + 50 * (1 - 1 / Math.SQRT2), 'clamped pill knob follows max radius');
        assert.equal((await rectangleState(f.rectangle.id)).points.length, 8);
        const nodes = await page.evaluate(() => window.nect.document.layers[0].nodes.length);
        assert.ok(nodes > 0);
      }
      if (kind === 'expression')
        near(
          point[0],
          230 + 24 * (1 - 1 / Math.SQRT2),
          'expression value positions read-only knob',
        );
      await page.mouse.move(...screen);
      await page.mouse.down();
      await moveToArtboard([point[0] + 30, point[1] + 30]);
      await page.mouse.up();
      await settle(140);
      assert.equal(await snapshot(), before, `${kind}: read-only drag changes nothing`);
      assert.match(
        await statusText(),
        kind === 'locked'
          ? /Corner radius is locked/
          : kind === 'expression'
            ? /Corner radius is driven by an expression/
            : /Corner radius is connected to a source/,
        `${kind}: refusal is announced`,
      );
    }
  }

  // 5. Downstream Transform refuses canvas handles explicitly while Quick Properties stays available.
  {
    const f = cardDocument({ radius: 12, transform: true, name: 'Transformed card' });
    await load(f.doc);
    await inspectNode(f.rectangle.id);
    assert.equal(await page.locator('[data-corner-overlay]').count(), 0);
    assert.equal(await page.locator('[data-corner-handle]').count(), 0);
    assert.equal(await page.locator('[data-corner-guard="transform-route"]').count(), 1);
    assert.match(
      await page.locator('[data-corner-guard="transform-route"]').textContent(),
      /Live corners unavailable · Transform downstream/,
    );
    await selectArtworkInPanel(f.layer.id);
    assert.equal(await page.locator('[data-corner-overlay]').count(), 0);
    assert.equal(await page.locator('[data-corner-guard="transform-route"]').count(), 1);
    const geometry = quickField(f.rectangle.id, 'cornerRadius');
    assert.equal(await geometry.count(), 1);
    await geometry.locator('input[data-value]').fill('24');
    await geometry.locator('input[data-value]').press('Tab');
    await settle(180);
    near((await rectangleState(f.rectangle.id)).radius, 24);
    assert.match(
      (await exported()).match(/d="([^"]*)"/)[1],
      /c-/,
      'transformed output uses rounded geometry',
    );
  }

  // 6. Small and hidden shapes avoid cluttering or stale handles.
  {
    const compact = cardDocument({ radius: 8, size: [60, 45], center: [450, 300] });
    await load(compact.doc);
    await inspectNode(compact.rectangle.id);
    assert.equal(
      await page.locator('[data-corner-handle]').count(),
      1,
      'small shapes use one knob',
    );
    const tiny = cardDocument({ radius: 4, size: [20, 10], center: [450, 300] });
    await load(tiny.doc);
    await inspectNode(tiny.rectangle.id);
    assert.equal(
      await page.locator('[data-corner-overlay]').count(),
      0,
      'tiny shapes hide handles',
    );
  }

  assert.deepEqual(errors, []);
  console.log('Rectangle Live Corners browser checks passed');
} finally {
  await browser.close();
}
