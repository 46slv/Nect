import { openDOMPanel, revealDOMBoundary } from './helpers/dom-workspace-controls.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { Window } from 'happy-dom';
import {
  document as makeDoc,
  node,
  connect,
  setCharacterOffsets,
  setCharacterTransforms,
  setCharacterStyles,
} from '../src/core.js';
import { createNumericControlBehavior } from '../src/numeric-control-behavior.js';
import { migrateLegacyDocumentToCompositionProject } from '../src/composition-project-model.js';

test('actual character palette and typography inputs scrub atomically, preserve mixed differences and cancel safely', async (ctx) => {
  const win = new Window({ url: 'http://localhost:5173' });
  ctx.after(() => win.happyDOM.abort());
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
  win.SVGElement.prototype.getScreenCTM = () => ({ a: 1, b: 0, inverse: () => ({}) });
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
    '\nwindow.textNumericHistory = () => ({...session.state,past:history.past.length,future:history.future.length,gesture:session.hasGesture});';
  source += '\nwindow.textBindingForTest = input => textSelectionNumericBinding(input);';
  source += '\nwindow.leadingBindingForTest = input => manualLeadingNumericBinding(input);';
  source += '\nwindow.wrapBindingForTest = input => textWrapNumericBinding(input);';
  source += '\nwindow.leadingCommittedForTest = () => JSON.stringify(history.doc);';
  source += '\nwindow.leadingRenderForTest = () => render();';
  source += '\nwindow.leadingPaintForTest = () => updateCanvas(true);';
  source += '\nwindow.leadingSelectedForTest = () => selected;';
  source += '\nwindow.textSwitchForTest = switchActiveComposition;';
  await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  const tick = () => new Promise((r) => setTimeout(r, 15));
  for (let i = 0; i < 300 && (!win.nect || win.nect.evaluate().error); i++) await tick();
  assert.equal(win.nect.evaluate().error, null);
  const fixture = makeDoc(),
    t = node('Text'),
    tr = node('Transform'),
    out = node('Output');
  t.text = 'ABC';
  t.params.size.value = 40;
  t.params.position.value = [100, 200];
  t.params.position.locked = true;
  tr.params.rotation.value = 90;
  tr.params.scale.value = -2;
  fixture.layers[0].nodes = [t, tr, out];
  fixture.layers[0].output = out.id;
  connect(fixture.layers[0], t.id, tr.id, 'path');
  connect(fixture.layers[0], tr.id, out.id, 'path');
  const read = () => win.nect.document.layers[0].nodes[0];
  const saved = () => JSON.stringify(win.nect.document);
  const undo = () => document.querySelector('[data-action="undo"]').click();
  const redo = () => document.querySelector('[data-action="redo"]').click();
  const empty = () => assert.equal(document.querySelector('[data-action="undo"]').disabled, true);
  const select = (ids = ['c1']) => {
    const field = document.querySelector('[data-character-selection]');
    for (const option of field.options) option.selected = ids.includes(option.value);
    field.dispatchEvent(new win.Event('change', { bubbles: true }));
  };
  const mode = (ids = ['c1']) => {
    openDOMPanel(document, 'inspector');
    document.querySelector('[data-character-mode]').click();
    select(ids);
  };
  const load = async (setup = () => {}, ids = ['c1']) => {
    const doc = structuredClone(fixture);
    setup(doc.layers[0].nodes[0], doc);
    win.nect.load(JSON.stringify(doc));
    for (let i = 0; i < 300 && win.nect.evaluate().error; i++) await tick();
    if (!doc.layers[0].locked && ids) mode(ids);
    // Yield a real event-loop turn after render, even when evaluation is already ready.
    await tick();
  };
  const field = (attribute, panel = '.character-floating') =>
    document.querySelector(`${panel} [data-${attribute}]`);
  const pointer = (el, type, x = 100, extra = {}) =>
    el.dispatchEvent(
      new win.PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        button: 0,
        pointerId: 7,
        clientX: x,
        clientY: 20,
        ...extra,
      }),
    );
  const start = (el) => {
    el.focus();
    pointer(el, 'pointerdown');
  };
  const scrub = (el, dx = 14, extra = {}) => {
    start(el);
    pointer(document, 'pointermove', 100 + dx, extra);
    pointer(document, 'pointerup', 100 + dx, extra);
  };
  const keyboard = (el, key) =>
    el.dispatchEvent(new win.KeyboardEvent('keydown', { bubbles: true, cancelable: true, key }));
  const value = (key, id = 'c1') => {
    const result = win.nect.evaluate(),
      glyph = result.textLayout(t.id).characters.find((g) => g.id === id);
    if (key.startsWith('axis')) return glyph.offset[Number(key.at(-1))];
    return glyph[key];
  };

  // A pending absolute percent edit must settle before the relative scrub snapshot.
  await load(
    (n) => {
      n.characterPositions = setCharacterStyles(n.text, undefined, {
        c1: { width: 0.8 },
        c2: { width: 1.2 },
      });
    },
    ['c1', 'c2'],
  );
  const pendingWidth = field('character-style="width"', '.inspector-body');
  pendingWidth.value = '125';
  pendingWidth.dispatchEvent(new win.Event('input', { bubbles: true }));
  scrub(pendingWidth);
  assert.deepEqual(
    ['c1', 'c2'].map((id) => read().characterPositions.styles[id].width),
    [1.35, 1.35],
  );
  undo();
  assert.deepEqual(
    ['c1', 'c2'].map((id) => read().characterPositions.styles[id].width),
    [1.25, 1.25],
  );
  undo();
  assert.deepEqual(
    ['c1', 'c2'].map((id) => read().characterPositions.styles[id].width),
    [0.8, 1.2],
  );
  empty();

  // Cancel/no-op/stale callbacks retain an already queued Redo entry.
  for (const [attribute, panel] of [
    ['character-axis="0"', '.character-floating'],
    ['character-transform="scale"', '.character-floating'],
    ['character-style="width"', '.inspector-body'],
  ]) {
    await load(undefined, ['c1', 'c2']);
    scrub(field(attribute, panel));
    undo();
    if (!field(attribute, panel)) mode(['c1', 'c2']);
    const before = saved(),
      history = win.textNumericHistory();
    assert.equal(history.future, 1);
    for (const ending of ['jitter', 'origin', 'Escape', 'pointercancel']) {
      const input = field(attribute, panel);
      start(input);
      pointer(document, 'pointermove', ending === 'jitter' ? 103 : 124);
      if (ending === 'origin') pointer(document, 'pointermove', 100);
      if (ending === 'Escape') keyboard(input, 'Escape');
      if (ending === 'pointercancel') pointer(document, 'pointercancel', 124);
      pointer(document, 'pointerup', ending === 'jitter' ? 103 : 100);
      assert.equal(saved(), before);
      assert.deepEqual(win.textNumericHistory(), history);
    }
    let input = field(attribute, panel);
    start(input);
    pointer(document, 'pointermove', 124);
    select(['c3']);
    pointer(document, 'pointerup', 124);
    assert.equal(saved(), before);
    assert.deepEqual(win.textNumericHistory(), history);
  }
  await load(undefined, ['c1', 'c2']);
  let guarded = field('character-style="width"', '.inspector-body');
  const unitBefore = saved();
  start(guarded);
  pointer(document, 'pointermove', 124);
  guarded.dataset.scrubStep = '0.5';
  pointer(document, 'pointerup', 124);
  assert.equal(saved(), unitBefore);
  document.activeElement.blur();
  await tick();
  assert.equal(saved(), unitBefore, 'a cancelled preview must not become a typed change on blur');
  empty();
  await load(undefined, ['c1', 'c2']);
  guarded = field('character-style="width"', '.inspector-body');
  const binding = win.textBindingForTest(guarded),
    behavior = createNumericControlBehavior(binding);
  win.nect.dispatch({
    ...win.nect.commandState,
    type: 'set-parameter',
    payload: { layerId: fixture.layers[0].id, nodeId: t.id, key: 'size', value: 41 },
  });
  const revised = saved(),
    revisedHistory = win.textNumericHistory();
  assert.equal(behavior.move(14).cancelled, true);
  assert.equal(behavior.finish(), false);
  assert.equal(saved(), revised);
  assert.deepEqual(win.textNumericHistory(), revisedHistory);
  await load(
    (_n, doc) => {
      const layer = doc.layers[0],
        second = node('Transform'),
        join = node('Join Geometry');
      layer.nodes.push(second, join);
      second.params.offset.value = [100, 0];
      connect(layer, t.id, second.id, 'path');
      connect(layer, tr.id, join.id, 'a');
      connect(layer, second.id, join.id, 'b');
      connect(layer, join.id, out.id, 'path');
    },
    ['c1', 'c2'],
  );
  let instance = document.querySelector('[data-character-instance]');
  instance.selectedIndex = 1;
  instance.dispatchEvent(new win.Event('change', { bubbles: true }));
  const routeBefore = saved();
  guarded = field('character-axis="0"');
  start(guarded);
  pointer(document, 'pointermove', 124);
  instance = document.querySelector('[data-character-instance]');
  const nextRoute = instance.options[2].value;
  instance.selectedIndex = 2;
  instance.dispatchEvent(new win.Event('change', { bubbles: true }));
  pointer(document, 'pointerup', 124);
  assert.equal(saved(), routeBefore);
  empty();
  assert.equal(
    document.querySelector('[data-character-instance] option[selected]').value,
    nextRoute,
  );
  await load();
  guarded = field('character-axis="0"');
  start(guarded);
  pointer(document, 'pointermove', 124);
  const replacement = structuredClone(fixture);
  replacement.layers[0].nodes[0].text = 'ABCD';
  win.nect.load(JSON.stringify(replacement));
  const replaced = saved();
  pointer(document, 'pointerup', 124);
  assert.equal(saved(), replaced);
  empty();

  // These are the exact four input elements in the user's screenshot, in both locations.
  for (const panel of ['.character-floating', '.inspector-body']) {
    for (const [attribute, key, expected] of [
      ['character-axis="0"', 'axis0', 10],
      ['character-axis="1"', 'axis1', 10],
      ['character-transform="rotation"', 'rotation', 10],
      ['character-transform="scale"', 'scale', 1.1],
    ]) {
      await load();
      const before = saved(),
        el = field(attribute, panel);
      assert.ok(el);
      assert.equal(el.disabled, false);
      assert.equal(el.dataset.scrubStep, key === 'scale' ? '0.01' : '1');
      scrub(el);
      assert.equal(value(key), expected, `${panel} ${attribute}`);
      assert.deepEqual(read().params, t.params, 'Text Position/font size and locks stay unchanged');
      assert.equal(win.nect.document.layers[0].nodes[1].params.scale.value, -2);
      const after = saved();
      undo();
      assert.equal(saved(), before);
      empty();
      redo();
      assert.equal(saved(), after);
    }
  }

  const mixed = (n, doc) => {
    n.characterPositions = setCharacterOffsets(n.text, undefined, { c1: [2, 3], c2: [22, 33] });
    n.characterPositions = setCharacterTransforms(n.text, n.characterPositions, {
      c1: { rotation: -20, scale: 1 },
      c2: { rotation: 10, scale: 1.5 },
    });
    n.characterPositions = setCharacterStyles(n.text, n.characterPositions, {
      c1: { size: 40, width: 0.8, height: 0.9, tracking: 2, baselineShift: -3 },
      c2: { size: 60, width: 1.2, height: 1.4, tracking: 8, baselineShift: 5 },
    });
    doc.schemaVersion = 6;
  };
  for (const [attribute, key, expected] of [
    ['character-axis="0"', 'axis0', [12, 32]],
    ['character-axis="1"', 'axis1', [13, 43]],
    ['character-transform="rotation"', 'rotation', [-10, 20]],
    ['character-transform="scale"', 'scale', [1.1, 1.6]],
  ]) {
    await load(mixed, ['c1', 'c2']);
    const before = saved(),
      el = field(attribute);
    assert.equal(el.value, '');
    assert.equal(el.placeholder, 'Mixed');
    scrub(el);
    assert.deepEqual(
      ['c1', 'c2'].map((id) => value(key, id)),
      expected,
    );
    assert.equal(field(attribute).value, '');
    assert.equal(field(attribute).placeholder, 'Mixed');
    undo();
    assert.equal(saved(), before);
    empty();
  }
  // Range typography uses displayed px/% units, leaving unselected characters and other overrides alone.
  for (const [key, expected] of [
    ['size', [50, 70]],
    ['width', [0.9, 1.3]],
    ['height', [1, 1.5]],
    ['tracking', [12, 18]],
    ['baselineShift', [7, 15]],
  ]) {
    await load(mixed, ['c1', 'c2']);
    const before = saved();
    scrub(field(`character-style="${key}"`, '.inspector-body'));
    assert.deepEqual(
      ['c1', 'c2'].map((id) => read().characterPositions.styles[id][key]),
      expected,
    );
    assert.equal(read().characterPositions.styles.c3, undefined);
    assert.deepEqual(read().characterPositions.offsets, { c1: [2, 3], c2: [22, 33] });
    assert.deepEqual(read().characterPositions.transforms, {
      c1: { rotation: -20, scale: 1 },
      c2: { rotation: 10, scale: 1.5 },
    });
    undo();
    assert.equal(saved(), before);
    empty();
  }

  for (const [attribute, panel] of [
    ['character-axis="0"', '.character-floating'],
    ['character-transform="scale"', '.character-floating'],
    ['character-style="width"', '.inspector-body'],
  ]) {
    for (const ending of ['Escape', 'pointercancel', 'blur', 'lostpointercapture']) {
      await load(mixed, ['c1', 'c2']);
      const before = saved(),
        el = field(attribute, panel);
      start(el);
      pointer(document, 'pointermove', 124);
      assert.equal(saved(), before, 'preview must leave committed document untouched');
      assert.notEqual(
        JSON.stringify(win.nect.previewSnapshot(win.nect.gestureState.gestureId).document),
        before,
      );
      if (ending === 'Escape') keyboard(el, 'Escape');
      else if (ending === 'blur') win.dispatchEvent(new win.Event('blur'));
      else pointer(ending === 'lostpointercapture' ? el : document, ending, 124);
      pointer(document, 'pointerup', 124);
      assert.equal(saved(), before, `${attribute} ${ending}`);
      empty();
      assert.equal(field(attribute, panel).value, '', 'cancel restores the actual Mixed display');
    }
  }

  // Zero-distance and bounded gestures retain sparse record absence, inheritance and schema exactly.
  for (const attribute of [
    'character-axis="0"',
    'character-transform="rotation"',
    'character-transform="scale"',
    'character-style="size"',
  ]) {
    await load();
    const before = saved(),
      panel = attribute.includes('style') ? '.inspector-body' : '.character-floating';
    scrub(field(attribute, panel), 3);
    assert.equal(saved(), before);
    empty();
    let el = field(attribute, panel);
    start(el);
    pointer(document, 'pointermove', 140);
    pointer(document, 'pointermove', 100);
    pointer(document, 'pointerup');
    assert.equal(saved(), before);
    empty();
    assert.equal(read().characterPositions, undefined);
    el = field(attribute, panel);
    start(el);
    pointer(document, 'pointermove', 140, { pointerId: 8 });
    pointer(document, 'pointerup', 140, { pointerId: 8 });
    assert.equal(saved(), before);
    pointer(document, 'pointerup');
    empty();
  }
  await load(
    (n, doc) => {
      n.characterPositions = setCharacterTransforms(n.text, undefined, {
        c1: { rotation: 0, scale: 99 },
        c2: { rotation: 0, scale: 100 },
      });
      doc.schemaVersion = 4;
    },
    ['c1', 'c2'],
  );
  const bounded = saved();
  scrub(field('character-transform="scale"'), 50);
  assert.equal(saved(), bounded);
  empty();
  scrub(field('character-transform="scale"'), -100004);
  assert.equal(value('scale', 'c1'), 0.01);
  assert.equal(value('scale', 'c2'), 1.01);
  undo();
  assert.equal(saved(), bounded);
  empty();

  // Click remains typeable; a typed draft followed by a drag is two independent edits.
  await load();
  let el = field('character-transform="rotation"');
  start(el);
  pointer(document, 'pointerup');
  assert.equal(document.activeElement, el);
  empty();
  el.value = '30';
  scrub(el);
  assert.equal(value('rotation'), 40);
  undo();
  assert.equal(value('rotation'), 30);
  undo();
  assert.equal(value('rotation'), 0);
  empty();
  mode(['c1', 'c2']);
  el = field('character-transform="rotation"');
  el.value = '12';
  el.dispatchEvent(new win.Event('change', { bubbles: true }));
  await tick();
  assert.deepEqual(
    ['c1', 'c2'].map((id) => value('rotation', id)),
    [12, 12],
  );
  undo();
  empty();
  await load();
  el = field('character-transform="scale"');
  el.value = '0';
  scrub(el);
  assert.equal(value('scale'), 1);
  empty();
  // Artwork modifiers do not turn numeric editing into an axis-lock/snapping gesture.
  await load();
  scrub(field('character-axis="0"'), 14, { shiftKey: true, altKey: true });
  assert.equal(value('axis0'), 10);

  for (const property of ['disabled', 'readOnly']) {
    await load();
    const before = saved(),
      el = field('character-transform="scale"');
    el[property] = true;
    scrub(el);
    assert.equal(saved(), before);
    empty();
    await load();
    const beforeMove = saved(),
      active = field('character-transform="scale"');
    start(active);
    pointer(document, 'pointermove', 114);
    active[property] = true;
    pointer(document, 'pointermove', 124);
    pointer(document, 'pointerup', 124);
    assert.equal(saved(), beforeMove);
    empty();
  }
  await load();
  const detached = saved();
  el = field('character-axis="0"');
  start(el);
  pointer(document, 'pointermove', 114);
  el.remove();
  pointer(document, 'pointermove', 124);
  pointer(document, 'pointerup', 124);
  assert.equal(saved(), detached);
  empty();
  await load((n, doc) => {
    n.characterPositions = setCharacterOffsets('ABC', undefined, { c1: [2, 0] });
    n.text = 'ABCD';
    doc.schemaVersion = 3;
  });
  const suspended = saved();
  el = field('character-transform="scale"', '.inspector-body');
  assert.equal(el.disabled, true);
  scrub(el);
  assert.equal(saved(), suspended);
  empty();
  await load((n, doc) => {
    doc.layers[0].locked = true;
  });
  assert.equal(document.querySelector('[data-character-mode]').disabled, true);

  // New manual leading and wrap-width number fields use the same transaction, in px.
  for (const kind of ['leading', 'wrap']) {
    const setup = (n, doc) => {
      if (kind === 'leading') n.leading = { mode: 'manual', value: 60 };
      else n.textWrap = { width: 300 };
      doc.schemaVersion = kind === 'leading' ? 6 : 8;
    };
    await load(setup);
    const before = saved(),
      attribute = kind === 'leading' ? 'text-leading-value' : 'text-wrap-width';
    if (kind === 'leading') {
      const leadingInput = field(attribute, '.inspector-body');
      assert.ok(win.leadingBindingForTest(leadingInput), 'manual leading uses the shared behavior');
    }
    if (kind === 'wrap') {
      assert.ok(win.wrapBindingForTest(field(attribute, '.inspector-body')));
    }
    scrub(field(attribute, '.inspector-body'));
    assert.equal(
      kind === 'leading' ? read().leading.value : read().textWrap.width,
      kind === 'leading' ? 70 : 310,
    );
    assert.equal(read().text, 'ABC');
    assert.deepEqual(read().params, t.params);
    undo();
    assert.equal(saved(), before);
    empty();
    for (const ending of ['Escape', 'pointercancel', 'blur']) {
      await load(setup);
      const el = field(attribute, '.inspector-body'),
        initial = saved();
      start(el);
      pointer(document, 'pointermove', 124);
      if (ending === 'Escape') keyboard(el, 'Escape');
      else if (ending === 'blur') win.dispatchEvent(new win.Event('blur'));
      else pointer(document, ending, 124);
      pointer(document, 'pointerup', 124);
      assert.equal(saved(), initial);
      empty();
    }
  }
  // Wrap is node-level in either writing mode, and small authored distances survive no-ops.
  for (const vertical of [false, true]) {
    await load((n, doc) => {
      n.writingMode = vertical ? 'vertical-rl' : 'horizontal-tb';
      n.textWrap = vertical ? { height: 0.005, policy: 'japanese-basic-v1' } : { width: 0.005 };
      doc.schemaVersion = vertical ? 34 : 8;
    }, null);
    openDOMPanel(document, 'inspector');
    let wrap = field('text-wrap-width', '.inspector-body');
    assert.ok(win.wrapBindingForTest(wrap));
    const original = saved();
    start(wrap);
    pointer(document, 'pointermove', 124);
    pointer(document, 'pointermove', 100);
    pointer(document, 'pointerup', 100);
    assert.equal(saved(), original);
    wrap = field('text-wrap-width', '.inspector-body');
    scrub(wrap);
    assert.equal(read().textWrap[vertical ? 'height' : 'width'], 10.005);
    document.querySelector('[data-action="undo"]').focus();
    undo();
    assert.equal(saved(), original);
  }
  await load((n, doc) => {
    n.textWrap = { width: 300 };
    doc.schemaVersion = 8;
  }, null);
  openDOMPanel(document, 'inspector');
  let wrap = field('text-wrap-width', '.inspector-body');
  wrap.value = '250';
  scrub(wrap);
  assert.equal(read().textWrap.width, 260);
  document.querySelector('[data-action="undo"]').focus();
  undo();
  assert.equal(read().textWrap.width, 250);
  undo();
  assert.equal(read().textWrap.width, 300);
  await tick();
  win.leadingRenderForTest();
  const wrapBaseline = saved(),
    wrapHistory = win.textNumericHistory();
  assert.equal(wrapHistory.future, 2);
  wrap = field('text-wrap-width', '.inspector-body');
  start(wrap);
  pointer(document, 'pointermove', 124);
  wrap.readOnly = true;
  pointer(document, 'pointerup', 124);
  wrap = field('text-wrap-width', '.inspector-body');
  assert.equal(wrap.value, '300');
  assert.equal(wrap.defaultValue, '300');
  wrap.blur();
  assert.equal(saved(), wrapBaseline);
  assert.deepEqual(win.textNumericHistory(), wrapHistory);
  wrap = field('text-wrap-width', '.inspector-body');
  start(wrap);
  pointer(document, 'pointermove', 124);
  wrap.value = '42';
  wrap.dispatchEvent(new win.InputEvent('input', { bubbles: true, inputType: 'insertText' }));
  pointer(document, 'pointercancel', 124);
  assert.equal(wrap.value, '42', 'new wrap input survives cancellation of a preview');
  assert.equal(saved(), wrapBaseline);
  assert.deepEqual(win.textNumericHistory(), wrapHistory);

  await load((n, doc) => {
    n.textWrap = { width: 300 };
    doc.schemaVersion = 8;
  }, null);
  openDOMPanel(document, 'inspector');
  wrap = field('text-wrap-width', '.inspector-body');
  const wrapBinding = win.wrapBindingForTest(wrap);
  assert.equal(wrapBinding.valid(), true);
  wrap.min = '0.02';
  assert.equal(
    wrapBinding.valid(),
    false,
    'changed control bounds invalidate the captured binding',
  );
  wrap.min = '0.01';
  start(wrap);
  const wrapText = document.querySelector('.inspector-body [data-text]');
  wrapText.value = 'Changed';
  wrapText.dispatchEvent(new win.Event('change', { bubbles: true }));
  assert.equal(read().text, 'Changed');
  const wrapChangedSource = saved(),
    wrapChangedHistory = win.textNumericHistory();
  pointer(document, 'pointermove', 124);
  pointer(document, 'pointerup', 124);
  assert.equal(saved(), wrapChangedSource, 'late wrap pointer cannot edit the changed source');
  assert.deepEqual(win.textNumericHistory(), wrapChangedHistory);
  assert.equal(read().textWrap.width, 300);

  for (const [name, settings] of [
    ['policy', { textWrap: { width: 300, policy: 'japanese-basic-v1' } }],
    [
      'axis',
      { writingMode: 'vertical-rl', textWrap: { height: 300, policy: 'japanese-basic-v1' } },
    ],
  ]) {
    await load((n, doc) => {
      n.textWrap = { width: 300 };
      doc.schemaVersion = 8;
    }, null);
    openDOMPanel(document, 'inspector');
    wrap = field('text-wrap-width', '.inspector-body');
    const binding = win.wrapBindingForTest(wrap);
    start(wrap);
    win.nect.dispatch({
      ...win.nect.commandState,
      type: 'set-text-settings',
      payload: { layerId: win.nect.document.layers[0].id, nodeId: t.id, settings },
    });
    assert.equal(binding.valid(), false, `${name} change invalidates the captured binding`);
    const changed = saved(),
      history = win.textNumericHistory();
    pointer(document, 'pointermove', 124);
    pointer(document, 'pointerup', 124);
    assert.equal(saved(), changed, `late pointer preserves changed ${name}`);
    assert.deepEqual(win.textNumericHistory(), history);
  }

  // Node-level leading works without a character selection and retains exact small authored values.
  await load((n, doc) => {
    n.leading = { mode: 'manual', value: 0.005 };
    doc.schemaVersion = 6;
  }, null);
  openDOMPanel(document, 'inspector');
  let leading = field('text-leading-value', '.inspector-body');
  assert.ok(win.leadingBindingForTest(leading));
  const smallBefore = saved();
  start(leading);
  pointer(document, 'pointermove', 124);
  pointer(document, 'pointermove', 100);
  pointer(document, 'pointerup', 100);
  assert.equal(saved(), smallBefore);
  assert.equal(read().leading.value, 0.005);
  leading = field('text-leading-value', '.inspector-body');
  scrub(leading);
  assert.equal(read().leading.value, 10.005);
  undo();
  assert.equal(saved(), smallBefore);

  await load((n, doc) => {
    n.leading = { mode: 'manual', value: 60 };
    doc.schemaVersion = 6;
  }, null);
  openDOMPanel(document, 'inspector');
  leading = field('text-leading-value', '.inspector-body');
  leading.value = '25';
  scrub(leading);
  assert.equal(read().leading.value, 35, 'pending typing settles before the scrub');
  document.activeElement?.blur();
  undo();
  assert.equal(read().leading.value, 25);
  undo();
  assert.equal(read().leading.value, 60);
  await tick();
  win.leadingRenderForTest(); // The HappyDOM harness disables requestAnimationFrame.
  const redoBaseline = saved(),
    redoHistory = win.textNumericHistory(),
    committedBaseline = win.leadingCommittedForTest();
  leading = field('text-leading-value', '.inspector-body');
  assert.equal(leading.value, '60', 'rendered control follows Undo');
  assert.equal(leading.defaultValue, '60', 'rendered default follows Undo');
  start(leading);
  pointer(document, 'pointermove', 103);
  pointer(document, 'pointerup', 103);
  assert.equal(saved(), redoBaseline, 'jitter is a no-op');
  assert.deepEqual(win.textNumericHistory(), redoHistory);
  leading = field('text-leading-value', '.inspector-body');
  start(leading);
  pointer(document, 'pointermove', 124, { pointerId: 8 });
  pointer(document, 'pointerup', 124, { pointerId: 8 });
  assert.equal(saved(), redoBaseline, 'another pointer cannot commit');
  assert.equal(leading.value, '60', 'a mismatched release cancels the stale preview safely');
  pointer(document, 'pointermove', 124);
  assert.equal(leading.value, '60', 'cancelled preview no longer follows the old pointer');
  assert.equal(
    win.leadingCommittedForTest(),
    committedBaseline,
    'preview leaves history unchanged',
  );
  pointer(document, 'pointercancel', 124);
  pointer(document, 'pointerup', 124);
  leading.blur();
  assert.equal(saved(), redoBaseline, 'late release and blur cannot commit a cancelled preview');
  assert.deepEqual(win.textNumericHistory(), redoHistory);

  await load((n, doc) => {
    n.leading = { mode: 'manual', value: 60 };
    doc.schemaVersion = 6;
  }, null);
  openDOMPanel(document, 'inspector');
  leading = field('text-leading-value', '.inspector-body');
  scrub(leading);
  document.querySelector('[data-action="undo"]').focus();
  undo();
  await tick();
  win.leadingRenderForTest();
  leading = field('text-leading-value', '.inspector-body');
  const staleBefore = saved();
  const staleHistory = win.textNumericHistory();
  assert.equal(staleHistory.future, 1);
  assert.equal(leading.value, '60');
  assert.equal(leading.defaultValue, '60');
  assert.equal(read().leading.value, 60);
  start(leading);
  pointer(document, 'pointermove', 124);
  leading.readOnly = true;
  pointer(document, 'pointerup', 124);
  assert.equal(saved(), staleBefore, 'a newly readonly control cannot commit a preview');
  assert.deepEqual(win.textNumericHistory(), staleHistory);
  leading = field('text-leading-value', '.inspector-body');
  assert.equal(leading.value, '60', 'cancel restores the visible leading');
  assert.equal(leading.defaultValue, '60');
  leading.readOnly = false;
  start(leading);
  pointer(document, 'pointermove', 124);
  pointer(document, 'pointermove', 100);
  pointer(document, 'pointerup', 100);
  field('text-leading-value', '.inspector-body').blur();
  assert.equal(
    saved(),
    staleBefore,
    'next origin-return and blur do not commit a cancelled preview',
  );
  assert.deepEqual(win.textNumericHistory(), staleHistory);

  leading = field('text-leading-value', '.inspector-body');
  start(leading);
  pointer(document, 'pointermove', 124);
  leading.value = '42';
  leading.dispatchEvent(new win.InputEvent('input', { bubbles: true, inputType: 'insertText' }));
  pointer(document, 'pointercancel', 124);
  assert.equal(leading.value, '42', 'new typing survives cancellation of an older preview');
  assert.equal(read().leading.value, 60);
  const typedAfterCancel = field('text-leading-value', '.inspector-body');
  assert.equal(typedAfterCancel.value, '42');
  typedAfterCancel.dispatchEvent(new win.Event('change', { bubbles: true }));
  assert.equal(read().leading.value, 42);
  document.querySelector('[data-action="undo"]').focus();
  await tick();
  win.leadingRenderForTest();
  undo();
  assert.equal(read().leading.value, 60);

  await load((n, doc) => {
    n.text = 'ABC\nABC';
    n.leading = { mode: 'manual', value: 60 };
    doc.schemaVersion = 6;
  }, null);
  openDOMPanel(document, 'inspector');
  leading = field('text-leading-value', '.inspector-body');
  win.leadingPaintForTest();
  const authoredCanvas = document.querySelector('.artboard').innerHTML,
    canvasBefore = saved(),
    canvasHistory = win.textNumericHistory();
  start(leading);
  pointer(document, 'pointermove', 124);
  win.leadingPaintForTest();
  assert.notEqual(document.querySelector('.artboard').innerHTML, authoredCanvas);
  leading.value = '42';
  leading.dispatchEvent(new win.InputEvent('input', { bubbles: true, inputType: 'insertText' }));
  assert.equal(leading.value, '42');
  assert.equal(document.querySelector('.artboard').innerHTML, authoredCanvas);
  assert.equal(saved(), canvasBefore);
  assert.deepEqual(win.textNumericHistory(), canvasHistory);

  await load((n, doc) => {
    n.leading = { mode: 'manual', value: 60 };
    n.writingMode = 'vertical-rl';
    doc.schemaVersion = 6;
  }, null);
  openDOMPanel(document, 'inspector');
  leading = field('text-leading-value', '.inspector-body');
  const verticalBefore = saved();
  start(leading);
  pointer(document, 'pointermove', 124);
  pointer(leading, 'lostpointercapture', 124);
  pointer(document, 'pointerup', 124);
  assert.equal(saved(), verticalBefore, 'lost capture cancels vertical leading');
  leading = field('text-leading-value', '.inspector-body');
  scrub(leading);
  assert.equal(read().leading.value, 70);
  undo();
  assert.equal(saved(), verticalBefore);

  // The real node-selection and text-change routes cannot retarget an in-flight leading gesture.
  const secondText = node('Text');
  secondText.text = 'Other';
  secondText.leading = { mode: 'manual', value: 90 };
  await load((n, doc) => {
    n.leading = { mode: 'manual', value: 60 };
    doc.layers[0].nodes.push(secondText);
    doc.schemaVersion = 6;
  }, null);
  openDOMPanel(document, 'inspector');
  revealDOMBoundary(document, 'graph');
  leading = field('text-leading-value', '.inspector-body');
  scrub(leading);
  document.querySelector('[data-action="undo"]').focus();
  undo();
  await tick();
  win.leadingRenderForTest();
  const nodeBaseline = saved(),
    nodeHistory = win.textNumericHistory(),
    originalSelected = win.leadingSelectedForTest();
  assert.equal(originalSelected, t.id);
  assert.equal(nodeHistory.future, 1);
  const otherHead = () =>
    document.querySelector(`.graph .node[data-id="${secondText.id}"] .node-head`);
  assert.ok(otherHead());
  for (const active of [false, true]) {
    leading = field('text-leading-value', '.inspector-body');
    start(leading);
    if (active) pointer(document, 'pointermove', 124);
    pointer(otherHead(), 'pointerdown', 124, { pointerId: 8 });
    pointer(document, 'pointerup', 124, { pointerId: 8 });
    assert.equal(win.leadingSelectedForTest(), originalSelected);
    assert.equal(saved(), nodeBaseline);
    pointer(document, 'pointercancel', 124);
    pointer(document, 'pointerup', 124);
    field('text-leading-value', '.inspector-body').blur();
    assert.equal(saved(), nodeBaseline);
    assert.deepEqual(win.textNumericHistory(), nodeHistory);
  }
  leading = field('text-leading-value', '.inspector-body');
  start(leading);
  pointer(document, 'pointermove', 124);
  const sourceField = document.querySelector('.inspector-body [data-text]');
  sourceField.value = 'Changed';
  sourceField.dispatchEvent(new win.Event('change', { bubbles: true }));
  assert.equal(read().text, 'ABC', 'the active Session rejects text replacement');
  pointer(document, 'pointercancel', 124);
  pointer(document, 'pointerup', 124);
  field('text-leading-value', '.inspector-body').blur();
  assert.equal(saved(), nodeBaseline);
  assert.deepEqual(win.textNumericHistory(), nodeHistory);

  // Before activation a text change is allowed; a late pointer must not reuse the old source.
  leading = field('text-leading-value', '.inspector-body');
  const oldLeading = leading;
  start(leading);
  const pendingSourceField = document.querySelector('.inspector-body [data-text]');
  pendingSourceField.value = 'Changed';
  pendingSourceField.dispatchEvent(new win.Event('change', { bubbles: true }));
  assert.equal(read().text, 'Changed');
  const afterSource = saved(),
    afterSourceHistory = win.textNumericHistory();
  pointer(document, 'pointermove', 124);
  pointer(document, 'pointerup', 124);
  let liveLeading = field('text-leading-value', '.inspector-body');
  assert.ok(liveLeading);
  assert.equal(liveLeading.dataset.textLeadingValue, t.id);
  assert.equal(liveLeading.value, '60');
  liveLeading.blur();
  assert.equal(saved(), afterSource, 'late pointer cannot edit the changed source');
  assert.deepEqual(win.textNumericHistory(), afterSourceHistory);
  assert.equal(read().leading.value, 60);
  document.querySelector('[data-action="undo"]').focus();
  undo();
  assert.equal(read().text, 'ABC', 'source change can be undone');
  document.querySelector('[data-action="redo"]').focus();
  redo();
  assert.equal(read().text, 'Changed', 'source change can be redone');
  await tick();
  win.leadingRenderForTest();
  pointer(otherHead(), 'pointerdown');
  pointer(document, 'pointerup');
  assert.equal(
    win.leadingSelectedForTest(),
    secondText.id,
    'the same node route works after cancel',
  );
  liveLeading = field('text-leading-value', '.inspector-body');
  assert.ok(liveLeading);
  assert.equal(liveLeading.dataset.textLeadingValue, secondText.id);
  assert.equal(liveLeading.value, '90');
  const selectedDocument = saved(),
    selectedHistory = win.textNumericHistory();
  assert.equal(oldLeading.isConnected, false, 'the old input is detached after selection');
  pointer(document, 'pointerup', 124);
  oldLeading.dispatchEvent(new win.FocusEvent('blur'));
  assert.equal(win.leadingSelectedForTest(), secondText.id);
  assert.equal(field('text-leading-value', '.inspector-body'), liveLeading);
  assert.equal(liveLeading.value, '90');
  assert.equal(liveLeading.defaultValue, '90');
  assert.equal(saved(), selectedDocument);
  assert.deepEqual(win.textNumericHistory(), selectedHistory);

  // A busy gesture refuses Composition switching; cancelled input cannot revive in another owner.
  const project = migrateLegacyDocumentToCompositionProject(structuredClone(fixture)),
    other = migrateLegacyDocumentToCompositionProject(makeDoc());
  other.compositions[0].id = 'text-numeric-other-composition';
  project.compositions.push(other.compositions[0]);
  document.activeElement?.blur();
  win.nect.load(JSON.stringify(project));
  mode(['c1', 'c2']);
  const projectBefore = JSON.stringify(win.nect.projectSnapshot());
  guarded = field('character-axis="0"');
  start(guarded);
  pointer(document, 'pointermove', 124);
  assert.throws(() => win.textSwitchForTest(other.compositions[0].id), /Finish or cancel/);
  pointer(document, 'pointercancel', 124);
  assert.equal(win.textSwitchForTest(other.compositions[0].id), true);
  pointer(document, 'pointerup', 124);
  assert.equal(JSON.stringify(win.nect.projectSnapshot()), projectBefore);
  empty();
  await win.happyDOM.close();
});
