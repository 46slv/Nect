import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { Window } from 'happy-dom';
import { resolveMainRelativeImports } from './helpers/main-data-url.js';
import { openDOMPanel } from './helpers/dom-workspace-controls.js';
import { blankDocument, connect, node, serialize } from '../src/core.js';
import { appendArtwork } from '../src/artwork-creation.js';

test('Artwork Quick Properties render, edit with one Undo/Redo, preserve focus and fall back to graph nodes', async (t) => {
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
    '\nwindow.quickUI = () => ({ activeLayer, selected, artworkTarget, artworkSelection: [...artworkSelection], selection: [...selection], past: history.past.length, future: history.future.length, popup: !!hslPicker.element });' +
    '\nwindow.quickForceActive = (id) => { activeLayer = id; };' +
    '\nwindow.quickRender = () => render();';
  await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  flush();
  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)],
    ui = () => win.quickUI(),
    saved = () => serialize(win.nect.document),
    load = (doc) => {
      win.nect.load(serialize(doc));
      flush();
    },
    change = async (el, value) => {
      el.focus();
      el.value = value;
      el.dispatchEvent(new win.Event('change', { bubbles: true }));
      await tick();
      flush();
    },
    click = async (selector) => {
      $(selector).click();
      flush();
      await tick(2);
      flush();
    },
    selectLayer = (id) => {
      openDOMPanel(document, 'layers');
      $(`[data-select-layer="${id}"]`).click();
      flush();
      openDOMPanel(document, 'inspector');
      flush();
    },
    quickSection = (id) => $(`[data-quick-section="${id}"]`),
    field = (id, key) => $(`.inspector-body .field[data-node="${id}"][data-key="${key}"]`);

  const artworkDoc = () => {
    const doc = blankDocument();
    doc.width = 960;
    doc.height = 540;
    doc.layers[0].name = 'Empty base';
    const added = appendArtwork(doc, 'Rectangle', { at: [480, 270], name: 'Hero card' });
    const layer = doc.layers.find((entry) => entry.id === added.layerId),
      [generator, fill, output] = layer.nodes;
    generator.params.size.value = [320, 180];
    fill.params.color.value = { hex: '#264653', alpha: 1 };
    const stroke = node('Stroke', 650, 50);
    stroke.params.color.value = { hex: '#f4a261', alpha: 1 };
    stroke.params.width.value = 6;
    layer.nodes.push(stroke);
    connect(layer, generator.id, fill.id, 'path');
    connect(layer, fill.id, stroke.id, 'path');
    connect(layer, stroke.id, output.id, 'path');
    return { doc, layer, generator, fill, stroke, output };
  };

  await t.test(
    'single canvas artwork selection exposes Geometry, Fill and Stroke through existing field contracts',
    () => {
      const f = artworkDoc();
      load(f.doc);
      selectLayer(f.layer.id);
      assert.equal(ui().activeLayer, f.layer.id, 'artwork layer owns current()');
      assert.equal(ui().artworkTarget, f.layer.id);
      assert.equal(ui().selected, null);
      assert.equal(ui().artworkSelection.length, 1);
      assert.ok($('[data-duplicate-artwork]'), 'existing Duplicate in place button stays present');
      assert.equal(
        $('[data-duplicate-artwork]').disabled,
        false,
        'Fill + Stroke artwork is eligible for Duplicate in place',
      );
      assert.equal($('.artwork-duplicate-status').textContent, '');
      assert.equal($('.artwork-move-status').textContent, 'Drag artwork to move');
      const quick = $('.inspector-body [data-quick-controls="supported"]');
      assert.ok(quick, 'Quick Properties section renders');
      assert.equal(quick.dataset.quickLayer, f.layer.id);
      assert.deepEqual(
        $$('.inspector-body [data-quick-section]').map((section) => section.dataset.quickSection),
        ['geometry', 'fill', 'stroke'],
      );
      assert.match(quickSection('geometry').querySelector('h4').textContent, /^Geometry$/);
      assert.equal(
        field(f.generator.id, 'size').querySelector('label').textContent,
        'Width × height',
      );
      const width = field(f.generator.id, 'size').querySelector('[data-value][data-axis="0"]'),
        height = field(f.generator.id, 'size').querySelector('[data-value][data-axis="1"]');
      assert.equal(width.value, '320');
      assert.equal(height.value, '180');
      assert.match(width.getAttribute('aria-label'), /width$/);
      assert.match(height.getAttribute('aria-label'), /height$/);
      assert.equal(field(f.generator.id, 'size').dataset.type, 'Vector2');
      assert.equal(field(f.generator.id, 'size').dataset.key, 'size');
      assert.ok(field(f.fill.id, 'color'));
      assert.equal(field(f.fill.id, 'color').dataset.type, 'Color');
      assert.ok(field(f.stroke.id, 'color'));
      assert.equal(field(f.stroke.id, 'width').querySelector('[data-value]').value, '6');
      assert.ok($(`.inspector-body [data-stroke-preset="${f.stroke.id}"]`));
      assert.ok($(`.inspector-body [data-stroke-cap="${f.stroke.id}"]`));
      assert.ok($(`.inspector-body [data-stroke-join="${f.stroke.id}"]`));
      assert.ok($(`.inspector-body [data-stroke-dash="${f.stroke.id}"]`));
    },
  );

  await t.test(
    'editing width, fill and stroke commits one Undo each, restores focus and keeps activeLayer synchronized',
    async () => {
      const f = artworkDoc();
      load(f.doc);
      selectLayer(f.layer.id);
      const initial = ui(),
        start = saved();

      // Width edge of the shared Vector2 size field.
      await change(field(f.generator.id, 'size').querySelector('[data-axis="0"]'), '420');
      let after = ui();
      assert.equal(win.nect.document.layers[1].nodes[0].params.size.value[0], 420);
      assert.equal(win.nect.document.layers[1].nodes[0].params.size.value[1], 180);
      assert.equal(after.past, initial.past + 1, 'one field edit is one Undo');
      assert.equal(after.activeLayer, f.layer.id);
      assert.equal(after.artworkTarget, f.layer.id);
      assert.equal(
        document.activeElement,
        field(f.generator.id, 'size').querySelector('[data-axis="0"]'),
        'focus stays on the same width input after render',
      );
      assert.equal(
        document.activeElement.getAttribute('aria-label'),
        'Rectangle Width × height width',
      );

      // Height edge keeps focus after its own render.
      await change(field(f.generator.id, 'size').querySelector('[data-axis="1"]'), '240');
      assert.deepEqual(win.nect.document.layers[1].nodes[0].params.size.value, [420, 240]);
      assert.equal(ui().past, initial.past + 2);
      assert.equal(
        document.activeElement,
        field(f.generator.id, 'size').querySelector('[data-axis="1"]'),
      );

      // Stroke width edit uses the existing numeric change + focus path.
      await change(field(f.stroke.id, 'width').querySelector('[data-value]'), '11');
      assert.equal(
        win.nect.document.layers[1].nodes.find((n) => n.id === f.stroke.id).params.width.value,
        11,
      );
      assert.equal(ui().past, initial.past + 3);
      assert.equal(
        document.activeElement,
        field(f.stroke.id, 'width').querySelector('[data-value]'),
      );

      // Existing stroke style settings remain wired to set-node-settings.
      const preset = $(`.inspector-body [data-stroke-preset="${f.stroke.id}"]`);
      preset.value = 'dashed';
      preset.dispatchEvent(new win.Event('change', { bubbles: true }));
      await tick();
      flush();
      const styled = win.nect.document.layers[1].nodes.find((n) => n.id === f.stroke.id);
      assert.deepEqual(styled.strokeDash, [12, 6]);
      assert.equal(styled.strokeCap, 'butt');
      assert.equal(ui().past, initial.past + 4);

      // Fill color popover commits through the shared Color path.
      const swatch = field(f.fill.id, 'color').querySelector('[data-hsl-picker-open]');
      swatch.click();
      flush();
      assert.ok($('[data-hsl-plane]'), 'HSL popover opens from Quick Properties Fill');
      assert.equal(ui().popup, true);
      const hex = $('[data-hsl-hex]');
      hex.value = '#e76f51';
      hex.dispatchEvent(new win.Event('change', { bubbles: true }));
      await tick();
      flush();
      $('[data-hsl-close]').click();
      flush();
      assert.deepEqual(
        win.nect.document.layers[1].nodes.find((n) => n.id === f.fill.id).params.color.value,
        { hex: '#e76f51', alpha: 1 },
      );
      assert.equal(ui().past, initial.past + 5, 'one popover color commit is one Undo');
      assert.equal(ui().artworkTarget, f.layer.id);
      assert.equal(ui().activeLayer, f.layer.id);

      // The generic handler targets current()/activeLayer; render must repair
      // any stale mismatch while a single artwork stays selected.
      win.quickForceActive(f.doc.layers[0].id);
      assert.equal(ui().activeLayer, f.doc.layers[0].id);
      win.quickRender();
      flush();
      assert.equal(
        ui().activeLayer,
        f.layer.id,
        'render re-synchronizes activeLayer to artworkTarget',
      );
      const activeBefore = ui().activeLayer;
      await change(field(f.generator.id, 'size').querySelector('[data-axis="0"]'), '500');
      assert.equal(ui().activeLayer, activeBefore);
      assert.equal(win.nect.document.layers[1].nodes[0].params.size.value[0], 500);
      assert.deepEqual(
        win.nect.document.layers[0],
        f.doc.layers[0],
        'the empty base layer is never edited',
      );

      // Undo and Redo across quick edits restore exact document snapshots.
      const edited = saved();
      for (let i = 0; i < 6; i++) {
        await click('[data-action="undo"]');
      }
      assert.equal(saved(), start, 'six quick edits undid to the exact starting document');
      assert.equal(ui().artworkTarget, f.layer.id);
      for (let i = 0; i < 6; i++) await click('[data-action="redo"]');
      assert.equal(saved(), edited, 'six quick edits redid to the exact edited document');
      assert.equal(ui().activeLayer, f.layer.id);
    },
  );

  await t.test(
    'switching artwork layers and multi-selection keep the Inspector target and existing actions accurate',
    async () => {
      const f = artworkDoc(),
        second = appendArtwork(f.doc, 'Circle', { at: [200, 160], name: 'Accent dot' }),
        circleLayer = f.doc.layers.find((entry) => entry.id === second.layerId),
        circle = circleLayer.nodes[0];
      circle.params.radius.value = 36;
      load(f.doc);
      selectLayer(f.layer.id);
      assert.ok($(`.inspector-body [data-node="${f.generator.id}"][data-key="size"]`));
      assert.equal(
        $(`.inspector-body [data-node="${circle.id}"][data-key="radius"]`),
        null,
        'only the selected artwork fields render',
      );

      selectLayer(circleLayer.id);
      assert.equal(ui().activeLayer, circleLayer.id);
      assert.equal(ui().artworkTarget, circleLayer.id);
      const radius = $(
        `.inspector-body .field[data-node="${circle.id}"][data-key="radius"] [data-value]`,
      );
      assert.equal(radius.value, '36');
      assert.equal($(`.inspector-body [data-node="${f.generator.id}"][data-key="size"]`), null);
      await change(radius, '42');
      assert.equal(
        win.nect.document.layers.find((l) => l.id === circleLayer.id).nodes[0].params.radius.value,
        42,
      );
      assert.equal(
        win.nect.document.layers.find((l) => l.id === f.layer.id).nodes[0].params.size.value[0],
        320,
        'the previously selected artwork is untouched',
      );

      // Shift-click adds a second artwork: Hide quick controls, keep Duplicate.
      selectLayer(f.layer.id);
      openDOMPanel(document, 'layers');
      $(`[data-select-layer="${circleLayer.id}"]`).dispatchEvent(
        new win.MouseEvent('click', { bubbles: true, shiftKey: true }),
      );
      flush();
      openDOMPanel(document, 'inspector');
      flush();
      assert.equal(ui().artworkSelection.length, 2);
      assert.equal($('.inspector-body [data-quick-controls]'), null);
      assert.ok($('[data-duplicate-artwork]'));
      assert.equal(ui().activeLayer, ui().artworkTarget);

      selectLayer(f.layer.id);
      assert.ok($('.inspector-body [data-quick-controls="supported"]'));
    },
  );

  await t.test(
    'Fill + Stroke artwork moves and duplicates in place, and shared eligibility warnings collapse to one line',
    async () => {
      const f = artworkDoc();
      load(f.doc);
      selectLayer(f.layer.id);
      const key = (el, name) => {
        const e = new win.KeyboardEvent('keydown', {
          bubbles: true,
          cancelable: true,
          key: name,
        });
        el.dispatchEvent(e);
        flush();
        return e.defaultPrevented;
      };
      const start = saved();
      assert.equal(key($('.canvas-stage'), 'ArrowRight'), true);
      const moved = saved();
      assert.notEqual(moved, start);
      const movedLayer = win.nect.document.layers.find((layer) => layer.id === f.layer.id);
      assert.deepEqual(
        movedLayer.nodes.find((entry) => entry.id === f.generator.id).params.center.value,
        [481, 270],
      );
      assert.deepEqual(
        movedLayer.nodes.find((entry) => entry.id === f.generator.id).params.size.value,
        [320, 180],
      );
      await click('[data-action="undo"]');
      assert.equal(saved(), start, 'one Undo restores the moved Fill + Stroke position');

      await click('[data-action="redo"]');
      assert.equal(saved(), moved);
      const beforeDuplicate = saved(),
        prior = ui();
      await click('[data-duplicate-artwork]');
      const afterDuplicate = saved(),
        copy = win.nect.document.layers.find((layer) => layer.id === ui().artworkTarget);
      assert.equal(ui().past, prior.past + 1, 'Duplicate in place is one Undo');
      assert.notEqual(ui().artworkTarget, f.layer.id);
      assert.deepEqual(copy.nodes.map((entry) => entry.type).sort(), [
        'Fill',
        'Output',
        'Rectangle',
        'Stroke',
      ]);
      assert.equal(
        copy.nodes.find((entry) => entry.type === 'Stroke').params.width.value,
        f.stroke.params.width.value,
      );
      await click('[data-action="undo"]');
      assert.equal(saved(), beforeDuplicate);
      await click('[data-action="undo"]');
      assert.equal(saved(), start, 'Undo walks back through duplicate and nudge in single steps');

      // Repeater retains the same one-line failure for Duplicate and Move.
      const repeaterDoc = artworkDoc(),
        repeater = node('Geometry Repeater', 650, 260);
      repeaterDoc.layer.nodes.push(repeater);
      connect(repeaterDoc.layer, repeaterDoc.generator.id, repeater.id, 'path');
      connect(repeaterDoc.layer, repeater.id, repeaterDoc.fill.id, 'path');
      load(repeaterDoc.doc);
      selectLayer(repeaterDoc.layer.id);
      const duplicateStatus = $('.artwork-duplicate-status'),
        moveStatus = $('.artwork-move-status');
      assert.equal(moveStatus.hidden, false);
      assert.match(
        moveStatus.textContent,
        /Whole-artwork Move supports direct Curve, shape or unattached Text artwork/,
      );
      assert.equal(duplicateStatus.hidden, true, 'shared reason is shown once');
      assert.equal(
        duplicateStatus.textContent,
        `Duplicate in place uses artwork-move eligibility. ${moveStatus.textContent}`,
      );
      assert.equal($('[data-duplicate-artwork]').disabled, true);
    },
  );

  await t.test(
    'unsupported routes show one-line reasons and Select node in graph transfers to the exact node',
    () => {
      const f = artworkDoc(),
        repeater = node('Geometry Repeater', 650, 260);
      f.layer.nodes.push(repeater);
      connect(f.layer, f.generator.id, repeater.id, 'path');
      connect(f.layer, repeater.id, f.fill.id, 'path');
      load(f.doc);
      selectLayer(f.layer.id);
      assert.equal(ui().activeLayer, f.layer.id);
      const fallback = $('.inspector-body [data-quick-controls="unsupported"]');
      assert.ok(fallback);
      assert.equal($('.artwork-duplicate-status').hidden, true);
      assert.match(
        $('.artwork-move-status').textContent,
        /Whole-artwork Move supports direct Curve, shape or unattached Text artwork/,
      );
      const reason = fallback.querySelector('.artwork-quick-reason').textContent;
      assert.match(reason, /Geometry Repeater is not supported in Quick Properties\./);
      assert.doesNotMatch(reason, /\n/);
      const button = fallback.querySelector('[data-select-artwork-node]');
      assert.ok(button);
      assert.equal(button.dataset.selectArtworkNode, repeater.id);
      assert.equal(button.dataset.quickLayer, f.layer.id);
      assert.equal(button.textContent, 'Select node in graph');
      assert.equal(field(f.generator.id, 'size'), null, 'no quick fields in fallback');

      // A stale fallback button must not select a node after guidance changed.
      const stale = button.cloneNode(true);
      selectLayer(f.layer.id);
      $('.inspector-body [data-select-artwork-node]').click();
      flush();
      assert.equal(ui().artworkTarget, null);
      assert.equal(ui().selected, repeater.id);
      assert.equal(ui().activeLayer, f.layer.id);
      assert.equal(ui().selection.length, 1);
      assert.equal($('.node.selected')?.dataset.id, repeater.id);
      assert.equal($('.inspector-node-title')?.textContent, repeater.name);
      assert.equal(document.activeElement, $('.graph-scroll'));
      assert.equal($('.inspector-body [data-quick-controls]'), null);
      document.querySelector('.inspector-body').append(stale);
      stale.click();
      flush();
      assert.equal(ui().selected, repeater.id, 'stale button stays inert');
      assert.equal(ui().artworkTarget, null);
    },
  );

  await t.test(
    'gradient artwork exposes Geometry, Gradient and Stroke, edits color in place and hands driven gradients to the graph',
    async () => {
      const gradientDoc = () => {
        const doc = blankDocument();
        doc.width = 960;
        doc.height = 540;
        doc.layers[0].name = 'Gradient card';
        const layer = doc.layers[0],
          generator = node('Rectangle', 40, 50),
          gradient = node('Linear Gradient Fill', 650, 50),
          stroke = node('Stroke', 650, 200),
          output = node('Output', 940, 50);
        generator.params.center.value = [480, 270];
        generator.params.size.value = [320, 180];
        gradient.params.start.value = [320, 200];
        gradient.params.end.value = [640, 340];
        gradient.params.startColor.value = { hex: '#ff6b35', alpha: 1 };
        gradient.params.endColor.value = { hex: '#6554c0', alpha: 1 };
        stroke.params.color.value = { hex: '#f4a261', alpha: 1 };
        stroke.params.width.value = 6;
        layer.nodes = [generator, gradient, stroke, output];
        layer.output = output.id;
        connect(layer, generator.id, gradient.id, 'path');
        connect(layer, gradient.id, stroke.id, 'path');
        connect(layer, stroke.id, output.id, 'path');
        return { doc, layer, generator, gradient, stroke, output };
      };
      const f = gradientDoc();
      load(f.doc);
      selectLayer(f.layer.id);
      assert.equal(ui().artworkTarget, f.layer.id);
      assert.equal($('[data-duplicate-artwork]').disabled, false);
      assert.equal($('.artwork-duplicate-status').textContent, '');
      assert.equal($('.artwork-move-status').textContent, 'Drag artwork to move');
      const quick = $('.inspector-body [data-quick-controls="supported"]');
      assert.ok(quick);
      assert.deepEqual(
        $$('.inspector-body [data-quick-section]').map((section) => section.dataset.quickSection),
        ['geometry', 'gradient', 'stroke'],
      );
      const gradientSection = quickSection('gradient');
      assert.equal(gradientSection.dataset.quickGradientType, 'Linear Gradient Fill');
      assert.equal(gradientSection.querySelector('h4').textContent, 'Gradient');
      assert.ok(field(f.generator.id, 'size'));
      assert.ok(field(f.gradient.id, 'startColor'));
      assert.ok(field(f.gradient.id, 'endColor'));
      assert.equal(field(f.gradient.id, 'startColor').dataset.type, 'Color');
      assert.equal(field(f.stroke.id, 'width').querySelector('[data-value]').value, '6');

      const initial = ui(),
        start = saved();
      const swatch = field(f.gradient.id, 'startColor').querySelector('[data-hsl-picker-open]');
      swatch.click();
      flush();
      assert.ok($('[data-hsl-plane]'), 'HSL popover opens from Quick Properties Gradient');
      const hex = $('[data-hsl-hex]');
      hex.value = '#2a9d8f';
      hex.dispatchEvent(new win.Event('change', { bubbles: true }));
      await tick();
      flush();
      $('[data-hsl-close]').click();
      flush();
      assert.deepEqual(
        win.nect.document.layers
          .find((layer) => layer.id === f.layer.id)
          .nodes.find((entry) => entry.id === f.gradient.id).params.startColor.value,
        { hex: '#2a9d8f', alpha: 1 },
      );
      assert.equal(ui().past, initial.past + 1, 'one gradient color commit is one Undo');
      assert.equal(ui().artworkTarget, f.layer.id);
      const edited = saved();
      await click('[data-action="undo"]');
      assert.equal(saved(), start, 'one Undo restores the gradient color');
      await click('[data-action="redo"]');
      assert.equal(saved(), edited);

      // Arrow nudge moves the shape and gradient coordinates as one Undo step.
      const beforeMove = saved(),
        pastBefore = ui().past;
      const e = new win.KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        key: 'ArrowRight',
      });
      $('.canvas-stage').dispatchEvent(e);
      flush();
      assert.equal(e.defaultPrevented, true);
      assert.equal(ui().past, pastBefore + 1, 'gradient move is one Undo');
      const movedLayer = win.nect.document.layers.find((layer) => layer.id === f.layer.id);
      assert.deepEqual(
        movedLayer.nodes.find((n) => n.id === f.gradient.id).params.start.value,
        [321, 200],
      );
      assert.deepEqual(
        movedLayer.nodes.find((n) => n.id === f.gradient.id).params.end.value,
        [641, 340],
      );
      await click('[data-action="undo"]');
      assert.equal(saved(), beforeMove);

      // Duplicate in place copies the gradient route in one Undo step.
      const beforeDuplicate = saved(),
        prior = ui();
      await click('[data-duplicate-artwork]');
      assert.equal(ui().past, prior.past + 1, 'gradient Duplicate in place is one Undo');
      const copy = win.nect.document.layers.find((layer) => layer.id === ui().artworkTarget);
      assert.ok(copy.nodes.some((entry) => entry.type === 'Linear Gradient Fill'));
      assert.equal(
        copy.nodes.find((entry) => entry.type === 'Linear Gradient Fill').params.startColor.value
          .hex,
        '#2a9d8f',
      );
      await click('[data-action="undo"]');
      assert.equal(saved(), beforeDuplicate);

      // A driven gradient coordinate hands the exact node to the graph.
      const driven = gradientDoc();
      driven.gradient.params.start.expression = '10; 20';
      load(driven.doc);
      selectLayer(driven.layer.id);
      const fallback = $('.inspector-body [data-quick-controls="unsupported"]');
      assert.ok(fallback);
      assert.equal(
        fallback.querySelector('.artwork-quick-reason').hidden,
        true,
        'duplicate move refusal is not repeated in Quick Properties',
      );
      assert.match(
        fallback.querySelector('.artwork-quick-reason').textContent,
        /Linear Gradient Fill start coordinate has an expression\. Edit it in the graph\./,
      );
      assert.equal(
        fallback.querySelector('[data-select-artwork-node]').dataset.selectArtworkNode,
        driven.gradient.id,
      );
      assert.match($('.artwork-move-status').textContent, /has an expression/);
      assert.equal($('[data-duplicate-artwork]').disabled, true);
      fallback.querySelector('[data-select-artwork-node]').click();
      flush();
      assert.equal(ui().artworkTarget, null);
      assert.equal(ui().selected, driven.gradient.id);
      assert.equal($('.node.selected')?.dataset.id, driven.gradient.id);
    },
  );

  await t.test('locked artwork explains the lock without a misleading graph jump', () => {
    const locked = artworkDoc();
    locked.layer.locked = true;
    load(locked.doc);
    selectLayer(locked.layer.id);
    // selectArtwork keeps empty-output layers unselected; this layer is painted.
    assert.equal(ui().artworkTarget, locked.layer.id);
    const fallback = $('.inspector-body [data-quick-controls="unsupported"]');
    assert.ok(fallback);
    assert.match(fallback.textContent, /Unlock the artwork layer to edit its properties\./);
    assert.equal(fallback.querySelector('[data-select-artwork-node]'), null);
    assert.equal(field(locked.generator.id, 'size'), null);
  });

  await win.happyDOM.close();
});
