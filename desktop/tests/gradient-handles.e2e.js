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
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } }),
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
      throw Error(`Expected a filled gradient artwork interior for ${layerId}`);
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
  handle = (kind) => page.locator(`[data-gradient-handle="${kind}"]`),
  handleScreen = (kind) =>
    handle(kind).evaluate((element) => {
      const p = new DOMPoint(0, 0).matrixTransform(element.getScreenCTM());
      return [p.x, p.y];
    }),
  handlePoint = (kind) =>
    handle(kind).evaluate((element) => {
      const match = /translate\(([^)]+)\)/.exec(element.getAttribute('transform'));
      return match[1].trim().split(/\s+/).map(Number);
    }),
  beginHandleDrag = async (kind) => {
    const from = await handleScreen(kind);
    await page.mouse.move(...from);
    await page.mouse.down();
    return from;
  },
  movePointerTo = async (kindOrPoint, { steps = 8, modifiers = [], artboard = true } = {}) => {
    const target = artboard ? await xy(kindOrPoint) : kindOrPoint,
      mods = modifiers;
    for (const modifier of mods) await page.keyboard.down(modifier);
    await page.mouse.move(...target, { steps });
    await settle(70);
    return { target, mods };
  },
  endHandleDrag = async (mods = []) => {
    await page.mouse.up();
    for (const modifier of [...mods].reverse()) await page.keyboard.up(modifier);
    await settle(220);
  },
  dragHandle = async (
    kind,
    target,
    { modifiers = [], beforeRelease = null, artboard = true } = {},
  ) => {
    await beginHandleDrag(kind);
    const { mods } = await movePointerTo(target, { modifiers, artboard });
    if (beforeRelease) await beforeRelease();
    await endHandleDrag(mods);
  },
  dragHandleByScreen = async (kind, [dx, dy], { modifiers = [] } = {}) => {
    const from = await beginHandleDrag(kind);
    for (const modifier of modifiers) await page.keyboard.down(modifier);
    await page.mouse.move(from[0] + dx, from[1] + dy, { steps: 8 });
    await settle(70);
    await page.mouse.up();
    for (const modifier of [...modifiers].reverse()) await page.keyboard.up(modifier);
    await settle(220);
    return from;
  },
  fieldValues = (nodeId, key) =>
    page
      .locator(`.field[data-node="${nodeId}"][data-key="${key}"] input[data-value][data-axis]`)
      .evaluateAll((inputs) => inputs.map((input) => Number(input.value))),
  quickFieldValues = (nodeId, key) =>
    page
      .locator(
        `.inspector-body .artwork-quick-properties .field[data-node="${nodeId}"][data-key="${key}"] input[data-value]`,
      )
      .evaluateAll((inputs) => inputs.map((input) => Number(input.value))),
  statusText = () => page.locator('.status .message').innerText(),
  download = async (action, name, extension) => {
    await fs.mkdir('test-results', { recursive: true });
    const pending = page.waitForEvent('download');
    await clickCommand(action);
    const path = `test-results/gradient-handles-${name}.${extension}`;
    await (await pending).saveAs(path);
    return fs.readFile(path);
  },
  reopenAndCompare = async (label) => {
    const project = await artworkProjectSnapshot(page),
      svg = await exported(),
      saved = await download('save', label, 'json'),
      svgFile = await download('export', label, 'svg');
    assert.deepEqual(JSON.parse(saved), project, `${label}: Save JSON matches the project`);
    assert.equal(svgFile.toString(), svg, `${label}: exported SVG matches the file`);
    await page.reload();
    await page.waitForFunction(() => window.nect);
    await ensureWorkspacePanel(page, 'inspector');
    await load(JSON.parse(saved));
    assert.deepEqual(await artworkProjectSnapshot(page), project, `${label}: reopened project`);
    assert.equal(await exported(), svg, `${label}: reopened SVG output`);
    await settle(160);
  };

