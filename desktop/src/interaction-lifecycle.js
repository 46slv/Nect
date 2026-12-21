// Single owner for global pointer, composition and transient interaction state.
// The module is pure/injected: it never imports main.js and only depends on the
// best-effort pointer capture primitive. Host UI effects (notify/render/Session
// cancellation) are supplied as callbacks so this owner stays testable headless.
import { capturePointer as capturePointerBestEffort } from './pointer-capture.js';

const NUMERIC_COMPOSITION_SELECTOR = 'input[type="number"], input[data-numeric-expression]';
const TEXT_COMPOSITION_SELECTOR =
  'textarea, input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="url"], input[type="tel"], input[type="password"], [contenteditable]:not([contenteditable="false"])';

export const isNumericCompositionTarget = (target) =>
  !!target?.matches?.(NUMERIC_COMPOSITION_SELECTOR);
export const isTextCompositionTarget = (target) => !!target?.matches?.(TEXT_COMPOSITION_SELECTOR);

function defaultState() {
  return {
    drag: null,
    wiring: null,
    penDraft: null,
    space: false,
    pointerActive: false,
    needsRender: false,
    pendingRender: null,
    composing: false,
    composingTarget: null,
    numericComposingInputs: new Set(),
  };
}

export function createInteractionLifecycle({
  doc = globalThis.document,
  win = doc?.defaultView || globalThis.window,
  app = doc?.getElementById?.('app') || doc?.body || null,
  state: externalState = null,
  notify = () => {},
  render = () => {},
  getState = () => null,
  setState = () => {},
  scheduleTimer = (fn, ms) => (win?.setTimeout ? win.setTimeout(fn, ms) : setTimeout(fn, ms)),
  cancelTimer = (id) => (win?.clearTimeout ? win.clearTimeout(id) : clearTimeout(id)),
  isRenderProtected = () => false,
  updateNavigation = () => {},
  onCancel = null,
  autoInstall = true,
  hooks = {},
} = {}) {
  const state = externalState || defaultState();
  if (!state.numericComposingInputs) state.numericComposingInputs = new Set();
  const pointerCaptures = new Map(); // element -> Set<pointerId>
  const compositionOwners = new Map(); // id -> { kind, matches, release, releaseAll, isComposing }
  const listeners = [];
  let cancelHandler = onCancel;
  let installed = false;

  function snapshot() {
    return {
      pointerActive: !!state.pointerActive,
      space: !!state.space,
      dragging: !!state.drag,
      wiring: !!state.wiring,
      penDraft: !!state.penDraft,
      composing: isTextComposing(),
      numericComposing: state.numericComposingInputs.size,
      needsRender: !!state.needsRender,
    };
  }
  function notifyState() {
    try {
      setState(snapshot());
    } catch (error) {
      notify(error?.message || String(error), true);
    }
  }

  // --- Pointer capture (best-effort, tracked per element/pointer) ---
  function trackCapture(element, pointerId) {
    if (!element || pointerId === undefined || pointerId === null) return;
    let ids = pointerCaptures.get(element);
    if (!ids) pointerCaptures.set(element, (ids = new Set()));
    ids.add(pointerId);
  }
  function releasePointer(element, pointerId) {
    if (!element) return false;
    const tracked = pointerCaptures.get(element);
    const ids = pointerId === undefined || pointerId === null ? [...(tracked || [])] : [pointerId];
    let released = false;
    for (const id of ids) {
      tracked?.delete(id);
      try {
        if (typeof element.hasPointerCapture === 'function') {
          if (element.hasPointerCapture(id)) {
            element.releasePointerCapture(id);
            released = true;
          }
        } else if (tracked && typeof element.releasePointerCapture === 'function') {
          element.releasePointerCapture(id);
          released = true;
        }
      } catch {
        /* Best effort: a detached host or ended pointer may reject release. */
      }
    }
    if (tracked && !tracked.size) pointerCaptures.delete(element);
    return released;
  }
  function releaseAll() {
    let released = 0;
    for (const element of [...pointerCaptures.keys()]) {
      const ids = [...(pointerCaptures.get(element) || [])];
      for (const id of ids) if (releasePointer(element, id)) released++;
      pointerCaptures.delete(element);
    }
    return released;
  }
  const hasNativePointerCapture = (element, pointerId) => !!element?.hasPointerCapture?.(pointerId);
  const hasPointerCapture = (element, pointerId) =>
    hasNativePointerCapture(element, pointerId) || !!pointerCaptures.get(element)?.has(pointerId);
  function getCapturedPointers() {
    return [...pointerCaptures].map(([element, ids]) => ({ element, pointerIds: [...ids] }));
  }
  function capturePointer(element, pointerId, { cancel = true } = {}) {
    const ok = capturePointerBestEffort(element, pointerId);
    if (!ok) {
      if (cancel) cancelInteraction('capture-failed', { render: true });
      return false;
    }
    trackCapture(element, pointerId);
    return true;
  }

  // --- Drag / wiring / pen / pointer / space state ---
  function beginDrag(drag) {
    state.drag = drag;
    state.pointerActive = true;
    notifyState();
    return drag;
  }
  function endDrag(reason = 'end') {
    const old = state.drag;
    state.drag = null;
    state.pointerActive = false;
    if (old) {
      releasePointer(old.capture, old.pointerId);
      hooks.onDragEnd?.(old, reason);
    }
    notifyState();
    return old;
  }
  function beginWiring(wire) {
    state.wiring = wire;
    state.pointerActive = true;
    notifyState();
    return wire;
  }
  function endWiring(reason = 'end') {
    const old = state.wiring;
    state.wiring = null;
    state.pointerActive = false;
    if (old) {
      releasePointer(old.capture, old.pointerId);
      hooks.onWiringEnd?.(old, reason);
    }
    notifyState();
    return old;
  }
  function beginPenDraft(draft) {
    state.penDraft = draft;
    notifyState();
    return draft;
  }
  function endPenDraft() {
    const old = state.penDraft;
    state.penDraft = null;
    notifyState();
    return old;
  }
  function beginPointer() {
    state.pointerActive = true;
    notifyState();
  }
  function endPointer() {
    const wasActive = !!state.pointerActive;
    state.pointerActive = false;
    if (state.needsRender) scheduleRender();
    notifyState();
    return wasActive;
  }
  function setSpace(active) {
    const next = !!active;
    if (state.space === next) return state.space;
    state.space = next;
    notifyState();
    return state.space;
  }

  // --- Render scheduling / protection ---
  function scheduleRender() {
    state.needsRender = true;
    if (state.pendingRender !== null) return;
    state.pendingRender = scheduleTimer(() => {
      state.pendingRender = null;
      if (state.pointerActive || isRenderProtected()) return;
      render();
    }, 0);
  }
  function markNeedsRender() {
    state.needsRender = true;
  }
  function clearRenderRequest() {
    state.needsRender = false;
    if (state.pendingRender !== null) {
      cancelTimer(state.pendingRender);
      state.pendingRender = null;
    }
  }
  function renderNow() {
    clearRenderRequest();
    render();
  }

  // --- Composition owners (text latch, per-input numeric latch, named owners) ---
  function pruneNumericComposing() {
    const set = state.numericComposingInputs;
    for (const input of set) if (!input?.isConnected) set.delete(input);
  }
  function isNumericComposing(input) {
    const set = state.numericComposingInputs;
    if (input === undefined) {
      pruneNumericComposing();
      return set.size > 0;
    }
    if (!set.has(input)) return false;
    if (input.isConnected === false) {
      set.delete(input);
      return false;
    }
    return true;
  }
  function isTextComposing() {
    if (state.composing || state.composingTarget) return true;
    for (const owner of compositionOwners.values())
      if (owner.kind !== 'numeric' && owner.isComposing?.()) return true;
    return false;
  }
  function anyComposing() {
    pruneNumericComposing();
    return isTextComposing() || state.numericComposingInputs.size > 0;
  }
  function beginComposition(target, kind) {
    const resolved =
      kind === 'numeric' || (kind === undefined && isNumericCompositionTarget(target))
        ? 'numeric'
        : 'text';
    if (resolved === 'numeric') state.numericComposingInputs.add(target);
    else {
      state.composing = true;
      state.composingTarget = target ?? null;
      state.space = false;
    }
    notifyState();
    return resolved;
  }
  function endComposition(target) {
    if (
      isNumericCompositionTarget(target) ||
      (target !== undefined && state.numericComposingInputs.delete(target))
    ) {
      if (target !== undefined) state.numericComposingInputs.delete(target);
      notifyState();
      return 'numeric';
    }
    const wasText = !!(state.composing || state.composingTarget);
    state.composing = false;
    state.composingTarget = null;
    notifyState();
    return wasText ? 'text' : null;
  }
  function resetCompositionState() {
    state.composing = false;
    state.composingTarget = null;
    state.numericComposingInputs.clear();
    notifyState();
  }
  function registerCompositionOwner(id, owner = {}) {
    compositionOwners.set(id, owner);
    return () => compositionOwners.delete(id);
  }
  function trackedCompositionTarget(node) {
    if (!node?.matches) return false;
    if (node.matches('textarea[data-text], textarea[data-os-text], [data-rename-name]'))
      return true;
    for (const owner of compositionOwners.values()) if (owner.matches?.(node)) return true;
    return false;
  }
  function resetCompositionAfterBlur(target, windowBlur = false) {
    const active = doc?.activeElement;
    if (windowBlur) state.numericComposingInputs.clear();
    else if (target) state.numericComposingInputs.delete(target);
    let clearedGlobal = false;
    const clearGlobalComposition = () => {
      if (!state.composing && !state.composingTarget) return false;
      state.composing = false;
      state.composingTarget = null;
      clearedGlobal = true;
      hooks.onGlobalCompositionCleared?.();
      if (state.needsRender) scheduleRender();
      return true;
    };
    // Release the text latch before owner cleanup so a pending commit or rename
    // is not rejected as GESTURE_ACTIVE by Session.busy().
    if (
      (state.composing || state.composingTarget) &&
      (trackedCompositionTarget(target) ||
        (windowBlur && trackedCompositionTarget(active)) ||
        (!windowBlur && target === state.composingTarget))
    )
      clearGlobalComposition();
    let released = false;
    for (const owner of compositionOwners.values())
      if (owner.release?.(target, windowBlur)) released = true;
    if (windowBlur)
      for (const owner of compositionOwners.values())
        if (owner.releaseAll?.(windowBlur)) released = true;
    hooks.onCompositionReset?.(target, { windowBlur, released, clearedGlobal });
    if (released && state.needsRender) scheduleRender();
    if (!state.composing && !state.composingTarget) {
      notifyState();
      return released || clearedGlobal;
    }
    const forceTextTargetReset =
      released ||
      trackedCompositionTarget(target) ||
      (windowBlur && trackedCompositionTarget(active));
    const textTarget = windowBlur
      ? isTextCompositionTarget(active)
      : target === state.composingTarget;
    if (windowBlur ? textTarget && !forceTextTargetReset : target !== state.composingTarget) {
      notifyState();
      return released || clearedGlobal;
    }
    clearGlobalComposition();
    notifyState();
    return released || clearedGlobal;
  }

  // --- Unified pointer / blur / visibility / cancel lifecycle ---
  function cancelInteraction(reason = 'cancel', options = {}) {
    const renderView = options.render !== false;
    const currentDrag = state.drag;
    const currentWiring = state.wiring;
    const hadActive = !!(currentDrag || currentWiring);
    let result;
    try {
      result = cancelHandler?.({
        reason,
        render: renderView,
        drag: currentDrag,
        wiring: currentWiring,
        ...options,
      });
    } catch (error) {
      notify(error?.message || String(error), true);
    } finally {
      if (state.drag === currentDrag) state.drag = null;
      if (state.wiring === currentWiring) state.wiring = null;
      releaseAll();
      if (hadActive) state.pointerActive = false;
      else endPointer();
      if (hadActive && state.needsRender && renderView) scheduleRender();
      notifyState();
    }
    return result;
  }
  function setCancelHandler(handler) {
    cancelHandler = handler;
  }
  function resetAll() {
    const oldDrag = state.drag,
      oldWiring = state.wiring,
      oldPenDraft = state.penDraft;
    state.drag = null;
    state.wiring = null;
    state.penDraft = null;
    state.space = false;
    state.pointerActive = false;
    state.composing = false;
    state.composingTarget = null;
    state.numericComposingInputs.clear();
    releaseAll();
    if (state.needsRender) scheduleRender();
    notifyState();
    return { drag: oldDrag, wiring: oldWiring, penDraft: oldPenDraft };
  }

  function handlePointerDown(event) {
    state.pointerActive = true;
    notifyState();
    hooks.onPointerDown?.(event);
  }
  function handlePointerUp(event) {
    state.pointerActive = false;
    if (state.needsRender) scheduleRender();
    const activeDrag = state.drag;
    if (activeDrag?.pointerId !== undefined && activeDrag.pointerId !== event.pointerId) {
      // A missed primary release must not leave a started drag blocking every key.
      // Secondary multi-touch releases still leave the primary drag intact.
      if (activeDrag.type === 'numeric' || (activeDrag.started && event.isPrimary !== false))
        cancelInteraction('pointer-up-mismatch', { render: true });
    }
    hooks.onPointerUp?.(event);
    notifyState();
  }
  function handlePointerCancel(event) {
    hooks.onPointerCancel?.(event);
    state.pointerActive = false;
    if (state.needsRender) scheduleRender();
    const pointerId = state.wiring?.pointerId ?? state.drag?.pointerId;
    if (pointerId !== undefined && pointerId !== event.pointerId) {
      // A secondary pointer cancel must not interrupt the primary drag. A primary
      // mismatch means the owning pointer release was missed, so cancel safely.
      if (
        state.drag &&
        (state.drag.type === 'numeric' || (state.drag.started && event.isPrimary !== false))
      )
        cancelInteraction('pointer-cancel-mismatch', { render: true });
      notifyState();
      return;
    }
    if (state.drag || state.wiring) cancelInteraction('pointer-cancel', { render: true });
    notifyState();
  }
  function handleLostPointerCapture(event) {
    if (state.drag?.pointerId === event.pointerId || state.wiring?.pointerId === event.pointerId)
      cancelInteraction('lost-pointer-capture', { render: true });
    hooks.onLostPointerCapture?.(event);
  }
  function handleWindowBlur() {
    hooks.onWindowBlur?.();
    state.space = false;
    cancelInteraction('window-blur', { render: true });
    state.pointerActive = false;
    state.numericComposingInputs.clear();
    resetCompositionAfterBlur(doc?.activeElement, true);
    if (state.needsRender) scheduleRender();
    updateNavigation();
    notifyState();
  }
  function handleVisibilityChange() {
    if (!doc?.hidden) return;
    hooks.onVisibilityHidden?.();
    state.space = false;
    cancelInteraction('visibility-hidden', { render: true });
    updateNavigation();
    notifyState();
  }
  function handleKeyUp(event) {
    if (event.code !== 'Space' && event.key !== ' ' && event.key !== 'Space') return;
    if (!state.space) return;
    state.space = false;
    hooks.onSpaceChange?.(false);
    updateNavigation();
    notifyState();
  }

  function install() {
    if (installed || !doc) return dispose;
    const on = (target, type, fn, capture = false) => {
      if (!target?.addEventListener) return;
      target.addEventListener(type, fn, capture);
      listeners.push([target, type, fn, capture]);
    };
    on(doc, 'pointerdown', handlePointerDown, true);
    on(doc, 'pointerup', handlePointerUp, true);
    on(doc, 'pointercancel', handlePointerCancel, true);
    on(doc, 'visibilitychange', handleVisibilityChange);
    on(doc, 'keyup', handleKeyUp);
    on(app, 'lostpointercapture', handleLostPointerCapture);
    on(win, 'blur', handleWindowBlur);
    installed = true;
    return dispose;
  }
  function dispose() {
    for (const [target, type, fn, capture] of listeners.splice(0))
      target.removeEventListener?.(type, fn, capture);
    installed = false;
  }

  if (autoInstall) install();

  return {
    state,
    snapshot,
    getState: () => getState(),
    capturePointer,
    releasePointer,
    releaseAll,
    hasPointerCapture,
    hasNativePointerCapture,
    getCapturedPointers,
    beginDrag,
    endDrag,
    beginWiring,
    endWiring,
    beginPenDraft,
    endPenDraft,
    beginPointer,
    endPointer,
    setSpace,
    scheduleRender,
    markNeedsRender,
    clearRenderRequest,
    renderNow,
    get needsRender() {
      return state.needsRender;
    },
    beginComposition,
    endComposition,
    pruneNumericComposing,
    resetCompositionAfterBlur,
    resetCompositionState,
    registerCompositionOwner,
    isTextComposing,
    isNumericComposing,
    anyComposing,
    cancelInteraction,
    setCancelHandler,
    resetAll,
    install,
    dispose,
  };
}
