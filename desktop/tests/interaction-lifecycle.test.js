import test from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { createInteractionLifecycle } from '../src/interaction-lifecycle.js';

function pointerHost(win, { throwOnSet = false } = {}) {
  const element = win.document.createElement('div');
  win.document.body.append(element);
  const captured = new Set();
  element.setPointerCapture = (id) => {
    if (throwOnSet) throw new Error('capture failed');
    captured.add(id);
  };
  element.hasPointerCapture = (id) => captured.has(id);
  element.releasePointerCapture = (id) => captured.delete(id);
  return element;
}

function setup(options = {}) {
  const win = new Window();
  const doc = win.document;
  const app = doc.createElement('div');
  app.id = 'app';
  doc.body.append(app);
  const calls = {
    renders: 0,
    cancels: [],
    notifications: [],
    navigation: 0,
    pointerDown: 0,
    pointerCancel: 0,
    blur: 0,
    visibility: 0,
    space: [],
    states: [],
  };
  const timers = [];
  let lifecycle;
  const cancelHandler =
    options.cancelHandler ||
    (({ reason, drag, wiring }) => {
      calls.cancels.push({ reason, dragType: drag?.type ?? null, wiring: !!wiring });
      if (drag) lifecycle.endDrag(reason);
      if (wiring) lifecycle.endWiring(reason);
      return true;
    });
  lifecycle = createInteractionLifecycle({
    doc,
    win,
    app,
    notify: (message, bad) => calls.notifications.push([message, bad]),
    render: () => calls.renders++,
    setState: (state) => calls.states.push(state),
    scheduleTimer: (fn) => {
      timers.push(fn);
      return timers.length;
    },
    cancelTimer: () => {},
    isRenderProtected: options.isRenderProtected || (() => false),
    updateNavigation: () => calls.navigation++,
    onCancel: cancelHandler,
    hooks: {
      onPointerDown: () => calls.pointerDown++,
      onPointerCancel: () => calls.pointerCancel++,
      onWindowBlur: () => calls.blur++,
      onVisibilityHidden: () => calls.visibility++,
      onSpaceChange: (active) => calls.space.push(active),
    },
  });
  return {
    win,
    doc,
    app,
    calls,
    timers,
    lifecycle,
    fire(target, type, init = {}) {
      const event = new win.Event(type, { bubbles: true, cancelable: true, ...init });
      for (const [key, value] of Object.entries(init))
        if (!(key in event)) Object.defineProperty(event, key, { value });
      target.dispatchEvent(event);
      return event;
    },
    flushTimers() {
      while (timers.length) timers.shift()();
    },
  };
}

test('capture uses pointer-capture, tracks release and cancels safely on failure', () => {
  const s = setup();
  const host = pointerHost(s.win);
  s.lifecycle.beginDrag({ type: 'artwork', capture: host, pointerId: 4, started: true });
  assert.equal(s.lifecycle.capturePointer(host, 4), true);
  assert.equal(s.lifecycle.hasPointerCapture(host, 4), true);
  assert.equal(host.hasPointerCapture(4), true);
  assert.equal(s.lifecycle.releasePointer(host, 4), true);
  assert.equal(host.hasPointerCapture(4), false);
  assert.equal(s.lifecycle.hasPointerCapture(4), false);

  const failing = pointerHost(s.win, { throwOnSet: true });
  s.lifecycle.beginDrag({ type: 'artwork', capture: failing, pointerId: 9, started: true });
  assert.equal(s.lifecycle.capturePointer(failing, 9), false);
  assert.equal(s.lifecycle.state.drag, null);
  assert.equal(s.calls.cancels.at(-1).reason, 'capture-failed');
  assert.equal(s.lifecycle.state.pointerActive, false);
  assert.equal(s.lifecycle.releaseAll(), 0);
  s.win.happyDOM.abort();
});

test('releaseAll releases every tracked pointer capture', () => {
  const s = setup();
  const a = pointerHost(s.win),
    b = pointerHost(s.win);
  assert.equal(s.lifecycle.capturePointer(a, 1), true);
  assert.equal(s.lifecycle.capturePointer(a, 2), true);
  assert.equal(s.lifecycle.capturePointer(b, 3), true);
  assert.equal(s.lifecycle.getCapturedPointers().length, 2);
  assert.equal(s.lifecycle.releaseAll(), 3);
  assert.equal(a.hasPointerCapture(1), false);
  assert.equal(a.hasPointerCapture(2), false);
  assert.equal(b.hasPointerCapture(3), false);
  assert.deepEqual(s.lifecycle.getCapturedPointers(), []);
  s.win.happyDOM.abort();
});

