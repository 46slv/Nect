import test from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { document as makeDocument, CommandSession, serialize } from '../src/core.js';
import { createWorkspacePanels } from '../src/workspace-panels.js';
import { WORKSPACE_SURFACES, createWorkspaceSurfaceAdapters } from '../src/workspace-surfaces.js';

const markup = `<div class="workspace"><nav class="tools"></nav><main class="middle"><div class="canvas-wrap"><div class="canvas-stage"></div><div class="node-viewers"></div></div><section class="graph-panel"></section></main><aside class="right"><section class="layers"></section><section class="alignment-panel"></section><section class="shared-colors-panel"></section><section class="inspector"></section></aside></div>`;

test('invalid registration fails before DOM and preference mutation', () => {
  const win = new Window(),
    root = win.document.createElement('div');
  root.innerHTML = markup;
  win.document.body.append(root);
  let writes = 0;
  const adapters = createWorkspaceSurfaceAdapters({
    getAssetPanel: () => null,
    onAssets() {},
    onAlign() {},
  });
  const storage = { getItem: () => null, setItem: () => writes++ };
  const before = root.innerHTML;
  for (const [declarations, bindings] of [
    [[...WORKSPACE_SURFACES, WORKSPACE_SURFACES[0]], adapters],
    [WORKSPACE_SURFACES, { ...adapters, assets: { open: 42 } }],
    [WORKSPACE_SURFACES, { ...adapters, assets: adapters.layers }],
    [WORKSPACE_SURFACES, { ...adapters, assets: { ...adapters.assets, canRetreat: 'yes' } }],
    [WORKSPACE_SURFACES, { ...adapters, colors: { ...adapters.colors, canDeactivate: true } }],
    [WORKSPACE_SURFACES, { ...adapters, unknown: adapters.layers }],
    [
      WORKSPACE_SURFACES.map((entry) =>
        entry.id === 'inspector' ? { ...entry, toolsShelf: '' } : entry,
      ),
      adapters,
    ],
    [
      WORKSPACE_SURFACES.map((entry) =>
        entry.id === 'inspector' ? { ...entry, selector: undefined } : entry,
      ),
      adapters,
    ],
    [
      WORKSPACE_SURFACES.map((entry) =>
        entry.id === 'colors' ? { ...entry, toolsShelf: 'Colors' } : entry,
      ),
      adapters,
    ],
    [
      WORKSPACE_SURFACES.map((entry) =>
        entry.id === 'assets' ? { ...entry, toolsShelf: 'Assets' } : entry,
      ),
      adapters,
    ],
    [[...WORKSPACE_SURFACES, { id: 'unknown', side: 'left', label: 'Unknown' }], adapters],
    [
      WORKSPACE_SURFACES.map((entry) =>
        entry.id === 'layers' ? { ...entry, selector: '[' } : entry,
      ),
      adapters,
    ],
  ])
    assert.throws(
      () => createWorkspacePanels({ declarations, adapters: bindings, storage }),
      /Invalid|Unknown/,
    );
  assert.equal(root.innerHTML, before);
  assert.equal(writes, 0);
  win.happyDOM.abort();
});

test('right rail keeps three independent single-panel declarations without split state', () => {
  const right = WORKSPACE_SURFACES.filter((entry) => entry.side === 'right');
  assert.deepEqual(
    right.map((entry) => [entry.id, entry.label, entry.selector]),
    [
      ['layers', 'Toggle Layers panel', '.layers'],
      ['align', 'Toggle Alignment panel', '.alignment-panel'],
      ['inspector', 'Toggle Inspector panel', '.inspector'],
    ],
  );
  assert.ok(WORKSPACE_SURFACES.every((entry) => !('coVisible' in entry) && !('split' in entry)));
  assert.equal(right.filter((entry) => entry.toolsShelf).length, 1);
  assert.equal(right.find((entry) => entry.id === 'inspector').toolsShelf, 'Inspector');
});

