// Global keyboard routing extracted from main.js. Every handler keeps its
// original target/capture/registration slot and stopImmediatePropagation
// guarantees; live UI state and host commands are injected through ctx.
import { expression, inverseCharacterDelta } from './core.js';
import { inverseAffineDelta } from './direct-selection.js';
import { wrapExtent } from './text-wrap.js';
import { GEOMETRY_REPEATER_ROTATION_SURFACE } from './parameter-surface.js';
import { commandShortcutForEvent, toolShortcutTarget } from './illustrator-shortcuts.js';

// Documented priority order inside the main global keydown router. The first
// matching stage owns the event, mirroring the historical early returns.
export const GLOBAL_KEYDOWN_PRIORITY = Object.freeze([
  'active-drag-cancel',
  'active-drag-block',
  'guide-drag-escape',
  'point-spacing',
  'point-delta',
  'numeric-expression',
  'rename-input',
  'f2-and-node-rename',
  'drag-modifiers',
  'drag-escape',
  'color-base-input',
  'navigation-escape',
  'artwork-drag-delete',
  'numeric-dom-escape',
  'character-escape',
  'text-draft',
  'editing-control-guard',
  'pen-draft',
  'delete-points',
  'direct-tool-delete',
  'point-arrows',
  'character-arrows',
  'artwork-arrows',
  'space-pan',
  'escape',
  'undo-redo',
  'delete-guide-artwork-node',
]);