test('pointerup/pointercancel pointerId mismatch cancels primary drags but not secondary pointers', () => {
  const s = setup();
  s.lifecycle.beginDrag({ type: 'artwork', pointerId: 1, started: true });
  s.fire(s.doc, 'pointerup', { pointerId: 2, isPrimary: false });
  assert.equal(s.lifecycle.state.drag?.type, 'artwork', 'secondary release leaves primary drag');
  s.fire(s.doc, 'pointerup', { pointerId: 2, isPrimary: true });
  assert.equal(s.lifecycle.state.drag, null, 'missed primary release cancels the drag');
  assert.equal(s.calls.cancels.at(-1).reason, 'pointer-up-mismatch');

  s.lifecycle.beginDrag({ type: 'numeric', pointerId: 5, started: false });
  s.fire(s.doc, 'pointercancel', { pointerId: 6, isPrimary: false });
  assert.equal(s.lifecycle.state.drag, null, 'numeric drag cancels on any mismatched cancel');
  assert.equal(s.calls.cancels.at(-1).reason, 'pointer-cancel-mismatch');

  s.lifecycle.beginWiring({ pointerId: 8 });
  s.fire(s.doc, 'pointercancel', { pointerId: 9, isPrimary: true });
  assert.equal(
    s.lifecycle.state.wiring?.pointerId,
    8,
    'wire drop is not cancelled by another pointer',
  );
  s.fire(s.doc, 'pointercancel', { pointerId: 8, isPrimary: true });
  assert.equal(s.lifecycle.state.wiring, null);
  assert.equal(s.calls.cancels.at(-1).reason, 'pointer-cancel');
  s.win.happyDOM.abort();
});

test('lostpointercapture cancels only the owning pointer and blur clears all global state', () => {
  const s = setup();
  const host = pointerHost(s.win);
  s.lifecycle.beginDrag({ type: 'artwork', capture: host, pointerId: 3, started: true });
  s.lifecycle.capturePointer(host, 3);
  s.fire(s.app, 'lostpointercapture', { pointerId: 4 });
  assert.ok(s.lifecycle.state.drag, 'another pointer capture loss leaves the drag intact');
  s.fire(s.app, 'lostpointercapture', { pointerId: 3 });
  assert.equal(s.lifecycle.state.drag, null);
  assert.equal(s.calls.cancels.at(-1).reason, 'lost-pointer-capture');
  assert.equal(host.hasPointerCapture(3), false);

  let ownerComposing = true;
  const released = [];
  s.lifecycle.registerCompositionOwner('rename', {
    kind: 'text',
    isComposing: () => ownerComposing,
    release: (target, windowBlur) => {
      released.push(['release', target, windowBlur, s.lifecycle.state.composing]);
      ownerComposing = false;
      return true;
    },
    releaseAll: (windowBlur) => {
      released.push(['releaseAll', windowBlur]);
      return false;
    },
  });
  const input = s.doc.createElement('input');
  input.type = 'number';
  const textInput = s.doc.createElement('input');
  textInput.type = 'text';
  textInput.dataset.renameName = 'x';
  s.doc.body.append(input, textInput);
  textInput.focus();
  s.lifecycle.beginDrag({ type: 'guide', pointerId: 2, started: true });
  s.lifecycle.setSpace(true);
  s.lifecycle.beginPointer();
  s.lifecycle.beginComposition(input, 'numeric');
  s.lifecycle.beginComposition(textInput, 'text');
  assert.equal(s.lifecycle.state.pointerActive, true);
  s.fire(s.win, 'blur');
  assert.equal(s.lifecycle.state.drag, null);
  assert.equal(s.lifecycle.state.space, false);
  assert.equal(s.lifecycle.state.pointerActive, false);
  assert.equal(s.lifecycle.state.numericComposingInputs.size, 0);
  assert.equal(s.lifecycle.isTextComposing(), false);
  assert.equal(s.calls.blur, 1);
  assert.ok(s.calls.navigation >= 1);
  assert.deepEqual(released[0].slice(0, 3), ['release', textInput, true]);
  assert.equal(released[0][3], false, 'global latch releases before owner cleanup');
  assert.deepEqual(released[1], ['releaseAll', true]);
  s.win.happyDOM.abort();
});

