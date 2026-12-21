import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Window } from 'happy-dom';
import { blankDocument, connect, document as makeDoc, node, serialize } from '../src/core.js';
import { appendArtwork } from '../src/artwork-creation.js';
import { captureFocus, restoreFocus } from '../src/focus.js';
import { openDOMPanel, revealDOMBoundary } from './helpers/dom-workspace-controls.js';
import { checkImportCycles } from '../scripts/check-import-cycles.mjs';

test('interaction lifecycle DOM: pointer ids, capture loss, blur/visibility, composition owners and focus identity', async (t) => {
  const win = new Window({ url: 'http://localhost:5173' });
  win.document.body.innerHTML = '<div id="app"></div>';
  for (const key of [
    'window',
    'document',
    'HTMLElement',
    'DOMPoint',
    'Event',
    'KeyboardEvent',
    'FocusEvent',
    'InputEvent',
    'CompositionEvent',
    'requestAnimationFrame',
  ])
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
  win.SVGElement.prototype.getScreenCTM = () => ({
    a: 1,
    b: 0,
    c: 0,
    d: 1,
    e: 0,
    f: 0,
    inverse: () => ({ inverse: () => this }),
  });
  win.SVGSVGElement.prototype.getScreenCTM = win.SVGElement.prototype.getScreenCTM;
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
  source += `
window.lifecycleState = () => ({
  drag: drag ? { type: drag.type, pointerId: drag.pointerId, started: !!drag.started } : null,
  wiring: !!wiring,
  pointerActive,
  space,
  composing,
  numericComposing: numericComposingInputs.size,
  needsRender,
  nameEdit: nameEdit ? { composing: !!nameEdit.composing } : null,
});
window.lifecycleBeginNameEdit = (layerId, nodeId) => beginNameEdit(layerId, nodeId);
window.lifecycleOpenPicker = () => openNodePicker();
window.interactionLifecycle = lifecycle;
`;
  await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  t.after(() => win.happyDOM.abort());
  const tick = () => new Promise((resolve) => setTimeout(resolve, 15));
  for (let i = 0; i < 300 && (!win.nect || win.nect.evaluate().error); i++) await tick();
  assert.ok(win.nect);
  assert.equal(win.nect.evaluate().error, null);
  const pointer = (el, type, x = 120, y = 120, pointerId = 1, extra = {}) =>
    el.dispatchEvent(
      new win.PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        button: 0,
        pointerId,
        clientX: x,
        clientY: y,
        ...extra,
      }),
    );
  const loadArt = async () => {
    const doc = blankDocument();
    appendArtwork(doc, 'Rectangle', { at: [170, 170], name: 'Lifecycle shape' });
    win.nect.load(serialize(doc));
    for (let i = 0; i < 100 && win.nect.evaluate().error; i++) await tick();
    assert.equal(win.nect.evaluate().error, null);
    revealDOMBoundary(document, 'canvas');
    return document.querySelector('.artboard .shape');
  };

  await t.test(
    'composing owner API separates text/numeric latches and resets on blur',
    async () => {
      await loadArt();
      const numberInput = document.createElement('input');
      numberInput.type = 'number';
      document.querySelector('#app').append(numberInput);
      numberInput.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
      assert.equal(win.lifecycleState().composing, false, 'numeric IME stays out of text latch');
      assert.equal(win.lifecycleState().numericComposing, 1);
      assert.equal(win.interactionLifecycle.isTextComposing(), false);
      assert.equal(win.interactionLifecycle.isNumericComposing(numberInput), true);
      assert.equal(win.interactionLifecycle.anyComposing(), true);
      numberInput.dispatchEvent(new win.CompositionEvent('compositionend', { bubbles: true }));
      assert.equal(win.lifecycleState().numericComposing, 0);

      numberInput.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
      numberInput.dispatchEvent(new win.FocusEvent('focusout', { bubbles: true }));
      assert.equal(
        win.lifecycleState().numericComposing,
        0,
        'focusout clears a missed numeric compositionend',
      );
      numberInput.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
      win.dispatchEvent(new win.Event('blur'));
      assert.equal(
        win.lifecycleState().numericComposing,
        0,
        'window blur clears every numeric composition latch',
      );

      const textInput = document.createElement('input');
      textInput.type = 'text';
      // A real text input lives inside the app, where the global text latch applies.
      document.querySelector('#app').append(textInput);
      textInput.focus();
      textInput.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
      assert.equal(win.lifecycleState().composing, true);
      assert.equal(win.interactionLifecycle.isTextComposing(), true);
      assert.equal(win.interactionLifecycle.anyComposing(), true);
      numberInput.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
      assert.equal(win.lifecycleState().composing, true, 'numeric does not clear text latch');
      assert.equal(win.interactionLifecycle.isNumericComposing(numberInput), true);
      textInput.dispatchEvent(new win.FocusEvent('focusout', { bubbles: true }));
      assert.equal(win.lifecycleState().composing, false, 'focusout clears the global text latch');
      assert.equal(win.lifecycleState().numericComposing, 1);
      win.dispatchEvent(new win.Event('blur'));
      assert.equal(win.lifecycleState().composing, false);
      assert.equal(win.lifecycleState().numericComposing, 0);
      assert.equal(win.interactionLifecycle.anyComposing(), false);

      // Name edit is a registered text owner and releases on window blur.
      const fixture = makeDoc();
      const textNode = node('Text'),
        outputNode = node('Output');
      textNode.text = 'Ag';
      fixture.layers[0].nodes = [textNode, outputNode];
      fixture.layers[0].output = outputNode.id;
      connect(fixture.layers[0], textNode.id, outputNode.id, 'path');
      win.nect.load(serialize(fixture));
      for (let i = 0; i < 100 && win.nect.evaluate().error; i++) await tick();
      const layerId = win.nect.document.layers[0].id;
      const textId = win.nect.document.layers[0].nodes[0].id;
      win.lifecycleBeginNameEdit(layerId, textId);
      const rename = document.querySelector(`[data-rename-name="${textId}"]`);
      assert.ok(rename);
      rename.focus();
      rename.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
      assert.equal(win.lifecycleState().nameEdit.composing, true);
      assert.equal(win.lifecycleState().composing, true);
      assert.equal(win.interactionLifecycle.isTextComposing(), true);
      win.dispatchEvent(new win.Event('blur'));
      assert.equal(win.lifecycleState().nameEdit?.composing, false);
      assert.equal(win.lifecycleState().composing, false);
      assert.equal(win.interactionLifecycle.isTextComposing(), false);
      numberInput.remove();
      textInput.remove();
    },
  );

  await t.test(
    'pointerId mismatch, capture loss, blur and visibility release drag state',
    async () => {
      let shape = await loadArt();
      pointer(shape, 'pointerdown', 120, 120, 1);
      pointer(document, 'pointermove', 150, 140, 1);
      assert.equal(win.lifecycleState().drag?.started, true);
      pointer(document, 'pointerup', 150, 140, 2, { isPrimary: true });
      await tick();
      assert.equal(win.lifecycleState().drag, null, 'mismatched pointerup cancels a started drag');

      shape = document.querySelector('.artboard .shape');
      pointer(shape, 'pointerdown', 120, 120, 3);
      pointer(document, 'pointermove', 150, 140, 3);
      pointer(document, 'pointercancel', 150, 140, 4, { isPrimary: true });
      await tick();
      assert.equal(
        win.lifecycleState().drag,
        null,
        'mismatched pointercancel cancels a started drag',
      );

      shape = document.querySelector('.artboard .shape');
      pointer(shape, 'pointerdown', 120, 120, 5);
      pointer(document, 'pointermove', 150, 140, 5);
      assert.ok(win.lifecycleState().drag);
      const otherCapture = new win.Event('lostpointercapture', { bubbles: true });
      Object.defineProperty(otherCapture, 'pointerId', { value: 77 });
      win.document.querySelector('#app').dispatchEvent(otherCapture);
      assert.ok(win.lifecycleState().drag, 'another pointer capture loss leaves the drag intact');
      const lostCapture = new win.Event('lostpointercapture', { bubbles: true });
      Object.defineProperty(lostCapture, 'pointerId', { value: 5 });
      win.document.querySelector('#app').dispatchEvent(lostCapture);
      assert.equal(win.lifecycleState().drag, null, 'capture loss cancels the owning drag');

      shape = document.querySelector('.artboard .shape');
      pointer(shape, 'pointerdown', 120, 120, 6);
      assert.equal(win.lifecycleState().pointerActive, true);
      win.dispatchEvent(new win.Event('blur'));
      assert.equal(win.lifecycleState().drag, null, 'window blur cancels the active drag');
      assert.equal(win.lifecycleState().pointerActive, false);
      assert.equal(win.lifecycleState().space, false);

      shape = document.querySelector('.artboard .shape');
      pointer(shape, 'pointerdown', 120, 120, 7);
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new win.Event('visibilitychange'));
      assert.equal(win.lifecycleState().drag, null, 'hidden visibility cancels active drags');
      assert.equal(win.lifecycleState().pointerActive, false);
      Object.defineProperty(document, 'hidden', { value: false, configurable: true });

      const button = document.createElement('button');
      button.textContent = 'down up';
      document.body.append(button);
      pointer(button, 'pointerdown', 10, 10, 8);
      assert.equal(win.lifecycleState().pointerActive, true);
      pointer(document, 'pointerup', 10, 10, 8);
      assert.equal(win.lifecycleState().pointerActive, false);
      button.remove();
    },
  );

  await t.test('capture failure cancels a drag through the lifecycle safely', async () => {
    await loadArt();
    const originalCapture = win.HTMLElement.prototype.setPointerCapture;
    win.HTMLElement.prototype.setPointerCapture = () => {
      throw Error('capture unavailable');
    };
    const shape = document.querySelector('.artboard .shape');
    pointer(shape, 'pointerdown', 120, 120, 1);
    assert.equal(win.lifecycleState().drag, null);
    assert.equal(win.lifecycleState().pointerActive, false);
    win.HTMLElement.prototype.setPointerCapture = originalCapture;
    if (originalCapture === undefined) delete win.HTMLElement.prototype.setPointerCapture;
  });

  await t.test('search panel local composition resets after missing compositionend', async () => {
    await loadArt();
    win.lifecycleOpenPicker();
    const dialog = document.querySelector('dialog.search-panel');
    assert.ok(dialog?.open, 'node picker opens');
    const input = dialog.querySelector('input');
    input.focus();
    dialog.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
    input.dispatchEvent(new win.FocusEvent('focusout', { bubbles: true }));
    input.dispatchEvent(
      new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    assert.equal(document.querySelector('dialog.search-panel'), null, 'focusout releases latch');
  });

  await t.test('focus identity survives ordinal aria-label shifts and refuses retargeting', () => {
    const root = win.document.body;
    const markup = (rows) =>
      `<section class="guides-panel">${rows
        .map(
          ([id, index]) =>
            `<div class="guide-row"><input type="number" data-guide-position="${id}" aria-label="Guide ${index} position" value="${index * 10}"></div>`,
        )
        .join('')}</section>`;
    root.innerHTML = markup([
      ['g-a', 1],
      ['g-b', 2],
    ]);
    let input = root.querySelector('[data-guide-position="g-b"]');
    input.focus();
    input.value = '77';
    const state = captureFocus(root);
    assert.ok(state);
    root.innerHTML = markup([
      ['g-new', 1],
      ['g-a', 2],
      ['g-b', 3],
    ]);
    restoreFocus(root, state);
    input = root.querySelector('[data-guide-position="g-b"]');
    assert.equal(win.document.activeElement, input, 'stable data-guide-position restores the row');
    assert.equal(input.value, '77', 'draft survives the sibling insertion');

    // Removing the focused guide must not retarget the remaining guide that shifted into its label.
    root.innerHTML = markup([['g-b', 2]]);
    input = root.querySelector('[data-guide-position="g-b"]');
    input.focus();
    input.value = '55';
    const removed = captureFocus(root);
    root.innerHTML = markup([['g-a', 1]]);
    root.querySelector('[data-guide-position="g-a"]').blur();
    restoreFocus(root, removed);
    assert.notEqual(
      win.document.activeElement,
      root.querySelector('[data-guide-position="g-a"]'),
      'different stable id is not restored by a shifted ordinal label',
    );

    // Stable data-point / data-remap rows follow the same rule.
    root.innerHTML =
      '<div class="field handle-polar"><input type="number" data-handle-polar="angle" data-node="n" data-point="pt-2" data-handle="handleA" aria-label="Point 2 Handle A angle" value="30"></div>';
    input = root.querySelector('input');
    input.focus();
    input.value = '45';
    const pointState = captureFocus(root);
    root.innerHTML =
      '<div class="field handle-polar"><input type="number" data-handle-polar="angle" data-node="n" data-point="pt-1" data-handle="handleA" aria-label="Point 1 Handle A angle" value="0"><input type="number" data-handle-polar="angle" data-node="n" data-point="pt-2" data-handle="handleA" aria-label="Point 3 Handle A angle" value="0"></div>';
    restoreFocus(root, pointState);
    assert.equal(
      win.document.activeElement?.dataset.point,
      'pt-2',
      'stable point id restores after point index shift',
    );
    assert.equal(win.document.activeElement.value, '45');

    root.innerHTML =
      '<div class="field"><input type="number" data-remap="pt-2" data-component="position" data-axis="0" data-node="n" aria-label="Remap 2 position X" value="5"></div>';
    input = root.querySelector('input');
    input.focus();
    input.value = '9';
    const remapState = captureFocus(root);
    root.innerHTML =
      '<div class="field"><input type="number" data-remap="pt-1" data-component="position" data-axis="0" data-node="n" aria-label="Remap 1 position X" value="0"><input type="number" data-remap="pt-2" data-component="position" data-axis="0" data-node="n" aria-label="Remap 3 position X" value="0"></div>';
    restoreFocus(root, remapState);
    assert.equal(win.document.activeElement?.dataset.remap, 'pt-2');
    assert.equal(win.document.activeElement.value, '9');
  });

  await t.test('static import graph has no new cycles', () => {
    const report = checkImportCycles(fileURLToPath(new URL('../src', import.meta.url)));
    assert.ok(report.moduleCount > 300);
    assert.deepEqual(report.newCycles, []);
    assert.ok(
      report.cycles.every(
        (cycle) =>
          !cycle.includes('interaction-lifecycle.js') && !cycle.some((file) => file === 'main.js'),
      ),
      'new refactor modules and main.js are cycle-free',
    );
  });
});