export function createShortcutRouter(ctx) {
  const {
    app,
    current,
    notify,
    render,
    scheduleRender,
    editingControl,
    artworkDrag,
    directionDrag,
    numericRegistry,
    numericInputDrafts,
    remapOutputEdited,
    textDrafts,
    osTextDrafts,
    lifecycle,
    selectionHistory,
    nodeGroupView,
    layerClipboard,
    pairContext,
    characterContext,
    selectedNode,
    anyComposing,
    navigationBusy,
    navigationExcluded,
    deletionBusy,
    selectedPointIds,
    updateGraphOverview,
    updateGraphBounds,
    updateNavigation,
    syncMeasureHover,
    clearMeasureHover,
    clearMeasureDrag,
    cancelInteraction,
    cancelPointSpacing,
    cancelPointDelta,
    stagePointDelta,
    applyPointDelta,
    finishNameEdit,
    beginNameEdit,
    beginFolderNameEdit,
    commitOsText,
    finishPenDraft,
    discardPenDraft,
    commandChange,
    deleteArtwork,
    artworkMove,
    movePointer,
    moveGraphNodes,
    stepHistory,
    editGuides,
    updateCanvas,
    duplicateGraphNodes,
    copyGraphNodes,
    pasteGraphNodes,
    closeNodeContextMenu,
    openNodeContextMenu,
    openGraphBackgroundMenu,
    nodeGroupAction,
    fitGraph,
    fitArtboard,
    zoomGraph,
    zoomCanvas,
    fitCanvas,
    closeTransientPanels,
    cancelGridOpacity,
    duplicateFocusedLayer,
    runNewProjectFlow,
    runShortcutCommand,
    directPointContext,
    repeaterAngleContext,
    beginGraphGesture,
    sourceNavigationAction,
    openNodePicker,
    openFontPicker,
    settleNativeTextMovement,
    getNativeTextMovements,
    graphemeEditingAvailable,
  } = ctx;

  function tabFocusKeydown(event) {
    if (event.key !== 'Tab') return;
    ctx.tabFocusExpected = true;
    setTimeout(() => {
      ctx.tabFocusExpected = false;
    }, 0);
  }
  function repeaterAngleKeydown(event) {
    const control = event.target.closest?.('[data-repeater-angle]');
    if (!control || event.isComposing || anyComposing() || event.ctrlKey || event.metaKey) return;
    const direction = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const context = repeaterAngleContext(control);
    if (!context || deletionBusy() || ctx.variableAction || osTextDrafts.size) return;
    let token = beginGraphGesture(context.target);
    if (!token) return;
    try {
      token = ctx.session.dispatch({
        ...ctx.session.state,
        type: 'update-gesture',
        payload: {
          ...token,
          update: {
            value:
              context.q.value +
              direction *
                (event.altKey
                  ? GEOMETRY_REPEATER_ROTATION_SURFACE.edit.fineStep
                  : event.shiftKey
                    ? GEOMETRY_REPEATER_ROTATION_SURFACE.edit.coarseStep
                    : GEOMETRY_REPEATER_ROTATION_SURFACE.edit.step),
          },
        },
      });
      ctx.session.dispatch({ ...ctx.session.state, type: 'commit-gesture', payload: token });
    } catch (error) {
      ctx.session.dispatch({ ...ctx.session.state, type: 'cancel-gesture', payload: token });
      notify(error.message, true);
    }
    render();
  }
  function sourceNavEscapeKeydown(event) {
    if (
      event.key !== 'Escape' ||
      event.isComposing ||
      lifecycle.isTextComposing() ||
      !ctx.sourcePicker ||
      !event.target.closest?.('.source-navigation')
    )
      return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const cancel = app.querySelector('[data-source-nav="cancel"]');
    if (cancel) sourceNavigationAction(cancel);
  }
  function pickerKeydown(event) {
    if (event.isComposing || event.keyCode === 229 || lifecycle.isTextComposing()) return;
    const control = event.target.closest?.(
      '#add-node, [data-change-font], [data-font], [data-character-style="font"]',
    );
    if (!control || control.disabled || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key) && event.key.length !== 1)
      return;
    event.preventDefault();
    event.stopImmediatePropagation();
    control.id === 'add-node'
      ? openNodePicker()
      : openFontPicker(control, event.key.length === 1 && event.key !== ' ' ? event.key : '');
  }
  function nodePickerShortcutKeydown(event) {
    if (
      !(event.ctrlKey && event.code === 'Space') ||
      event.altKey ||
      event.shiftKey ||
      event.metaKey ||
      event.repeat ||
      event.isComposing ||
      event.keyCode === 229 ||
      lifecycle.isTextComposing() ||
      editingControl(event.target) ||
      event.target.closest('dialog')
    )
      return;
    event.preventDefault();
    event.stopImmediatePropagation();
    openNodePicker();
  }
  function nativeTextKeydown(event) {
    const el = event.target;
    if (!el.matches('textarea[data-text],textarea[data-os-text]')) return;
    settleNativeTextMovement(el);
    if (
      !graphemeEditingAvailable ||
      event.defaultPrevented ||
      event.isComposing ||
      event.keyCode === 229 ||
      lifecycle.isTextComposing() ||
      textDrafts.get(el.dataset.text)?.composition ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)
    )
      return;
    const before = { ...nativeTextSelection(el), raw: el.value, extend: event.shiftKey };
    getNativeTextMovements().set(el, before);
    // Run after each native default action, including held-key repeats.
    setTimeout(() => {
      if (getNativeTextMovements().get(el) === before) settleNativeTextMovement(el);
    }, 0);
  }
  function nativeTextKeyup(event) {
    if (event.target.matches('textarea[data-text],textarea[data-os-text]'))
      settleNativeTextMovement(event.target);
  }
  function nativeTextSelection(el) {
    return {
      start: el.selectionStart,
      end: el.selectionEnd,
      selectionDirection: el.selectionDirection,
    };
  }

  function canvasMoveDetailsEscape(event) {
    const details = event.target.closest?.('.canvas-move-details[open]');
    if (event.key !== 'Escape' || !details) return;
    event.preventDefault();
    event.stopPropagation();
    details.open = false;
  }
  function osTextKeydown(event) {
    const id = event.target.dataset.osText;
    if (!id || event.isComposing || event.keyCode === 229 || osTextDrafts.get(id)?.composing)
      return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      osTextDrafts.delete(id);
      render();
    } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      void commitOsText(id, event.target.value);
    }
  }
  function graphOverviewKeydown(event) {
    if (!event.target.closest('.graph-overview-map') || event.isComposing || anyComposing()) return;
    if (event.key === 'Escape' && !ctx.drag) {
      event.preventDefault();
      event.stopPropagation();
      ctx.graphOverviewOpen = false;
      updateGraphOverview();
      document.querySelector('[data-action="graph-overview"]').focus({ preventScroll: true });
    }
    const axis = {
      ArrowLeft: [-80, 0],
      ArrowRight: [80, 0],
      ArrowUp: [0, -80],
      ArrowDown: [0, 80],
    }[event.key];
    if (!axis) return;
    event.preventDefault();
    event.stopPropagation();
    if (navigationBusy() || ctx.penDraft || ctx.nameEdit) return;
    const viewport = document.querySelector('.graph-scroll');
    const scroll = [
      Math.max(0, viewport.scrollLeft + axis[0]),
      Math.max(0, viewport.scrollTop + axis[1]),
    ];
    updateGraphBounds(scroll);
    viewport.scrollLeft = scroll[0];
    viewport.scrollTop = scroll[1];
    updateGraphOverview(false);
  }
  function measurePointerKeydown(event) {
    if (event.key === 'Alt') {
      if (!event.repeat) {
        ctx.altMeasureHeld = true;
        ctx.measureEscapeSuppressed = false;
      }
      if (!ctx.drag && !ctx.wiring && ctx.altMeasureHeld) syncMeasureHover();
      return;
    }
    if (event.key === 'Escape') {
      if (ctx.altMeasureHeld) ctx.measureEscapeSuppressed = true;
      clearMeasureHover();
      clearMeasureDrag();
    }
  }
  function measurePointerKeyup(event) {
    if (event.key === 'Alt') {
      ctx.altMeasureHeld = false;
      ctx.measureEscapeSuppressed = false;
      clearMeasureHover();
    }
  }
  function nodeGroupKeydown(event) {
    if (
      !event.target.matches?.('[data-node-group-name]') ||
      event.isComposing ||
      nodeGroupView.composing
    )
      return;
    if (!['Enter', 'Escape'].includes(event.key)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat) return;
    const action = event.key === 'Escape' ? 'cancel' : nodeGroupView.groupId ? 'rename' : 'create';
    const button = document.querySelector(`[data-node-group-action="${action}"]`);
    if (button && !button.disabled) nodeGroupAction(button);
  }
  function nodeContextMenuKeydown(event) {
    if (!ctx.nodeContextMenu) return;
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeNodeContextMenu(true);
      return;
    }
    if (!ctx.nodeContextMenu.contains(event.target)) return;
    // A menu owns its keyboard input; do not trigger graph/global shortcuts.
    event.stopImmediatePropagation();
    const buttons = [...ctx.nodeContextMenu.querySelectorAll('button:not(:disabled)')];
    const index = buttons.indexOf(document.activeElement);
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? buttons.length - 1
            : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
      buttons[next]?.focus();
    } else if (['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      if (!event.repeat) buttons[index]?.click();
    }
  }
  function contextMenuKeyKeydown(event) {
    if (
      ctx.nodeContextMenu ||
      document.querySelector('dialog[open], .command-menu[open]') ||
      event.isComposing ||
      event.keyCode === 229 ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      editingControl(event.target) ||
      !(event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey))
    )
      return;
    const target = event.target.closest?.('.graph-scroll,.graph-pan-joystick');
    if (!target) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.repeat) return;
    // Entering the menu ends this view control's hold before the shared busy
    // guard runs. Never relax guards for authoring gestures or editable drafts.
    ctx.graphPanJoystick?.stop();
    const card = event.target.closest('.graph .node'),
      rect = (card || target).getBoundingClientRect();
    if (card) openNodeContextMenu(card.dataset.id, rect.left + 8, rect.top + 8);
    else openGraphBackgroundMenu(rect.left + 8, rect.top + 8);
  }
  function graphClipboardKeydown(event) {
    const key = event.key.toLowerCase();
    if (
      event.defaultPrevented ||
      !(event.ctrlKey || event.metaKey) ||
      event.shiftKey ||
      event.altKey ||
      !['a', 'c', 'v'].includes(key) ||
      navigationExcluded(event.target) ||
      !event.target.closest?.('.graph-scroll,.graph-toolbar,.graph-pan-joystick') ||
      event.isComposing ||
      event.keyCode === 229 ||
      anyComposing()
    )
      return;
    // Keep ordinary text Copy, including a native selected text range.
    if (key === 'c' && window.getSelection()?.toString()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat) return;
    if (key === 'a') {
      if (deletionBusy() || ctx.variableAction) return;
      ctx.selection = new Set(current().nodes.map((n) => n.id));
      if (!ctx.selection.has(ctx.selected)) ctx.selected = current().nodes[0]?.id || null;
      ctx.artworkTarget = null;
      ctx.artworkSelection = new Set();
      ctx.characterEdit = null;
      ctx.selectedGuide = null;
      ctx.pointSelection = { nodeId: null, ids: new Set() };
      window.getSelection()?.removeAllRanges();
      render();
      document.querySelector('.graph-scroll')?.focus({ preventScroll: true });
    } else if (key === 'c') copyGraphNodes();
    else pasteGraphNodes();
  }
  function graphDuplicateKeydown(event) {
    if (
      event.defaultPrevented ||
      !(event.ctrlKey || event.metaKey) ||
      event.shiftKey ||
      event.altKey ||
      event.key.toLowerCase() !== 'd' ||
      navigationExcluded(event.target) ||
      !event.target.closest?.('.graph-scroll,.graph-toolbar,.graph-pan-joystick')
    )
      return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (
      event.repeat ||
      event.isComposing ||
      event.keyCode === 229 ||
      deletionBusy() ||
      ctx.variableAction
    )
      return;
    if (ctx.selected && ctx.selection.has(ctx.selected)) duplicateGraphNodes(ctx.selected);
  }
  function viewportZoomKeydown(event) {
    if (
      navigationExcluded(event.target) ||
      event.isComposing ||
      event.keyCode === 229 ||
      anyComposing()
    )
      return;
    const viewport = event.target.closest(
      '.canvas-stage,.canvas-toolbar,.graph-scroll,.graph-toolbar,.graph-pan-joystick',
    );
    if (!viewport) return;
    const graph = viewport.matches('.graph-scroll,.graph-toolbar,.graph-pan-joystick');
    const modifier = event.ctrlKey || event.metaKey;
    const fit =
      !modifier &&
      event.shiftKey &&
      (event.code === 'Digit1' || event.key === '1' || event.key === '!');
    const fitSelection =
      graph &&
      !modifier &&
      event.shiftKey &&
      (event.code === 'Digit2' || event.key === '2' || event.key === '@');
    const actual = modifier && !event.shiftKey && event.key === '1';
    const zoomStep = !modifier && !event.altKey && ['+', '=', '-', '_'].includes(event.key);
    if (!fit && !fitSelection && !actual && !zoomStep) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (navigationBusy()) return;
    if (fit) graph ? fitGraph() : fitArtboard();
    else if (fitSelection) fitGraph(true);
    else if (graph)
      zoomGraph(actual ? 1 : ctx.graphZoom * (['+', '='].includes(event.key) ? 1.2 : 1 / 1.2));
    else zoomCanvas(actual ? 1 : ctx.zoom * (['+', '='].includes(event.key) ? 1.2 : 1 / 1.2));
  }
  function nodeModifierKey(event) {
    if (ctx.drag?.type !== 'node' || !['Control', 'Meta'].includes(event.key)) return;
    ctx.drag.snapBypass = event.ctrlKey || event.metaKey;
    if (ctx.drag.started) moveGraphNodes();
  }
  function gradientModifierKey(event) {
    if (ctx.drag?.type !== 'gradient-handle' || !['Shift', 'Alt'].includes(event.key)) return;
    if (ctx.drag.lastPointer) {
      ctx.drag.lastPointer.shiftKey = event.shiftKey;
      ctx.drag.lastPointer.altKey = event.altKey;
      movePointer({
        ...ctx.drag.lastPointer,
        shiftKey: event.shiftKey,
        altKey: event.altKey,
      });
    }
  }
  function globalKeydown(event) {
    // Priority 1: active drag behavior owns Escape and blocks shortcuts while active.
    if (
      ctx.drag?.behavior &&
      event.key === 'Escape' &&
      !event.isComposing &&
      event.keyCode !== 229
    ) {
      event.preventDefault();
      cancelInteraction();
      return;
    }
    if (ctx.drag?.behavior && ctx.drag.started) {
      event.preventDefault();
      return;
    }
    // Priority 2: guide drag Escape over an editing control.
    if (ctx.drag?.type === 'guide' && event.key === 'Escape' && editingControl(event.target)) {
      event.preventDefault();
      cancelInteraction();
      return;
    }
    // Priority 3: numeric point inputs own Escape/Enter before generic routing.
    if (
      event.target.matches?.('[data-point-spacing]') &&
      !event.isComposing &&
      event.keyCode !== 229
    ) {
      if (event.key === 'Escape') {
        event.preventDefault();
        cancelPointSpacing();
      }
      if (event.key === 'Enter') event.preventDefault();
      return;
    }
    if (
      event.target.matches?.('[data-point-delta-axis]') &&
      !event.isComposing &&
      event.keyCode !== 229
    ) {
      if (event.key === 'Escape') {
        event.preventDefault();
        cancelPointDelta();
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        stagePointDelta(event.target);
        applyPointDelta(event.target.dataset.node);
        return;
      }
    }
    // Priority 4: numeric expression drafting and Enter/Escape commitment.
    const numericExpressionInput =
      !(ctx.drag?.type === 'numeric' && ctx.drag.started) &&
      !event.target.closest?.('.new-project-dialog') &&
      !event.target.matches?.('[data-point-delta-axis]') &&
      !event.target.matches?.('[data-point-spacing]') &&
      event.target.matches?.('input[type="number"], input[data-numeric-expression]');
    if (
      numericExpressionInput &&
      !event.isComposing &&
      event.key.length === 1 &&
      /[+\-*\/%().]/.test(event.key) &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      // Native number controls reject operators before the draft can reach the
      // shared change/command path. Keep the control's number semantics until a
      // draft actually needs expression syntax.
      event.preventDefault();
      const value = event.target.value;
      event.target.dataset.numericExpression = 'true';
      numericInputDrafts.add(event.target);
      event.target.type = 'text';
      event.target.inputMode = 'decimal';
      event.target.value = `${value}${event.key}`;
      event.target.setSelectionRange(event.target.value.length, event.target.value.length);
    }
    if (
      numericExpressionInput &&
      event.key === 'Escape' &&
      !event.isComposing &&
      event.keyCode !== 229
    ) {
      event.preventDefault();
      numericRegistry.escapeRestore(event.target);
      return;
    }
    if (
      numericExpressionInput &&
      event.key === 'Enter' &&
      !event.isComposing &&
      event.keyCode !== 229
    ) {
      const input = event.target;
      const source = input.value.trim();
      if (source && /[+\-*\/%()]/.test(source)) {
        event.preventDefault();
        try {
          input.value = String(expression(source, undefined, false, Number(input.defaultValue)));
          input.type = 'number';
          delete input.dataset.numericExpression;
          input.dispatchEvent(new window.Event('change', { bubbles: true }));
        } catch (error) {
          input.value = input.defaultValue;
          input.type = 'number';
          delete input.dataset.numericExpression;
          numericInputDrafts.delete(input);
          remapOutputEdited.delete(input);
          if (ctx.needsRender) scheduleRender();
          notify('Invalid calculation', true);
        }
        return;
      }
      // Every numeric control commits its draft through the shared registry on Enter.
      event.preventDefault();
      if (input.type !== 'number' || input.dataset.numericExpression !== undefined) {
        const raw = input.value;
        delete input.dataset.numericExpression;
        input.type = 'number';
        input.inputMode = '';
        if (raw.trim() && Number.isFinite(Number(raw))) input.value = String(Number(raw));
      }
      numericRegistry.enterCommit(input, event);
      return;
    }
    // Priority 5: rename inputs and F2 entry points.
    if (event.target.matches?.('[data-rename-name]')) {
      if (event.isComposing || event.keyCode === 229 || ctx.nameEdit?.composing) return;
      if (event.key === 'Enter' || event.key === 'Escape') {
        event.preventDefault();
        if (ctx.nameEdit) ctx.nameEdit.value = event.target.value;
        finishNameEdit(event.key === 'Enter');
      }
      return;
    }
    if (event.key === 'F2' && ctx.artworkTarget && event.target.matches?.('.canvas-stage')) {
      event.preventDefault();
      if (ctx.artworkSelection.size > 1) notify('Select one artwork to rename.', true);
      else beginNameEdit(ctx.artworkTarget);
      return;
    }
    if (event.key === 'F2' && event.target.closest?.('[data-folder-name]')) {
      event.preventDefault();
      beginFolderNameEdit(event.target.closest('[data-folder-name]').dataset.folderName);
      return;
    }
    if (
      event.key === 'F2' ||
      (event.key === 'Enter' && event.target.matches?.('[data-rename-node]'))
    ) {
      const title = event.target.closest?.('[data-rename-node], [data-select-layer]');
      if (title) {
        event.preventDefault();
        beginNameEdit(title.dataset.selectLayer || current().id, title.dataset.renameNode || null);
        return;
      }
    }
    // Priority 6: active gesture modifiers and Escape cancellation.
    if (directionDrag() && event.key === 'Shift') {
      if (ctx.drag.lastPointer)
        movePointer({ ...ctx.drag.lastPointer, shiftKey: true, altKey: event.altKey });
      return;
    }
    if (ctx.drag?.type === 'node' && event.key === 'Shift') {
      ctx.drag.shiftKey = true;
      moveGraphNodes();
      return;
    }
    if (ctx.drag?.type === 'path-insert' && event.key === 'Escape') {
      event.preventDefault();
      cancelInteraction();
      return;
    }
    if (ctx.drag?.type === 'text-wrap-resize' && event.key === 'Escape') {
      event.preventDefault();
      cancelInteraction();
      return;
    }
    if (['numeric', 'repeater-angle'].includes(ctx.drag?.type) && event.key === 'Escape') {
      event.preventDefault();
      cancelInteraction();
      return;
    }
    if ((ctx.drag?.type === 'numeric' && ctx.drag.started) || ctx.drag?.type === 'repeater-angle') {
      event.preventDefault();
      return;
    }
    if (
      event.target.matches?.('[data-base], [data-color-base]') &&
      !event.isComposing &&
      event.keyCode !== 229
    ) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.target.value = event.target.defaultValue;
        event.target.blur();
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        event.target.dispatchEvent(new window.Event('change', { bubbles: true }));
        return;
      }
    }
    if (
      [
        'pan',
        'graph-pan',
        'graph-marquee',
        'canvas-marquee',
        'direct-marquee',
        'graph-overview',
      ].includes(ctx.drag?.type) &&
      event.key === 'Escape'
    ) {
      // Navigation is view-only: stop at the current offset without undo or selection changes.
      event.preventDefault();
      cancelInteraction();
      return;
    }
    if (
      [
        'character',
        'artwork',
        'position-controller',
        'shape',
        'point',
        'remap',
        'transform',
        'object-resize',
        'gradient-handle',
        'corner-handle',
        'point-handles',
        'path-unit',
      ].includes(ctx.drag?.type) &&
      event.key === 'Escape'
    ) {
      event.preventDefault();
      cancelInteraction();
      return;
    }
    if (
      (artworkDrag() && event.key === 'Delete') ||
      [
        'transform',
        'object-resize',
        'gradient-handle',
        'corner-handle',
        'point-handles',
        'path-unit',
      ].includes(ctx.drag?.type)
    ) {
      // A pending direct manipulation owns its document snapshot. Do not let
      // Delete interleave a second document action. Transform handles also block
      // history/tool shortcuts; artwork tools keep their existing cancel-and-switch behavior.
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    // Priority 7: numeric DOM controls restore their authored value on Escape.
    if (event.key === 'Escape' && event.target.dataset?.arrangementGap) {
      const n = current().nodes.find((n) => n.id === event.target.dataset.arrangementGap);
      event.target.value = String(n?.characterArrangement?.gap ?? 10);
      event.preventDefault();
      return;
    }
    if (event.key === 'Escape' && event.target.dataset?.textWrapWidth) {
      const n = current().nodes.find((n) => n.id === event.target.dataset.textWrapWidth);
      event.target.value = String(wrapExtent(n.textWrap));
      event.preventDefault();
      return;
    }
    if (event.key === 'Escape' && event.target.dataset?.characterKerning !== undefined) {
      const pair = pairContext();
      event.target.value = pair?.manual ? String(pair.value) : '';
      event.preventDefault();
      return;
    }
    if (event.key === 'Escape' && event.target.dataset?.textLeadingValue) {
      const n = current().nodes.find((n) => n.id === event.target.dataset.textLeadingValue);
      event.target.value = String(n.leading.value);
      event.preventDefault();
      return;
    }
    if (
      event.key === 'Escape' &&
      event.target.matches?.(
        '[data-character-transform], [data-character-axis], [data-character-style]',
      )
    ) {
      const input = event.target,
        context = characterContext();
      if (context) {
        const property = input.dataset.characterTransform || input.dataset.characterStyle,
          axis = Number(input.dataset.characterAxis);
        const values = (
          input.dataset.characterStyle ? context.typographySelected : context.selected
        ).map((g) => (property ? g[property] : g.offset[axis]));
        input.value = values.some((v) => v !== values[0])
          ? ''
          : String(
              (values[0] ?? (property === 'scale' ? 1 : 0)) *
                (['width', 'height'].includes(input.dataset.characterStyle) ? 100 : 1),
            );
        if (input.dataset.characterStyle === 'font')
          input.value = values.some((v) => v !== values[0]) ? '__mixed' : values[0];
      }
      event.preventDefault();
      return;
    }
    // Priority 8: textarea drafts cancel with Escape, commit with Ctrl/Cmd+Enter.
    if (
      event.target.matches?.('textarea[data-text]') &&
      !event.isComposing &&
      !lifecycle.isTextComposing() &&
      !textDrafts.get(event.target.dataset.text)?.composition
    ) {
      if (event.key === 'Escape') {
        const draft = textDrafts.get(event.target.dataset.text);
        if (draft)
          ctx.session.dispatch({
            ...ctx.session.state,
            type: 'cancel-text-draft',
            payload: { draftId: draft.state.draftId },
          });
        textDrafts.delete(event.target.dataset.text);
        ctx.textPreview = null;
        ctx.canvasTextEdit = null;
        event.target.value =
          current().nodes.find((n) => n.id === event.target.dataset.text)?.text || '';
        event.preventDefault();
        event.stopImmediatePropagation();
        render();
        if (/^Missing glyphs in selected font/.test(ctx.message)) notify('Ready');
        return;
      }
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        event.target.dispatchEvent(new Event('change', { bubbles: true }));
        document.querySelector('.canvas-stage').focus({ preventScroll: true });
        return;
      }
    }
    // Priority 9: editable controls and IME composers keep native ownership.
    if (
      editingControl(event.target) ||
      event.target.closest('dialog') ||
      event.isComposing ||
      event.keyCode === 229 ||
      lifecycle.isTextComposing()
    )
      return;
    // Priority 10: Pen draft owns Escape/Enter and Undo.
    if (
      ctx.penDraft &&
      (event.key === 'Escape' ||
        (event.key === 'Enter' && !event.target.closest('button,[role="button"],a,summary')))
    ) {
      event.preventDefault();
      finishPenDraft();
      return;
    }
    if (ctx.penDraft && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) {
        notify('Finish or cancel the draft path before Redo');
        return;
      }
      discardPenDraft();
      notify('Draft path cancelled');
      render();
      document.querySelector('.canvas-stage').focus({ preventScroll: true });
      return;
    }
    // Priority 11: Delete/Backspace point, artwork and node targeting.
    if (
      ['Delete', 'Backspace'].includes(event.key) &&
      event.target.matches?.('.canvas-stage') &&
      event.repeat
    ) {
      event.preventDefault();
      return;
    }
    if (
      ['Delete', 'Backspace'].includes(event.key) &&
      event.target.matches?.('.canvas-stage') &&
      ctx.pointSelection.ids.size
    ) {
      // Point selection owns both delete keys, including rejected/generated
      // targets. Never let these keys cascade into whole-node/artwork deletion.
      event.preventDefault();
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || deletionBusy()) return;
      const n = current().nodes.find((node) => node.id === ctx.pointSelection.nodeId);
      if (!n || !['Curve', 'Multi Path'].includes(n.type)) {
        notify('Select an editable source path to delete points', true);
        return;
      }
      commandChange(
        'delete-point',
        { nodeId: n.id, pointIds: [...ctx.pointSelection.ids] },
        'Selected points removed',
      );
      document.querySelector('.canvas-stage')?.focus({ preventScroll: true });
      return;
    }
    if (
      ctx.tool === 'direct' &&
      ['Delete', 'Backspace'].includes(event.key) &&
      !event.target.closest('.graph-scroll')
    ) {
      event.preventDefault();
      notify('Select points to delete');
      return;
    }
    // Priority 12: arrow-key nudges for points, characters and artwork.
    if (
      event.target.matches?.('.canvas-stage') &&
      ctx.pointSelection.ids.size &&
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)
    ) {
      event.preventDefault();
      if (
        ctx.drag ||
        ctx.penDraft ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        deletionBusy()
      )
        return;
      const n = current().nodes.find((node) => node.id === ctx.pointSelection.nodeId),
        context = directPointContext(n);
      if (!n || (context && (!context.supported || context.locked))) {
        notify(context?.reason || 'Select an editable source path', true);
        return;
      }
      const step = event.shiftKey ? 10 : 1,
        world = [
          event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0,
          event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0,
        ];
      try {
        const delta = context?.matrix ? inverseAffineDelta(context.matrix, world) : world;
        commandChange(
          'translate-points',
          { nodeId: n.id, pointIds: [...ctx.pointSelection.ids], delta },
          'Selected points moved',
        );
        document.querySelector('.canvas-stage')?.focus({ preventScroll: true });
      } catch (error) {
        notify(error.message, true);
      }
      return;
    }
    if (
      ctx.tool === 'direct' &&
      event.target.matches?.('.canvas-stage') &&
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)
    ) {
      event.preventDefault();
      return;
    }
    if (['Delete', 'Backspace'].includes(event.key) && deletionBusy()) {
      event.preventDefault();
      return;
    }
    if (
      ctx.characterEdit &&
      event.target.closest('.canvas-stage') &&
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)
    ) {
      event.preventDefault();
      if (ctx.drag) return;
      const context = characterContext();
      if (!context?.occurrence || !context.selected.length) return;
      try {
        const step = event.shiftKey ? 10 : 1,
          delta = inverseCharacterDelta(context.occurrence.matrix, [
            event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0,
            event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0,
          ]);
        commandChange(
          'set-character-offsets',
          {
            nodeId: context.n.id,
            changes: Object.fromEntries(
              context.selected.map((g) => [g.id, g.offset.map((v, i) => v + delta[i])]),
            ),
          },
          'Character positions updated',
        );
        document.querySelector('.canvas-stage').focus({ preventScroll: true });
      } catch (err) {
        notify(err.message, true);
      }
      return;
    }
    if (
      event.target.matches?.('.canvas-stage') &&
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key) &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !ctx.characterEdit &&
      !document.querySelector('dialog[open]') &&
      !navigationBusy()
    ) {
      if (!ctx.artworkTarget) return;
      event.preventDefault();
      const resolved = artworkMove();
      if (!resolved.supported) {
        notify(resolved.reason, true);
        return;
      }
      const step = event.shiftKey ? 10 : 1,
        delta = [
          event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0,
          event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0,
        ];
      // No asynchronous work or document mutation intervenes before this write.
      // The next preview/key/commit still resolves independently from live state.
      const priorUI = ctx.selectionSnapshot();
      const oldPast = ctx.history.past.at(-1);
      commandChange(
        'translate-artworks',
        { layerIds: [...ctx.artworkSelection], delta },
        'Artwork position updated',
      );
      if (ctx.history.past.at(-1) !== oldPast) {
        selectionHistory.set(ctx.history.past.at(-1), priorUI);
        selectionHistory.set(ctx.history.doc, ctx.selectionSnapshot());
      }
      document.querySelector('.canvas-stage').focus({ preventScroll: true });
      return;
    }
    // Priority 13: Space pan and global Escape.
    if (event.code === 'Space' && !event.target.closest('button,[role="button"]')) {
      // A busy surface must not fall through to the browser's Space-to-scroll action.
      if (event.target.closest('.canvas-stage,.graph-scroll')) event.preventDefault();
      if (!navigationBusy()) lifecycle.setSpace(true);
      updateNavigation();
    }
    if (event.key === 'Escape') {
      // Let the drawer's bubble handler dismiss its own surface. Rendering here
      // detaches focus and rebinds that handler before the event can reach it.
      if (
        !ctx.drag &&
        !ctx.wiring &&
        event.target.closest('[data-drawer-side], .workspace-panel-bar')
      )
        return;
      ctx.characterEdit = null;
      // Node cancellation renders once below, after the common Escape cleanup.
      cancelInteraction(ctx.drag?.type !== 'node');
      ctx.layoutDraft = null;
      ctx.layoutPreview = false;
      lifecycle.endDrag('escape');
      ctx.snapMatches = [];
      ctx.selectedGuide = null;
      lifecycle.endWiring('escape');
      ctx.tool = 'select';
      ctx.penId = null;
      render();
    }
    // Priority 14: Undo/Redo, guide and artwork/node Delete.
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      const graphScroll = stepHistory(event.shiftKey);
      render(false, null, graphScroll);
    }
    if (event.key === 'Delete' && ctx.selectedGuide) {
      const result = editGuides('delete-guide', { guideId: ctx.selectedGuide });
      if (result) {
        ctx.selectedGuide = null;
        render();
      }
      return;
    }
    if (event.key === 'Delete' && ctx.artworkTarget) {
      // Whole-artwork deletion is explicit, focused and independent of move support.
      // Clearing selection after success prevents a held/repeated Delete cascading.
      if (
        event.target.matches?.('.canvas-stage') &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        event.preventDefault();
        if (ctx.artworkSelection.size > 1)
          notify('Select one artwork to delete, or use an explicit Delete layer row action.', true);
        else if (!event.repeat) deleteArtwork(ctx.artworkTarget);
      }
      return;
    }
    if (['Delete', 'Backspace'].includes(event.key) && event.target.closest?.('.graph-scroll')) {
      event.preventDefault();
      if (event.repeat || current().locked || deletionBusy()) return;
      const nodeIds = current()
        .nodes.filter(
          (n) => ctx.selection.has(n.id) && !['Output', 'Image Output'].includes(n.type),
        )
        .map((n) => n.id);
      if (!nodeIds.length) {
        notify('Select a node other than Output to delete');
        return;
      }
      if (
        nodeIds.length &&
        commandChange('delete-nodes', { nodeIds }, 'Selected nodes deleted', true)
      ) {
        ctx.selection.clear();
        ctx.selected = null;
        ctx.pointSelection = { nodeId: null, ids: new Set() };
        render();
      }
      return;
    }
    if (event.key === 'Delete' && !['Output', 'Image Output'].includes(selectedNode()?.type))
      document.querySelector(`[data-delete="${ctx.selected}"]`)?.click();
  }
  function globalCommandKeydown(event) {
    if (
      editingControl(event.target) ||
      event.target.closest('dialog') ||
      document.querySelector('dialog[open]') ||
      event.isComposing ||
      event.keyCode === 229 ||
      lifecycle.isTextComposing() ||
      event.repeat
    )
      return;
    if (event.ctrlKey || event.metaKey) {
      if (event.key.toLowerCase() === 'n' && !event.shiftKey && !event.altKey) {
        if (document.querySelector('dialog[open]')) return;
        event.preventDefault();
        if (ctx.projectManagerActive) void runNewProjectFlow({ fromManager: true });
        else document.querySelector('[data-action="new"]')?.click();
        return;
      }
      if (ctx.projectManagerActive) return;
      if (event.key.toLowerCase() === 's') {
        event.preventDefault();
        document.querySelector(`[data-action="${event.shiftKey ? 'save-as' : 'save'}"]`)?.click();
      }
      if (event.key.toLowerCase() === 'o') {
        event.preventDefault();
        document.querySelector('[data-action="open"]')?.click();
      }
      if (!ctx.penDraft && !ctx.drag && !ctx.wiring) {
        const shortcut = commandShortcutForEvent(event);
        if (shortcut) {
          event.preventDefault();
          runShortcutCommand(shortcut);
        }
      }
      return;
    }
    if (ctx.projectManagerActive) return;
    if (event.altKey) return;
    const toolKey = event.key.toLowerCase();
    if (ctx.penDraft && ['i', 'm', 'l'].includes(toolKey)) return;
    const target = toolShortcutTarget(toolKey);
    if (target) document.querySelector(`[data-tool="${target}"]`)?.click();
  }
  function splitterKeydown(event) {
    if (event.target.matches('.splitter') && ['ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      ctx.graphHeight = Math.max(
        18,
        Math.min(75, ctx.graphHeight + (event.key === 'ArrowUp' ? 5 : -5)),
      );
      document.querySelector('.graph-panel').style.height = ctx.graphHeight + '%';
      fitCanvas();
    }
  }
  function shiftKeyup(event) {
    if (directionDrag() && event.key === 'Shift') {
      ctx.drag.axis = null;
      ctx.drag.direction = null;
      if (ctx.drag.lastPointer)
        movePointer({ ...ctx.drag.lastPointer, shiftKey: false, altKey: event.altKey });
    }
    if (ctx.drag?.type === 'node' && event.key === 'Shift') {
      ctx.drag.shiftKey = false;
      ctx.drag.direction = null;
      moveGraphNodes();
    }
  }
  function gridOpacityKeydown(event) {
    if (event.key === 'Escape' && event.target.matches('[data-grid-opacity]')) cancelGridOpacity();
  }
  function layerRowClipboardKeydown(event) {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.isComposing || event.repeat)
      return;
    if (event.target.closest?.('input, textarea, select, [contenteditable="true"], dialog')) return;
    const row = event.target.closest?.('[data-layer]');
    if (!row || !app.contains(row)) return;
    const layerId = row.dataset.layer;
    if (event.key.toLowerCase() === 'c') {
      if (!ctx.session.hasLayer(ctx.session.activeCompositionId, layerId)) return;
      event.preventDefault();
      try {
        if (ctx.compositionActionBusy())
          throw Error('Finish or cancel the current edit before copying');
        layerClipboard.copy({
          owner: ctx.session,
          generation: ctx.documents.generation,
          compositionId: ctx.session.activeCompositionId,
          layerId,
        });
        notify('Layer copied');
      } catch (error) {
        notify(error.message, true);
      }
    } else if (event.key.toLowerCase() === 'v' && layerClipboard.hasCopy) {
      event.preventDefault();
      const context = {
        owner: ctx.session,
        generation: ctx.documents.generation,
        compositionId: ctx.session.activeCompositionId,
      };
      const sourceId = layerClipboard.source(context),
        token = layerClipboard.token(context);
      if (!sourceId || !token) {
        notify('Copied Layer is unavailable in this Composition', true);
        return;
      }
      duplicateFocusedLayer(sourceId, token);
    } else if (event.key.toLowerCase() === 'd') {
      event.preventDefault();
      duplicateFocusedLayer(layerId);
    }
  }
  function menuEscapeKeydown(event) {
    // Modal dialogs own Escape. An open File menu underneath an unsaved-changes
    // dialog must not cancel the browser's native dialog close action.
    if (
      event.key !== 'Escape' ||
      event.defaultPrevented ||
      event.isComposing ||
      lifecycle.isTextComposing() ||
      event.keyCode === 229 ||
      editingControl(event.target) ||
      event.target.closest?.('dialog[open]')
    )
      return;
    const open = [...document.querySelectorAll('.command-menu[open]')];
    if (!open.length && !ctx.gridOpen && !ctx.layoutOpen && !ctx.guidesOpen) return;
    event.preventDefault();
    open.forEach((menu) => (menu.open = false));
    if (open.length) open[0].querySelector('summary')?.focus();
    if (ctx.gridOpen || ctx.layoutOpen || ctx.guidesOpen) {
      closeTransientPanels();
      render();
    }
  }

  return {
    tabFocusKeydown,
    repeaterAngleKeydown,
    sourceNavEscapeKeydown,
    pickerKeydown,
    nodePickerShortcutKeydown,
    nativeTextKeydown,
    nativeTextKeyup,
    canvasMoveDetailsEscape,
    osTextKeydown,
    graphOverviewKeydown,
    measurePointerKeydown,
    measurePointerKeyup,
    nodeGroupKeydown,
    nodeContextMenuKeydown,
    contextMenuKeyKeydown,
    graphClipboardKeydown,
    graphDuplicateKeydown,
    viewportZoomKeydown,
    nodeModifierKey,
    gradientModifierKey,
    globalKeydown,
    globalCommandKeydown,
    splitterKeydown,
    shiftKeyup,
    gridOpacityKeydown,
    layerRowClipboardKeydown,
    menuEscapeKeydown,
  };
}
