import test from 'node:test';
import assert from 'node:assert/strict';
import { CommandSession, blankLayer, document, node, serialize } from '../src/core.js';
import { createLayerFolder } from '../src/layer-folders.js';
import {
  TOOL_SHORTCUTS,
  commandShortcutForEvent,
  planGroupSelection,
  planHideSelection,
  planLockSelection,
  planShowAll,
  planUngroupSelection,
  planUnlockAll,
  resolveSelectedLayerIds,
  toolShortcutTarget,
} from '../src/illustrator-shortcuts.js';

function fixture(customize = () => {}) {
  const doc = document();
  doc.layers = ['Back', 'Middle', 'Front', 'Top'].map((name, index) => {
    const layer = blankLayer(name),
      rectangle = node('Rectangle'),
      fill = node('Fill');
    rectangle.params.center.value = [40 + index * 50, 80];
    rectangle.params.size.value = [30, 30];
    fill.params.path.source = rectangle.id;
    fill.params.color.value = { hex: '#ff0000', alpha: 1 };
    layer.nodes.unshift(rectangle, fill);
    layer.nodes.find((item) => item.type === 'Output').params.path.source = fill.id;
    return layer;
  });
  customize(doc);
  return { doc, ids: doc.layers.map((layer) => layer.id) };
}

function withFolder(doc, ids, indexes) {
  const group = structuredClone(doc);
  createLayerFolder(group, {
    folderId: 'folder-1',
    name: 'Group',
    layerIds: indexes.map((index) => ids[index]),
  });
  return group;
}

test('Illustrator tool and command shortcuts preserve existing Nect bindings', () => {
  assert.deepEqual(TOOL_SHORTCUTS, {
    a: 'direct',
    v: 'select',
    p: 'pen',
    i: 'eyedropper',
    c: 'Circle',
    r: 'Rectangle',
    m: 'Rectangle',
    l: 'Ellipse',
    t: 'Text',
  });
  for (const [key, target] of Object.entries(TOOL_SHORTCUTS))
    assert.equal(toolShortcutTarget(key.toUpperCase()), target);
  assert.equal(toolShortcutTarget('x'), null);
  assert.equal(toolShortcutTarget(null), null);

  const command = (key, extra = {}) => commandShortcutForEvent({ key, ctrlKey: true, ...extra });
  assert.equal(command('0'), 'fit-artboard');
  assert.equal(
    commandShortcutForEvent({ key: '0', code: 'Numpad0', metaKey: true }),
    'fit-artboard',
  );
  assert.equal(commandShortcutForEvent({ key: '0', code: 'Digit0' }), null);
  assert.equal(command('2'), 'lock-selection');
  assert.equal(
    commandShortcutForEvent({ key: '2', code: 'Numpad2', metaKey: true }),
    'lock-selection',
  );
  assert.equal(command('2', { altKey: true }), 'unlock-all');
  assert.equal(command('3'), 'hide-selection');
  assert.equal(command('3', { altKey: true }), 'show-all');
  assert.equal(command('g'), 'group-selection');
  assert.equal(command('G', { shiftKey: true }), 'ungroup-selection');
  assert.equal(
    commandShortcutForEvent({ key: 'g', code: 'KeyG', metaKey: true, shiftKey: true }),
    'ungroup-selection',
  );
  assert.equal(command('g', { altKey: true }), null);
  assert.equal(command('g', { shiftKey: true, altKey: true }), null);
  assert.equal(command('2', { shiftKey: true }), null);
  assert.equal(command('s', { shiftKey: true }), null);
  assert.equal(commandShortcutForEvent({ key: '2', altKey: true }), null);
});

