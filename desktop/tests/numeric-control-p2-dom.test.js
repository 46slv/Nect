import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { Window } from 'happy-dom';
// Load geometry before a synthetic browser global exists: geometry remains headless.
import '../src/core.js';

test('P2 numeric controls commit on Enter, reject blank pollution and restore authored displays', async (t) => {
  const win = new Window({ url: 'http://localhost:5173' });
  t.after(() => win.happyDOM.abort());
  win.document.body.innerHTML = '<div id="app"></div>';
  for (const key of ['window', 'document', 'HTMLElement', 'DOMPoint', 'requestAnimationFrame'])
    globalThis[key] = key === 'requestAnimationFrame' ? () => 0 : win[key];
  globalThis.MutationObserver = win.MutationObserver;
  globalThis.DOMPoint = class {
    constructor(x, y) {
      this.x = x;
      this.y = y;
    }
    matrixTransform() {
      return this;
    }
  };
  win.SVGElement.prototype.getScreenCTM = () => ({ inverse: () => ({}) });
  globalThis.fetch = async () => ({ ok: false });
  let source = await fs.readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  source = source
    .replace("import './style.css';", '')
    .replace(
      /from '(\.\/[^']+)'/g,
      (_, path) => `from '${new URL('../src/' + path.slice(2), import.meta.url)}'`,
    );
  source +=
    '\nwindow.p2State = () => ({ width: history.doc.width, gridSize: guideSettings(history.doc).gridSize, layoutDraft: layoutDraft && structuredClone(layoutDraft), pngPpi, message });';
  await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  await new Promise((r) => setTimeout(r, 100));
  const tick = () => new Promise((r) => setTimeout(r, 15));
  const $ = (selector) => document.querySelector(selector);
  const key = (el, value) => {
    const event = new win.KeyboardEvent('keydown', {
      key: value,
      bubbles: true,
      cancelable: true,
    });
    el.dispatchEvent(event);
    return event;
  };
  const change = (el, value) => {
    el.value = value;
    el.dispatchEvent(new win.Event('change', { bubbles: true }));
  };
  const input = (el, value) => {
    el.value = value;
    el.dispatchEvent(new win.Event('input', { bubbles: true }));
  };
  const activate = (action, selector) => {
    const toggle = $('[aria-label="Toggle artboard display controls"]');
    if (toggle.getAttribute('aria-expanded') !== 'true') toggle.click();
    if (!$(selector)) $(`[data-action="${action}"]`).click();
  };
  const { document: makeDoc, node } = await import('../src/core.js');
  const doc = makeDoc(),
    rectangle = node('Rectangle'),
    text = node('Text');
  doc.layers[0].nodes.unshift(rectangle, text);
  win.nect.load(JSON.stringify(doc));
  await tick();

  await t.test('plain numeric fields commit by Enter without waiting for blur', async () => {
    const width = $('[data-dimension="width"]');
    width.value = '321';
    const event = key(width, 'Enter');
    assert.equal(event.defaultPrevented, true);
    assert.equal(win.p2State().width, 321);
    await tick();
    activate('grid-panel', '[data-guide-setting="gridSize"]');
    const grid = $('[data-guide-setting="gridSize"]');
    grid.value = '42';
    key(grid, 'Enter');
    assert.equal(win.p2State().gridSize, 42);
    activate('layout-panel', '[data-layout-field="columns"]');
    const columns = $('[data-layout-field="columns"]');
    columns.value = '6';
    key(columns, 'Enter');
    assert.equal(win.p2State().layoutDraft.columns, 6);
    const ppi = $('#png-ppi');
    ppi.value = '450';
    key(ppi, 'Enter');
    assert.equal(win.p2State().pngPpi, 450);
  });

  await t.test('layout blank change never stores NaN in the draft', async () => {
    activate('layout-panel', '[data-layout-field="columns"]');
    let columns = $('[data-layout-field="columns"]');
    change(columns, '5');
    assert.equal(win.p2State().layoutDraft.columns, 5);
    columns = $('[data-layout-field="columns"]');
    change(columns, '');
    await tick();
    assert.equal(win.p2State().layoutDraft.columns, 5, 'blank change keeps the valid draft');
    columns = $('[data-layout-field="columns"]');
    assert.equal(columns.value, '5', 'blank change restores the displayed draft');
    assert.equal(win.p2State().message, 'Expected a finite number');
  });

  await t.test('grid setting rejects blank edits and restores the authored value', async () => {
    activate('grid-panel', '[data-guide-setting="gridSize"]');
    const grid = $('[data-guide-setting="gridSize"]');
    const before = win.p2State().gridSize;
    change(grid, '');
    await tick();
    assert.equal(win.p2State().gridSize, before, 'blank grid size does not write NaN');
    assert.equal($('[data-guide-setting="gridSize"]').value, String(before));
  });

  await t.test(
    'PNG PPI rejects blank commits without writing 0 and restores the prior value',
    async () => {
      const ppi = $('#png-ppi');
      input(ppi, '400');
      assert.equal(win.p2State().pngPpi, 400);
      change(ppi, '');
      await tick();
      assert.equal(win.p2State().pngPpi, 400, 'blank PPI never writes Number("") === 0');
      assert.equal($('#png-ppi').value, '400');
      assert.match(win.p2State().message, /PPI/);
    },
  );
});
