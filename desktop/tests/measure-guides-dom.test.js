import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { Window } from 'happy-dom';
import { resolveMainRelativeImports } from './helpers/main-data-url.js';
import { openDOMPanel } from './helpers/dom-workspace-controls.js';
import { blankDocument, blankLayer, node, connect, guideDefaults } from '../src/core.js';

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
  const a = rectangleLayer({ name: 'A', x: 100, y: 100, width: 200, height: 100 }),
    b = rectangleLayer({ name: 'B', x: 400, y: 130, width: 140, height: 90, color: '#e76f51' }),
    c = rectangleLayer({ name: 'C', x: 150, y: 140, width: 80, height: 50, color: '#2a9d8f' });
  doc.layers.push(a.layer, b.layer, c.layer);
  return { doc, a, b, c };
}

test('Measurement Overlay DOM: Alt-hover size, gap, edges, drag ΔX/ΔY, zoom units, dismissal and read-only output', async (t) => {
  const win = new Window({ url: 'http://localhost:5173' });
  win.document.body.innerHTML = '<div id="app"></div>';
  for (const key of ['window', 'document', 'HTMLElement']) globalThis[key] = win[key];
  globalThis.MutationObserver = win.MutationObserver;
  globalThis.requestAnimationFrame = (fn) => {
    fn(0);
    return 1;
  };
  let scale = 1;
  const matrixFor = () => ({
    a: scale,
    b: 0,
    c: 0,
    d: scale,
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
  });
  const matrix = matrixFor();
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
    '\nwindow.measureUI = () => ({ past: history.past.length, future: history.future.length, tool, dragType: drag?.type || null, dragStarted: !!drag?.started, saved: JSON.stringify(history.doc), message });';
  await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));

  const $ = (s) => win.document.querySelector(s),
    $$ = (s) => [...win.document.querySelectorAll(s)],
    ui = () => win.measureUI(),
    saved = () => JSON.stringify(win.nect.document),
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
    },
    key = (type, name, extra = {}) => {
      document.dispatchEvent(
        new win.KeyboardEvent(type, { key: name, bubbles: true, cancelable: true, ...extra }),
      );
    },
    shape = (id) => $(`.artboard [data-layer="${id}"]`),
    hover = (element, docPoint, altKey = true) =>
      fire(element, 'pointermove', xy(docPoint), { altKey }),
    selectArtwork = (id) => {
      openDOMPanel(document, 'layers');
      $(`[data-select-layer="${id}"]`).click();
      openDOMPanel(document, 'inspector');
    },
    chipText = (id) => $(`[data-measure-chip="${id}"]`)?.textContent ?? null,
    chipTexts = () =>
      Object.fromEntries(
        $$('[data-measure-chip]').map((chip) => [chip.dataset.measureChip, chip.textContent]),
      ),
    overlay = () => $('[data-measure-overlay]');

  const { doc, a, b, c } = makeDocument();
  win.nect.load(JSON.stringify(doc));
  const before = saved(),
    pastBefore = ui().past;
  assert.equal(ui().tool, 'select');

  await t.test('Alt-hover without selection shows W×H and position; leaving clears', () => {
    assert.equal(overlay(), null);
    hover(shape(b.layer.id), [450, 170]);
    assert.ok(overlay(), 'pointermove with Alt shows the measurement overlay');
    assert.equal(overlay().closest('.artboard'), null, 'overlay is outside the exported artboard');
    assert.equal(overlay().parentElement, $('.canvas-stage'));
    assert.equal(overlay().getAttribute('aria-hidden'), 'true');
    assert.equal(overlay().dataset.measureMode, 'size');
    assert.equal(chipText('size'), 'W 140 px × H 90 px');
    assert.equal(chipText('position'), 'X 400 px · Y 130 px');
    assert.equal($$('[data-measure-outline="target"]').length, 1);
    assert.equal($$('[data-measure-guide]').length, 0);
    assert.equal(saved(), before, 'hover never edits the document');
    assert.equal(ui().past, pastBefore, 'hover never adds Undo history');

    hover(shape(b.layer.id), [450, 170], false);
    assert.equal(overlay(), null, 'Alt keyup in the event clears the overlay');

    // Holding Alt after a pointer move also activates, and keyup clears it.
    hover(shape(b.layer.id), [450, 170], false);
    key('keydown', 'Alt');
    assert.equal(chipText('size'), 'W 140 px × H 90 px');
    key('keyup', 'Alt');
    assert.equal(overlay(), null);
  });

  await t.test('selected artwork + Alt-hover another artwork shows gap guides and chips', () => {
    selectArtwork(a.layer.id);
    hover(shape(b.layer.id), [450, 170]);
    assert.equal(overlay().dataset.measureMode, 'distance');
    assert.equal(chipText('size'), null);
    assert.equal(chipText('gap-x'), 'X gap 100 px', 'B.x 400 - A.right 300');
    assert.equal(chipText('gap-y'), null, 'vertically overlapping shapes only need X gap');
    assert.ok($('[data-measure-guide="gap-x"]'));
    assert.equal($$('[data-measure-guide="gap-y"]').length, 0);
    assert.equal($$('[data-measure-outline="selected"]').length, 1);
    assert.equal($$('[data-measure-outline="target"]').length, 1);
    const line = $('[data-measure-guide="gap-x"] .measure-guide-line');
    assert.ok(line);
    assert.equal(line.getAttribute('vector-effect'), 'non-scaling-stroke');
    assert.equal(saved(), before);

    // Overlapping artwork reports top-left ΔX / ΔY offsets.
    hover(shape(c.layer.id), [180, 160]);
    assert.equal(chipText('offset-x'), 'ΔX 50 px');
    assert.equal(chipText('offset-y'), 'ΔY 40 px');
    assert.ok($('[data-measure-guide="offset-x"]'));
    assert.ok($('[data-measure-guide="offset-y"]'));
    assert.equal(overlay().dataset.measureMode, 'distance');
  });

  await t.test('selected artwork + Alt-hover blank artboard shows four edge distances', () => {
    hover($('.artboard'), [600, 400]);
    assert.equal(overlay().dataset.measureMode, 'edges');
    assert.deepEqual(chipTexts(), {
      'edge-left': 'Left 100 px',
      'edge-right': 'Right 600 px',
      'edge-top': 'Top 100 px',
      'edge-bottom': 'Bottom 400 px',
    });
    assert.equal($$('[data-measure-guide]').length, 4);
    assert.equal($$('[data-measure-outline="selected"]').length, 1);

    key('keyup', 'Alt');
    assert.equal(overlay(), null);
  });

  await t.test('Alt keyup, blur, pointerout, pointerleave and Escape clear the overlay', () => {
    // With selection still active, show edges again.
    hover($('.artboard'), [600, 400]);
    assert.ok(overlay());
    key('keyup', 'Alt');
    assert.equal(overlay(), null);

    hover($('.artboard'), [600, 400], false);
    key('keydown', 'Alt');
    assert.ok(overlay());
    win.dispatchEvent(new win.Event('blur'));
    assert.equal(overlay(), null, 'window blur clears the overlay');
    key('keyup', 'Alt');

    hover($('.artboard'), [600, 400], false);
    key('keydown', 'Alt');
    assert.ok(overlay());
    win.document.dispatchEvent(new win.Event('pointerleave'));
    assert.equal(overlay(), null, 'pointerleave clears the overlay');
    key('keyup', 'Alt');

    hover($('.artboard'), [600, 400], false);
    key('keydown', 'Alt');
    assert.ok(overlay());
    shape(a.layer.id).dispatchEvent(
      new win.PointerEvent('pointerout', { bubbles: true, relatedTarget: null }),
    );
    assert.equal(overlay(), null, 'leaving the canvas clears the overlay');
    key('keyup', 'Alt');

    hover(shape(b.layer.id), [450, 170], false);
    key('keydown', 'Alt');
    assert.ok(overlay());
    key('keydown', 'Escape');
    assert.equal(overlay(), null, 'Escape clears the overlay immediately');
    hover(shape(b.layer.id), [450, 170]);
    assert.equal(overlay(), null, 'Escape suppresses Alt-hover until Alt is pressed again');
    key('keyup', 'Alt');
    key('keydown', 'Alt');
    hover(shape(b.layer.id), [450, 170]);
    assert.ok(overlay(), 'a fresh Alt press restores measurement');
  });

  await t.test('Alt-hover is suppressed while a dialog is open or a text field is focused', () => {
    key('keyup', 'Alt');
    hover(shape(b.layer.id), [450, 170], false);
    key('keydown', 'Alt');
    assert.ok(overlay());
    const dialog = document.createElement('dialog');
    dialog.open = true;
    document.body.appendChild(dialog);
    hover(shape(b.layer.id), [450, 170]);
    assert.equal(overlay(), null, 'open dialog suppresses measurement');
    dialog.remove();
    key('keyup', 'Alt');

    const input = document.createElement('input');
    document.body.appendChild(input);
    input.focus();
    hover(shape(b.layer.id), [450, 170], false);
    key('keydown', 'Alt');
    assert.equal(overlay(), null, 'focused text input suppresses measurement');
    key('keyup', 'Alt');
    input.remove();
    document.querySelector('.canvas-stage')?.focus({ preventScroll: true });

    const composingInput = document.createElement('input');
    document.querySelector('.canvas-stage').appendChild(composingInput);
    composingInput.dispatchEvent(new win.Event('compositionstart', { bubbles: true }));
    hover(shape(b.layer.id), [450, 170], false);
    key('keydown', 'Alt');
    assert.equal(overlay(), null, 'IME composition suppresses measurement');
    composingInput.dispatchEvent(new win.Event('compositionend', { bubbles: true }));
    hover(shape(b.layer.id), [450, 170]);
    assert.ok(overlay(), 'measurement returns after composition ends');
    key('keyup', 'Alt');
    composingInput.remove();

    hover(shape(b.layer.id), [450, 170], false);
    $('[data-tool="direct"]').click();
    hover(shape(b.layer.id), [450, 170]);
    assert.equal(overlay(), null, 'Alt-hover measurement only runs for the Select tool');
    $('[data-tool="select"]').click();
    hover(shape(b.layer.id), [450, 170]);
    assert.ok(overlay(), 'Select tool restores Alt-hover measurement');
    key('keyup', 'Alt');
  });

  await t.test(
    'drag shows live ΔX/ΔY in document units; snapping, zoom and Alt bypass stay independent',
    () => {
      key('keyup', 'Alt');
      openDOMPanel(document, 'layers');
      selectArtwork(a.layer.id);
      const start = xy([150, 150]);
      fire(shape(a.layer.id), 'pointerdown', start);
      assert.equal(ui().dragType, 'artwork');
      const historyBeforeDrag = ui().past;
      const docBeforeDrag = saved();

      // Raw movement: (50, 25) document units at 100%.
      fire(document, 'pointermove', xy([200, 175]));
      assert.equal(ui().dragStarted, true);
      assert.equal(overlay().dataset.measureMode, 'drag');
      assert.deepEqual(chipTexts(), { drag: 'ΔX 50 px · ΔY 25 px' });
      assert.equal(overlay().closest('.artboard'), null);
      assert.equal(ui().past, historyBeforeDrag, 'drag preview does not touch Undo history');
      assert.equal(saved(), docBeforeDrag, 'drag preview does not mutate the document');

      // 200% zoom with the same document delta shows the same document units.
      scale = 2;
      Object.assign(matrix, matrixFor());
      fire(document, 'pointermove', xy([200, 175]));
      assert.equal(chipText('drag'), 'ΔX 50 px · ΔY 25 px', 'zoom does not change document units');
      // Same 20x10 screen movement at 200% is only 10x5 document units.
      fire(document, 'pointermove', [150 * 2 + 80 + 20, 150 * 2 + 40 + 10]);
      assert.equal(chipText('drag'), 'ΔX 10 px · ΔY 5 px', 'values follow document units at 200%');

      // Alt during a drag bypasses snapping and never swaps in the hover overlay.
      scale = 1;
      Object.assign(matrix, matrixFor());
      fire(document, 'pointermove', xy([250, 175]), { altKey: true });
      assert.equal(overlay().dataset.measureMode, 'drag');
      assert.deepEqual(chipTexts(), { drag: 'ΔX 100 px · ΔY 25 px' });
      assert.equal($$('[data-measure-chip="size"]').length, 0);

      fire(document, 'pointerup', xy([250, 175]));
      assert.equal(ui().dragType, null);
      assert.equal(overlay(), null, 'releasing the drag clears the Δ chip');
      assert.equal(ui().past, historyBeforeDrag + 1, 'one committed drag is one Undo step');
      assert.notEqual(saved(), docBeforeDrag);
    },
  );

  await t.test('Alt-hover is read-only and never enters SVG export or the artboard markup', () => {
    key('keyup', 'Alt');
    scale = 1;
    Object.assign(matrix, matrixFor());
    hover(shape(b.layer.id), [450, 170], false);
    key('keydown', 'Alt');
    assert.ok(overlay());
    const exported = win.nect.export();
    assert.equal(exported.includes('measure-overlay'), false);
    assert.equal(exported.includes('measure-chip'), false);
    assert.equal(exported.includes('W 140 px'), false);
    assert.equal($('.artboard').innerHTML.includes('measure-'), false);
    assert.equal($('.artboard').innerHTML.includes('data-measure'), false);
    key('keyup', 'Alt');
    assert.equal(overlay(), null);
  });

  const stylesheet = await fs.readFile(new URL('../src/style.css', import.meta.url), 'utf8');
  assert.match(
    stylesheet,
    /\.measure-overlay\s*\{[^}]*pointer-events:\s*none/,
    'overlay layer disables pointer hit testing',
  );
  assert.match(
    stylesheet,
    /\.measure-chip\s*\{[^}]*pointer-events:\s*none/,
    'measurement chips disable pointer hit testing',
  );
});