test('layer lock and hide plans expand selections and skip no-op History targets', () => {
  const { doc, ids } = fixture();
  const folderDoc = withFolder(doc, ids, [1, 2]);
  assert.deepEqual(
    resolveSelectedLayerIds(folderDoc, {
      artworkSelection: [],
      selectedLayerFolders: ['folder-1'],
    }),
    [ids[1], ids[2]],
  );
  assert.deepEqual(resolveSelectedLayerIds(folderDoc, { fallbackLayerId: ids[0] }), [ids[0]]);
  assert.deepEqual(
    resolveSelectedLayerIds(folderDoc, {
      artworkSelection: [ids[2], 'missing'],
      fallbackLayerId: ids[3],
    }),
    [ids[2]],
  );

  const lock = planLockSelection(folderDoc, {
    artworkSelection: [ids[1], ids[2]],
  });
  assert.deepEqual(lock.layerIds, [ids[1], ids[2]]);
  assert.equal(lock.status, 'Locked 2 layers');
  const locked = structuredClone(folderDoc);
  for (const index of [1, 2]) locked.layers[index].locked = true;
  assert.deepEqual(planLockSelection(locked, { artworkSelection: [ids[1], ids[2]] }), {
    layerIds: [],
    status: 'Selected layers are already locked',
  });
  assert.equal(planLockSelection(folderDoc, {}).status, 'Select a layer to lock');

  const unlock = planUnlockAll(locked);
  assert.deepEqual(unlock.layerIds, [ids[1], ids[2]]);
  assert.equal(unlock.status, 'Unlocked 2 layers');
  assert.deepEqual(planUnlockAll(folderDoc), {
    layerIds: [],
    status: 'No locked layers to unlock',
  });

  const hide = planHideSelection(folderDoc, { selectedLayerFolders: ['folder-1'] });
  assert.deepEqual(hide.layerIds, [ids[1], ids[2]]);
  assert.equal(hide.status, 'Hidden 2 layers');
  const hidden = structuredClone(folderDoc);
  for (const index of [1, 2]) hidden.layers[index].visible = false;
  assert.deepEqual(planHideSelection(hidden, { selectedLayerFolders: ['folder-1'] }), {
    layerIds: [],
    status: 'Selected layers are already hidden',
  });
  const show = planShowAll(hidden);
  assert.deepEqual(show.layerIds, [ids[1], ids[2]]);
  assert.equal(show.status, 'Shown 2 layers');
  assert.deepEqual(planShowAll(folderDoc), {
    layerIds: [],
    status: 'No hidden layers to show',
  });
});

test('group and ungroup plans reject non-adjacent, mixed-parent and locked Folders safely', () => {
  const { doc, ids } = fixture();
  const before = structuredClone(doc);
  const adjacent = planGroupSelection(doc, { artworkSelection: [ids[2], ids[1]] });
  assert.equal(adjacent.supported, true);
  assert.deepEqual(adjacent.payload, {
    name: 'Folder',
    layerIds: [ids[1], ids[2]],
    folderIds: [],
  });
  assert.equal(adjacent.status, 'Layers grouped into Folder');
  const single = planGroupSelection(doc, { fallbackLayerId: ids[1] });
  assert.equal(single.supported, true);
  assert.deepEqual(single.payload.layerIds, [ids[1]]);
  const gap = planGroupSelection(doc, { artworkSelection: [ids[0], ids[3]] });
  assert.equal(gap.supported, false);
  assert.match(gap.reason, /adjacent/i);
  assert.equal(planGroupSelection(doc, {}).supported, false);
  assert.deepEqual(doc, before, 'planning never edits the caller document');

  const folderDoc = withFolder(doc, ids, [1, 2]);
  const folderBefore = structuredClone(folderDoc);
  const groupedFolder = planGroupSelection(folderDoc, {
    selectedLayerFolders: ['folder-1'],
  });
  assert.equal(groupedFolder.supported, true);
  assert.equal(groupedFolder.status, 'Folder grouped into Folder');
  const mixed = planGroupSelection(folderDoc, { artworkSelection: [ids[0], ids[1]] });
  assert.equal(mixed.supported, false);
  assert.match(mixed.reason, /same parent/i);
  const nestedMembers = planGroupSelection(folderDoc, {
    artworkSelection: [ids[1], ids[2]],
  });
  assert.equal(nestedMembers.supported, true);
  assert.deepEqual(folderDoc, folderBefore, 'Folder planning never mutates source');

  const ungroup = planUngroupSelection(folderDoc, {
    selectedLayerFolders: ['folder-1'],
  });
  assert.equal(ungroup.supported, true);
  assert.deepEqual(ungroup.payload, { folderId: 'folder-1' });
  assert.equal(ungroup.status, 'Folder ungrouped');
  const memberUngroup = planUngroupSelection(folderDoc, { artworkSelection: [ids[2]] });
  assert.equal(memberUngroup.supported, true);
  assert.deepEqual(memberUngroup.payload, { folderId: 'folder-1' });
  const memberFallback = planUngroupSelection(folderDoc, { fallbackLayerId: ids[1] });
  assert.equal(memberFallback.supported, true);
  assert.equal(planUngroupSelection(folderDoc, { artworkSelection: [ids[0]] }).supported, false);
  const twoFolders = withFolder(doc, ids, [3]);
  createLayerFolder(twoFolders, {
    folderId: 'folder-2',
    name: 'Other',
    layerIds: [ids[0]],
  });
  assert.match(
    planUngroupSelection(twoFolders, {
      selectedLayerFolders: ['folder-1', 'folder-2'],
    }).reason,
    /one Folder/i,
  );
  const lockedFolder = structuredClone(folderDoc);
  lockedFolder.layers[1].locked = true;
  const locked = planUngroupSelection(lockedFolder, { selectedLayerFolders: ['folder-1'] });
  assert.equal(locked.supported, false);
  assert.match(locked.reason, /Unlock selected Layers first/);
  assert.deepEqual(folderDoc, folderBefore);
});

