import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { Window } from 'happy-dom';
import { blankDocument, connect, document as makeDoc, node, serialize } from '../src/core.js';
import { openDOMPanel, revealDOMBoundary } from './helpers/dom-workspace-controls.js';
import { appendArtwork } from '../src/artwork-creation.js';

test('numeric, composing and pointer latches release safely without stale drags or frozen render', async (t) => {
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
  const renderSignature =
    'function render(resetView = false, artworkResolution = null, graphScrollOverride = null) {';
  assert.ok(source.includes(renderSignature));
  source = source.replace(
    renderSignature,
    `window.__step2RenderCount = 0;\n${renderSignature}\n  window.__step2RenderCount++;`,
  );
  source += `
window.step2State = () => ({
  drag: drag ? { type: drag.type, started: !!drag.started, pointerId: drag.pointerId } : null,
  wiring: !!wiring,
  pointerActive,
  needsRender,
  composing,
  nameEdit: nameEdit
    ? {
        composing: !!nameEdit.composing,
        value: nameEdit.value,
        original: nameEdit.original,
        pendingCommit: !!nameEdit.pendingCommit,
      }
    : null,
  textDrafts: [...textDrafts].map(([id, draft]) => ({
    id,
    composition: !!draft.composition,
    pendingCommit: !!draft.pendingCommit,
    saved: draft.saved,
    stateText: draft.state?.text,
  })),
  navigationBusy: navigationBusy(),
});
window.step2SetDocumentWidth = (value) => {
  session.dispatch({
    ...session.state,
    type: 'set-document-settings',
    payload: { key: 'width', value },
  });
  scheduleRender();
};
window.step2BeginNameEdit = (layerId, nodeId) => beginNameEdit(layerId, nodeId);
window.step2RenameCompositionDialog = () => renameCompositionDialog();
window.step2RenderCount = () => window.__step2RenderCount;
`;
  await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  t.after(() => win.happyDOM.abort());
  const tick = () => new Promise((resolve) => setTimeout(resolve, 15));
  for (let i = 0; i < 300 && (!win.nect || win.nect.evaluate().error); i++) await tick();
  assert.ok(win.nect);
  assert.equal(win.nect.evaluate().error, null);
  const pointer = (el, type, x = 100, y = 100, pointerId = 1, extra = {}) =>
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
  const makeTextFixture = () => {
    const doc = makeDoc(),
      text = node('Text'),
      out = node('Output');
    text.text = 'AgW';
    text.params.position.value = [100, 180];
    text.params.size.value = 40;
    doc.layers[0].nodes = [text, out];
    doc.layers[0].output = out.id;
    connect(doc.layers[0], text.id, out.id, 'path');
    return { doc, text, layerId: doc.layers[0].id };
  };
  const loadText = async () => {
    const fixture = makeTextFixture();
    win.nect.load(serialize(fixture.doc));
    for (let i = 0; i < 100 && win.nect.evaluate().error; i++) await tick();
    assert.equal(win.nect.evaluate().error, null);
    revealDOMBoundary(document, 'graph');
    const head = document.querySelector(
      `.graph .node[data-id="${fixture.text.id}"] .node-head .type-tag`,
    );
    assert.ok(head, 'text node card is rendered');
    pointer(head, 'pointerdown');
    pointer(document, 'pointerup');
    openDOMPanel(document, 'inspector');
    return fixture;
  };
  const textValue = (id) =>
    win.nect.document.layers[0].nodes.find((entry) => entry.id === id)?.text;
  const loadArt = async () => {
    const doc = blankDocument();
    appendArtwork(doc, 'Rectangle', { at: [170, 170], name: 'Hotfix shape' });
    win.nect.load(serialize(doc));
    for (let i = 0; i < 100 && win.nect.evaluate().error; i++) await tick();
    revealDOMBoundary(document, 'canvas');
  };

  // P1-01: focusout and window blur clear a stale rename composition latch.
  let fixture = await loadText();
  win.step2BeginNameEdit(fixture.layerId, fixture.text.id);
  let renameInput = document.querySelector(`[data-rename-name="${fixture.text.id}"]`);
  assert.ok(renameInput);
  renameInput.focus();
  renameInput.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
  assert.equal(win.step2State().nameEdit.composing, true);
  assert.equal(win.step2State().composing, true);
  renameInput.value = 'Focused rename';
  renameInput.dispatchEvent(new win.Event('input', { bubbles: true }));
  renameInput.dispatchEvent(new win.FocusEvent('focusout', { bubbles: true }));
  await tick();
  assert.equal(win.step2State().nameEdit, null, 'focusout completes rename and releases the latch');
  assert.equal(win.step2State().composing, false);
  assert.equal(
    win.nect.document.layers[0].nodes.find((entry) => entry.id === fixture.text.id).name,
    'Focused rename',
  );
  win.nect.dispatch({
    ...win.nect.commandState,
    type: 'set-document-settings',
    payload: { key: 'width', value: 1234 },
  });
  assert.equal(document.querySelector('[data-dimension="width"]').value, '1234');

  fixture = await loadText();
  win.step2BeginNameEdit(fixture.layerId, fixture.text.id);
  renameInput = document.querySelector(`[data-rename-name="${fixture.text.id}"]`);
  renameInput.focus();
  renameInput.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
  renameInput.value = 'Blurred rename';
  renameInput.dispatchEvent(new win.Event('input', { bubbles: true }));
  win.dispatchEvent(new win.Event('blur'));
  await tick();
  const blurredRename = win.step2State();
  assert.equal(blurredRename.nameEdit?.composing, false, 'window blur releases rename latch');
  assert.equal(blurredRename.composing, false);
  win.nect.dispatch({
    ...win.nect.commandState,
    type: 'set-document-settings',
    payload: { key: 'width', value: 1334 },
  });
  assert.equal(
    document.querySelector('[data-dimension="width"]').value,
    '1334',
    'render is not frozen after window blur',
  );
  const freshRenameInput = document.querySelector(`[data-rename-name="${fixture.text.id}"]`);
  assert.ok(freshRenameInput, 'rename input survives the unfrozen render');
  freshRenameInput.dispatchEvent(
    new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
  );
  await tick();

  // P1-02: composition rename dialog releases on focusout and window blur.
  fixture = await loadText();
  win.step2RenameCompositionDialog();
  let dialog = document.querySelector('.composition-rename-dialog');
  assert.ok(dialog?.open, 'composition rename dialog opens');
  let compositionName = dialog.querySelector('[data-composition-name]');
  compositionName.focus();
  compositionName.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
  compositionName.dispatchEvent(new win.FocusEvent('focusout', { bubbles: true }));
  dialog.dispatchEvent(new win.Event('cancel', { cancelable: true }));
  assert.equal(
    document.querySelector('.composition-rename-dialog'),
    null,
    'focusout unlocks dialog',
  );

  win.step2RenameCompositionDialog();
  dialog = document.querySelector('.composition-rename-dialog');
  compositionName = dialog.querySelector('[data-composition-name]');
  compositionName.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
  win.dispatchEvent(new win.Event('blur'));
  dialog.dispatchEvent(new win.Event('cancel', { cancelable: true }));
  assert.equal(
    document.querySelector('.composition-rename-dialog'),
    null,
    'window blur unlocks dialog',
  );

  // P1-03: pointerActive is released unconditionally on blur and visibility hidden.
  fixture = await loadText();
  const pointerTarget = document.createElement('button');
  pointerTarget.textContent = 'pointer target';
  document.body.append(pointerTarget);
  const originalWidth = win.nect.document.width;
  pointer(pointerTarget, 'pointerdown', 10, 10);
  assert.equal(win.step2State().pointerActive, true);
  win.step2SetDocumentWidth(originalWidth + 10);
  await tick();
  assert.equal(
    document.querySelector('[data-dimension="width"]').value,
    String(originalWidth),
    'active pointer defers scheduled render',
  );
  const beforeBlurRender = win.step2RenderCount();
  win.dispatchEvent(new win.Event('blur'));
  await tick();
  assert.equal(win.step2State().pointerActive, false);
  assert.equal(
    document.querySelector('[data-dimension="width"]').value,
    String(originalWidth + 10),
  );
  assert.ok(win.step2RenderCount() > beforeBlurRender);

  pointer(pointerTarget, 'pointerdown', 10, 10);
  win.step2SetDocumentWidth(originalWidth + 20);
  await tick();
  assert.equal(
    document.querySelector('[data-dimension="width"]').value,
    String(originalWidth + 10),
  );
  Object.defineProperty(document, 'hidden', { value: true, configurable: true });
  document.dispatchEvent(new win.Event('visibilitychange'));
  await tick();
  assert.equal(win.step2State().pointerActive, false);
  assert.equal(
    document.querySelector('[data-dimension="width"]').value,
    String(originalWidth + 20),
  );
  Object.defineProperty(document, 'hidden', { value: false, configurable: true });
  pointer(document, 'pointerup', 10, 10);
  pointerTarget.remove();

  // P1-06: textDrafts composition clears on focusout and commits pending work on blur.
  fixture = await loadText();
  let textarea = document.querySelector(`.inspector-body textarea[data-text="${fixture.text.id}"]`);
  assert.ok(textarea);
  textarea.focus();
  textarea.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
  textarea.value = 'AgWX';
  textarea.dispatchEvent(
    new win.InputEvent('input', { bubbles: true, inputType: 'insertCompositionText' }),
  );
  assert.equal(win.step2State().textDrafts[0]?.composition, true);
  assert.equal(win.step2State().navigationBusy, true);
  textarea.dispatchEvent(new win.FocusEvent('focusout', { bubbles: true }));
  await tick();
  let draftState = win.step2State();
  assert.equal(draftState.textDrafts[0]?.composition, false);
  assert.equal(draftState.composing, false);
  assert.equal(draftState.navigationBusy, false);
  textarea.dispatchEvent(new win.Event('change', { bubbles: true }));
  await tick();
  assert.equal(textValue(fixture.text.id), 'AgWX');

  textarea = document.querySelector(`.inspector-body textarea[data-text="${fixture.text.id}"]`);
  textarea.focus();
  textarea.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
  textarea.value = 'AgWXY';
  textarea.dispatchEvent(
    new win.InputEvent('input', { bubbles: true, inputType: 'insertCompositionText' }),
  );
  textarea.dispatchEvent(new win.Event('change', { bubbles: true }));
  assert.equal(win.step2State().textDrafts[0]?.pendingCommit, true);
  assert.equal(textValue(fixture.text.id), 'AgWX');
  win.dispatchEvent(new win.Event('blur'));
  await tick();
  draftState = win.step2State();
  assert.equal(
    draftState.textDrafts.some((draft) => draft.composition),
    false,
  );
  assert.equal(draftState.navigationBusy, false, JSON.stringify(draftState));
  assert.equal(draftState.composing, false);
  assert.equal(
    textValue(fixture.text.id),
    'AgWXY',
    'pending text change commits once the blur releases a stale composition',
  );

  // P1-04: capture failure and a mismatched primary release never leave a drag behind.
  await loadArt();
  const originalCapture = win.HTMLElement.prototype.setPointerCapture;
  win.HTMLElement.prototype.setPointerCapture = () => {
    throw Error('capture unavailable');
  };
  const shape = document.querySelector('.artboard .shape');
  assert.ok(shape);
  pointer(shape, 'pointerdown', 120, 120);
  assert.equal(win.step2State().drag, null, 'artwork drag cancels when capture throws');
  revealDOMBoundary(document, 'graph');
  const nodeHead = document.querySelector('.graph .node .node-head');
  assert.ok(nodeHead);
  pointer(nodeHead, 'pointerdown', 120, 120);
  assert.equal(win.step2State().drag, null, 'graph drag cancels when capture throws');
  win.HTMLElement.prototype.setPointerCapture = originalCapture;
  if (originalCapture === undefined) delete win.HTMLElement.prototype.setPointerCapture;

  const beforeMismatch = JSON.stringify(win.nect.document);
  const draggable = document.querySelector('.artboard .shape');
  assert.ok(draggable);
  pointer(draggable, 'pointerdown', 120, 120, 1);
  const afterDown = win.step2State();
  pointer(document, 'pointermove', 150, 140, 1);
  assert.equal(
    win.step2State().drag?.started,
    true,
    JSON.stringify({ afterDown, afterMove: win.step2State() }),
  );
  pointer(document, 'pointerup', 150, 140, 2, { isPrimary: true });
  await tick();
  assert.equal(win.step2State().drag, null, 'mismatched primary release cancels the started drag');
  assert.equal(JSON.stringify(win.nect.document), beforeMismatch);
});
