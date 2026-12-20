import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { Window } from 'happy-dom';
import { resolveMainRelativeImports } from './helpers/main-data-url.js';
import { openDOMPanel } from './helpers/dom-workspace-controls.js';
import { blankDocument, connect, node, serialize } from '../src/core.js';
import { appendArtwork } from '../src/artwork-creation.js';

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

function eyedropperDocument({ paletteAlpha = 1, paletteStrokeAlpha = 1 } = {}) {
  const doc = blankDocument();
  doc.width = 960;
  doc.height = 540;
  doc.layers[0].name = 'Empty base';

  const palette = appendArtwork(doc, 'Rectangle', { at: [190, 170], name: 'Palette coral' });
  const paletteLayer = doc.layers.find((entry) => entry.id === palette.layerId);
  paletteLayer.nodes[0].params.size.value = [160, 110];
  paletteLayer.nodes[1].params.color.value = { hex: '#e06a4b', alpha: paletteAlpha };
  const paletteStroke = addStroke(paletteLayer, {
    color: '#1e2d3b',
    alpha: paletteStrokeAlpha,
    width: 8,
  });

  const target = appendArtwork(doc, 'Rectangle', { at: [620, 270], name: 'Target card' });
  const targetLayer = doc.layers.find((entry) => entry.id === target.layerId);
  targetLayer.nodes[0].params.size.value = [220, 140];
  targetLayer.nodes[1].params.color.value = { hex: '#264653', alpha: 1 };
  const targetStroke = addStroke(targetLayer, { color: '#f4a261', alpha: 1, width: 6 });

  const gradient = appendArtwork(doc, 'Rectangle', { at: [440, 420], name: 'Gradient chip' });
  const gradientLayer = doc.layers.find((entry) => entry.id === gradient.layerId);
  gradientLayer.nodes[0].params.size.value = [180, 90];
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

test('Eyedropper shortcut, Escape, guards and pure sampling apply in the editor DOM', async (t) => {
  const win = new Window({ url: 'http://localhost:5173' });
  win.document.body.innerHTML = '<div id="app"></div>';
  let pending = [];
  for (const key of ['window', 'document', 'HTMLElement']) globalThis[key] = win[key];
  globalThis.MutationObserver = win.MutationObserver;
  globalThis.requestAnimationFrame = (fn) => {
    pending.push(fn);
    return pending.length;
  };
  const flush = () => {
    const jobs = pending;
    pending = [];
    jobs.forEach((fn) => fn(0));
  };
  const tick = (ms = 8) => new Promise((resolve) => setTimeout(resolve, ms));
  const matrix = {
    a: 1,
    b: 0,
    c: 0,
    d: 1,
    e: 0,
    f: 0,
    inverse() {
      return this;
    },
  };
  globalThis.DOMPoint = class {
    constructor(x, y) {
      this.x = x;
      this.y = y;
    }
    matrixTransform() {
      return { x: this.x, y: this.y };
    }
  };
  win.SVGElement.prototype.getScreenCTM = () => matrix;
  win.SVGSVGElement.prototype.getScreenCTM = () => matrix;
  globalThis.fetch = async () => ({
    ok: true,
    arrayBuffer: async () => {
      const b = await fs.readFile(new URL('../public/fonts/DejaVuSans.ttf', import.meta.url));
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
  source +=
    '\nwindow.eyeUI = () => ({ tool, activeLayer, artworkTarget, artworkSelection: [...artworkSelection], selected, past: history.past.length, future: history.future.length, draft: !!penDraft, message, error, revision: session.state.expectedRevision }); window.eyeRender = () => render(); window.eyeActiveTool = () => document.querySelector(".canvas-stage")?.classList.contains("eyedropper-active") ? "eyedropper" : "select";';
  await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  flush();

  const $ = (selector) => document.querySelector(selector),
    $$ = (selector) => [...document.querySelectorAll(selector)],
    ui = () => win.eyeUI(),
    saved = () => serialize(win.nect.document),
    load = (doc) => {
      win.nect.load(serialize(doc));
      flush();
    },
    click = async (selector) => {
      const element = $(selector);
      assert.ok(element, `Expected ${selector}`);
      element.click();
      flush();
      await tick(2);
      flush();
    },
    selectLayer = async (id) => {
      openDOMPanel(document, 'layers');
      flush();
      $(`[data-select-layer="${id}"]`).click();
      flush();
      openDOMPanel(document, 'inspector');
      flush();
      await tick(2);
      flush();
    },
    key = (el, name, extra = {}) => {
      const event = new win.KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        key: name,
        ...extra,
      });
      if (extra.isComposing) Object.defineProperty(event, 'isComposing', { value: true });
      if (extra.keyCode === 229) Object.defineProperty(event, 'keyCode', { value: 229 });
      el.dispatchEvent(event);
      flush();
      return event;
    },
    fire = (el, extra = {}) => {
      const event = new win.PointerEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        pointerId: 3,
        button: 0,
        clientX: 200,
        clientY: 200,
        ...extra,
      });
      el.dispatchEvent(event);
      flush();
      return event;
    },
    shape = (id) => $(`.shape[data-layer="${id}"]`),
    status = () => $('.status .message').textContent,
    statusError = () => $('.status').classList.contains('error'),
    fillValue = (fixture) =>
      win.nect.document.layers
        .find((entry) => entry.id === fixture.target.layerId)
        .nodes.find((entry) => entry.id === fixture.target.fillId).params.color.value,
    strokeValue = (fixture) =>
      win.nect.document.layers
        .find((entry) => entry.id === fixture.target.layerId)
        .nodes.find((entry) => entry.id === fixture.target.strokeId).params.color.value,
    swatchStyle = (nodeId, key) =>
      $(
        `.inspector-body .field[data-node="${nodeId}"][data-key="${key}"] [data-hsl-picker-open]`,
      )?.getAttribute('style') || '';

  await t.test(
    'I activates Eyedropper, V/Escape return to Select, and input guards stay inert',
    async () => {
      const fixture = eyedropperDocument();
      load(fixture.doc);
      assert.equal($('[data-tool="eyedropper"]').getAttribute('aria-label'), 'Eyedropper (I)');
      assert.equal($('[data-tool="eyedropper"]').getAttribute('title'), 'Eyedropper (I)');
      assert.equal($('[data-tool="eyedropper"]').getAttribute('aria-pressed'), 'false');
      assert.ok($('[data-tool="eyedropper"] svg[data-icon="eyedropper"]'));

      await selectLayer(fixture.target.layerId);
      $('.canvas-stage').focus();
      key($('.canvas-stage'), 'i');
      assert.equal(ui().tool, 'eyedropper');
      assert.equal($('[data-tool="eyedropper"]').getAttribute('aria-pressed'), 'true');
      assert.equal($('[data-tool="select"]').getAttribute('aria-pressed'), 'false');
      assert.equal(win.eyeActiveTool(), 'eyedropper');
      assert.match($('.canvas-selection-hint').textContent, /Eyedropper/);
      assert.equal(document.activeElement, $('.canvas-stage'));
      assert.match(status(), /click a visible shape/i);

      key($('.canvas-stage'), 'Escape');
      assert.equal(ui().tool, 'select');
      assert.equal($('[data-tool="select"]').getAttribute('aria-pressed'), 'true');
      assert.equal(win.eyeActiveTool(), 'select');
      assert.doesNotMatch($('.canvas-selection-hint').textContent, /Eyedropper/);

      key($('.canvas-stage'), 'i');
      assert.equal(ui().tool, 'eyedropper');
      key($('.canvas-stage'), 'v');
      assert.equal(ui().tool, 'select');

      // Typing in an input never activates the shortcut.
      const nameInput = $('.inspector-body [data-layer-name]');
      assert.ok(nameInput);
      nameInput.focus();
      key(nameInput, 'i');
      assert.equal(ui().tool, 'select');

      // IME composition and legacy keyCode 229 never activate the shortcut.
      key($('.canvas-stage'), 'i', { isComposing: true, keyCode: 229 });
      assert.equal(ui().tool, 'select');
      key($('.canvas-stage'), 'i', { keyCode: 229 });
      assert.equal(ui().tool, 'select');

      // A dialog owns its keyboard input.
      const dialog = document.createElement('dialog');
      dialog.open = true;
      dialog.innerHTML = '<button type="button">Confirm</button>';
      document.body.append(dialog);
      key(dialog.querySelector('button'), 'i');
      assert.equal(ui().tool, 'select');
      dialog.remove();

      // A Pen draft retains ownership: the I shortcut does not fire and the draft stays.
      await click('[data-tool="pen"]');
      assert.equal(ui().tool, 'pen');
      fire($('.artboard'), { clientX: 500, clientY: 300 });
      win.document.dispatchEvent(
        new win.PointerEvent('pointerup', {
          bubbles: true,
          cancelable: true,
          pointerId: 3,
          button: 0,
          clientX: 500,
          clientY: 300,
        }),
      );
      flush();
      assert.equal(ui().draft, true);
      const draftBefore = saved();
      key($('.canvas-stage'), 'i');
      assert.equal(ui().tool, 'pen');
      assert.equal(ui().draft, true);
      assert.equal(saved(), draftBefore);
      $('[data-pen-cancel]').click();
      flush();
    },
  );

  await t.test(
    'Fill and Stroke picks apply with one Undo/Redo each and sync Inspector and canvas',
    async () => {
      const fixture = eyedropperDocument();
      load(fixture.doc);
      await selectLayer(fixture.target.layerId);
      $('.canvas-stage').focus();
      key($('.canvas-stage'), 'i');
      assert.equal(ui().tool, 'eyedropper');
      const before = saved(),
        start = ui();

      fire(shape(fixture.palette.layerId));
      const afterFill = saved();
      const fill = ui();
      assert.equal(fill.tool, 'eyedropper', 'Eyedropper stays active for continuous picks');
      assert.equal(fill.past, start.past + 1, 'one fill pick is one Undo');
      assert.equal(fill.artworkTarget, fixture.target.layerId);
      assert.equal(fill.activeLayer, fixture.target.layerId);
      assert.deepEqual(fillValue(fixture), { hex: '#e06a4b', alpha: 1 });
      assert.equal(status(), 'Picked fill #e06a4b');
      assert.equal(statusError(), false);
      assert.equal(shape(fixture.target.layerId).getAttribute('fill'), '#e06a4b');
      assert.match(swatchStyle(fixture.target.fillId, 'color'), /#e06a4b/);
      assert.equal(win.nect.export().includes('fill="#e06a4b"'), true);

      fire(shape(fixture.palette.layerId), { shiftKey: true, clientX: 240, clientY: 210 });
      const afterStroke = saved();
      const stroke = ui();
      assert.equal(stroke.tool, 'eyedropper', 'Eyedropper stays active after Shift-click');
      assert.equal(stroke.past, start.past + 2, 'one stroke pick is one Undo');
      assert.equal(stroke.artworkTarget, fixture.target.layerId);
      assert.deepEqual(strokeValue(fixture), { hex: '#1e2d3b', alpha: 1 });
      assert.equal(status(), 'Picked stroke #1e2d3b');
      assert.equal(statusError(), false);
      assert.equal(shape(fixture.target.layerId).getAttribute('stroke'), '#1e2d3b');
      assert.match(swatchStyle(fixture.target.strokeId, 'color'), /#1e2d3b/);
      const svg = win.nect.export();
      assert.ok(svg.includes('fill="#e06a4b"'));
      assert.ok(svg.includes('stroke="#1e2d3b"'));

      // Undo the stroke, then the fill: each pick was exactly one History step.
      await click('[data-action="undo"]');
      assert.deepEqual(fillValue(fixture), { hex: '#e06a4b', alpha: 1 });
      assert.deepEqual(strokeValue(fixture), { hex: '#f4a261', alpha: 1 });
      assert.equal(ui().past, start.past + 1);
      await click('[data-action="undo"]');
      assert.equal(saved(), before, 'two Undos restore the exact starting document');
      assert.equal(shape(fixture.target.layerId).getAttribute('fill'), '#264653');
      assert.equal(shape(fixture.target.layerId).getAttribute('stroke'), '#f4a261');

      await click('[data-action="redo"]');
      assert.deepEqual(fillValue(fixture), { hex: '#e06a4b', alpha: 1 });
      await click('[data-action="redo"]');
      assert.equal(saved(), afterStroke, 'two Redos restore the exact picked document');
      assert.equal(shape(fixture.target.layerId).getAttribute('fill'), '#e06a4b');
      assert.equal(shape(fixture.target.layerId).getAttribute('stroke'), '#1e2d3b');
      assert.match(swatchStyle(fixture.target.fillId, 'color'), /#e06a4b/);
      assert.match(swatchStyle(fixture.target.strokeId, 'color'), /#1e2d3b/);
      assert.notEqual(afterStroke, afterFill);
    },
  );

  await t.test(
    'unsupported samples and inapplicable targets report reasons without History or document changes',
    async () => {
      const fixture = eyedropperDocument();
      load(fixture.doc);
      await selectLayer(fixture.target.layerId);
      $('.canvas-stage').focus();
      key($('.canvas-stage'), 'i');
      const before = saved(),
        beforeUI = ui();

      // Gradient artwork is explicitly rejected.
      fire(shape(fixture.gradient.layerId));
      assert.equal(ui().tool, 'eyedropper');
      assert.equal(statusError(), true);
      assert.match(status(), /Gradient/);
      assert.equal(saved(), before);
      assert.equal(ui().past, beforeUI.past);
      assert.equal(ui().revision, beforeUI.revision);
      assert.equal(ui().artworkTarget, fixture.target.layerId);

      // Shift-clicking artwork with no stroke is rejected rather than ignored.
      fire(shape(fixture.gradient.layerId), { shiftKey: true });
      assert.equal(statusError(), true);
      assert.match(status(), /no stroke/i);
      assert.equal(saved(), before);
      assert.equal(ui().past, beforeUI.past);

      // Blank canvas click is rejected with guidance and no mutation.
      fire($('.artboard'), { clientX: 900, clientY: 500 });
      assert.equal(statusError(), true);
      assert.match(status(), /visible shape/i);
      assert.equal(saved(), before);
      assert.equal(ui().past, beforeUI.past);

      // No selected artwork target: sampling succeeds but applying is refused.
      const fresh = eyedropperDocument();
      load(fresh.doc);
      $('.canvas-stage').focus();
      key($('.canvas-stage'), 'i');
      const noSelectionBefore = saved(),
        noSelectionUI = ui();
      fire(shape(fresh.palette.layerId));
      assert.equal(statusError(), true);
      assert.match(status(), /Select one artwork layer/i);
      assert.equal(saved(), noSelectionBefore);
      assert.equal(ui().past, noSelectionUI.past);
      assert.equal(ui().tool, 'eyedropper');

      // Locked artwork target is refused without unlocking or editing it.
      const locked = eyedropperDocument();
      locked.doc.layers.find((entry) => entry.id === locked.target.layerId).locked = true;
      load(locked.doc);
      await selectLayer(locked.target.layerId);
      $('.canvas-stage').focus();
      key($('.canvas-stage'), 'i');
      const lockedBefore = saved(),
        lockedUI = ui();
      fire(shape(locked.palette.layerId));
      assert.equal(statusError(), true);
      assert.match(status(), /Unlock/);
      assert.equal(saved(), lockedBefore);
      assert.equal(ui().past, lockedUI.past);
      assert.equal(ui().tool, 'eyedropper');

      // A shared-color-bound target keeps its binding and reports why it was refused.
      const shared = eyedropperDocument();
      shared.doc.schemaVersion = 54;
      shared.doc.colorSlots = [
        { id: 'studio-coral', name: 'Studio Coral', value: { hex: '#336699', alpha: 1 } },
      ];
      const sharedTargetLayer = shared.doc.layers.find(
        (entry) => entry.id === shared.target.layerId,
      );
      sharedTargetLayer.nodes.find(
        (entry) => entry.id === shared.target.fillId,
      ).params.color.colorSlotId = 'studio-coral';
      load(shared.doc);
      await selectLayer(shared.target.layerId);
      $('.canvas-stage').focus();
      key($('.canvas-stage'), 'i');
      const sharedBefore = saved(),
        sharedUI = ui();
      fire(shape(shared.palette.layerId));
      assert.equal(statusError(), true);
      assert.match(status(), /shared Color/);
      assert.equal(saved(), sharedBefore);
      assert.equal(ui().past, sharedUI.past);
      const bound = win.nect.document.layers
        .find((entry) => entry.id === shared.target.layerId)
        .nodes.find((entry) => entry.id === shared.target.fillId).params.color;
      assert.equal(bound.colorSlotId, 'studio-coral');
      assert.deepEqual(shared.doc.colorSlots, [
        { id: 'studio-coral', name: 'Studio Coral', value: { hex: '#336699', alpha: 1 } },
      ]);
    },
  );

  await t.test('semi-transparent picks show opacity in status and transfer alpha', async () => {
    const fixture = eyedropperDocument({ paletteAlpha: 0.6, paletteStrokeAlpha: 0.4 });
    load(fixture.doc);
    await selectLayer(fixture.target.layerId);
    $('.canvas-stage').focus();
    key($('.canvas-stage'), 'i');
    const start = ui();

    fire(shape(fixture.palette.layerId));
    assert.equal(status(), 'Picked fill #e06a4b · 60%');
    assert.equal(statusError(), false);
    assert.deepEqual(fillValue(fixture), { hex: '#e06a4b', alpha: 0.6 });
    assert.equal(ui().tool, 'eyedropper');
    assert.equal(ui().past, start.past + 1);

    fire(shape(fixture.palette.layerId), { shiftKey: true });
    assert.equal(status(), 'Picked stroke #1e2d3b · 40%');
    assert.equal(statusError(), false);
    assert.deepEqual(strokeValue(fixture), { hex: '#1e2d3b', alpha: 0.4 });
    assert.equal(ui().tool, 'eyedropper');
    assert.equal(ui().past, start.past + 2);
  });

  await win.happyDOM.close();
});