test('set-layers-state commits one Undo per batch and preserves validation rollback', () => {
  const { doc, ids } = fixture();
  const session = new CommandSession(doc);
  const send = (type, payload = {}) => session.dispatch({ ...session.state, type, payload });
  const past = () => session.historyView.past.length;
  const before = serialize(session.snapshot());
  assert.equal(past(), 0);
  const locked = send('set-layers-state', {
    layerIds: [ids[1], ids[2]],
    key: 'locked',
    value: true,
  });
  assert.equal(locked.changed, true);
  assert.equal(past(), 1);
  const lockedSnapshot = session.snapshot();
  assert.deepEqual(
    lockedSnapshot.layers.map((layer) => layer.locked),
    [false, true, true, false],
  );
  assert.equal(
    send('set-layers-state', { layerIds: [ids[1], ids[2]], key: 'locked', value: true }).changed,
    false,
  );
  assert.equal(past(), 1, 'no-op batch does not add History');
  send('undo');
  assert.equal(serialize(session.snapshot()), before);
  send('redo');
  assert.deepEqual(session.snapshot(), lockedSnapshot);

  const hidden = send('set-layers-state', {
    layerIds: [ids[0], ids[1], ids[2], ids[3]],
    key: 'visible',
    value: false,
  });
  assert.equal(hidden.changed, true);
  assert.equal(past(), 2, 'multi-layer hide is one Undo');
  assert.deepEqual(
    session.snapshot().layers.map((layer) => layer.visible),
    [false, false, false, false],
  );
  send('undo');
  assert.deepEqual(session.snapshot(), lockedSnapshot);

  send('set-layers-state', { layerIds: [ids[1], ids[2]], key: 'locked', value: false });
  assert.deepEqual(
    session.snapshot().layers.map((layer) => layer.locked),
    [false, false, false, false],
  );
  send('set-layers-state', { layerIds: [ids[0]], key: 'solo', value: true });
  assert.equal(session.snapshot().schemaVersion, 33);
  send('set-layers-state', { layerIds: [ids[0]], key: 'locked', value: true });

  const stateBeforeInvalid = session.state;
  const snapshotBeforeInvalid = session.snapshot();
  const pastBeforeInvalid = past();
  const futureBeforeInvalid = session.historyView.future.length;
  const invalid = [
    ['set-layers-state', { key: 'visible', value: false }],
    ['set-layers-state', { layerIds: [], key: 'visible', value: false }],
    ['set-layers-state', { layerIds: [ids[0], ids[0]], key: 'visible', value: false }],
    ['set-layers-state', { layerIds: [ids[0], 'missing'], key: 'visible', value: false }],
    ['set-layers-state', { layerIds: [ids[0]], key: 'fill', value: '#000000' }],
    ['set-layers-state', { layerIds: [ids[0]], key: 'visible', value: 0 }],
    ['set-layers-state', { layerIds: [ids[0]], key: 'guide', value: true }],
  ];
  for (const [type, payload] of invalid) {
    assert.throws(() => send(type, payload), type);
    assert.deepEqual(session.snapshot(), snapshotBeforeInvalid, JSON.stringify(payload));
    assert.deepEqual(session.state, stateBeforeInvalid);
    assert.equal(session.historyView.past.length, pastBeforeInvalid);
    assert.equal(session.historyView.future.length, futureBeforeInvalid);
  }
});