test('visibility hidden cancels active interaction and resets pointer state', () => {
  const s = setup();
  Object.defineProperty(s.doc, 'hidden', { value: true, configurable: true });
  s.lifecycle.beginDrag({ type: 'artwork', pointerId: 1, started: true });
  s.lifecycle.setSpace(true);
  s.fire(s.doc, 'visibilitychange');
  assert.equal(s.lifecycle.state.drag, null);
  assert.equal(s.lifecycle.state.pointerActive, false);
  assert.equal(s.lifecycle.state.space, false);
  assert.equal(s.calls.cancels.at(-1).reason, 'visibility-hidden');
  assert.equal(s.calls.visibility, 1);
  assert.ok(s.calls.navigation >= 1);

  Object.defineProperty(s.doc, 'hidden', { value: false, configurable: true });
  s.lifecycle.beginDrag({ type: 'artwork', pointerId: 2, started: true });
  s.fire(s.doc, 'visibilitychange');
  assert.equal(
    s.lifecycle.state.drag?.type,
    'artwork',
    'visible document leaves active drags alone',
  );
  s.win.happyDOM.abort();
});

test('pointerActive protects scheduled renders and pointer release flushes them', () => {
  const s = setup();
  assert.equal(s.lifecycle.state.pointerActive, false);
  s.fire(s.doc, 'pointerdown', { pointerId: 1, button: 0 });
  assert.equal(s.lifecycle.state.pointerActive, true);
  assert.equal(s.calls.pointerDown, 1);
  s.lifecycle.markNeedsRender();
  s.lifecycle.scheduleRender();
  s.flushTimers();
  assert.equal(s.calls.renders, 0, 'render waits while a pointer is down');
  assert.equal(s.lifecycle.needsRender, true);
  s.fire(s.doc, 'pointerup', { pointerId: 1, isPrimary: true });
  assert.equal(s.lifecycle.state.pointerActive, false);
  s.flushTimers();
  assert.equal(s.calls.renders, 1);
  s.win.happyDOM.abort();

  let blocked = true;
  const protectedSetup = setup({ isRenderProtected: () => blocked });
  protectedSetup.lifecycle.markNeedsRender();
  protectedSetup.lifecycle.scheduleRender();
  protectedSetup.flushTimers();
  assert.equal(protectedSetup.calls.renders, 0, 'focused numeric draft still protects render');
  blocked = false;
  protectedSetup.lifecycle.endPointer();
  protectedSetup.flushTimers();
  assert.equal(
    protectedSetup.calls.renders,
    1,
    'releasing the pointer reschedules the pending render',
  );
  protectedSetup.win.happyDOM.abort();
});

