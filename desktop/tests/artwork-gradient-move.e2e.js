import { ensureWorkspacePanel } from './helpers/workspace-panels.js';
import { openArtworkPanel } from './helpers/artwork-panels.js';
import {
  loadArtworkProject,
  artworkDocumentSnapshot,
  artworkProjectSnapshot,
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

const settle = (ms = 100) => page.waitForTimeout(ms),
  snapshot = () => artworkDocumentSnapshot(page),
  load = (doc) => loadArtworkProject(page, doc),
  exported = () => page.evaluate(() => window.nect.export()),
  documentState = () => page.evaluate(() => window.nect.document),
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
      for (const [, x, y] of candidates) {
        if (
          ![
            [0, 0],
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].every(([dx, dy]) => path.isPointInFill(new DOMPoint(x + dx, y + dy)))
        )
          continue;
        // Gradient canvas handles now own their visible hit targets; drag the
        // artwork from another interior point so the move gesture is exercised.
        const ctm = path.ownerSVGElement?.getScreenCTM?.(),
          screen = ctm ? new DOMPoint(x, y).matrixTransform(ctm) : null;
        if (
          screen &&
          document
            .elementsFromPoint(screen.x, screen.y)
            .some((element) => element.closest?.('[data-gradient-handle]'))
        )
          continue;
        return [x, y];
      }
      throw Error(`Expected a filled gradient artwork interior for ${layerId}`);
    }),
  selectOnCanvas = async (layerId) => {
    await ensureWorkspacePanel(page, 'inspector');
    const point = await interiorPoint(layerId);
    await page.mouse.click(...(await xy(point)));
    await settle();
  },
  dragLayer = async (layerId, delta) => {
    const point = await interiorPoint(layerId),
      from = await xy(point),
      to = await xy([point[0] + delta[0], point[1] + delta[1]]);
    await page.mouse.move(...from);
    await page.mouse.down();
    await page.mouse.move(...to, { steps: 6 });
    await page.mouse.up();
    await settle(200);
  },
  quickControls = (layerId) =>
    page.locator(`.inspector-body [data-quick-controls][data-quick-layer="${layerId}"]`),
  field = (nodeId, key) =>
    page.locator(`.inspector-body .field[data-node="${nodeId}"][data-key="${key}"]`),
  editGradientColor = async (nodeId, key, hex) => {
    await field(nodeId, key).locator('[data-hsl-picker-open]').click();
    await page.locator('[data-hsl-hex]').waitFor();
    await page.locator('[data-hsl-hex]').fill(hex);
    await page.locator('[data-hsl-close]').click();
    await settle(120);
  },
  download = async (action, name, extension) => {
    await fs.mkdir('test-results', { recursive: true });
    const pending = page.waitForEvent('download');
    await clickCommand(action);
    const path = `test-results/artwork-gradient-move-${name}.${extension}`;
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
  };

const GRADIENT_TYPES = ['Linear Gradient Fill', 'Radial Gradient Fill', 'Angular Gradient Fill'];
const GRADIENT_KEYS = {
  'Linear Gradient Fill': ['start', 'end'],
  'Radial Gradient Fill': ['center'],
  'Angular Gradient Fill': ['center'],
};

function addGradientCard(
  doc,
  {
    type = 'Linear Gradient Fill',
    at = [260, 250],
    size = [150, 110],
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
    gradient.params.radius.value = 95;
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
  let previous = gradient;
  let strokeNode = null;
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

function multiCardDocument() {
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
  const cards = [
    addGradientCard(doc, {
      type: 'Linear Gradient Fill',
      at: [170, 190],
      size: [130, 100],
      name: 'Linear review card',
    }),
    addGradientCard(doc, {
      type: 'Radial Gradient Fill',
      at: [430, 280],
      size: [160, 100],
      name: 'Radial review card',
    }),
    addGradientCard(doc, {
      type: 'Angular Gradient Fill',
      at: [710, 210],
      size: [140, 120],
      name: 'Angular review card',
    }),
  ];
  return { doc, cards };
}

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
  const match = /<pattern[^>]*x="([^"]+)" y="([^"]+)"[^>]*><g[^>]*><path d="M([^ ]+) ([^ ]+)L/.exec(
    svg,
  );
  assert.ok(match, 'exported SVG has the angular pattern and first sector');
  return match.slice(1).map(Number);
};
const near = (a, b, message) =>
  assert.ok(Math.abs(a - b) < 0.001, `${message || 'value'}: ${a} != ${b}`);

