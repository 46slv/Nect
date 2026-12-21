import {
  createLayerFolder,
  descendantLayerIds,
  dissolveLayerFolder,
  folderForLayer,
  layerFolders,
} from './layer-folders.js';

// Illustrator-compatible shortcuts overlay the established Nect controls. The
// pure plans below return the exact single-command payload or a user-facing
// reason so every UI action still commits through one CommandSession dispatch.
export const TOOL_SHORTCUTS = Object.freeze({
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

export function toolShortcutTarget(key) {
  return typeof key === 'string' ? TOOL_SHORTCUTS[key.toLowerCase()] || null : null;
}

const matchesDigit = (event, digit) =>
  event.code === `Digit${digit}` || event.code === `Numpad${digit}` || event.key === digit;

export function commandShortcutForEvent(event) {
  if (!event || !(event.ctrlKey || event.metaKey)) return null;
  const key = typeof event.key === 'string' ? event.key.toLowerCase() : '';
  const code = typeof event.code === 'string' ? event.code : '';
  if (event.altKey) {
    if (event.shiftKey) return null;
    if (matchesDigit(event, '2')) return 'unlock-all';
    if (matchesDigit(event, '3')) return 'show-all';
    return null;
  }
  if (event.shiftKey) return key === 'g' || code === 'KeyG' ? 'ungroup-selection' : null;
  if (matchesDigit(event, '0')) return 'fit-artboard';
  if (matchesDigit(event, '2')) return 'lock-selection';
  if (matchesDigit(event, '3')) return 'hide-selection';
  if (key === 'g' || code === 'KeyG') return 'group-selection';
  return null;
}

const asList = (value) => (value ? [...value] : []);

function existingFolderIds(doc, selectedLayerFolders = []) {
  const folders = new Set(layerFolders(doc).map((folder) => folder.id));
  return asList(selectedLayerFolders).filter((id) => folders.has(id));
}

// Expand the Layers selection to paint-ordered Layer IDs. A plain active Layer is
// the visible row selection when neither artwork nor Folder rows are selected.
export function resolveSelectedLayerIds(
  doc,
  { artworkSelection = [], selectedLayerFolders = [], fallbackLayerId } = {},
) {
  if (!doc || !Array.isArray(doc.layers)) return [];
  const layerIds = new Set(doc.layers.map((layer) => layer.id));
  const artwork = asList(artworkSelection);
  const requestedFolders = asList(selectedLayerFolders);
  const picked = new Set(artwork.filter((id) => layerIds.has(id)));
  for (const folderId of existingFolderIds(doc, requestedFolders))
    for (const id of descendantLayerIds(doc, folderId)) if (layerIds.has(id)) picked.add(id);
  if (!picked.size && !artwork.length && !requestedFolders.length) {
    if (fallbackLayerId && layerIds.has(fallbackLayerId)) picked.add(fallbackLayerId);
  }
  return doc.layers.filter((layer) => picked.has(layer.id)).map((layer) => layer.id);
}

const layerCount = (count) => `${count} layer${count === 1 ? '' : 's'}`;

function planLayerState(doc, layerIds, key, value, messages) {
  const wanted = new Set(layerIds);
  const changes = doc.layers
    .filter((layer) => wanted.has(layer.id) && layer[key] !== value)
    .map((layer) => layer.id);
  return changes.length
    ? { layerIds: changes, status: messages.changed(changes.length) }
    : { layerIds: [], status: wanted.size ? messages.already : messages.missing };
}

export function planLockSelection(doc, selection = {}) {
  return planLayerState(doc, resolveSelectedLayerIds(doc, selection), 'locked', true, {
    changed: (count) => `Locked ${layerCount(count)}`,
    already: 'Selected layers are already locked',
    missing: 'Select a layer to lock',
  });
}

export function planUnlockAll(doc) {
  const layerIds = doc.layers.filter((layer) => layer.locked === true).map((layer) => layer.id);
  return layerIds.length
    ? { layerIds, status: `Unlocked ${layerCount(layerIds.length)}` }
    : { layerIds: [], status: 'No locked layers to unlock' };
}

export function planHideSelection(doc, selection = {}) {
  return planLayerState(doc, resolveSelectedLayerIds(doc, selection), 'visible', false, {
    changed: (count) => `Hidden ${layerCount(count)}`,
    already: 'Selected layers are already hidden',
    missing: 'Select a layer to hide',
  });
}

export function planShowAll(doc) {
  const layerIds = doc.layers.filter((layer) => layer.visible === false).map((layer) => layer.id);
  return layerIds.length
    ? { layerIds, status: `Shown ${layerCount(layerIds.length)}` }
    : { layerIds: [], status: 'No hidden layers to show' };
}

export function planGroupSelection(
  doc,
  { artworkSelection = [], selectedLayerFolders = [], fallbackLayerId } = {},
  { name = 'Folder' } = {},
) {
  const layerIds = new Set(doc.layers.map((layer) => layer.id));
  const artwork = asList(artworkSelection);
  const requestedFolders = asList(selectedLayerFolders);
  const folderIds = existingFolderIds(doc, requestedFolders);
  const hasExplicit = artwork.length > 0 || requestedFolders.length > 0;
  const artworkIds = new Set(artwork.filter((id) => layerIds.has(id)));
  let layerIdsToGroup = doc.layers
    .filter((layer) => artworkIds.has(layer.id))
    .map((layer) => layer.id);
  if (!hasExplicit)
    layerIdsToGroup = fallbackLayerId && layerIds.has(fallbackLayerId) ? [fallbackLayerId] : [];
  if (!layerIdsToGroup.length && !folderIds.length)
    return { supported: false, reason: 'Select layers or a Folder to group' };
  const candidate = structuredClone(doc);
  try {
    createLayerFolder(candidate, {
      folderId: 'shortcut-group-plan',
      name,
      layerIds: layerIdsToGroup,
      folderIds,
    });
  } catch (error) {
    return { supported: false, reason: error.message };
  }
  return {
    supported: true,
    payload: { name, layerIds: layerIdsToGroup, folderIds },
    status: layerIdsToGroup.length ? 'Layers grouped into Folder' : 'Folder grouped into Folder',
  };
}

export function planUngroupSelection(
  doc,
  { artworkSelection = [], selectedLayerFolders = [], fallbackLayerId } = {},
) {
  const folders = existingFolderIds(doc, selectedLayerFolders);
  if (folders.length > 1) return { supported: false, reason: 'Select one Folder to ungroup' };
  let folderId = folders[0];
  if (!folderId) {
    const layerIds = resolveSelectedLayerIds(doc, {
      artworkSelection,
      selectedLayerFolders: [],
      fallbackLayerId,
    });
    const owners = new Set(layerIds.map((id) => folderForLayer(doc, id)?.id).filter(Boolean));
    if (owners.size > 1)
      return {
        supported: false,
        reason: 'Selected layers belong to different Folders; ungroup one Folder at a time',
      };
    folderId = [...owners][0];
  }
  if (!folderId)
    return { supported: false, reason: 'Select a Folder or its member layers to ungroup' };
  const candidate = structuredClone(doc);
  try {
    dissolveLayerFolder(candidate, { folderId });
  } catch (error) {
    return { supported: false, reason: error.message };
  }
  return { supported: true, payload: { folderId }, status: 'Folder ungrouped' };
}
