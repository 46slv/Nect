import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { blankDocument } from '../src/core.js';
import { createCompositionUi } from '../src/composition-ui.js';
import { createProjectFlows } from '../src/project-flows.js';
import { createShortcutRouter, GLOBAL_KEYDOWN_PRIORITY } from '../src/shortcut-router.js';

const sourceDir = fileURLToPath(new URL('../src/', import.meta.url));
const read = (name) => fs.readFileSync(sourceDir + name, 'utf8');

function keyEvent(key, extra = {}) {
  const event = {
    key,
    code: '',
    keyCode: 0,
    defaultPrevented: false,
    isComposing: false,
    repeat: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    preventDefault() {
      this.defaultPrevented = true;
    },
    stopPropagation() {},
    stopImmediatePropagation() {},
    target: {
      matches: () => false,
      closest: () => null,
      dataset: {},
    },
    ...extra,
  };
  return event;
}

test('extracted flow and shortcut modules declare their injected ctx contract', () => {
  const composition = createCompositionUi({});
  for (const name of [
    'renderCompositionTablist',
    'focusCompositionTab',
    'activateCompositionTab',
    'switchActiveComposition',
    'saveCompositionViewState',
    'restoreCompositionViewState',
    'renameCompositionDialog',
    'deleteCompositionDialog',
    'openCompositionImportDialog',
    'captureCompositionDeletionAuthority',
    'assertCompositionDeletionAuthority',
    'dispatchCompositionDeletion',
    'dispatchDeletedCompositionHistory',
    'installCompositionEvents',
  ])
    assert.equal(typeof composition[name], 'function', `composition-ui export ${name}`);

  const project = createProjectFlows({ isDesktop: () => false });
  for (const name of [
    'updateProjectThumbnail',
    'enterProjectManager',
    'leaveProjectManager',
    'runNewProjectFlow',
    'openProjectFileFlow',
    'saveProjectFlow',
    'showRecoveryCopies',
    'startRecoveryAcceptanceWhenReady',
    'registerProjectCloseGuard',
  ])
    assert.equal(typeof project[name], 'function', `project-flows export ${name}`);

  const shortcuts = createShortcutRouter({});
  for (const name of [
    'canvasMoveDetailsEscape',
    'osTextKeydown',
    'graphOverviewKeydown',
    'measurePointerKeydown',
    'measurePointerKeyup',
    'nodeGroupKeydown',
    'nodeContextMenuKeydown',
    'contextMenuKeyKeydown',
    'graphClipboardKeydown',
    'graphDuplicateKeydown',
    'viewportZoomKeydown',
    'nodeModifierKey',
    'gradientModifierKey',
    'globalKeydown',
    'globalCommandKeydown',
    'splitterKeydown',
    'shiftKeyup',
    'gridOpacityKeydown',
    'layerRowClipboardKeydown',
    'menuEscapeKeydown',
    'tabFocusKeydown',
    'repeaterAngleKeydown',
    'sourceNavEscapeKeydown',
    'pickerKeydown',
    'nodePickerShortcutKeydown',
    'nativeTextKeydown',
    'nativeTextKeyup',
  ])
    assert.equal(typeof shortcuts[name], 'function', `shortcut-router export ${name}`);
  assert.ok(Object.isFrozen(GLOBAL_KEYDOWN_PRIORITY));
  assert.equal(GLOBAL_KEYDOWN_PRIORITY[0], 'active-drag-cancel');
  assert.ok(
    GLOBAL_KEYDOWN_PRIORITY.indexOf('numeric-expression') <
      GLOBAL_KEYDOWN_PRIORITY.indexOf('escape'),
  );
  assert.ok(
    GLOBAL_KEYDOWN_PRIORITY.indexOf('escape') < GLOBAL_KEYDOWN_PRIORITY.indexOf('undo-redo'),
  );
});

