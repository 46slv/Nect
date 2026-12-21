import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { Window } from 'happy-dom';
// Load geometry before a synthetic browser global exists: geometry remains headless.
import '../src/core.js';
import { openDOMPanel } from './helpers/dom-workspace-controls.js';

test('Curve numeric inputs reject blank drafts, commit with Enter and release failed scrubs', async () => {
  const win = new Window({ url: 'http://localhost:5173' });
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
  source +=
    '\nwindow.curveRenderForTest = () => render(); window.curveDragForTest = () => drag ? { type: drag.type, started: !!drag.started, pointerId: drag.pointerId } : null; window.curveComposingForTest = () => ({ composing, numeric: numericComposingInputs.size });';
  await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  await new Promise((r) => setTimeout(r, 100));
  const tick = () => new Promise((r) => setTimeout(r, 15));
  const { document: makeDoc, node } = await import('../src/core.js');
  openDOMPanel(document, 'inspector');
  const message = () => document.querySelector('.status .message')?.textContent;
  const undoButton = () => document.querySelector('[data-action="undo"]');
  const keydown = (el, key) => {
    const event = new win.KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
    });
    el.dispatchEvent(event);
    return event;
  };
  const pointer = (el, type, x, pointerId = 1) =>
    el.dispatchEvent(
      new win.PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        button: 0,
        pointerId,
        clientX: x,
        clientY: 20,
      }),
    );
  const handleField = (id, ptId, key, axis = 0) =>
    document.querySelector(
      `.inspector-body .field[data-node="${id}"][data-key="${ptId}.${key}"] input[data-value][data-axis="${axis}"]`,
    );
  const loadCurve = async (handleA = [219, 0]) => {
    const doc = makeDoc(),
      curve = node('Curve');
    doc.layers[0].nodes.unshift(curve);
    const pt = curve.points[0];
    pt.position.value = [200, 180];
    pt.handleA.value = [...handleA];
    pt.handleB.value = [0, 0];
    win.nect.load(JSON.stringify(doc));
    await tick();
    if (!handleField(curve.id, pt.id, 'handleA')) {
      document.querySelector(`.inspector-body [data-point-panel-mode="${curve.id}"]`).click();
      await tick();
    }
    return { curve, pt };
  };
  const value = (id) =>
    win.nect.document.layers[0].nodes.find((n) => n.id === id).points[0].handleA.value;

  // 1. A blank draft must never commit Number("") === 0 and must restore the authored value.
  let { curve, pt } = await loadCurve([219, 0]);
  let input = handleField(curve.id, pt.id, 'handleA', 0);
  assert.equal(input?.value, '219');
  assert.equal(input?.defaultValue, '219');
  input.value = '';
  input.dispatchEvent(new win.Event('change', { bubbles: true }));
  await tick();
  assert.deepEqual(value(curve.id), [219, 0]);
  input = handleField(curve.id, pt.id, 'handleA', 0);
  assert.equal(input.value, '219', 'blank draft restores the visible model value');
  assert.equal(input.defaultValue, '219', 'defaultValue is never polluted with an empty draft');
  assert.equal(message(), 'Expected a finite number');
  assert.equal(undoButton().disabled, true);

  // Every other numeric node type uses the same blank rejection.
  const scalarDoc = makeDoc(),
    scalar = node('Value');
  scalarDoc.layers[0].nodes.unshift(scalar);
  win.nect.load(JSON.stringify(scalarDoc));
  await tick();
  const scalarInput = document.querySelector(
    `.inspector-body .field[data-node="${scalar.id}"][data-key="value"] input[data-value]`,
  );
  scalarInput.value = '';
  scalarInput.dispatchEvent(new win.Event('change', { bubbles: true }));
  await tick();
  assert.equal(
    win.nect.document.layers[0].nodes.find((n) => n.id === scalar.id).params.value.value,
    100,
  );
  assert.equal(
    document.querySelector(
      `.inspector-body .field[data-node="${scalar.id}"][data-key="value"] input[data-value]`,
    ).value,
    '100',
  );

  // 2. A blank draft followed by a scrub rejects once, keeps the model and stays editable.
  ({ curve, pt } = await loadCurve([219, 0]));
  input = handleField(curve.id, pt.id, 'handleA', 0);
  input.value = '';
  pointer(input, 'pointerdown', 100);
  pointer(document, 'pointermove', 124);
  pointer(document, 'pointerup', 124);
  await tick();
  assert.deepEqual(value(curve.id), [219, 0], 'blank scrub never commits 0');
  assert.equal(win.curveDragForTest(), null);
  assert.equal(message(), 'Expected a finite number');
  input = handleField(curve.id, pt.id, 'handleA', 0);
  assert.equal(input.value, '219');
  assert.equal(keydown(input, '5').defaultPrevented, false);
  input.value = '240';
  input.dispatchEvent(new win.Event('change', { bubbles: true }));
  await tick();
  assert.deepEqual(value(curve.id), [240, 0], 'the curve stays editable after the rejected scrub');
  undoButton().click();
  await tick();
  assert.deepEqual(value(curve.id), [219, 0]);
  assert.equal(undoButton().disabled, true);

  // 3. Enter commits a plain numeric draft immediately.
  ({ curve, pt } = await loadCurve([219, 0]));
  input = handleField(curve.id, pt.id, 'handleA', 0);
  input.focus();
  input.value = '123';
  const enter = keydown(input, 'Enter');
  assert.equal(enter.defaultPrevented, true);
  assert.deepEqual(value(curve.id), [123, 0], 'Enter commits without waiting for blur');
  await tick();
  input = handleField(curve.id, pt.id, 'handleA', 0);
  assert.equal(input.value, '123');
  assert.equal(input.defaultValue, '123');
  assert.equal(document.activeElement === input, true, 'focus stays on the committed field');

  // 4a. A mismatched pointer release cancels the started preview instead of leaving it stuck.
  ({ curve, pt } = await loadCurve([219, 0]));
  input = handleField(curve.id, pt.id, 'handleA', 0);
  pointer(input, 'pointerdown', 100, 1);
  pointer(document, 'pointermove', 124, 1);
  assert.equal(win.curveDragForTest()?.started, true);
  assert.equal(input.value, '239');
  pointer(document, 'pointerup', 124, 2);
  await tick();
  assert.equal(win.curveDragForTest(), null, 'mismatched pointerup clears the numeric drag');
  assert.deepEqual(value(curve.id), [219, 0]);
  input = handleField(curve.id, pt.id, 'handleA', 0);
  assert.equal(input.value, '219');
  assert.equal(keydown(input, '9').defaultPrevented, false, 'number keys are no longer blocked');

  // 4b. A setPointerCapture failure cancels the started legacy scrub instead of leaving started=true.
  ({ curve, pt } = await loadCurve([219, 0]));
  input = handleField(curve.id, pt.id, 'handleA', 0);
  input.setPointerCapture = () => {
    throw new Error('capture unavailable');
  };
  pointer(input, 'pointerdown', 100, 1);
  pointer(document, 'pointermove', 124, 1);
  await tick();
  assert.equal(win.curveDragForTest(), null);
  assert.deepEqual(value(curve.id), [219, 0]);
  input = handleField(curve.id, pt.id, 'handleA', 0);
  assert.equal(input.value, '219');
  assert.equal(keydown(input, '7').defaultPrevented, false);

  // 4c. The behavior (handlePolar) path also cleans up when pointer capture throws.
  ({ curve, pt } = await loadCurve([219, 0]));
  const polar = document.querySelector(
    `.inspector-body [data-node="${curve.id}"][data-point="${pt.id}"][data-handle="handleA"][data-handle-polar="length"]`,
  );
  assert.ok(polar);
  polar.setPointerCapture = () => {
    throw new Error('capture unavailable');
  };
  pointer(polar, 'pointerdown', 100, 1);
  pointer(document, 'pointermove', 124, 1);
  await tick();
  assert.equal(win.curveDragForTest(), null);
  assert.deepEqual(value(curve.id), [219, 0]);
  assert.equal(keydown(handleField(curve.id, pt.id, 'handleA', 0), '8').defaultPrevented, false);

  // 5. Composition on number inputs never freezes render(); abnormal IME blur resets the latch.
  ({ curve, pt } = await loadCurve([219, 0]));
  input = handleField(curve.id, pt.id, 'handleA', 0);
  input.focus();
  input.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
  assert.deepEqual(win.curveComposingForTest(), { composing: false, numeric: 1 });
  win.nect.dispatch({
    ...win.nect.commandState,
    type: 'set-document-settings',
    payload: { key: 'width', value: 1234 },
  });
  assert.equal(document.querySelector('[data-dimension="width"]').value, '1234');
  assert.equal(win.nect.document.width, 1234);
  input.dispatchEvent(new win.CompositionEvent('compositionend', { bubbles: true }));
  assert.deepEqual(win.curveComposingForTest(), { composing: false, numeric: 0 });

  const textInput = document.createElement('input');
  textInput.type = 'text';
  textInput.setAttribute('aria-label', 'Synthetic IME input');
  document.querySelector('.inspector-body').append(textInput);
  textInput.focus();
  textInput.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
  assert.equal(win.curveComposingForTest().composing, true);
  win.dispatchEvent(new win.Event('blur'));
  assert.equal(
    win.curveComposingForTest().composing,
    true,
    'a focused text composition is not dropped by window blur',
  );
  textInput.blur();
  textInput.dispatchEvent(new win.FocusEvent('focusout', { bubbles: true }));
  assert.equal(win.curveComposingForTest().composing, false);
  win.nect.dispatch({
    ...win.nect.commandState,
    type: 'set-document-settings',
    payload: { key: 'width', value: 1400 },
  });
  assert.equal(document.querySelector('[data-dimension="width"]').value, '1400');
  const stage = document.querySelector('.canvas-stage');
  stage.focus();
  stage.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
  assert.equal(win.curveComposingForTest().composing, true);
  win.dispatchEvent(new win.Event('blur'));
  assert.equal(
    win.curveComposingForTest().composing,
    false,
    'window blur resets composition when the active element is not a text target',
  );
  win.nect.dispatch({
    ...win.nect.commandState,
    type: 'set-document-settings',
    payload: { key: 'width', value: 1500 },
  });
  assert.equal(document.querySelector('[data-dimension="width"]').value, '1500');
  textInput.remove();

  // 6. Expression conversion (- and .) survives a structural render and commits on Enter.
  ({ curve, pt } = await loadCurve([219, 0]));
  input = handleField(curve.id, pt.id, 'handleA', 0);
  input.focus();
  input.value = '';
  assert.equal(keydown(input, '-').defaultPrevented, true);
  assert.equal(input.type, 'text');
  assert.equal(input.dataset.numericExpression, 'true');
  assert.equal(input.value, '-');
  win.curveRenderForTest();
  input = handleField(curve.id, pt.id, 'handleA', 0);
  assert.equal(document.activeElement === input, true, 'focus survives the expression-mode render');
  assert.equal(input.type, 'text');
  assert.equal(input.dataset.numericExpression, 'true');
  assert.equal(input.value, '-');
  input.value += '5';
  input.dispatchEvent(new win.InputEvent('input', { bubbles: true, inputType: 'insertText' }));
  keydown(input, 'Enter');
  await tick();
  assert.deepEqual(value(curve.id), [-5, 0]);
  input = handleField(curve.id, pt.id, 'handleA', 0);
  assert.equal(input.value, '-5');
  assert.equal(input.defaultValue, '-5');
  assert.equal(document.activeElement === input, true, 'focus stays on the committed field');
  assert.equal(input.type, 'number');

  input.value = '';
  assert.equal(keydown(input, '.').defaultPrevented, true);
  assert.equal(input.type, 'text');
  assert.equal(input.value, '.');
  win.curveRenderForTest();
  input = handleField(curve.id, pt.id, 'handleA', 0);
  assert.equal(document.activeElement === input, true, 'focus stays on the committed field');
  assert.equal(input.type, 'text');
  assert.equal(input.value, '.');
  input.value = '.5';
  input.dispatchEvent(new win.InputEvent('input', { bubbles: true, inputType: 'insertText' }));
  keydown(input, 'Enter');
  await tick();
  assert.deepEqual(value(curve.id), [0.5, 0]);
  input = handleField(curve.id, pt.id, 'handleA', 0);
  assert.equal(input.value, '0.5');
  assert.equal(input.defaultValue, '0.5');
  assert.equal(document.activeElement === input, true, 'focus stays on the committed field');
  assert.equal(input.type, 'number');

  win.happyDOM.abort();
});
