import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { Window } from 'happy-dom';
import { resolveMainRelativeImports } from './helpers/main-data-url.js';
import { openDOMPanel } from './helpers/dom-workspace-controls.js';
import { blankDocument, blankLayer, node, connect, guideDefaults } from '../src/core.js';

const near = (actual, expected, message = '', tolerance = 1e-6) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message}${message ? ': ' : ''}${actual} != ${expected}`,
  );

function rectangleLayer({ radius = 12, center = [300, 260], size = [240, 160] } = {}) {
  const layer = {
      ...blankLayer('Rounded card'),
      name: 'Rounded card',
      nodes: [],
      locked: false,
      visible: true,
    },
    rectangle = node('Rectangle', 40, 50),
    fill = node('Fill', 340, 50),
    stroke = node('Stroke', 640, 50),
    output = node('Output', 940, 50);
  rectangle.name = 'Rounded card';
  rectangle.params.center.value = [...center];
  rectangle.params.size.value = [...size];
  rectangle.params.cornerRadius = {
    type: 'Scalar',
    value: radius,
    expression: '',
    locked: false,
  };
  fill.params.color.value = { hex: '#264653', alpha: 1 };
  stroke.params.color.value = { hex: '#f4a261', alpha: 1 };
  stroke.params.width.value = 6;
  layer.nodes = [rectangle, fill, stroke, output];
  layer.output = output.id;
  connect(layer, rectangle.id, fill.id, 'path');
  connect(layer, fill.id, stroke.id, 'path');
  connect(layer, stroke.id, output.id, 'path');
  return { layer, rectangle, fill, stroke, output };
}

function makeDocument(options = {}) {
  const doc = blankDocument();
  doc.width = 900;
  doc.height = 600;
  doc.layers = [];
  doc.editor = {
    ...guideDefaults(),
    snap: false,
    snapGuides: false,
    snapGrid: false,
    snapArtboard: false,
    snapArtwork: false,
  };
  const card = rectangleLayer(options);
  doc.layers.push(card.layer);
  return { doc, ...card };
}

test('Rectangle Live Corners DOM: handles, drag preview, one Undo/Redo, Escape, read-only guards, Quick Properties and transform refusal', async (t) => {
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
  const matrix = {
    a: 2,
    b: 0,
    c: 0,
    d: 2,
    e: 80,
    f: 40,
    inverse() {
      const { a, b, c, d, e, f } = this,
        det = a * d - b * c;
      return {
        a: d / det,
        b: -b / det,
        c: -c / det,
        d: a / det,
        e: (c * f - d * e) / det,
        f: (b * e - a * f) / det,
      };
    },
  };
  globalThis.DOMPoint = class {
    constructor(x, y) {
      this.x = x;
      this.y = y;
    }
    matrixTransform(m) {
      return { x: this.x * m.a + this.y * m.c + m.e, y: this.x * m.b + this.y * m.d + m.f };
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
    '\nwindow.cornerUI = () => ({ activeLayer, selected, artworkTarget, artworkSelection: [...artworkSelection], selection: [...selection], tool, dragType: drag?.type || null, dragStarted: !!drag?.started, preview: drag ? displayDocument() : null, past: history.past.length, future: history.future.length, message, hasGesture: session.hasGesture });';
  await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  flush();

  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)],
    ui = () => win.cornerUI(),
    tick = (ms = 8) => new Promise((resolve) => setTimeout(resolve, ms)),
    saved = () => JSON.stringify(win.nect.document),
    load = (doc) => {
      win.nect.load(JSON.stringify(doc));
      flush();
    },
    xy = ([x, y]) => [
      x * matrix.a + y * matrix.c + matrix.e,
      x * matrix.b + y * matrix.d + matrix.f,
    ],
    fire = (el, type, p = [0, 0], extra = {}) => {
      el.dispatchEvent(
        new win.PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: 3,
          button: 0,
          clientX: p[0],
          clientY: p[1],
          ...extra,
        }),
      );
      flush();
    },
    key = (name, extra = {}) => {
      const e = new win.KeyboardEvent('keydown', {
        key: name,
        bubbles: true,
        cancelable: true,
        ...extra,
      });
      $('.canvas-stage').dispatchEvent(e);
      flush();
      return e;
    },
    selectNode = (id) => {
      fire($(`.node[data-id="${id}"] .node-head`), 'pointerdown');
      fire(document, 'pointerup');
    },
    selectArtwork = (layerId) => {
      openDOMPanel(document, 'layers');
      $(`[data-select-layer="${layerId}"]`).click();
      flush();
      openDOMPanel(document, 'inspector');
      flush();
    },
    handleEl = (id = 'top-left') => $(`[data-corner-handle="${id}"]`),
    handlePoint = (id = 'top-left') => {
      const el = handleEl(id);
      assert.ok(el, `${id} corner handle exists`);
      return el
        .getAttribute('transform')
        .match(/translate\(([^)]+)\)/)[1]
        .split(/\s+/)
        .map(Number);
    },
    startHandle = (id = 'top-left') => {
      const p = handlePoint(id);
      fire(handleEl(id), 'pointerdown', xy(p));
      return p;
    },
    moveTo = (p, extra = {}) => fire(document, 'pointermove', xy(p), extra),
    up = () => fire(document, 'pointerup'),
    fieldValues = (nodeId, keyName) =>
      $$(`.field[data-node="${nodeId}"][data-key="${keyName}"] input[data-value][data-axis]`).map(
        (input) => Number(input.value),
      ),
    currentRect = (nodeId) =>
      win.nect.document.layers[0].nodes.find((entry) => entry.id === nodeId),
    geometryPoints = (nodeId) => win.nect.evaluate().run(nodeId).contours[0].points;

  await t.test(
    'node selection shows four arc-midpoint knobs beside Object Resize, previews live and commits one Undo/Redo',
    () => {
      const f = makeDocument({ radius: 12 });
      load(f.doc);
      selectNode(f.rectangle.id);
      assert.equal(ui().selected, f.rectangle.id);
      const overlay = $('[data-corner-overlay]');
      assert.ok(overlay, 'corner overlay renders for the selected Rectangle node');
      assert.equal(overlay.dataset.cornerSource, 'node');
      assert.equal(overlay.dataset.cornerNode, f.rectangle.id);
      assert.equal(overlay.dataset.cornerLayer, f.layer.id);
      assert.equal(overlay.dataset.cornerEditable, 'true');
      assert.equal(overlay.dataset.cornerRadius, '12');
      assert.equal(overlay.dataset.cornerMax, '80');
      assert.equal($$('[data-corner-handle]').length, 4);
      assert.equal($$('[data-object-resize]').length, 2, 'existing dimension handles stay present');
      const offset = 12 * (1 - 1 / Math.SQRT2),
        expected = [
          [180 + offset, 180 + offset],
          [420 - offset, 180 + offset],
          [420 - offset, 340 - offset],
          [180 + offset, 340 - offset],
        ];
      for (const [index, id] of [
        'top-left',
        'top-right',
        'bottom-right',
        'bottom-left',
      ].entries()) {
        near(handlePoint(id)[0], expected[index][0], `${id} x`);
        near(handlePoint(id)[1], expected[index][1], `${id} y`);
        const el = handleEl(id);
        assert.equal(el.dataset.cornerEditable, 'true');
        assert.equal(el.querySelector('.corner-handle-hit').getAttribute('r'), '14');
        assert.equal(el.querySelector('g').getAttribute('transform'), 'scale(0.5)');
      }
      assert.match(
        handleEl('top-left').querySelector('.corner-handle-label').textContent,
        /Radius 12/,
      );
      assert.equal($('[data-corner-status]'), null, 'idle editable handles stay uncluttered');
      assert.ok(fieldValues(f.rectangle.id, 'cornerRadius').length > 0);
      assert.ok(fieldValues(f.rectangle.id, 'cornerRadius').every((value) => value === 12));

      const original = saved(),
        originalGeometry = geometryPoints(f.rectangle.id),
        pastBefore = ui().past,
        start = startHandle('top-left'),
        delta = (1 - 1 / Math.SQRT2) * 18;
      moveTo([start[0] + delta, start[1] + delta]);
      assert.equal(saved(), original, 'live preview leaves history document untouched');
      assert.equal(ui().dragType, 'corner-handle');
      assert.equal(ui().dragStarted, true);
      near(ui().preview.layers[0].nodes[0].params.cornerRadius.value, 30);
      assert.deepEqual(
        geometryPoints(f.rectangle.id),
        originalGeometry,
        'committed geometry waits for release',
      );
      assert.match($('.artboard').innerHTML, /d="M210,340c/, 'canvas renders the preview document');
      assert.match($('.artboard').innerHTML, /Corner radius 30(\.00)? \/ 80/);
      assert.ok(fieldValues(f.rectangle.id, 'cornerRadius').every((value) => value === 30));
      near(handlePoint('top-left')[0], 180 + 30 * (1 - 1 / Math.SQRT2));
      near(handlePoint('top-left')[1], 180 + 30 * (1 - 1 / Math.SQRT2));
      assert.match(
        handleEl('top-left').querySelector('.corner-handle-label').textContent,
        /Radius 30/,
      );
      // Further movement continues from the preview value.
      moveTo([start[0] + delta + 4, start[1] + delta + 4]);
      near(ui().preview.layers[0].nodes[0].params.cornerRadius.value, 43.66);
      up();
      assert.equal(ui().dragType, null);
      near(currentRect(f.rectangle.id).params.cornerRadius.value, 43.66);
      assert.equal(geometryPoints(f.rectangle.id).length, 8);
      assert.notDeepEqual(geometryPoints(f.rectangle.id), originalGeometry);
      assert.equal(ui().past, pastBefore + 1, 'drag is exactly one Undo step');
      const afterDrag = saved();
      assert.equal(
        win.nect.export().includes('data-corner-handle'),
        false,
        'overlay never exports',
      );
      assert.equal(win.nect.export().includes('corner-status'), false);

      $('[data-action="undo"]').click();
      flush();
      assert.equal(saved(), original);
      assert.equal(ui().past, pastBefore);
      assert.deepEqual(geometryPoints(f.rectangle.id), originalGeometry);
      near(handlePoint('top-left')[0], 180 + 12 * (1 - 1 / Math.SQRT2));
      $('[data-action="redo"]').click();
      flush();
      assert.equal(saved(), afterDrag);
      assert.equal(geometryPoints(f.rectangle.id).length, 8);
      $('[data-action="undo"]').click();
      flush();
      assert.equal(saved(), original);

      // Escape rolls back the preview and leaves no Undo entry.
      const pastBeforeEscape = ui().past;
      startHandle('top-left');
      moveTo([start[0] + 10, start[1] + 10]);
      near(ui().preview.layers[0].nodes[0].params.cornerRadius.value, 46.14);
      key('Escape');
      assert.equal(saved(), original);
      assert.equal(ui().dragType, null);
      assert.equal(ui().past, pastBeforeEscape);
      near(handlePoint('top-left')[0], 180 + 12 * (1 - 1 / Math.SQRT2));
      up();
      assert.equal(saved(), original);

      // Keyboard shortcuts do not interleave a second command during a corner drag.
      startHandle('top-left');
      moveTo([start[0] + 20, start[1] + 20]);
      const during = saved();
      for (const name of ['Delete', 'z', 's']) {
        const e = key(name, { ctrlKey: name === 'z' || name === 's' });
        assert.equal(e.defaultPrevented, true, `${name} blocked during corner drag`);
        assert.equal(saved(), during);
      }
      up();
      $('[data-action="undo"]').click();
      flush();
      assert.equal(saved(), original);

      // Pointercancel and blur roll back like Escape.
      for (const end of ['pointercancel', 'blur']) {
        startHandle('top-left');
        moveTo([start[0] + 20, start[1] + 20]);
        if (end === 'blur') win.dispatchEvent(new win.Event('blur'));
        else fire(document, 'pointercancel');
        up();
        assert.equal(saved(), original, end);
        near(handlePoint('top-left')[0], 180 + 12 * (1 - 1 / Math.SQRT2));
      }

      // Clamping: dragging far inward stops at half the shorter side.
      startHandle('top-left');
      moveTo([start[0] + 300, start[1] + 300]);
      near(ui().preview.layers[0].nodes[0].params.cornerRadius.value, 80);
      up();
      near(currentRect(f.rectangle.id).params.cornerRadius.value, 80);
      assert.equal(geometryPoints(f.rectangle.id).length, 8);
      $('[data-action="undo"]').click();
      flush();
      assert.equal(saved(), original);
    },
  );

  await t.test(
    'artwork selection shows handles, edits Quick Properties Corner radius with one Undo and coexists with artwork move',
    async () => {
      const f = makeDocument({ radius: 12 });
      load(f.doc);
      selectArtwork(f.layer.id);
      assert.equal(ui().artworkTarget, f.layer.id);
      const overlay = $('[data-corner-overlay]');
      assert.ok(overlay, 'artwork selection uses the literal Rectangle paint route');
      assert.equal(overlay.dataset.cornerSource, 'artwork');
      assert.equal($$('[data-corner-handle]').length, 4);
      assert.equal(
        $$('[data-object-resize]').length,
        0,
        'artwork selection keeps its own contract',
      );
      const quickField = $(
        '.inspector-body [data-quick-section="geometry"] .field[data-node="' +
          f.rectangle.id +
          '"][data-key="cornerRadius"]',
      );
      assert.ok(quickField, 'Quick Properties renders a Corner radius field');
      assert.equal(quickField.querySelector('label').textContent, 'Corner radius');
      assert.equal(quickField.querySelector('input[data-value]').value, '12');
      assert.equal(
        $(
          '.inspector-body [data-quick-section="geometry"] .field[data-node="' +
            f.rectangle.id +
            '"][data-key="size"]',
        ) !== null,
        true,
      );

      const original = saved(),
        input = quickField.querySelector('input[data-value]');
      input.value = '44.5';
      input.dispatchEvent(new win.Event('change', { bubbles: true }));
      await tick();
      flush();
      assert.equal(currentRect(f.rectangle.id).params.cornerRadius.value, 44.5);
      assert.equal(geometryPoints(f.rectangle.id).length, 8);
      assert.equal($('[data-action="undo"]').disabled, false);
      $('[data-action="undo"]').click();
      flush();
      assert.equal(saved(), original);
      $('[data-action="redo"]').click();
      flush();
      assert.equal(currentRect(f.rectangle.id).params.cornerRadius.value, 44.5);

      // Dragging another corner previews and updates both Quick Properties and canvas fields.
      const start = startHandle('top-right'),
        delta = (1 - 1 / Math.SQRT2) * 20;
      moveTo([start[0] - delta, start[1] + delta]);
      near(ui().preview.layers[0].nodes[0].params.cornerRadius.value, 64.5);
      assert.ok(
        fieldValues(f.rectangle.id, 'cornerRadius').some((value) => Math.abs(value - 64.5) < 1e-6),
      );
      up();
      near(currentRect(f.rectangle.id).params.cornerRadius.value, 64.5);
      $('[data-action="undo"]').click();
      flush();
      assert.equal(currentRect(f.rectangle.id).params.cornerRadius.value, 44.5);
      $('[data-action="undo"]').click();
      flush();
      assert.equal(saved(), original);

      // Dragging artwork interior still moves the whole artwork, not the corner radius.
      const shape = $('.shape[data-layer="' + f.layer.id + '"]');
      assert.ok(shape);
      fire(shape, 'pointerdown', xy([300, 260]));
      assert.equal(ui().dragType, 'artwork');
      moveTo([330, 280]);
      up();
      assert.notEqual(saved(), original);
      const moved = JSON.parse(saved()).layers[0].nodes.find((n) => n.id === f.rectangle.id);
      near(moved.params.center.value[0], 330);
      near(moved.params.center.value[1], 280);
      assert.equal(moved.params.cornerRadius.value, 12);
      $('[data-action="undo"]').click();
      flush();
      assert.equal(saved(), original);

      // Corner handle pointerdown never starts an artwork move.
      fire(handleEl('bottom-left'), 'pointerdown', xy(handlePoint('bottom-left')));
      assert.equal(ui().dragType, 'corner-handle');
      up();
      assert.equal(saved(), original);
    },
  );

  await t.test(
    'legacy documents missing cornerRadius render the field as zero and author the parameter on first edit',
    async () => {
      const f = makeDocument({ radius: 20 }),
        legacy = JSON.parse(savedFrom(f.doc));
      delete legacy.layers[0].nodes.find((n) => n.id === f.rectangle.id).params.cornerRadius;
      const legacyText = JSON.stringify(legacy);
      win.nect.load(legacyText);
      flush();
      selectArtwork(f.layer.id);
      const quickField = $(
        '.inspector-body [data-quick-section="geometry"] .field[data-node="' +
          f.rectangle.id +
          '"][data-key="cornerRadius"]',
      );
      assert.ok(quickField, 'legacy Rectangle still exposes Corner radius');
      assert.equal(quickField.querySelector('input[data-value]').value, '0');
      assert.ok($('[data-corner-overlay]'), 'legacy Rectangle resolves handles at radius 0');
      near(handlePoint('top-left')[0], 180, '', 1e-6);
      const legacySvg = win.nect.export();
      const input = quickField.querySelector('input[data-value]');
      input.value = '20';
      input.dispatchEvent(new win.Event('change', { bubbles: true }));
      await tick();
      flush();
      assert.equal(currentRect(f.rectangle.id).params.cornerRadius.value, 20);
      assert.equal(geometryPoints(f.rectangle.id).length, 8);
      $('[data-action="undo"]').click();
      flush();
      const undoneRect = currentRect(f.rectangle.id);
      assert.equal(
        Object.hasOwn(undoneRect.params, 'cornerRadius'),
        false,
        'Undo removes the authored parameter',
      );
      assert.equal(geometryPoints(f.rectangle.id).length, 4);
      assert.equal(win.nect.export(), legacySvg, 'Undo restores the exact legacy SVG bytes');
      selectNode(f.rectangle.id);
      await tick();
      flush();
      const cardField = $(
        '.field[data-node="' + f.rectangle.id + '"][data-key="cornerRadius"] input[data-value]',
      );
      assert.ok(cardField, 'legacy node card also shows the missing parameter as zero');
      assert.equal(cardField.value, '0');
    },
  );

  await t.test(
    'locked, connected and expression-driven cornerRadius render read-only status and refuse drags',
    () => {
      for (const kind of ['locked', 'source', 'expression', 'node-lock', 'layer-lock']) {
        const f = makeDocument({ radius: 24 });
        if (kind === 'locked') f.rectangle.params.cornerRadius.locked = true;
        if (kind === 'source') {
          const value = node('Value', 640, 300);
          value.params.value.value = 30;
          f.layer.nodes.push(value);
          connect(f.layer, value.id, f.rectangle.id, 'cornerRadius');
        }
        if (kind === 'expression') f.rectangle.params.cornerRadius.expression = '32';
        if (kind === 'node-lock') f.rectangle.locked = true;
        if (kind === 'layer-lock') f.layer.locked = true;
        const text = JSON.stringify(f.doc),
          expectedReason = {
            locked: /Corner radius is locked/,
            source: /Corner radius is connected to a source/,
            expression: /Corner radius is driven by an expression/,
            'node-lock': /Rectangle node is locked/,
            'layer-lock': /Layer is locked/,
          }[kind];
        if (kind === 'layer-lock') {
          win.nect.load(text);
          flush();
          // Layers panel refuses selecting locked artwork? Select the node directly instead.
          selectNode(f.rectangle.id);
        } else {
          win.nect.load(text);
          flush();
          selectNode(f.rectangle.id);
        }
        const overlay = $('[data-corner-overlay]');
        assert.ok(overlay, `${kind}: overlay remains visible`);
        assert.equal(overlay.dataset.cornerEditable, 'false', kind);
        assert.match(overlay.dataset.cornerReason, expectedReason, kind);
        assert.match(
          $('[data-corner-status]').textContent,
          /Read-only/,
          `${kind}: status pill explains read-only`,
        );
        assert.match($('[data-corner-status]').textContent, expectedReason, kind);
        const el = handleEl('top-left');
        assert.equal(el.classList.contains('readonly'), true, kind);
        assert.equal(el.dataset.cornerEditable, 'false', kind);
        const before = saved(),
          p = handlePoint('top-left');
        fire(el, 'pointerdown', xy(p));
        assert.equal(ui().dragType, null, `${kind}: no drag starts`);
        assert.equal(saved(), before);
        assert.match(ui().message, expectedReason, `${kind}: status explains refusal`);
        moveTo([p[0] + 30, p[1] + 30]);
        up();
        assert.equal(saved(), before);
        assert.equal(ui().hasGesture, false);
      }
      // Expression-driven geometry still positions read-only knobs at the evaluated roundness.
      const driven = makeDocument({ radius: 0 });
      driven.rectangle.params.cornerRadius.expression = '40';
      load(driven.doc);
      selectNode(driven.rectangle.id);
      const offset = 40 * (1 - 1 / Math.SQRT2);
      near(handlePoint('top-left')[0], 180 + offset);
      near(handlePoint('top-left')[1], 180 + offset);
      assert.match(
        $('[data-corner-status]').textContent,
        /Corner radius 40.*Read-only.*expression/,
      );
      assert.match(
        handleEl('top-left').querySelector('.corner-handle-label').textContent,
        /Radius 40/,
      );
    },
  );

  await t.test(
    'downstream Transform refuses handles explicitly while Quick Properties still edits the radius, and small shapes stay uncluttered',
    async () => {
      const f = makeDocument({ radius: 12 }),
        transform = node('Transform', 640, 260);
      transform.params.rotation.value = 15;
      f.layer.nodes.splice(1, 0, transform);
      connect(f.layer, f.rectangle.id, transform.id, 'path');
      connect(f.layer, transform.id, f.fill.id, 'path');
      load(f.doc);
      selectNode(f.rectangle.id);
      assert.equal($('[data-corner-overlay]'), null, 'no misleading pre-transform handles');
      const guard = $('[data-corner-guard="transform-route"]');
      assert.ok(guard, 'explicit guard explains the refusal');
      assert.match(guard.textContent, /Transform downstream/);
      assert.equal($$('[data-corner-handle]').length, 0);
      selectArtwork(f.layer.id);
      assert.equal($('[data-corner-overlay]'), null);
      assert.ok($('[data-corner-guard="transform-route"]'));
      const quickField = $(
        '.inspector-body [data-quick-section="geometry"] .field[data-node="' +
          f.rectangle.id +
          '"][data-key="cornerRadius"]',
      );
      assert.ok(quickField, 'Quick Properties can still edit radius through Transform');
      const input = quickField.querySelector('input[data-value]');
      input.value = '24';
      input.dispatchEvent(new win.Event('change', { bubbles: true }));
      await tick();
      flush();
      assert.equal(currentRect(f.rectangle.id).params.cornerRadius.value, 24);

      // Small shapes reduce to one representative knob, then hide below the minimum screen size.
      const compact = makeDocument({ radius: 8, size: [30, 20] });
      load(compact.doc);
      selectNode(compact.rectangle.id);
      assert.equal(
        $$('[data-corner-handle]').length,
        1,
        'one representative corner on small shapes',
      );
      assert.ok(handleEl('top-left'));
      const tiny = makeDocument({ radius: 4, size: [20, 10] });
      load(tiny.doc);
      selectNode(tiny.rectangle.id);
      assert.equal(
        $('[data-corner-overlay]'),
        null,
        'tiny shapes hide handles to avoid collisions',
      );
      assert.equal($$('[data-corner-handle]').length, 0);
      // Zero-size and hidden-layer states never leave stale controls behind.
      const hidden = makeDocument({ radius: 12 });
      hidden.layer.visible = false;
      load(hidden.doc);
      selectNode(hidden.rectangle.id);
      assert.equal($('[data-corner-overlay]'), null);
    },
  );

  win.happyDOM.abort();
});

function savedFrom(doc) {
  return JSON.stringify(doc);
}