test('composition view state round-trips through the injected store', () => {
  const doc = blankDocument();
  doc.layers = [{ id: 'layer-1', name: 'Layer 1', nodes: [{ id: 'node-1' }], locked: false }];
  let saved = null;
  const ctx = {
    app: { querySelector: () => null },
    compositionViewDefaults: () => ({
      activeLayer: 'layer-1',
      selected: 'node-1',
      selection: ['node-1'],
      artworkTarget: null,
      artworkSelection: [],
      pointSelection: { nodeId: null, ids: [] },
      pointFocus: null,
      selectedGuide: null,
      zoom: 1,
      canvasFit: true,
      pan: [0, 0],
      graphZoom: 1,
      graphFitInset: 0,
      graphScroll: [0, 0],
      tool: 'select',
      viewerState: { mode: 'artwork', slots: [] },
    }),
    session: { activeCompositionId: 'comp-1' },
    history: { doc },
    compositionViewStates: {
      save(id, state) {
        assert.equal(id, 'comp-1');
        saved = state;
      },
      restore(_id, _doc, defaults) {
        return {
          ...defaults,
          ...saved,
          selection: saved ? [...saved.selection] : defaults.selection,
          pan: saved ? [...saved.pan] : defaults.pan,
        };
      },
    },
    activeLayer: 'layer-1',
    selected: 'node-1',
    selection: new Set(['node-1']),
    artworkTarget: null,
    artworkSelection: new Set(),
    pointSelection: { nodeId: null, ids: new Set() },
    pointFocus: null,
    selectedGuide: null,
    zoom: 1.5,
    canvasFit: false,
    pan: [12, -8],
    graphZoom: 2,
    graphFitInset: 4,
    tool: 'select',
    viewerState: { mode: 'artwork', slots: [] },
  };
  const composition = createCompositionUi(ctx);
  const written = composition.saveCompositionViewState();
  assert.equal(written.zoom, 1.5);
  assert.deepEqual(written.pan, [12, -8]);
  assert.equal(written.selection[0], 'node-1');
  ctx.activeLayer = 'other';
  ctx.selected = null;
  ctx.selection = new Set();
  ctx.zoom = 1;
  ctx.pan = [0, 0];
  const graphScroll = composition.restoreCompositionViewState();
  assert.deepEqual(graphScroll, [0, 0]);
  assert.equal(ctx.activeLayer, 'layer-1');
  assert.equal(ctx.selected, 'node-1');
  assert.equal(ctx.zoom, 1.5);
  assert.deepEqual(ctx.pan, [12, -8]);
  assert.equal(ctx.tool, 'select');
});

test('project save flow commits through documents and reports status', async () => {
  const notifications = [];
  let statusCalls = 0;
  const calls = [];
  const ctx = {
    isDesktop: () => true,
    notify: (text) => notifications.push(text),
    updateDocumentStatus: () => statusCalls++,
    documents: {
      save: async (saveAs) => {
        calls.push(saveAs);
        return true;
      },
    },
  };
  const project = createProjectFlows(ctx);
  await project.saveProjectFlow(false);
  await project.saveProjectFlow(true);
  assert.deepEqual(calls, [false, true]);
  assert.deepEqual(notifications, ['Project saved', 'Project saved']);
  assert.ok(statusCalls >= 4);
});