try {
  await fs.mkdir('test-results', { recursive: true });
  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:5173');
  await page.waitForFunction(() => window.nect);
  await ensureWorkspacePanel(page, 'inspector');

  // 1. Drag, Quick Properties color edit, Duplicate in place, SVG/JSON/Undo parity
  // for each literal single Gradient Fill route.
  for (const type of GRADIENT_TYPES) {
    const label = type.toLowerCase().replaceAll(' ', '-'),
      f = singleCardDocument(type),
      layerId = f.layer.id,
      gradientId = f.gradient.id;
    await load(f.doc);
    await ensureWorkspacePanel(page, 'inspector');
    await selectOnCanvas(layerId);
    assert.equal(
      await quickControls(layerId).isVisible(),
      true,
      `${type}: Quick Properties visible`,
    );
    assert.deepEqual(
      await page
        .locator('.inspector-body [data-quick-section]')
        .evaluateAll((sections) => sections.map((section) => section.dataset.quickSection)),
      ['geometry', 'gradient', 'stroke'],
      `${type}: Geometry, Gradient and Stroke sections`,
    );
    assert.equal(
      (await field(gradientId, 'startColor').count()) > 0 ||
        (await field(gradientId, 'endColor').count()) > 0,
      true,
      `${type}: gradient color fields render`,
    );
    assert.equal(
      await page.locator('[data-duplicate-artwork]').isEnabled(),
      true,
      `${type}: Duplicate in place is enabled`,
    );
    assert.equal(
      await page.locator('.artwork-move-status').innerText(),
      'Drag artwork to move',
      `${type}: Drag artwork to move status`,
    );

    const before = await snapshot(),
      beforeDoc = JSON.parse(before),
      beforeSvg = await exported(),
      beforeLayer = beforeDoc.layers.find((layer) => layer.id === layerId),
      beforeGenerator = beforeLayer.nodes.find((entry) => entry.id === f.generator.id),
      beforeGradient = beforeLayer.nodes.find((entry) => entry.id === gradientId),
      beforeCoords = Object.fromEntries(
        GRADIENT_KEYS[type].map((key) => [key, [...beforeGradient.params[key].value]]),
      );

    await dragLayer(layerId, [62, 38]);
    const moved = await snapshot(),
      movedDoc = JSON.parse(moved),
      movedLayer = movedDoc.layers.find((layer) => layer.id === layerId),
      movedGenerator = movedLayer.nodes.find((entry) => entry.id === f.generator.id),
      movedGradient = movedLayer.nodes.find((entry) => entry.id === gradientId),
      dx = movedGenerator.params.center.value[0] - beforeGenerator.params.center.value[0],
      dy = movedGenerator.params.center.value[1] - beforeGenerator.params.center.value[1];
    assert.ok(Math.abs(dx) > 1 && Math.abs(dy) > 1, `${type}: drag moved the card`);
    for (const key of GRADIENT_KEYS[type])
      assert.deepEqual(
        movedGradient.params[key].value,
        [beforeCoords[key][0] + dx, beforeCoords[key][1] + dy],
        `${type}: ${key} follows the shape delta`,
      );
    if (type === 'Radial Gradient Fill') assert.equal(movedGradient.params.radius.value, 95);
    if (type === 'Angular Gradient Fill') assert.equal(movedGradient.params.angle.value, 35);
    assert.notEqual(moved, before);

    const movedSvg = await exported();
    if (type === 'Linear Gradient Fill') {
      const attrs = linearAttrs(movedSvg);
      attrs.forEach((value, index) => {
        const expected = [...movedGradient.params.start.value, ...movedGradient.params.end.value][
          index
        ];
        near(value, expected, `${type} SVG linear endpoint ${index}`);
      });
    } else if (type === 'Radial Gradient Fill') {
      const [cx, cy, radius, fx, fy] = radialAttrs(movedSvg);
      near(cx, movedGradient.params.center.value[0], `${type} SVG cx`);
      near(cy, movedGradient.params.center.value[1], `${type} SVG cy`);
      near(radius, movedGradient.params.radius.value, `${type} SVG r`);
      near(fx, movedGradient.params.center.value[0], `${type} SVG fx`);
      near(fy, movedGradient.params.center.value[1], `${type} SVG fy`);
    } else {
      const beforePattern = angularPattern(beforeSvg),
        afterPattern = angularPattern(movedSvg);
      near(afterPattern[0], beforePattern[0] + dx, `${type} SVG pattern x`);
      near(afterPattern[1], beforePattern[1] + dy, `${type} SVG pattern y`);
      near(afterPattern[2], beforePattern[2] + dx, `${type} SVG sector center x`);
      near(afterPattern[3], beforePattern[3] + dy, `${type} SVG sector center y`);
    }

    // One Undo restores both the shape and the gradient; one Redo restores both.
    await clickCommand('undo');
    await settle();
    assert.equal(await snapshot(), before, `${type}: drag Undo restores shape and gradient`);
    assert.equal(
      await page.locator('[data-action="undo"]').isDisabled(),
      true,
      `${type}: drag is exactly one Undo step`,
    );
    await clickCommand('redo');
    await settle();
    assert.equal(await snapshot(), moved, `${type}: drag Redo restores shape and gradient`);

    // Quick Properties color edit stays on the canvas selection and is one Undo.
    await ensureWorkspacePanel(page, 'inspector');
    if (!(await quickControls(layerId).isVisible())) await selectOnCanvas(layerId);
    const colorField = 'startColor',
      editedHex =
        type === 'Linear Gradient Fill'
          ? '#2a9d8f'
          : type === 'Radial Gradient Fill'
            ? '#264653'
            : '#e76f51';
    const beforeColor = await snapshot();
    await editGradientColor(gradientId, colorField, editedHex);
    const afterColorDoc = await documentState(),
      afterColorGradient = afterColorDoc.layers
        .find((layer) => layer.id === layerId)
        .nodes.find((entry) => entry.id === gradientId);
    assert.deepEqual(
      afterColorGradient.params[colorField].value,
      { hex: editedHex, alpha: 1 },
      `${type}: Quick Properties edited the gradient color`,
    );
    const colorSvg = await exported();
    if (type === 'Angular Gradient Fill')
      assert.ok(
        colorSvg.includes(`fill="${editedHex}"`),
        `${type}: SVG keeps the new sector color`,
      );
    else
      assert.ok(colorSvg.includes(`stop-color="${editedHex}"`), `${type}: SVG keeps the new color`);
    assert.equal(await quickControls(layerId).isVisible(), true, `${type}: selection stays`);
    await clickCommand('undo');
    await settle();
    assert.equal(await snapshot(), beforeColor, `${type}: one Undo restores gradient color`);
    await clickCommand('redo');
    await settle();
    const afterColor = await snapshot();
    assert.notEqual(afterColor, beforeColor);

    // Duplicate in place copies the complete gradient route as one Undo step.
    await ensureWorkspacePanel(page, 'inspector');
    if (!(await quickControls(layerId).isVisible())) await selectOnCanvas(layerId);
    const beforeDuplicate = await snapshot();
    await page.locator('[data-duplicate-artwork]').click();
    await settle(200);
    const duplicated = JSON.parse(await snapshot()),
      copy = duplicated.layers.find((layer) => layer.name === `${f.layer.name} copy`),
      source = duplicated.layers.find((layer) => layer.id === layerId);
    assert.ok(copy, `${type}: Duplicate in place inserted a copy`);
    assert.equal(duplicated.layers.length, beforeDoc.layers.length + 1);
    assert.equal(copy.id, await page.locator('.layer.selected').getAttribute('data-layer'));
    const copyGradient = copy.nodes.find((entry) => entry.type === type),
      sourceGradient = source.nodes.find((entry) => entry.id === gradientId);
    assert.notEqual(copyGradient.id, sourceGradient.id);
    for (const key of [...GRADIENT_KEYS[type], colorField])
      assert.deepEqual(
        copyGradient.params[key].value,
        sourceGradient.params[key].value,
        `${type}: copy keeps ${key}`,
      );
    assert.ok(
      copy.nodes.some((entry) => entry.id === copyGradient.params.path.source),
      `${type}: copy route stays inside the copy`,
    );
    const duplicatedSvg = await exported();
    assert.ok(duplicatedSvg.includes('data-layer="' + f.layer.name + ' copy"'));
    const afterDuplicate = await snapshot();
    assert.notEqual(afterDuplicate, beforeDuplicate);
    await clickCommand('undo');
    await settle();
    assert.equal(await snapshot(), beforeDuplicate, `${type}: one Undo removes the copy`);
    await clickCommand('redo');
    await settle();
    assert.equal(await snapshot(), afterDuplicate, `${type}: redo restores the copy`);

    await reopenAndCompare(label);
  }

  // 2. Alignment and equal-gap distribution move every gradient with its shape.
  {
    const { doc, cards } = multiCardDocument(),
      ids = cards.map((card) => card.layer.id);
    await load(doc);
    await ensureWorkspacePanel(page, 'layers');
    for (const [index, id] of ids.entries())
      await page.locator(`[data-select-layer="${id}"]`).click({
        modifiers: index ? ['Shift'] : [],
      });
    await page.waitForFunction(
      (count) => document.querySelectorAll('.layer.selected').length === count,
      3,
    );
    await openArtworkPanel(page);
    assert.equal(await page.locator('[data-align-artwork="left"]').isEnabled(), true);
    const before = await snapshot(),
      beforeDoc = JSON.parse(before),
      beforeMetrics = cards.map((card) => {
        const layer = beforeDoc.layers.find((entry) => entry.id === card.layer.id),
          gradient = layer.nodes.find((entry) => entry.id === card.gradient.id),
          shape = page.locator(`.shape[data-layer="${card.layer.id}"]`);
        return { id: card.layer.id, gradientId: card.gradient.id, type: card.gradient.type, shape };
      });
    const beforeSvg = await exported();
    await page.locator('[data-align-artwork="left"]').click();
    await settle(200);
    const aligned = await snapshot();
    assert.notEqual(aligned, before);
    const alignedDoc = JSON.parse(aligned);
    // Derive each shape's exact bound from the shared evaluation via exported SVG paths.
    const shapeBounds = await page.locator('.shape').evaluateAll((paths) =>
      paths.map((path) => {
        const box = path.getBBox();
        return { layer: path.dataset.layer, x: box.x, y: box.y };
      }),
    );
    const leftEdges = shapeBounds.map((entry) => entry.x);
    assert.ok(Math.max(...leftEdges) - Math.min(...leftEdges) < 0.0002, 'left edges align');
    for (const card of cards) {
      const oldLayer = beforeDoc.layers.find((entry) => entry.id === card.layer.id),
        newLayer = alignedDoc.layers.find((entry) => entry.id === card.layer.id),
        oldGradient = oldLayer.nodes.find((entry) => entry.id === card.gradient.id),
        newGradient = newLayer.nodes.find((entry) => entry.id === card.gradient.id),
        oldShape = oldLayer.nodes.find((entry) => entry.id === card.generator.id),
        newShape = newLayer.nodes.find((entry) => entry.id === card.generator.id),
        dx = newShape.params.center.value[0] - oldShape.params.center.value[0],
        dy = newShape.params.center.value[1] - oldShape.params.center.value[1];
      for (const key of GRADIENT_KEYS[card.gradient.type]) {
        near(
          newGradient.params[key].value[0],
          oldGradient.params[key].value[0] + dx,
          `${card.gradient.type} align x`,
        );
        near(
          newGradient.params[key].value[1],
          oldGradient.params[key].value[1] + dy,
          `${card.gradient.type} align y`,
        );
      }
      if (card.gradient.type === 'Radial Gradient Fill')
        assert.equal(newGradient.params.radius.value, oldGradient.params.radius.value);
      if (card.gradient.type === 'Angular Gradient Fill')
        assert.equal(newGradient.params.angle.value, oldGradient.params.angle.value);
    }
    const alignedSvg = await exported();
    const alignedLinear = linearAttrs(alignedSvg),
      alignedRadial = radialAttrs(alignedSvg),
      alignedAngular = angularPattern(alignedSvg),
      beforeAngular = angularPattern(beforeSvg);
    const linearCard = cards[0],
      radialCard = cards[1],
      angularCard = cards[2],
      alignedLinearNode = alignedDoc.layers
        .find((entry) => entry.id === linearCard.layer.id)
        .nodes.find((entry) => entry.id === linearCard.gradient.id),
      alignedRadialNode = alignedDoc.layers
        .find((entry) => entry.id === radialCard.layer.id)
        .nodes.find((entry) => entry.id === radialCard.gradient.id),
      angularOld = beforeDoc.layers
        .find((entry) => entry.id === angularCard.layer.id)
        .nodes.find((entry) => entry.id === angularCard.generator.id),
      angularNew = alignedDoc.layers
        .find((entry) => entry.id === angularCard.layer.id)
        .nodes.find((entry) => entry.id === angularCard.generator.id),
      angularDx = angularNew.params.center.value[0] - angularOld.params.center.value[0],
      angularDy = angularNew.params.center.value[1] - angularOld.params.center.value[1];
    alignedLinear.forEach((value, index) =>
      near(
        value,
        [...alignedLinearNode.params.start.value, ...alignedLinearNode.params.end.value][index],
        `aligned SVG linear ${index}`,
      ),
    );
    near(alignedRadial[0], alignedRadialNode.params.center.value[0], 'aligned SVG radial cx');
    near(alignedRadial[1], alignedRadialNode.params.center.value[1], 'aligned SVG radial cy');
    near(alignedAngular[0], beforeAngular[0] + angularDx, 'aligned SVG angular pattern x');
    near(alignedAngular[1], beforeAngular[1] + angularDy, 'aligned SVG angular pattern y');
    assert.equal(await snapshot(), aligned, 'alignment is one atomic snapshot');
    await clickCommand('undo');
    await settle();
    assert.equal(await snapshot(), before, 'alignment Undo restores every gradient and shape');
    await clickCommand('redo');
    await settle();
    assert.equal(await snapshot(), aligned, 'alignment Redo restores every gradient and shape');

    // Equal gaps between the three cards also shifts the middle gradient.
    // Reload the original staggered layout so the outer edges remain distinct.
    await load(doc);
    await ensureWorkspacePanel(page, 'layers');
    for (const [index, id] of ids.entries())
      await page.locator(`[data-select-layer="${id}"]`).click({
        modifiers: index ? ['Shift'] : [],
      });
    await page.waitForFunction(
      (count) => document.querySelectorAll('.layer.selected').length === count,
      3,
    );
    await openArtworkPanel(page);
    assert.equal(await page.locator('[data-distribute-gap="gap-x"]').isEnabled(), true);
    const beforeSpread = await snapshot(),
      beforeSpreadDoc = JSON.parse(beforeSpread),
      middle = cards[1],
      middleOldShape = beforeSpreadDoc.layers
        .find((entry) => entry.id === middle.layer.id)
        .nodes.find((entry) => entry.id === middle.generator.id),
      middleOldGradient = beforeSpreadDoc.layers
        .find((entry) => entry.id === middle.layer.id)
        .nodes.find((entry) => entry.id === middle.gradient.id);
    await page.locator('[data-distribute-gap="gap-x"]').click();
    await settle(200);
    const spread = await snapshot();
    assert.notEqual(spread, beforeSpread);
    const spreadDoc = JSON.parse(spread),
      middleNewShape = spreadDoc.layers
        .find((entry) => entry.id === middle.layer.id)
        .nodes.find((entry) => entry.id === middle.generator.id),
      middleNewGradient = spreadDoc.layers
        .find((entry) => entry.id === middle.layer.id)
        .nodes.find((entry) => entry.id === middle.gradient.id),
      spreadDx = middleNewShape.params.center.value[0] - middleOldShape.params.center.value[0],
      spreadDy = middleNewShape.params.center.value[1] - middleOldShape.params.center.value[1];
    assert.ok(Math.abs(spreadDx) > 1 || Math.abs(spreadDy) > 1, 'gap distribution moved a member');
    near(
      middleNewGradient.params.center.value[0],
      middleOldGradient.params.center.value[0] + spreadDx,
      'gap distribution moves radial center',
    );
    near(
      middleNewGradient.params.center.value[1],
      middleOldGradient.params.center.value[1] + spreadDy,
      'gap distribution keeps radial center y',
    );
    await clickCommand('undo');
    await settle();
    assert.equal(await snapshot(), beforeSpread, 'gap distribution Undo restores every gradient');
    await clickCommand('redo');
    await settle();
    assert.equal(await snapshot(), spread, 'gap distribution Redo restores the spread');
  }

  // 3. Expression- and connection-driven gradients refuse move/duplicate/quick edit
  // and hand the Gradient Fill node to the graph.
  for (const kind of ['expression', 'connection', 'locked']) {
    const f = singleCardDocument('Linear Gradient Fill', {
        name: `${kind} driven gradient`,
      }),
      gradient = f.gradient;
    if (kind === 'expression') gradient.params.start.expression = '100; 200';
    if (kind === 'connection') {
      const vector = node('Vector', 40, 260);
      vector.params.value.value = [120, 100];
      f.layer.nodes.unshift(vector);
      gradient.params.end.source = vector.id;
    }
    if (kind === 'locked') gradient.params.start.locked = true;
    await load(f.doc);
    await ensureWorkspacePanel(page, 'inspector');
    await selectOnCanvas(f.layer.id);
    const status = await page.locator('.artwork-move-status').innerText();
    assert.match(
      status,
      /Linear Gradient Fill (start|end) coordinate/,
      `${kind}: move refusal names the gradient`,
    );
    assert.match(
      status,
      kind === 'expression'
        ? /has an expression/
        : kind === 'connection'
          ? /connected to a source/
          : /is locked/,
      `${kind}: move refusal reason`,
    );
    assert.equal(
      await page.locator('[data-duplicate-artwork]').isDisabled(),
      true,
      `${kind}: Duplicate in place disabled`,
    );
    const fallback = quickControls(f.layer.id);
    assert.equal(
      await fallback.getAttribute('data-quick-controls'),
      'unsupported',
      `${kind}: quick fallback`,
    );
    const reasonField = fallback.locator('.artwork-quick-reason');
    assert.equal(
      await reasonField.isVisible(),
      false,
      `${kind}: duplicate quick reason is visually collapsed`,
    );
    const reason = await reasonField.textContent();
    assert.match(reason, /^[^\n]+$/, `${kind}: one-line reason`);
    assert.match(
      reason,
      /Linear Gradient Fill (start|end) coordinate/,
      `${kind}: quick reason names gradient`,
    );
    const before = await snapshot();
    const button = fallback.locator('[data-select-artwork-node]');
    assert.equal(await button.innerText(), 'Select node in graph');
    assert.equal(await button.getAttribute('data-select-artwork-node'), gradient.id);
    await button.click();
    await page.locator(`.node.selected[data-id="${gradient.id}"]`).waitFor();
    await settle();
    assert.equal(
      await page.locator('.inspector-body .inspector-node-title').innerText(),
      gradient.name,
    );
    assert.equal(await quickControls(f.layer.id).count(), 0, `${kind}: leaves artwork mode`);
    assert.equal(await snapshot(), before, `${kind}: navigation leaves document untouched`);
  }

  assert.deepEqual(errors, []);
  console.log('Artwork gradient move/align/duplicate/Quick Properties browser checks passed');
} finally {
  await browser.close();
}