test('portal hide, viewer suspend and retreat preserve live owner and Session', async () => {
  const win = new Window(),
    root = win.document.createElement('div');
  root.innerHTML = markup;
  win.document.body.append(root);
  const session = new CommandSession(makeDocument());
  const before = serialize(session.snapshot()),
    history = JSON.stringify(session.historyView),
    revision = session.state.expectedRevision;
  let panel = null,
    resolvePending,
    settled = false;
  const pending = new Promise((resolve) => {
    resolvePending = resolve;
  }).then(() => {
    settled = true;
    panel.dataset.completed = 'yes';
  });
  const adapters = createWorkspaceSurfaceAdapters({
    getAssetPanel: () => panel,
    onAssets: () => {
      panel = win.document.createElement('aside');
      panel.innerHTML = '<input data-asset-search>';
      win.document.body.append(panel);
    },
    onAlign() {},
  });
  const controller = createWorkspacePanels({ adapters });
  controller.attach(root);
  controller.select('assets');
  const original = panel,
    input = panel.querySelector('input');
  input.value = 'pending search';
  controller.setRetreat(true);
  assert.equal(panel.style.pointerEvents, 'none');
  controller.setRetreat(false);
  controller.select('colors');
  assert.equal(panel.hidden, true);
  assert.equal(panel.inert, true);
  assert.equal(panel.parentNode, win.document.body);
  assert.equal(panel, original);
  assert.equal(settled, false);
  resolvePending();
  await pending;
  assert.equal(panel.dataset.completed, 'yes');
  assert.equal(panel.hidden, true);
  controller.select('assets');
  assert.equal(panel, original);
  assert.equal(panel.querySelector('input'), input);
  assert.equal(input.value, 'pending search');
  const wrap = root.querySelector('.canvas-wrap');
  wrap.dataset.viewerMode = 'viewers';
  controller.refresh();
  assert.equal(panel.hidden, true);
  assert.equal(panel.inert, true);
  wrap.dataset.viewerMode = 'canvas';
  controller.refresh();
  assert.equal(panel.hidden, false);
  assert.equal(panel.inert, false);
  assert.equal(settled, true);
  assert.equal(serialize(session.snapshot()), before);
  assert.equal(JSON.stringify(session.historyView), history);
  assert.equal(session.state.expectedRevision, revision);
  win.happyDOM.abort();
});

test('Assets owner can defer workspace selection and close until its edit ends', () => {
  const win = new Window(),
    root = win.document.createElement('div');
  root.innerHTML = markup;
  win.document.body.append(root);
  let panel = null,
    busy = false;
  const adapters = createWorkspaceSurfaceAdapters({
    getAssetPanel: () => panel,
    onAssets: () => {
      panel = win.document.createElement('aside');
      panel.innerHTML = '<input data-asset-search>';
      win.document.body.append(panel);
    },
    canDeactivateAssets: () => !busy,
    onAlign() {},
  });
  const controller = createWorkspacePanels({ adapters });
  controller.attach(root);
  controller.select('assets');
  const input = panel.querySelector('input');
  input.value = 'draft';
  input.focus();
  busy = true;
  controller.select('colors');
  controller.select('layers');
  controller.close('assets');
  assert.equal(controller.active.left, 'assets');
  assert.equal(panel.hidden, false);
  assert.equal(win.document.activeElement, input);
  assert.equal(input.value, 'draft');
  busy = false;
  controller.select('colors');
  assert.equal(controller.active.left, 'colors');
  assert.equal(panel.hidden, true);
  win.happyDOM.abort();
});

test('unsupported fixed-side declarations leave an active portal and preferences untouched', () => {
  const win = new Window(),
    root = win.document.createElement('div');
  root.innerHTML = markup;
  win.document.body.append(root);
  const values = new Map(),
    storage = { getItem: (k) => values.get(k), setItem: (k, v) => values.set(k, v) };
  let panel = null,
    opens = 0;
  const adapters = createWorkspaceSurfaceAdapters({
    getAssetPanel: () => panel,
    onAssets: () => {
      opens++;
      panel = win.document.createElement('aside');
      panel.innerHTML = '<input data-asset-search>';
      win.document.body.append(panel);
    },
    onAlign() {},
  });
  const controller = createWorkspacePanels({ storage, adapters });
  controller.attach(root);
  controller.select('assets');
  const input = panel.querySelector('input');
  input.value = 'draft';
  input.focus();
  const before = root.innerHTML,
    preferences = JSON.stringify([...values]),
    active = JSON.stringify(controller.active),
    original = panel;
  for (const entry of WORKSPACE_SURFACES) {
    const declarations = WORKSPACE_SURFACES.map((d) =>
      d.id === entry.id ? { ...d, side: d.side === 'left' ? 'right' : 'left' } : d,
    );
    assert.throws(
      () => createWorkspacePanels({ storage, adapters, declarations }),
      /Invalid workspace surface adapter/,
    );
    assert.equal(root.innerHTML, before);
    assert.equal(panel, original);
    assert.equal(panel.parentNode, win.document.body);
    assert.equal(input.value, 'draft');
    assert.equal(win.document.activeElement, input);
    assert.equal(JSON.stringify([...values]), preferences);
    assert.equal(JSON.stringify(controller.active), active);
    assert.equal(opens, 1);
  }
  win.happyDOM.abort();
});