test('global shortcut router preserves Escape and numeric-expression priority', () => {
  const log = [];
  const numericInputDrafts = new WeakSet();
  const remapOutputEdited = new WeakSet();
  const router = createShortcutRouter({
    drag: { behavior: { cancel: () => log.push('behavior-cancel') } },
    cancelInteraction: () => log.push('cancel-interaction'),
    editingControl: () => false,
    cancelPointSpacing: () => log.push('cancel-spacing'),
    cancelPointDelta: () => log.push('cancel-delta'),
    stagePointDelta: () => log.push('stage-delta'),
    applyPointDelta: () => log.push('apply-delta'),
    numericRegistry: {
      escapeRestore: () => log.push('native-escape-restore'),
      enterCommit: () => log.push('native-enter-commit'),
    },
    numericInputDrafts,
    remapOutputEdited,
    needsRender: false,
    scheduleRender: () => log.push('schedule-render'),
    notify: (text) => log.push('notify:' + text),
    nameEdit: null,
    artworkTarget: null,
    artworkSelection: new Set(),
    artworkDrag: () => false,
    directionDrag: () => false,
    deletionBusy: () => false,
    navigationBusy: () => false,
    lifecycle: {
      isTextComposing: () => false,
      setSpace: () => {},
      endDrag: () => {},
      endWiring: () => {},
    },
    render: () => log.push('render'),
    updateNavigation: () => {},
    selectionHistory: new WeakMap(),
    selected: null,
    selection: new Set(),
    pointSelection: { nodeId: null, ids: new Set() },
    characterEdit: null,
    history: { doc: blankDocument(), past: [] },
    session: { dispatch: () => ({}), state: {} },
    textDrafts: new Map(),
    isDesktop: () => false,
    cancelGridOpacity: () => {},
  });
  // 1. Active drag behavior owns Escape before numeric/DOM restoration.
  const dragEscape = keyEvent('Escape');
  router.globalKeydown(dragEscape);
  assert.equal(dragEscape.defaultPrevented, true);
  assert.deepEqual(log, ['cancel-interaction']);

  // 2. Numeric expression Escape restores the authored value via the registry.
  log.length = 0;
  const numericTarget = {
    dataset: { numericExpression: 'true' },
    type: 'text',
    value: '1+2',
    defaultValue: '1',
    inputMode: '',
    closest: () => null,
    matches: (selector) => selector.includes('input[type="number"]'),
    dispatchEvent: () => {},
    setSelectionRange: () => {},
  };
  const routerNoDrag = createShortcutRouter({
    drag: null,
    cancelInteraction: () => log.push('cancel-interaction'),
    editingControl: () => false,
    cancelPointSpacing: () => log.push('cancel-spacing'),
    cancelPointDelta: () => log.push('cancel-delta'),
    stagePointDelta: () => log.push('stage-delta'),
    applyPointDelta: () => log.push('apply-delta'),
    numericRegistry: {
      escapeRestore: () => log.push('native-escape-restore'),
      enterCommit: () => log.push('native-enter-commit'),
    },
    numericInputDrafts,
    remapOutputEdited,
    needsRender: false,
    scheduleRender: () => {},
    notify: (text) => log.push('notify:' + text),
    nameEdit: null,
    artworkTarget: null,
    artworkSelection: new Set(),
    artworkDrag: () => false,
    directionDrag: () => false,
    deletionBusy: () => false,
    navigationBusy: () => false,
    lifecycle: {
      isTextComposing: () => false,
      setSpace: () => {},
      endDrag: () => {},
      endWiring: () => {},
    },
    render: () => {},
    updateNavigation: () => {},
    selectionHistory: new WeakMap(),
    history: { doc: blankDocument(), past: [] },
    session: { dispatch: () => ({}), state: {} },
    textDrafts: new Map(),
  });
  const numericEscape = keyEvent('Escape', { target: numericTarget });
  routerNoDrag.globalKeydown(numericEscape);
  assert.equal(numericEscape.defaultPrevented, true);
  assert.deepEqual(log, ['native-escape-restore']);

  // 3. Point-spacing controls own Escape/Enter before numeric expression routing.
  log.length = 0;
  const pointSpacingTarget = {
    dataset: {},
    matches: (selector) => selector === '[data-point-spacing]',
    closest: () => null,
  };
  const spacingEscape = keyEvent('Escape', { target: pointSpacingTarget });
  routerNoDrag.globalKeydown(spacingEscape);
  assert.equal(spacingEscape.defaultPrevented, true);
  assert.deepEqual(log, ['cancel-spacing']);
});

test('measure key router retains Alt hold and Escape suppression', () => {
  const log = [];
  const ctx = {
    altMeasureHeld: false,
    measureEscapeSuppressed: false,
    drag: null,
    wiring: null,
    syncMeasureHover: () => log.push('sync'),
    clearMeasureHover: () => log.push('clear-hover'),
    clearMeasureDrag: () => log.push('clear-drag'),
  };
  const router = createShortcutRouter(ctx);
  router.measurePointerKeydown(keyEvent('Alt'));
  assert.equal(ctx.altMeasureHeld, true);
  assert.equal(ctx.measureEscapeSuppressed, false);
  assert.deepEqual(log, ['sync']);
  router.measurePointerKeydown(keyEvent('Escape'));
  assert.equal(ctx.measureEscapeSuppressed, true);
  assert.deepEqual(log, ['sync', 'clear-hover', 'clear-drag']);
  router.measurePointerKeyup(keyEvent('Alt'));
  assert.equal(ctx.altMeasureHeld, false);
  assert.equal(ctx.measureEscapeSuppressed, false);
  assert.deepEqual(log, ['sync', 'clear-hover', 'clear-drag', 'clear-hover']);
});

test('extracted modules never import main.js and the import graph has no new cycles', () => {
  for (const file of ['composition-ui.js', 'project-flows.js', 'shortcut-router.js']) {
    assert.doesNotMatch(read(file), /from\s+['"](?:\.\/)?main\.js['"]/);
  }
  const script = fileURLToPath(new URL('../scripts/check-import-cycles.mjs', import.meta.url));
  const output = execFileSync(process.execPath, [script], { encoding: 'utf8' });
  assert.match(output, /0 new cycles/);
});
