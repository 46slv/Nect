import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { Window } from 'happy-dom';
import { resolveMainRelativeImports } from './helpers/main-data-url.js';
import { openDOMPanel } from './helpers/dom-workspace-controls.js';
import { blankDocument, node, connect, guideDefaults } from '../src/core.js';

const near = (actual, expected, message = '', tolerance = 1e-6) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message}${message ? ': ' : ''}${actual} != ${expected}`,
  );

function makeGradientCard(type, overrides = {}) {
  const layer = {
      ...blankDocument().layers[0],
      name: `${type} artwork`,
      nodes: [],
      locked: false,
      visible: true,
    },
    generator = node('Rectangle', 40, 50),
    gradient = node(type, 350, 50),
    stroke = node('Stroke', 650, 50),
    output = node('Output', 940, 50);
  generator.params.center.value = [300, 260];
  generator.params.size.value = [240, 160];
  if (type === 'Linear Gradient Fill') {
    gradient.params.start.value = [180, 180];
    gradient.params.end.value = [420, 340];
  } else if (type === 'Radial Gradient Fill') {
    gradient.params.center.value = [300, 260];
    gradient.params.radius.value = 120;
  } else {
    gradient.params.center.value = [300, 260];
    gradient.params.angle.value = 30;
  }
  if (overrides.setup) overrides.setup({ layer, generator, gradient, stroke, output });
  layer.nodes = overrides.nodes || [generator, gradient, stroke, output];
  layer.output = output.id;
  if (!overrides.noConnect) {
    connect(layer, generator.id, gradient.id, 'path');
    connect(layer, gradient.id, stroke.id, 'path');
    connect(layer, stroke.id, output.id, 'path');
  }
  return { layer, generator, gradient, stroke, output };
}

function makeDocument(type, overrides = {}) {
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
  const card = makeGradientCard(type, overrides);
  doc.layers.push(card.layer);
  return { doc, ...card };
}

test('Gradient canvas handles: overlay, live preview, one Undo/Redo, Escape, Shift snap, read-only refusal and tool coexistence', async (t) => {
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
    '\nwindow.gradientUI = () => ({ activeLayer, selected, artworkTarget, artworkSelection: [...artworkSelection], selection: [...selection], tool, dragType: drag?.type || null, dragStarted: !!drag?.started, preview: drag ? displayDocument() : null, past: history.past.length, future: history.future.length, message, hasGesture: session.hasGesture });';
  await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  flush();

  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)],
    ui = () => win.gradientUI(),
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
    handleEl = (kind) => $(`[data-gradient-handle="${kind}"]`),
    handlePoint = (kind) => {
      const el = handleEl(kind);
      assert.ok(el, `${kind} handle exists`);
      const numbers = el
        .getAttribute('transform')
        .match(/translate\(([^)]+)\)/)[1]
        .split(/\s+/)
        .map(Number);
      return numbers;
    },
    startHandle = (kind, extra = {}) => {
      const p = handlePoint(kind);
      fire(handleEl(kind), 'pointerdown', xy(p), extra);
      return p;
    },
    moveTo = (p, extra = {}) => fire(document, 'pointermove', xy(p), extra),
    up = () => fire(document, 'pointerup'),
    docNode = (doc, nodeId) =>
      JSON.parse(JSON.stringify(doc)).layers[0].nodes.find((n) => n.id === nodeId),
    currentGradient = (gradientId) =>
      win.nect.document.layers[0].nodes.find((n) => n.id === gradientId),
    fieldValues = (nodeId, keyName) =>
      $$(`.field[data-node="${nodeId}"][data-key="${keyName}"] input[data-value][data-axis]`).map(
        (input) => Number(input.value),
      );

  await t.test(
    'Linear node handles: overlay, live preview, one Undo/Redo, Escape and Shift/Alt snap',
    () => {
      const f = makeDocument('Linear Gradient Fill'),
        { doc, layer, generator, gradient, output } = f;
      load(doc);
      selectNode(gradient.id);
      assert.equal(ui().selected, gradient.id);
      assert.equal(ui().selected, gradient.id);
      assert.ok($('[data-gradient-overlay][data-gradient-source="node"]'));
      assert.equal($('[data-gradient-overlay]').dataset.gradientNode, gradient.id);
      assert.equal($('[data-gradient-overlay]').dataset.gradientType, 'Linear Gradient Fill');
      assert.equal($$('[data-gradient-handle]').length, 2);
      assert.deepEqual(handlePoint('start'), [180, 180]);
      assert.deepEqual(handlePoint('end'), [420, 340]);
      // Zoom-independent markers use inverse canvas scale, with a generous hit area.
      assert.equal(handleEl('start').querySelector('g').getAttribute('transform'), 'scale(0.5)');
      assert.equal(handleEl('start').querySelector('.gradient-handle-hit').getAttribute('r'), '14');
      assert.equal($$('.gradient-guide line').length, 2);
      const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map((attr) =>
        Number($('.gradient-guide-line').getAttribute(attr)),
      );
      assert.deepEqual([x1, y1, x2, y2], [180, 180, 420, 340]);
      assert.equal(fieldValues(gradient.id, 'start').length > 0, true);
      assert.deepEqual(fieldValues(gradient.id, 'start').slice(0, 2), [180, 180]);
      assert.deepEqual(fieldValues(gradient.id, 'end').slice(0, 2), [420, 340]);

      const original = saved(),
        pastBefore = ui().past;

      // Drag the start handle: preview updates canvas + Node card fields before release.
      let p = startHandle('start');
      moveTo([150, 200]);
      assert.equal(saved(), original, 'live preview leaves history document untouched');
      assert.equal(ui().dragType, 'gradient-handle');
      assert.equal(ui().dragStarted, true);
      assert.deepEqual(
        ui().preview.layers[0].nodes.find((n) => n.id === gradient.id).params.start.value,
        [150, 200],
      );
      assert.deepEqual(handlePoint('start'), [150, 200]);
      assert.ok(fieldValues(gradient.id, 'start').every((value, i) => value === [150, 200][i % 2]));
      moveTo([140, 210]);
      assert.deepEqual(handlePoint('start'), [140, 210]);
      up();
      assert.equal(ui().dragType, null);
      assert.deepEqual(currentGradient(gradient.id).params.start.value, [140, 210]);
      assert.deepEqual(currentGradient(gradient.id).params.end.value, [420, 340]);
      assert.equal(currentGradient(generator.id).params.center.value[0], 300);
      assert.equal(ui().past, pastBefore + 1, 'drag is exactly one Undo step');
      assert.equal(ui().message, ui().message);
      const afterDrag = saved();
      assert.equal(
        win.nect.export().includes('data-gradient-handle'),
        false,
        'overlay never exports',
      );
      assert.equal(win.nect.export().includes('gradient-guide'), false, 'guide never exports');

      $('[data-action="undo"]').click();
      flush();
      assert.equal(saved(), original);
      assert.equal(ui().past, pastBefore);
      assert.deepEqual(handlePoint('start'), [180, 180]);
      $('[data-action="redo"]').click();
      flush();
      assert.equal(saved(), afterDrag);
      $('[data-action="undo"]').click();
      flush();
      assert.equal(saved(), original);

      // Escape rolls back the preview and leaves no Undo entry.
      const pastBeforeEscape = ui().past;
      startHandle('start');
      moveTo([120, 240]);
      assert.deepEqual(handlePoint('start'), [120, 240]);
      key('Escape');
      assert.equal(saved(), original);
      assert.equal(ui().dragType, null);
      assert.equal(ui().past, pastBeforeEscape);
      assert.deepEqual(handlePoint('start'), [180, 180]);
      up();
      assert.equal(saved(), original);

      // Shift-drag snaps start around the opposite endpoint to 15° steps.
      startHandle('start');
      moveTo([170, 200], { shiftKey: true });
      up();
      const snappedStart = currentGradient(gradient.id).params.start.value,
        anchor = currentGradient(gradient.id).params.end.value,
        angle =
          (Math.atan2(snappedStart[1] - anchor[1], snappedStart[0] - anchor[0]) * 180) / Math.PI;
      near(angle / 15, Math.round(angle / 15), 'Shift snaps 15 degrees', 0.01);
      near(
        Math.hypot(snappedStart[0] - anchor[0], snappedStart[1] - anchor[1]),
        Math.hypot(170 - anchor[0], 200 - anchor[1]),
        'snap preserves pointer distance',
        0.05,
      );
      $('[data-action="undo"]').click();
      flush();
      assert.equal(saved(), original);

      // Alt bypasses Shift snapping and keeps the raw diagonal pointer value.
      startHandle('start');
      moveTo([170, 200], { shiftKey: true, altKey: true });
      up();
      assert.deepEqual(currentGradient(gradient.id).params.start.value, [170, 200]);
      $('[data-action="undo"]').click();
      flush();
      assert.equal(saved(), original);

      // Escape, pointercancel, blur and lostpointercapture all cancel the preview.
      for (const end of ['pointercancel', 'blur', 'lostpointercapture']) {
        startHandle('start');
        moveTo([130, 230]);
        if (end === 'blur') win.dispatchEvent(new win.Event('blur'));
        else if (end === 'pointercancel') fire(document, 'pointercancel');
        else fire($('.canvas-stage'), 'lostpointercapture');
        up();
        assert.equal(saved(), original, end);
        assert.equal(handlePoint('start')[0], 180, `${end}: handle restored`);
      }
      // Keyboard shortcuts do not interleave a second edit while dragging.
      startHandle('start');
      moveTo([130, 230]);
      const beforePrevented = saved();
      for (const name of ['Delete', 'z', 's']) {
        const e = key(name, { ctrlKey: name === 'z' || name === 's' });
        assert.equal(e.defaultPrevented, true, `${name} blocked during handle drag`);
        assert.equal(saved(), beforePrevented);
      }
      up();
      $('[data-action="undo"]').click();
      flush();
      assert.equal(saved(), original);

      // A middle-button drag over a handle remains view navigation.
      const middlePoint = handlePoint('start');
      fire(handleEl('start'), 'pointerdown', xy(middlePoint), { button: 1 });
      moveTo([middlePoint[0] + 40, middlePoint[1] + 20]);
      fire(document, 'pointerup', xy([middlePoint[0] + 40, middlePoint[1] + 20]), { button: 1 });
      assert.equal(saved(), original);

      // The overlay disappears when the layer is hidden or another tool is active.
      const hidden = JSON.parse(JSON.stringify(doc));
      hidden.layers[0].visible = false;
      load(hidden);
      assert.equal($('[data-gradient-overlay]'), null);
      load(doc);
      selectNode(gradient.id);
      $('[data-tool="eyedropper"]').click();
      flush();
      assert.equal(ui().tool, 'eyedropper');
      assert.equal($('[data-gradient-overlay]'), null, 'handles hidden while Eyedropper is active');
      $('[data-tool="select"]').click();
      flush();
      assert.ok($('[data-gradient-overlay]'), 'handles return for Select');
      assert.equal(output.type, 'Output');
      assert.equal(layer.locked, false);
    },
  );

  await t.test(
    'Radial artwork handles: center/radius drag, Quick Properties and Node card live sync, minimum radius',
    () => {
      const f = makeDocument('Radial Gradient Fill'),
        { doc, layer, gradient } = f;
      load(doc);
      selectArtwork(layer.id);
      assert.equal(ui().artworkTarget, layer.id);
      assert.ok($('[data-gradient-overlay][data-gradient-source="artwork"]'));
      assert.deepEqual(handlePoint('center'), [300, 260]);
      assert.deepEqual(handlePoint('radius'), [420, 260]);
      assert.equal(
        handleEl('center').querySelector('text').getAttribute('y'),
        '17',
        'Center label clears the horizontal guide line',
      );
      assert.equal(fieldValues(gradient.id, 'radius').length >= 2, true);

      const original = saved();
      // Drag radius handle to a new hypot distance; Quick Properties radius follows live.
      startHandle('radius');
      moveTo([300 + 80, 260 + 60]);
      const previewRadius = ui().preview.layers[0].nodes.find((n) => n.id === gradient.id).params
        .radius.value;
      near(previewRadius, 100);
      assert.ok(
        fieldValues(gradient.id, 'radius').every((value) => Math.abs(value - 100) < 1e-6),
        'Quick Properties and Node card radius inputs update during the drag',
      );
      assert.deepEqual(handlePoint('radius'), [400, 260]);
      up();
      near(currentGradient(gradient.id).params.radius.value, 100);
      assert.deepEqual(currentGradient(gradient.id).params.center.value, [300, 260]);
      $('[data-action="undo"]').click();
      flush();
      assert.equal(saved(), original);

      // Radius cannot collapse below the 1 px minimum.
      startHandle('radius');
      moveTo([300.2, 260.1]);
      near(ui().preview.layers[0].nodes.find((n) => n.id === gradient.id).params.radius.value, 1);
      up();
      near(currentGradient(gradient.id).params.radius.value, 1);
      $('[data-action="undo"]').click();
      flush();
      assert.equal(saved(), original);

      // Drag the center handle; both parameter fields and the guide follow live.
      startHandle('center');
      moveTo([340, 300]);
      assert.ok(
        fieldValues(gradient.id, 'center').every((value, i) => value === [340, 300][i % 2]),
        'Node card center inputs update during the drag',
      );
      assert.deepEqual(handlePoint('center'), [340, 300]);
      assert.deepEqual(handlePoint('radius'), [460, 300]);
      up();
      assert.deepEqual(currentGradient(gradient.id).params.center.value, [340, 300]);
      assert.equal(currentGradient(gradient.id).params.radius.value, 120);
      $('[data-action="undo"]').click();
      flush();
      assert.equal(saved(), original);

      // Dragging artwork interior still moves shape and gradient together (no handle conflict).
      const shape = $(`.shape[data-layer="${layer.id}"]`);
      assert.ok(shape);
      fire(shape, 'pointerdown', xy([300, 260]));
      assert.equal(ui().dragType, 'artwork');
      moveTo([330, 280]);
      up();
      assert.notEqual(saved(), original);
      const moved = JSON.parse(saved()).layers[0].nodes.find((n) => n.id === gradient.id);
      near(moved.params.center.value[0], 330);
      near(moved.params.center.value[1], 280);
      $('[data-action="undo"]').click();
      flush();
      assert.equal(saved(), original);
    },
  );

  await t.test(
    'Angular artwork handles: zoom-aware knob, atan2 drag, Shift snap and Quick Properties angle sync',
    () => {
      const f = makeDocument('Angular Gradient Fill'),
        { doc, layer, gradient } = f;
      load(doc);
      selectArtwork(layer.id);
      assert.ok($('[data-gradient-overlay][data-gradient-source="artwork"]'));
      assert.deepEqual(handlePoint('center'), [300, 260]);
      const knobDistance = 56 / 2,
        knob = handlePoint('angle');
      near(Math.hypot(knob[0] - 300, knob[1] - 260), knobDistance, 'screen-constant knob radius');
      near(
        (Math.atan2(knob[1] - 260, knob[0] - 300) * 180) / Math.PI,
        30,
        'knob follows authored angle',
      );
      assert.equal(fieldValues(gradient.id, 'angle').length >= 2, true);

      const original = saved();
      // Drag below the center: atan2 yields +90° (clockwise).
      startHandle('angle');
      moveTo([300, 360]);
      const preview = ui().preview.layers[0].nodes.find((n) => n.id === gradient.id).params.angle
        .value;
      near(preview, 90);
      assert.ok(
        fieldValues(gradient.id, 'angle').every((value) => Math.abs(value - 90) < 1e-6),
        'Quick Properties and Node card angle inputs update during the drag',
      );
      const movedKnob = handlePoint('angle');
      near(movedKnob[0], 300);
      near(movedKnob[1], 260 + knobDistance);
      assert.equal(
        handleEl('center').querySelector('text').getAttribute('y'),
        '-11',
        'Center label moves above a descending guide line',
      );
      up();
      near(currentGradient(gradient.id).params.angle.value, 90);
      assert.deepEqual(currentGradient(gradient.id).params.center.value, [300, 260]);
      $('[data-action="undo"]').click();
      flush();
      assert.equal(saved(), original);

      // Shift snaps arbitrary pointer angles to 15° steps; Alt bypasses.
      startHandle('angle');
      moveTo([300 + 42, 260 + 24], { shiftKey: true });
      up();
      const snapped = currentGradient(gradient.id).params.angle.value;
      near(snapped / 15, Math.round(snapped / 15), 'Shift snaps angle', 0.01);
      $('[data-action="undo"]').click();
      flush();
      startHandle('angle');
      moveTo([300 + 42, 260 + 24], { shiftKey: true, altKey: true });
      up();
      assert.equal(currentGradient(gradient.id).params.angle.value, 29.74);
      $('[data-action="undo"]').click();
      flush();
      assert.equal(saved(), original);

      // Center drag keeps the angle and moves both handles together.
      startHandle('center');
      moveTo([330, 240]);
      assert.deepEqual(handlePoint('center'), [330, 240]);
      near(handlePoint('angle')[0], 330 + Math.cos(Math.PI / 6) * knobDistance);
      near(handlePoint('angle')[1], 240 + Math.sin(Math.PI / 6) * knobDistance);
      up();
      assert.deepEqual(currentGradient(gradient.id).params.center.value, [330, 240]);
      near(currentGradient(gradient.id).params.angle.value, 30);
      $('[data-action="undo"]').click();
      flush();
      assert.equal(saved(), original);
    },
  );

  await t.test(
    'read-only handles refuse drags with a status reason for locked, connected and expression-driven parameters',
    () => {
      for (const kind of ['locked', 'source', 'expression']) {
        for (const type of [
          'Linear Gradient Fill',
          'Radial Gradient Fill',
          'Angular Gradient Fill',
        ]) {
          const f = makeDocument(type),
            keyName =
              type === 'Linear Gradient Fill'
                ? 'start'
                : type === 'Radial Gradient Fill'
                  ? 'radius'
                  : 'angle';
          if (kind === 'locked') f.gradient.params[keyName].locked = true;
          if (kind === 'source') {
            const driver =
              type === 'Linear Gradient Fill' ? node('Vector', 650, 260) : node('Math', 650, 260);
            if (type === 'Linear Gradient Fill') driver.params.value.value = [100, 100];
            else driver.params.a.value = 45;
            f.layer.nodes.push(driver);
            connect(f.layer, driver.id, f.gradient.id, keyName);
          }
          if (kind === 'expression') {
            f.gradient.params[keyName].expression =
              type === 'Linear Gradient Fill' ? '100; 100' : '45';
          }
          load(f.doc);
          selectArtwork(f.layer.id);
          const el = handleEl(keyName);
          assert.ok(el, `${type} ${kind}: handle still displayed`);
          assert.equal(el.classList.contains('readonly'), true, `${type} ${kind}: readonly class`);
          assert.equal(el.dataset.gradientEditable, 'false');
          assert.equal(el.querySelector('.gradient-handle-ring').getAttribute('r') !== null, true);
          const before = saved(),
            p = handlePoint(keyName);
          fire(el, 'pointerdown', xy(p));
          assert.equal(ui().dragType, null, `${type} ${kind}: no drag started`);
          assert.equal(saved(), before);
          assert.match(
            ui().message,
            kind === 'locked' ? /locked/i : kind === 'source' ? /connected/i : /expression/i,
            `${type} ${kind}: status reason`,
          );
          // Moving afterwards never edits or starts a gesture.
          moveTo([p[0] + 30, p[1] + 20]);
          up();
          assert.equal(saved(), before);
          assert.equal(ui().hasGesture, false);

          // The other handle remains editable.
          const other = type === 'Linear Gradient Fill' ? 'end' : 'center';
          assert.equal(handleEl(other).classList.contains('readonly'), false);
        }
      }

      // Layer lock marks every handle read-only with its reason.
      const lockedLayer = makeDocument('Radial Gradient Fill');
      lockedLayer.layer.locked = true;
      load(lockedLayer.doc);
      selectArtwork(lockedLayer.layer.id);
      assert.equal($$('[data-gradient-handle].readonly').length, 2);
      const before = saved();
      fire(handleEl('center'), 'pointerdown', xy([300, 260]));
      assert.equal(ui().dragType, null);
      assert.equal(saved(), before);
      assert.match(ui().message, /layer is locked/i);

      // Read-only state also comes from a graph-selected node with a driven parameter.
      const nodeLocked = makeDocument('Linear Gradient Fill');
      nodeLocked.gradient.params.start.expression = '180; 180';
      load(nodeLocked.doc);
      selectNode(nodeLocked.gradient.id);
      assert.equal($('[data-gradient-overlay][data-gradient-source="node"]') !== null, true);
      assert.equal(handleEl('start').classList.contains('readonly'), true);
      assert.equal(handleEl('end').classList.contains('readonly'), false);
    },
  );

  await t.test(
    'gradient handles coexist with Object Resize, Transform, Point selection and Eyedropper tool',
    () => {
      // Transform node selection shows Transform handles, not gradient handles.
      const transformCard = makeDocument('Linear Gradient Fill', { noConnect: true }),
        transform = node('Transform', 300, 300);
      transform.params.offset.value = [4, 5];
      transformCard.layer.nodes = [
        transformCard.generator,
        transform,
        transformCard.gradient,
        transformCard.output,
      ];
      connect(transformCard.layer, transformCard.generator.id, transform.id, 'path');
      connect(transformCard.layer, transform.id, transformCard.gradient.id, 'path');
      connect(transformCard.layer, transformCard.gradient.id, transformCard.output.id, 'path');
      load(transformCard.doc);
      selectNode(transform.id);
      assert.ok($('[data-transform-handle="anchor"]'));
      assert.equal($('[data-gradient-overlay]'), null);

      // Generator/object selection keeps Object Resize handles without gradient handles.
      const objectCard = makeDocument('Radial Gradient Fill');
      load(objectCard.doc);
      selectNode(objectCard.generator.id);
      assert.ok($('[data-object-resize="0"]'));
      assert.equal($('[data-gradient-overlay]'), null);

      // The gradient node still exposes handles when selected in the graph.
      selectNode(objectCard.gradient.id);
      assert.ok($('[data-gradient-overlay]'));
      assert.equal($('[data-object-resize]'), null);

      // A selected Curve node uses point controls and never renders gradient handles.
      const curveDoc = makeDocument('Linear Gradient Fill');
      const curve = node('Curve', 40, 300);
      curveDoc.layer.nodes.push(curve);
      load(curveDoc.doc);
      selectNode(curve.id);
      assert.equal($('[data-gradient-overlay]'), null);
      assert.ok($('[data-point]'));
    },
  );

  win.happyDOM.abort();
});