const near = (actual, expected, message = '', tolerance = 0.05) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message}${message ? ': ' : ''}${actual} != ${expected}`,
  );

function addGradientCard(
  doc,
  {
    type = 'Linear Gradient Fill',
    at = [330, 250],
    size = [240, 150],
    name = `${type} card`,
    stroke = true,
  } = {},
) {
  const layer = blankLayer(name),
    generator = node('Rectangle', 40, 50),
    gradient = node(type, 350, 50),
    output = node('Output', 940, 50);
  generator.params.center.value = [...at];
  generator.params.size.value = [...size];
  if (type === 'Linear Gradient Fill') {
    gradient.params.start.value = [at[0] - size[0] / 2, at[1] - size[1] / 2];
    gradient.params.end.value = [at[0] + size[0] / 2, at[1] + size[1] / 2];
    gradient.params.startColor.value = { hex: '#ff6b35', alpha: 1 };
    gradient.params.endColor.value = { hex: '#6554c0', alpha: 1 };
  } else if (type === 'Radial Gradient Fill') {
    gradient.params.center.value = [...at];
    gradient.params.radius.value = Math.min(size[0], size[1]) / 2;
    gradient.params.startColor.value = { hex: '#fff3b0', alpha: 1 };
    gradient.params.endColor.value = { hex: '#d94862', alpha: 1 };
  } else {
    gradient.params.center.value = [...at];
    gradient.params.angle.value = 35;
    gradient.params.clockwise.value = true;
    gradient.params.startColor.value = { hex: '#ff6b35', alpha: 1 };
    gradient.params.color1.value = { hex: '#2a9d8f', alpha: 1 };
    gradient.params.color2.value = { hex: '#6554c0', alpha: 1 };
    gradient.params.endColor.value = { hex: '#ff6b35', alpha: 1 };
  }
  gradient.name = type;
  const nodes = [generator, gradient];
  layer.nodes = nodes;
  connect(layer, generator.id, gradient.id, 'path');
  let previous = gradient,
    strokeNode = null;
  if (stroke) {
    strokeNode = node('Stroke', 650, 50);
    strokeNode.params.color.value = { hex: '#263238', alpha: 1 };
    strokeNode.params.width.value = 4;
    nodes.push(strokeNode);
    connect(layer, previous.id, strokeNode.id, 'path');
    previous = strokeNode;
  }
  nodes.push(output);
  connect(layer, previous.id, output.id, 'path');
  layer.output = output.id;
  doc.layers.push(layer);
  return { layer, generator, gradient, stroke: strokeNode, output };
}

function singleCardDocument(type, options = {}) {
  const doc = blankDocument();
  doc.width = 900;
  doc.height = 560;
  doc.layers = [];
  doc.editor = {
    ...guideDefaults(),
    snap: false,
    snapGuides: false,
    snapGrid: false,
    snapArtboard: false,
    snapArtwork: false,
  };
  const card = addGradientCard(doc, { type, ...options });
  return { doc, ...card };
}

const gradientParams = (doc, layerId, gradientId) => {
  const layer = doc.layers.find((entry) => entry.id === layerId),
    gradient = layer.nodes.find((entry) => entry.id === gradientId),
    values = {};
  for (const key of ['start', 'end', 'center', 'radius', 'angle'])
    if (gradient.params[key]) values[key] = structuredClone(gradient.params[key].value);
  return values;
};

const linearAttrs = (svg) => {
  const match = /<linearGradient[^>]*x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/.exec(svg);
  assert.ok(match, 'exported SVG has a linearGradient with userSpaceOnUse endpoints');
  return match.slice(1).map(Number);
};
const radialAttrs = (svg) => {
  const match =
    /<radialGradient[^>]*cx="([^"]+)" cy="([^"]+)" r="([^"]+)" fx="([^"]+)" fy="([^"]+)"/.exec(svg);
  assert.ok(match, 'exported SVG has a radialGradient with center and radius');
  return match.slice(1).map(Number);
};
const angularPattern = (svg) => {
  const match =
    /<pattern[^>]*x="([^"]+)" y="([^"]+)"[^>]*><g[^>]*><path d="M([^ ]+) ([^ ]+)L([^ ]+) ([^ ]+)L/.exec(
      svg,
    );
  assert.ok(match, 'exported SVG has an angular pattern and first sector');
  return match.slice(1).map(Number);
};

try {
  await fs.mkdir('test-results', { recursive: true });
  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:5173');
  await page.waitForFunction(() => window.nect);
  await ensureWorkspacePanel(page, 'inspector');

  // 1. Linear Gradient: node selection handles, diagonal drags, Shift/Alt snapping,
  // one Undo/Redo, live Inspector sync, SVG + JSON parity.
  {
    const f = singleCardDocument('Linear Gradient Fill', { name: 'Linear handle card' }),
      layerId = f.layer.id,
      gradientId = f.gradient.id;
    await load(f.doc);
    await ensureWorkspacePanel(page, 'inspector');
    await inspectNode(gradientId);
    assert.equal(
      await page.locator('[data-gradient-overlay][data-gradient-source="node"]').count(),
      1,
      'Linear graph node selection shows gradient handles',
    );
    assert.equal(await handle('start').isVisible(), true);
    assert.equal(await handle('end').isVisible(), true);
    assert.equal(await page.locator('.gradient-guide-line').count(), 1);
    const initialDoc = await page.evaluate(() => window.nect.document),
      initial = gradientParams(initialDoc, layerId, gradientId);
    near((await handlePoint('start'))[0], initial.start[0], 'start handle x', 0.02);
    near((await handlePoint('start'))[1], initial.start[1], 'start handle y', 0.02);
    near((await handlePoint('end'))[0], initial.end[0], 'end handle x', 0.02);
    near((await handlePoint('end'))[1], initial.end[1], 'end handle y', 0.02);

    // Live preview + Inspector synchronization while the pointer is still down.
    await beginHandleDrag('start');
    await movePointerTo([150, 120]);
    const liveDoc = await page.evaluate(() => window.nect.document),
      liveParams = gradientParams(liveDoc, layerId, gradientId);
    assert.deepEqual(
      liveParams.start,
      initial.start,
      'history document stays unchanged during drag',
    );
    const livePoint = await handlePoint('start');
    near(livePoint[0], 150, 'handle preview x', 0.05);
    near(livePoint[1], 120, 'handle preview y', 0.05);
    const liveValues = await fieldValues(gradientId, 'start');
    assert.ok(liveValues.length > 1, 'Node card and Inspector inputs exist');
    assert.ok(
      liveValues.every((value, index) => Math.abs(value - [150, 120][index % 2]) < 0.05),
      `live Linear start fields update during drag: ${liveValues}`,
    );
    await endHandleDrag();
    let doc = await page.evaluate(() => window.nect.document),
      params = gradientParams(doc, layerId, gradientId);
    near(params.start[0], 150, 'Linear start x after drag');
    near(params.start[1], 120, 'Linear start y after drag');
    near(params.end[0], initial.end[0], 'Linear end stays fixed');
    near(params.end[1], initial.end[1], 'Linear end stays fixed');
    assert.equal(await page.locator('[data-action="undo"]').isEnabled(), true);
    // One Undo/Redo restores the dragged endpoint.
    await clickCommand('undo');
    await settle();
    assert.equal(await snapshot(), JSON.stringify(initialDoc), 'Linear drag Undo is one step');
    assert.equal(await page.locator('[data-action="undo"]').isDisabled(), true);
    await clickCommand('redo');
    await settle();
    doc = await page.evaluate(() => window.nect.document);
    near(gradientParams(doc, layerId, gradientId).start[0], 150, 'Linear Redo restores x');
    near(gradientParams(doc, layerId, gradientId).start[1], 120, 'Linear Redo restores y');

    // End handle dragged diagonally.
    const beforeEnd = gradientParams(doc, layerId, gradientId);
    await dragHandle('end', [480, 190]);
    doc = await page.evaluate(() => window.nect.document);
    params = gradientParams(doc, layerId, gradientId);
    near(params.end[0], 480, 'Linear end x after drag');
    near(params.end[1], 190, 'Linear end y after drag');
    near(params.start[0], beforeEnd.start[0], 'Linear start stays fixed');
    near(params.start[1], beforeEnd.start[1], 'Linear start stays fixed');

    // Shift snaps the angle from the opposite endpoint to 15°; Alt bypasses.
    await dragHandle('start', [170, 250], { modifiers: ['Shift'] });
    doc = await page.evaluate(() => window.nect.document);
    params = gradientParams(doc, layerId, gradientId);
    let angle =
      (Math.atan2(params.start[1] - params.end[1], params.start[0] - params.end[0]) * 180) /
      Math.PI;
    near(angle / 15, Math.round(angle / 15), 'Linear Shift angle snaps to 15°', 0.02);
    near(
      Math.hypot(params.start[0] - params.end[0], params.start[1] - params.end[1]),
      Math.hypot(170 - params.end[0], 250 - params.end[1]),
      'Linear Shift snap preserves distance from opposite endpoint',
      0.2,
    );
    await clickCommand('undo');
    await settle();
    await dragHandle('start', [170, 250], { modifiers: ['Shift', 'Alt'] });
    doc = await page.evaluate(() => window.nect.document);
    params = gradientParams(doc, layerId, gradientId);
    near(params.start[0], 170, 'Alt bypass x', 0.05);
    near(params.start[1], 250, 'Alt bypass y', 0.05);
    await clickCommand('undo');
    await settle();

    // SVG linearGradient attributes follow the authored parameters.
    doc = await page.evaluate(() => window.nect.document);
    params = gradientParams(doc, layerId, gradientId);
    const svg = await exported(),
      attrs = linearAttrs(svg);
    attrs.forEach((value, index) =>
      near(value, [...params.start, ...params.end][index], `Linear SVG attr ${index}`, 0.001),
    );
    assert.doesNotMatch(svg, /data-gradient-handle|gradient-guide|data-gradient-overlay/);
    // Inspector fields also hold the committed values after pointerup.
    const committedValues = await fieldValues(gradientId, 'start');
    assert.ok(
      committedValues.every(
        (value, index) => Math.abs(value - [params.start[0], params.start[1]][index % 2]) < 0.05,
      ),
      'Inspector fields match committed values',
    );
    await reopenAndCompare('linear');
  }

  // 2. Radial Gradient: artwork selection (canvas click) handles, center + radius
  // drags, Quick Properties/Node card sync, min radius and SVG/JSON parity.
  {
    const f = singleCardDocument('Radial Gradient Fill', { name: 'Radial handle card' }),
      layerId = f.layer.id,
      gradientId = f.gradient.id;
    await load(f.doc);
    await ensureWorkspacePanel(page, 'inspector');
    await selectArtworkOnCanvas(layerId);
    assert.equal(
      await page.locator('[data-gradient-overlay][data-gradient-source="artwork"]').count(),
      1,
      'Canvas artwork selection shows gradient handles',
    );
    await page
      .locator(`.inspector-body [data-quick-controls][data-quick-layer="${layerId}"]`)
      .waitFor();
    assert.ok(await page.locator('.inspector-body [data-quick-section="gradient"]').count());
    const initialDoc = await page.evaluate(() => window.nect.document),
      initial = gradientParams(initialDoc, layerId, gradientId);
    near((await handlePoint('center'))[0], initial.center[0], 'Radial center handle x', 0.02);
    near((await handlePoint('center'))[1], initial.center[1], 'Radial center handle y', 0.02);
    near(
      (await handlePoint('radius'))[0],
      initial.center[0] + initial.radius,
      'Radial radius handle x',
      0.02,
    );
    near((await handlePoint('radius'))[1], initial.center[1], 'Radial radius handle y', 0.02);
    assert.equal(await page.locator('.gradient-guide-line').count(), 1);

    // Radius handle: live preview + Quick Properties radius sync, then commit.
    await beginHandleDrag('radius');
    await movePointerTo([initial.center[0] + 90, initial.center[1] + 40]);
    const targetRadius = Math.hypot(90, 40);
    const quickLive = await quickFieldValues(gradientId, 'radius'),
      nodeLive = await fieldValues(gradientId, 'radius');
    assert.ok(quickLive.length > 0, 'Quick Properties radius input exists');
    assert.ok(
      quickLive.every((value) => Math.abs(value - targetRadius) < 0.15),
      `Quick Properties radius updates live: ${quickLive}`,
    );
    assert.ok(
      nodeLive.every((value) => Math.abs(value - targetRadius) < 0.15),
      `Node card radius updates live: ${nodeLive}`,
    );
    const liveRadiusHandle = await handlePoint('radius');
    near(liveRadiusHandle[0], initial.center[0] + targetRadius, 'live radius handle x', 0.2);
    await endHandleDrag();
    let doc = await page.evaluate(() => window.nect.document),
      params = gradientParams(doc, layerId, gradientId);
    near(params.radius, targetRadius, 'Radial radius after drag', 0.15);
    assert.deepEqual(params.center, initial.center, 'Radial radius drag keeps center');
    await clickCommand('undo');
    await settle();
    assert.equal(await snapshot(), JSON.stringify(initialDoc), 'Radial radius drag Undo');
    await clickCommand('redo');
    await settle();
    doc = await page.evaluate(() => window.nect.document);
    near(gradientParams(doc, layerId, gradientId).radius, targetRadius, 'Radial Redo radius', 0.15);

    // Radius minimum: dragging onto the center clamps to 1 px and cannot collapse.
    await dragHandle('radius', initial.center, { artboard: true });
    doc = await page.evaluate(() => window.nect.document);
    near(gradientParams(doc, layerId, gradientId).radius, 1, 'Radial minimum radius clamp', 0.05);
    await clickCommand('undo');
    await settle();
    doc = await page.evaluate(() => window.nect.document);

    // Center handle drag moves the ramp center while keeping radius.
    const beforeCenter = gradientParams(doc, layerId, gradientId);
    await dragHandle('center', [initial.center[0] - 40, initial.center[1] + 35]);
    doc = await page.evaluate(() => window.nect.document);
    params = gradientParams(doc, layerId, gradientId);
    near(params.center[0], initial.center[0] - 40, 'Radial center x', 0.05);
    near(params.center[1], initial.center[1] + 35, 'Radial center y', 0.05);
    near(params.radius, beforeCenter.radius, 'Radial center drag keeps radius', 0.001);
    const centerValues = await fieldValues(gradientId, 'center');
    assert.ok(
      centerValues.every(
        (value, index) => Math.abs(value - [params.center[0], params.center[1]][index % 2]) < 0.05,
      ),
      'Radial center fields match committed values',
    );
    const radialSvg = await exported(),
      [cx, cy, r, fx, fy] = radialAttrs(radialSvg);
    near(cx, params.center[0], 'Radial SVG cx', 0.001);
    near(cy, params.center[1], 'Radial SVG cy', 0.001);
    near(r, params.radius, 'Radial SVG r', 0.001);
    near(fx, params.center[0], 'Radial SVG fx', 0.001);
    near(fy, params.center[1], 'Radial SVG fy', 0.001);
    await reopenAndCompare('radial');
  }

  // 3. Angular Gradient: artwork handles, zoom-independent knob, angle drag with
  // atan2, Shift snapping, center drag, Quick Properties sync and SVG/JSON parity.
  {
    const f = singleCardDocument('Angular Gradient Fill', { name: 'Angular handle card' }),
      layerId = f.layer.id,
      gradientId = f.gradient.id;
    await load(f.doc);
    await ensureWorkspacePanel(page, 'inspector');
    await selectArtworkOnCanvas(layerId);
    assert.equal(
      await page.locator('[data-gradient-overlay][data-gradient-source="artwork"]').count(),
      1,
    );
    await page
      .locator(`.inspector-body [data-quick-controls][data-quick-layer="${layerId}"]`)
      .waitFor();
    const initialDoc = await page.evaluate(() => window.nect.document),
      initial = gradientParams(initialDoc, layerId, gradientId),
      screenDistance = async () => {
        const center = await xy(initial.center),
          knob = await handleScreen('angle');
        return Math.hypot(knob[0] - center[0], knob[1] - center[1]);
      };
    near((await handlePoint('center'))[0], initial.center[0], 'Angular center x', 0.02);
    near((await handlePoint('center'))[1], initial.center[1], 'Angular center y', 0.02);
    near(await screenDistance(), 56, 'Angular knob stays 56 screen px from center', 0.6);
    // Zooming the canvas keeps the knob at the same on-screen radius.
    await clickCommand('zoom-in');
    await settle(240);
    near(await screenDistance(), 56, 'Angular knob screen distance stays constant after zoom', 0.6);
    await clickCommand('fit');
    await settle(240);

    // Drag the angle knob below the center: atan2 yields +90° (clockwise).
    await beginHandleDrag('angle');
    await movePointerTo([initial.center[0], initial.center[1] + 140]);
    const quickAngle = await quickFieldValues(gradientId, 'angle'),
      nodeAngle = await fieldValues(gradientId, 'angle');
    assert.ok(quickAngle.length > 0, 'Quick Properties angle input exists');
    assert.ok(
      quickAngle.every((value) => Math.abs(value - 90) < 0.6),
      `Quick Properties angle updates live: ${quickAngle}`,
    );
    assert.ok(
      nodeAngle.every((value) => Math.abs(value - 90) < 0.6),
      `Node card angle updates live: ${nodeAngle}`,
    );
    await endHandleDrag();
    let doc = await page.evaluate(() => window.nect.document),
      params = gradientParams(doc, layerId, gradientId);
    near(params.angle, 90, 'Angular atan2 angle after drag', 0.6);
    assert.deepEqual(params.center, initial.center, 'Angular angle drag keeps center');
    await clickCommand('undo');
    await settle();
    assert.equal(await snapshot(), JSON.stringify(initialDoc), 'Angular angle drag Undo');
    await clickCommand('redo');
    await settle();
    doc = await page.evaluate(() => window.nect.document);
    near(gradientParams(doc, layerId, gradientId).angle, 90, 'Angular Redo angle', 0.6);

    // Shift snaps an arbitrary pointer direction to 15° increments; Alt bypasses.
    const rawPointer = [initial.center[0] + 70, initial.center[1] + 30],
      rawAngle = (Math.atan2(30, 70) * 180) / Math.PI;
    await dragHandle('angle', rawPointer, { modifiers: ['Shift'] });
    doc = await page.evaluate(() => window.nect.document);
    params = gradientParams(doc, layerId, gradientId);
    near(params.angle / 15, Math.round(params.angle / 15), 'Angular Shift snaps to 15°', 0.05);
    near(params.angle, Math.round(rawAngle / 15) * 15, 'Angular Shift expected sector', 0.8);
    await clickCommand('undo');
    await settle();
    await dragHandle('angle', rawPointer, { modifiers: ['Shift', 'Alt'] });
    doc = await page.evaluate(() => window.nect.document);
    params = gradientParams(doc, layerId, gradientId);
    near(params.angle, rawAngle, 'Angular Alt bypass angle', 0.8);
    await clickCommand('undo');
    await settle();

    // Center handle moves both handles; angle is preserved.
    const beforeCenterDoc = await page.evaluate(() => window.nect.document),
      beforeCenter = gradientParams(beforeCenterDoc, layerId, gradientId);
    await dragHandle('center', [initial.center[0] + 25, initial.center[1] - 15]);
    doc = await page.evaluate(() => window.nect.document);
    params = gradientParams(doc, layerId, gradientId);
    near(params.center[0], initial.center[0] + 25, 'Angular center x', 0.05);
    near(params.center[1], initial.center[1] - 15, 'Angular center y', 0.05);
    near(params.angle, beforeCenter.angle, 'Angular center drag keeps angle', 0.001);
    const movedKnob = await handlePoint('angle'),
      knobAngle =
        (Math.atan2(movedKnob[1] - params.center[1], movedKnob[0] - params.center[0]) * 180) /
        Math.PI;
    near(knobAngle, beforeCenter.angle, 'Angular knob follows the committed angle', 0.05);
    const angularSvg = await exported(),
      [, , cx, cy, px, py] = angularPattern(angularSvg),
      sectorAngle = (Math.atan2(py - cy, px - cx) * 180) / Math.PI;
    near(cx, params.center[0], 'Angular SVG pattern center x', 0.01);
    near(cy, params.center[1], 'Angular SVG pattern center y', 0.01);
    near(sectorAngle, params.angle, 'Angular SVG first sector starts at the authored angle', 1.2);
    await reopenAndCompare('angular');
  }

  // 4. Locked / expression-driven / connected handles refuse drags and report why.
  for (const kind of ['locked', 'expression', 'source']) {
    const f = singleCardDocument('Radial Gradient Fill', {
      name: `Radial ${kind} handle card`,
    });
    if (kind === 'locked') f.gradient.params.radius.locked = true;
    if (kind === 'expression') f.gradient.params.radius.expression = '80';
    if (kind === 'source') {
      const driver = node('Math', 650, 260);
      driver.params.a.value = 80;
      f.layer.nodes.push(driver);
      connect(f.layer, driver.id, f.gradient.id, 'radius');
    }
    await load(f.doc);
    await ensureWorkspacePanel(page, 'inspector');
    await selectArtworkInPanel(f.layer.id);
    const radiusHandle = handle('radius');
    assert.equal(
      await radiusHandle.evaluate((element) => element.classList.contains('readonly')),
      true,
      `${kind}: radius handle is read-only`,
    );
    assert.equal(await radiusHandle.getAttribute('data-gradient-editable'), 'false');
    assert.equal(
      await handle('center').evaluate((element) => element.classList.contains('readonly')),
      false,
      `${kind}: unrelated center handle stays editable`,
    );
    const before = await snapshot(),
      beforePoint = await handlePoint('radius');
    const from = await handleScreen('radius');
    await page.mouse.move(...from);
    await page.mouse.down();
    await page.mouse.move(from[0] + 60, from[1] + 20, { steps: 5 });
    await page.mouse.up();
    await settle(160);
    assert.equal(await snapshot(), before, `${kind}: drag leaves document untouched`);
    assert.deepEqual(await handlePoint('radius'), beforePoint, `${kind}: handle stays in place`);
    assert.match(
      await statusText(),
      kind === 'locked' ? /locked/i : kind === 'expression' ? /expression/i : /connected/i,
      `${kind}: status explains refusal`,
    );
    // Center remains draggable on the same artwork: one Undo restores it.
    await dragHandle('center', [
      f.generator.params.center.value[0] - 20,
      f.generator.params.center.value[1] + 15,
    ]);
    const afterCenter = await page.evaluate(() => window.nect.document);
    assert.notEqual(
      JSON.stringify(afterCenter),
      before,
      `${kind}: editable center handle still drags`,
    );
    await clickCommand('undo');
    await settle();
    assert.equal(await snapshot(), before, `${kind}: center drag Undo`);
  }

  // 5. Eyedropper hides gradient handles; returning to Select shows them again.
  {
    const f = singleCardDocument('Linear Gradient Fill', { name: 'Eyedropper tool card' });
    await load(f.doc);
    await ensureWorkspacePanel(page, 'inspector');
    await selectArtworkOnCanvas(f.layer.id);
    assert.equal(await page.locator('[data-gradient-overlay]').count(), 1);
    await page.locator('[data-tool="eyedropper"]').click();
    await settle(140);
    assert.equal(await page.locator('[data-gradient-overlay]').count(), 0);
    await page.locator('[data-tool="select"]').click();
    await settle(140);
    assert.equal(await page.locator('[data-gradient-overlay]').count(), 1);
  }

  assert.deepEqual(errors, []);
  console.log('Gradient canvas handles browser checks passed');
} finally {
  await browser.close();
}