test('composition owners separate text and numeric latches and reset safely on blur', () => {
  const s = setup();
  const text = s.doc.createElement('input');
  text.type = 'text';
  const number = s.doc.createElement('input');
  number.type = 'number';
  const expression = s.doc.createElement('input');
  expression.dataset.numericExpression = 'true';
  s.doc.body.append(text, number, expression);

  s.lifecycle.setSpace(true);
  s.lifecycle.beginComposition(text, 'text');
  assert.equal(s.lifecycle.isTextComposing(), true);
  assert.equal(s.lifecycle.isNumericComposing(number), false);
  assert.equal(s.lifecycle.anyComposing(), true);
  assert.equal(s.lifecycle.state.space, false);
  assert.equal(s.lifecycle.endComposition(text), 'text');
  assert.equal(s.lifecycle.isTextComposing(), false);

  s.lifecycle.beginComposition(number, 'numeric');
  s.lifecycle.beginComposition(expression, 'numeric');
  assert.equal(s.lifecycle.isTextComposing(), false);
  assert.equal(s.lifecycle.isNumericComposing(number), true);
  assert.equal(s.lifecycle.isNumericComposing(expression), true);
  assert.equal(s.lifecycle.anyComposing(), true);
  assert.equal(s.lifecycle.endComposition(number), 'numeric');
  assert.equal(s.lifecycle.isNumericComposing(number), false);
  assert.equal(s.lifecycle.isNumericComposing(expression), true);

  // focusout reset of a numeric target clears only that numeric latch.
  s.lifecycle.resetCompositionAfterBlur(number, false);
  assert.equal(s.lifecycle.isNumericComposing(expression), true);
  // window blur clears every numeric latch.
  s.lifecycle.resetCompositionAfterBlur(null, true);
  assert.equal(s.lifecycle.isNumericComposing(expression), false);

  let ownerActive = false;
  const ownerCalls = [];
  s.lifecycle.registerCompositionOwner('modal', {
    kind: 'text',
    matches: (target) => !!target?.matches?.('[data-modal-input]'),
    isComposing: () => ownerActive,
    release: (target) => {
      ownerCalls.push(target?.dataset?.modalInput || null);
      if (target?.dataset?.modalInput) ownerActive = false;
      return ownerActive === false;
    },
    releaseAll: () => {
      ownerCalls.push('all');
      if (ownerActive) {
        ownerActive = false;
        return true;
      }
      return false;
    },
  });
  const modal = s.doc.createElement('input');
  modal.dataset.modalInput = 'name';
  s.doc.body.append(modal);
  ownerActive = true;
  s.lifecycle.beginComposition(modal, 'text');
  assert.equal(s.lifecycle.anyComposing(), true);
  s.lifecycle.resetCompositionAfterBlur(modal, false);
  assert.equal(s.lifecycle.isTextComposing(), false);
  assert.equal(ownerActive, false);
  assert.deepEqual(ownerCalls, ['name']);

  ownerActive = true;
  s.lifecycle.resetCompositionAfterBlur(null, true);
  assert.equal(s.lifecycle.isTextComposing(), false);
  assert.deepEqual(ownerCalls, ['name', null, 'all']);
  s.win.happyDOM.abort();
});

test('cancelInteraction guarantees cleanup when the cancel handler throws', () => {
  const s = setup({
    cancelHandler: () => {
      throw new Error('gesture cleanup failed');
    },
  });
  const host = pointerHost(s.win);
  s.lifecycle.capturePointer(host, 1);
  s.lifecycle.beginDrag({ type: 'artwork', capture: host, pointerId: 1, started: true });
  s.lifecycle.beginWiring({ pointerId: 1 });
  s.lifecycle.beginPointer();
  s.lifecycle.cancelInteraction('error', { render: false });
  assert.equal(s.lifecycle.state.drag, null);
  assert.equal(s.lifecycle.state.wiring, null);
  assert.equal(s.lifecycle.state.pointerActive, false);
  assert.equal(host.hasPointerCapture(1), false);
  assert.deepEqual(s.calls.notifications, [['gesture cleanup failed', true]]);
  s.win.happyDOM.abort();
});

test('resetAll clears transient pointer, drag and composition state', () => {
  const s = setup();
  const input = s.doc.createElement('input');
  input.type = 'number';
  s.doc.body.append(input);
  s.lifecycle.beginDrag({ type: 'pen', pointerId: 1, started: true });
  s.lifecycle.beginWiring({ pointerId: 2 });
  s.lifecycle.beginPenDraft({ token: 'draft' });
  s.lifecycle.setSpace(true);
  s.lifecycle.beginPointer();
  s.lifecycle.beginComposition(input, 'numeric');
  s.lifecycle.beginComposition({}, 'text');
  const old = s.lifecycle.resetAll();
  assert.equal(old.drag?.type, 'pen');
  assert.equal(old.wiring?.pointerId, 2);
  assert.equal(old.penDraft?.token, 'draft');
  assert.equal(s.lifecycle.state.drag, null);
  assert.equal(s.lifecycle.state.wiring, null);
  assert.equal(s.lifecycle.state.penDraft, null);
  assert.equal(s.lifecycle.state.space, false);
  assert.equal(s.lifecycle.state.pointerActive, false);
  assert.equal(s.lifecycle.anyComposing(), false);
  assert.deepEqual(s.lifecycle.getCapturedPointers(), []);
  s.win.happyDOM.abort();
});
