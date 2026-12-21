import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { Window } from 'happy-dom';
import { resolveMainRelativeImports } from './helpers/main-data-url.js';
import { openDOMPanel } from './helpers/dom-workspace-controls.js';
import { blankDocument, blankLayer, node, serialize } from '../src/core.js';
import { fitScale } from '../src/layout.js';

test('Illustrator tool, view, Lock/Hide and Group shortcuts use guarded single-command edits', async (t) => {
  const win = new Window({ url: 'http://localhost:5173' });
  win.document.body.innerHTML = '<div id="app"></div>';
  let pending = [];
  for (const key of ['window', 'document', 'HTMLElement', 'MutationObserver'])
    globalThis[key] = win[key];
  globalThis.requestAnimationFrame = (fn) => {
    pending.push(fn);
    return pending.length;
  };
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
  globalThis.fetch = async () => ({
    ok: true,
    arrayBuffer: async () => {
      const bytes = await fs.readFile(new URL('../public/fonts/DejaVuSans.ttf', import.meta.url));
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    },
  });
  const flush = () => {
    const jobs = pending;
    pending = [];
    jobs.forEach((fn) => fn(0));
  };
  let source = await fs.readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  source = resolveMainRelativeImports(source.replace("import './style.css';", ''));
  source += `
window.shortcutUI = () => ({
  tool, zoom, pan: [...pan], canvasFit, message, error,
  artworkTarget, artworkSelection: [...artworkSelection],
  selectedLayerFolders: [...selectedLayerFolders], selected, selection: [...selection],
  activeLayer, past: history.past.length, future: history.future.length,
  projectManagerActive, penDraft: !!penDraft, drag: drag?.type || null, wiring: !!wiring,
});
window.shortcutSetProjectManager = (value) => { projectManagerActive = value; };`;
  await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  flush();
  t.after(() => win.happyDOM.abort());

  const $ = (selector) => document.querySelector(selector),
    $$ = (selector) => [...document.querySelectorAll(selector)],
    stage = () => $('.canvas-stage'),
    ui = () => win.shortcutUI(),
    status = () => $('.status .message').textContent,
    folders = () => win.nect.projectSnapshot().compositions[0].editor?.layerFolders || [],
    flushUI = () => {
      flush();
      return ui();
    },
    load = (doc) => {
      win.nect.load(serialize(doc));
      flush();
    },
    layeredDocument = () => {
      const doc = blankDocument();
      doc.name = 'Shortcut Layers';
      doc.layers = ['Back', 'Middle', 'Front', 'Top'].map((name, index) => {
        const layer = blankLayer(name),
          rectangle = node('Rectangle'),
          fill = node('Fill');
        rectangle.params.center.value = [170 + index * 190, 270];
        rectangle.params.size.value = [130, 130];
        fill.params.path.source = rectangle.id;
        fill.params.color.value = {
          hex: ['#e76f51', '#2a9d8f', '#457b9d', '#e9c46a'][index],
          alpha: 1,
        };
        layer.nodes.unshift(rectangle, fill);
        layer.nodes.find((item) => item.type === 'Output').params.path.source = fill.id;
        return layer;
      });
      return doc;
    },
    loadLayered = () => {
      win.nect.load(serialize(layeredDocument()));
      flush();
      return win.nect.document.layers.map((layer) => layer.id);
    },
    click = (selector) => {
      const element = $(selector);
      assert.ok(element, `Missing ${selector}`);
      element.click();
      flush();
      return element;
    },
    key = (element, name, extra = {}) => {
      const event = new win.KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        key: name,
        ...extra,
      });
      element.dispatchEvent(event);
      flush();
      return event;
    },
    pointer = (element, type, x = 0, y = 0, extra = {}) =>
      element.dispatchEvent(
        new win.PointerEvent(type, {
          bubbles: true,
          clientX: x,
          clientY: y,
          button: 0,
          ...extra,
        }),
      ),
    selectLayer = (id, shift = false) => {
      openDOMPanel(document, 'layers');
      flush();
      const row = $(`[data-select-layer="${id}"]`);
      assert.ok(row, `Missing layer row ${id}`);
      if (shift)
        row.dispatchEvent(
          new win.MouseEvent('click', { bubbles: true, cancelable: true, shiftKey: true }),
        );
      else row.click();
      flush();
    },
    past = () => ui().past;

  await t.test('toolbar exposes Ellipse and M/L keep existing tool shortcuts', () => {
    load(blankDocument());
    const ellipse = $('[data-tool="Ellipse"]');
    assert.ok(ellipse);
    assert.equal(ellipse.getAttribute('aria-label'), 'Add Ellipse');
    assert.equal(ellipse.getAttribute('title'), 'Add Ellipse (L)');
    assert.ok(ellipse.querySelector('svg[data-icon="Ellipse"]'));
    const rectangle = $('[data-tool="Rectangle"]');
    assert.equal(rectangle.getAttribute('aria-label'), 'Add Rectangle');
    assert.equal(rectangle.getAttribute('title'), 'Add Rectangle (M / R)');
    assert.equal(
      $('[data-action="fit"]').getAttribute('title'),
      'Fit artboard (Ctrl/Cmd+0 or Shift+1)',
    );

    stage().focus();
    key(stage(), 'm');
    let doc = win.nect.document;
    assert.equal(doc.layers.length, 2);
    assert.equal(doc.layers.at(-1).name, 'Rectangle');
    assert.ok(doc.layers.at(-1).nodes.some((item) => item.type === 'Rectangle'));
    key(stage(), 'l');
    doc = win.nect.document;
    assert.equal(doc.layers.length, 3);
    assert.equal(doc.layers.at(-1).name, 'Ellipse');
    assert.ok(doc.layers.at(-1).nodes.some((item) => item.type === 'Ellipse'));
    assert.equal($$('.shape').length, 2);
    key(stage(), 'r');
    assert.equal(win.nect.document.layers.at(-1).name, 'Rectangle');
    key(stage(), 'c');
    assert.equal(win.nect.document.layers.at(-1).name, 'Circle');
    assert.equal($$('.shape').length, 4);

    load(blankDocument());
    click('[data-tool="Ellipse"]');
    assert.equal(win.nect.document.layers.length, 2);
    assert.ok(win.nect.document.layers.at(-1).nodes.some((item) => item.type === 'Ellipse'));
  });

  await t.test('Ctrl/Cmd+0 fits the artboard and suppresses the browser default', () => {
    load(blankDocument());
    stage().focus();
    key(stage(), '+');
    assert.equal(ui().canvasFit, false);
    assert.ok(Math.abs(ui().zoom - 1.2) < 1e-6);
    Object.defineProperty(stage(), 'clientWidth', { value: 900, configurable: true });
    Object.defineProperty(stage(), 'clientHeight', { value: 600, configurable: true });
    const event = key(stage(), '0', { ctrlKey: true });
    assert.equal(event.defaultPrevented, true);
    const after = ui();
    assert.equal(after.canvasFit, true);
    assert.deepEqual(after.pan, [0, 0]);
    const expected = fitScale({ width: 960, height: 540 }, [900, 600], 35, [0.00001, 8]).scale;
    assert.ok(Math.abs(after.zoom - expected) < 1e-6, `${after.zoom} vs ${expected}`);
    assert.equal($('[data-zoom="canvas"]').textContent, `${Math.round(expected * 100)}%`);
  });

  await t.test(
    'typing, IME composition, dialogs, Project Manager and Pen drafts suppress shortcuts',
    () => {
      load(blankDocument());
      const before = serialize(win.nect.document);
      const input = document.createElement('input');
      $('#app').append(input);
      input.focus();
      assert.equal(key(input, 'm').defaultPrevented, false);
      assert.equal(key(input, '2', { ctrlKey: true }).defaultPrevented, false);
      assert.equal(serialize(win.nect.document), before);
      input.remove();

      stage().dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
      const beforeComposing = serialize(win.nect.document);
      assert.equal(key(stage(), 'l').defaultPrevented, false);
      assert.equal(key(stage(), '2', { ctrlKey: true }).defaultPrevented, false);
      assert.equal(key(stage(), '0', { ctrlKey: true }).defaultPrevented, false);
      assert.equal(serialize(win.nect.document), beforeComposing);
      stage().dispatchEvent(new win.CompositionEvent('compositionend', { bubbles: true }));
      key(stage(), 'l');
      assert.equal(win.nect.document.layers.length, 2, 'composition end releases the shortcut');

      load(blankDocument());
      click('[data-action="help"]');
      const dialog = $('dialog[open]');
      assert.ok(dialog);
      const help = dialog.textContent;
      assert.match(help, /M or R Rectangle, L Ellipse/);
      assert.match(help, /Ctrl\/Cmd\+0 fits the artboard/);
      assert.match(help, /Ctrl\/Cmd\+2 locks the selected artwork or Layers/);
      assert.match(help, /Ctrl\/Cmd\+Alt\+2 unlocks all Layers/);
      assert.match(help, /Ctrl\/Cmd\+3 hides the selection/);
      assert.match(help, /Ctrl\/Cmd\+Alt\+3 shows all Layers/);
      assert.match(help, /Ctrl\/Cmd\+G groups selected Layers into a Folder/);
      assert.match(help, /Ctrl\/Cmd\+Shift\+G ungroups the selected Folder or its member Layers/);
      const dialogBefore = serialize(win.nect.document);
      assert.equal(key(stage(), 'm').defaultPrevented, false);
      assert.equal(key(stage(), '2', { ctrlKey: true }).defaultPrevented, false);
      assert.equal(serialize(win.nect.document), dialogBefore);
      assert.equal($$('.layer').length, 1);
      dialog.querySelector('button').click();
      flush();
      assert.equal($('dialog[open]'), null);

      load(blankDocument());
      win.shortcutSetProjectManager(true);
      const managerBefore = serialize(win.nect.document);
      assert.equal(key(stage(), 'l').defaultPrevented, false);
      assert.equal(key(stage(), '2', { ctrlKey: true }).defaultPrevented, false);
      assert.equal(key(stage(), '0', { ctrlKey: true }).defaultPrevented, false);
      assert.equal(serialize(win.nect.document), managerBefore);
      win.shortcutSetProjectManager(false);

      load(blankDocument());
      click('[data-tool="pen"]');
      pointer($('.artboard'), 'pointerdown', 100, 100);
      pointer(document, 'pointerup', 100, 100);
      assert.equal(flushUI().penDraft, true);
      const penBefore = serialize(win.nect.document);
      assert.equal(key(stage(), 'l').defaultPrevented, false);
      assert.equal(key(stage(), '2', { ctrlKey: true }).defaultPrevented, false);
      assert.equal(key(stage(), '0', { ctrlKey: true }).defaultPrevented, false);
      assert.equal(serialize(win.nect.document), penBefore);
      assert.equal(ui().penDraft, true, 'the detached Pen draft survives ignored shortcuts');
      key(stage(), 'Escape');
      assert.equal(ui().penDraft, false);
    },
  );

  await t.test(
    'Ctrl/Cmd+2/3 lock and hide selections with one Undo, clearing selection safely',
    () => {
      let ids = loadLayered();
      selectLayer(ids[1]);
      selectLayer(ids[2], true);
      assert.deepEqual(ui().artworkSelection, [ids[1], ids[2]]);
      let before = serialize(win.nect.document);
      let beforePast = past();
      assert.equal(key(stage(), '2', { ctrlKey: true }).defaultPrevented, true);
      assert.deepEqual(
        win.nect.document.layers.map((layer) => layer.locked),
        [false, true, true, false],
      );
      assert.equal(status(), 'Locked 2 layers');
      let state = ui();
      assert.equal(state.artworkTarget, null);
      assert.deepEqual(state.artworkSelection, []);
      assert.deepEqual(state.selectedLayerFolders, []);
      assert.equal(state.selected, null);
      assert.deepEqual(state.selection, []);
      assert.equal(state.past, beforePast + 1);
      click('[data-action="undo"]');
      assert.equal(serialize(win.nect.document), before);
      assert.equal(past(), beforePast);
      assert.equal(ui().future, 1);
      assert.equal(key(stage(), '2', { ctrlKey: true, altKey: true }).defaultPrevented, true);
      assert.equal(status(), 'No locked layers to unlock');
      assert.equal(past(), beforePast, 'zero unlock target preserves History');
      assert.equal(ui().future, 1, 'zero unlock target preserves Redo');
      click('[data-action="redo"]');
      assert.deepEqual(
        win.nect.document.layers.map((layer) => layer.locked),
        [false, true, true, false],
      );
      const lockedPast = past();
      key(stage(), '2', { ctrlKey: true, altKey: true });
      assert.deepEqual(
        win.nect.document.layers.map((layer) => layer.locked),
        [false, false, false, false],
      );
      assert.equal(status(), 'Unlocked 2 layers');
      assert.equal(past(), lockedPast + 1);
      key(stage(), '2', { ctrlKey: true, altKey: true });
      assert.equal(status(), 'No locked layers to unlock');
      assert.equal(past(), lockedPast + 1);

      ids = loadLayered();
      selectLayer(ids[3]);
      selectLayer(ids[0], true);
      before = serialize(win.nect.document);
      beforePast = past();
      assert.ok($(`.shape[data-layer="${ids[0]}"]`));
      assert.ok($(`.shape[data-layer="${ids[3]}"]`));
      assert.equal(key(stage(), '3', { metaKey: true }).defaultPrevented, true);
      assert.deepEqual(
        win.nect.document.layers.map((layer) => layer.visible),
        [false, true, true, false],
      );
      assert.equal(status(), 'Hidden 2 layers');
      state = ui();
      assert.equal(state.artworkTarget, null);
      assert.deepEqual(state.artworkSelection, []);
      assert.deepEqual(state.selectedLayerFolders, []);
      assert.equal(state.past, beforePast + 1);
      assert.equal($(`.shape[data-layer="${ids[0]}"]`), null);
      assert.equal($(`.shape[data-layer="${ids[3]}"]`), null);
      assert.ok($(`.shape[data-layer="${ids[1]}"]`));
      click('[data-action="undo"]');
      assert.equal(serialize(win.nect.document), before);
      assert.equal(past(), beforePast);
      assert.equal(ui().future, 1);
      assert.ok($(`.shape[data-layer="${ids[0]}"]`));
      assert.equal(key(stage(), '3', { ctrlKey: true, altKey: true }).defaultPrevented, true);
      assert.equal(status(), 'No hidden layers to show');
      assert.equal(past(), beforePast, 'zero show target preserves History');
      assert.equal(ui().future, 1);
      click('[data-action="redo"]');
      const hiddenPast = past();
      key(stage(), '3', { metaKey: true, altKey: true });
      assert.deepEqual(
        win.nect.document.layers.map((layer) => layer.visible),
        [true, true, true, true],
      );
      assert.equal(status(), 'Shown 2 layers');
      assert.equal(past(), hiddenPast + 1);
      assert.equal($$('.shape').length, 4);
      key(stage(), '3', { metaKey: true, altKey: true });
      assert.equal(status(), 'No hidden layers to show');
      assert.equal(past(), hiddenPast + 1);
    },
  );

  await t.test('Ctrl/Cmd+G and Ctrl/Cmd+Shift+G group and ungroup one Undo safely', () => {
    let ids = loadLayered();
    selectLayer(ids[1]);
    selectLayer(ids[2], true);
    let before = serialize(win.nect.document);
    let beforePast = past();
    assert.equal(key(stage(), 'G', { ctrlKey: true }).defaultPrevented, true);
    let [folder] = folders();
    assert.ok(folder);
    assert.deepEqual(folder.members, [{ layerId: ids[1] }, { layerId: ids[2] }]);
    assert.equal(status(), 'Layers grouped into Folder');
    assert.equal($$('.layer.folder-member').length, 2);
    assert.equal(past(), beforePast + 1);
    click('[data-action="undo"]');
    assert.equal(folders().length, 0);
    assert.equal(serialize(win.nect.document), before);
    click('[data-action="redo"]');
    assert.equal(folders().length, 1);

    selectLayer(ids[0]);
    selectLayer(ids[3], true);
    const gapBefore = serialize(win.nect.document);
    const gapPast = past();
    key(stage(), 'g', { ctrlKey: true });
    assert.equal(folders().length, 1);
    assert.match(status(), /adjacent/i);
    assert.equal(serialize(win.nect.document), gapBefore);
    assert.equal(past(), gapPast);
    assert.ok($('.status').classList.contains('error'));

    selectLayer(ids[0]);
    selectLayer(ids[1], true);
    const mixedBefore = serialize(win.nect.document);
    key(stage(), 'g', { ctrlKey: true });
    assert.match(status(), /same parent/i);
    assert.equal(serialize(win.nect.document), mixedBefore);
    assert.equal(folders().length, 1);

    const folderId = folders()[0].id;
    click(`[data-folder-select="${folderId}"]`);
    assert.deepEqual(ui().selectedLayerFolders, [folderId]);
    const ungroupPast = past();
    key(stage(), 'G', { ctrlKey: true, shiftKey: true });
    assert.equal(folders().length, 0);
    assert.equal(status(), 'Folder ungrouped');
    assert.equal(past(), ungroupPast + 1);
    click('[data-action="undo"]');
    assert.equal(folders().length, 1);

    ids = loadLayered();
    selectLayer(ids[1]);
    selectLayer(ids[2], true);
    key(stage(), 'g', { ctrlKey: true });
    selectLayer(ids[2]);
    key(stage(), 'G', { metaKey: true, shiftKey: true });
    assert.equal(folders().length, 0, 'a Folder member ungroups its owning Folder');
    assert.equal(status(), 'Folder ungrouped');

    ids = loadLayered();
    selectLayer(ids[1]);
    selectLayer(ids[2], true);
    key(stage(), 'g', { ctrlKey: true });
    selectLayer(ids[1]);
    key(stage(), '2', { ctrlKey: true });
    assert.equal(win.nect.document.layers[1].locked, true);
    selectLayer(ids[2]);
    const lockedPast = past();
    const lockedFolderBefore = serialize(win.nect.document);
    key(stage(), 'G', { ctrlKey: true, shiftKey: true });
    assert.equal(folders().length, 1);
    assert.match(status(), /Unlock selected Layers first/i);
    assert.equal(serialize(win.nect.document), lockedFolderBefore);
    assert.equal(past(), lockedPast);
  });
});
