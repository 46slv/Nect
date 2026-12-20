import {
  ARTBOARD_UNITS,
  displayLengthToDocumentUnits,
  documentUnitsToDisplayLength,
  formatDocumentLength,
} from './artboard-units.js';

export const PROJECT_PRESET_STORAGE_KEY = 'nect.project-presets.v1';
export const MAX_RECENT_PROJECT_PRESETS = 12;
export const MAX_CUSTOM_PROJECT_PRESETS = 100;

export const PROJECT_PRESET_CATEGORIES = Object.freeze([
  Object.freeze({ id: 'recent', label: 'Recent' }),
  Object.freeze({ id: 'web', label: 'Web & UI' }),
  Object.freeze({ id: 'social', label: 'Social' }),
  Object.freeze({ id: 'video', label: 'Video' }),
  Object.freeze({ id: 'print', label: 'Print' }),
  Object.freeze({ id: 'custom', label: 'Custom' }),
]);

const MAX_DIMENSION = 100000;
const MAX_NAME_LENGTH = 100;
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}$/;

function preset(id, name, width, height, unit) {
  return Object.freeze({ id, name, width, height, unit });
}

const webPresets = [
  preset('web-nect-default', 'Nect Default', 960, 540, 'px'),
  preset('web-desktop', 'Desktop', 1440, 900, 'px'),
  preset('web-full-hd', 'Full HD', 1920, 1080, 'px'),
  preset('web-mobile', 'Mobile', 390, 844, 'px'),
  preset('web-tablet', 'Tablet', 1024, 768, 'px'),
];
const socialPresets = [
  preset('social-square', 'Square', 1080, 1080, 'px'),
  preset('social-story', 'Story / Reels', 1080, 1920, 'px'),
  preset('social-ogp', 'OGP / Card', 1200, 630, 'px'),
  preset('social-thumbnail', 'Thumbnail', 1280, 720, 'px'),
];
const videoPresets = [
  preset('video-1080p', '1080p HD', 1920, 1080, 'px'),
  preset('video-4k', '4K UHD', 3840, 2160, 'px'),
  preset('video-vertical-4k', 'Vertical 4K', 2160, 3840, 'px'),
];
const printPresets = [
  preset('print-a4', 'A4', 210, 297, 'mm'),
  preset('print-a3', 'A3', 297, 420, 'mm'),
  preset('print-a5', 'A5', 148, 210, 'mm'),
  preset('print-b5', 'B5', 182, 257, 'mm'),
  preset('print-business-card', 'Business Card', 91, 55, 'mm'),
  preset('print-postcard', 'Postcard', 100, 148, 'mm'),
];

export const BUILTIN_PROJECT_PRESETS = Object.freeze({
  web: Object.freeze(webPresets),
  social: Object.freeze(socialPresets),
  video: Object.freeze(videoPresets),
  print: Object.freeze(printPresets),
});

let customSequence = 0;

export function emptyProjectPresetState() {
  return { recent: [], custom: [] };
}

function safeStorage(storage) {
  if (storage !== undefined) return storage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function cleanDisplayLength(value) {
  return Number(value.toPrecision(15));
}

export function formatPresetLength(value, unit) {
  if (!ARTBOARD_UNITS.includes(unit)) throw Error('Unsupported artboard unit');
  if (!Number.isFinite(value) || value <= 0) throw Error('Enter a positive preset dimension');
  if (unit === 'px') return String(cleanDisplayLength(value));
  return formatDocumentLength(displayLengthToDocumentUnits(value, unit), unit);
}

export function formatPresetDimensions(preset) {
  return `${formatPresetLength(preset.width, preset.unit)} × ${formatPresetLength(preset.height, preset.unit)} ${preset.unit}`;
}

export function presetDocumentDimensions(preset) {
  return {
    width: displayLengthToDocumentUnits(preset.width, preset.unit),
    height: displayLengthToDocumentUnits(preset.height, preset.unit),
  };
}

export function documentDimensionsToPreset({ width, height, unit, name, id }) {
  if (!ARTBOARD_UNITS.includes(unit)) throw Error('Unsupported artboard unit');
  if (
    !Number.isFinite(width) ||
    width <= 0 ||
    width > MAX_DIMENSION ||
    !Number.isFinite(height) ||
    height <= 0 ||
    height > MAX_DIMENSION
  )
    throw Error('Invalid project dimensions');
  return validateProjectPreset({
    ...(id === undefined ? {} : { id }),
    name: name ?? 'Untitled',
    width: documentUnitsToDisplayLength(width, unit),
    height: documentUnitsToDisplayLength(height, unit),
    unit,
  });
}

function validPresetId(value) {
  return typeof value === 'string' && ID_PATTERN.test(value);
}

function parsePreset(value, fallbackId) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const name = typeof value.name === 'string' ? value.name.trim() : '';
  if (!name || name.length > MAX_NAME_LENGTH || /[\u0000-\u001f\u007f]/u.test(name)) return null;
  const unit = value.unit;
  if (!ARTBOARD_UNITS.includes(unit)) return null;
  const width = value.width;
  const height = value.height;
  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) return null;
  try {
    const documentWidth = displayLengthToDocumentUnits(width, unit);
    const documentHeight = displayLengthToDocumentUnits(height, unit);
    if (
      documentWidth <= 0 ||
      documentWidth > MAX_DIMENSION ||
      documentHeight <= 0 ||
      documentHeight > MAX_DIMENSION
    )
      return null;
  } catch {
    return null;
  }
  return {
    id: validPresetId(value.id) ? value.id : fallbackId,
    name,
    width: cleanDisplayLength(width),
    height: cleanDisplayLength(height),
    unit,
  };
}

function presetContentKey(preset) {
  return `${preset.name}\u0000${formatPresetLength(preset.width, preset.unit)}\u0000${formatPresetLength(preset.height, preset.unit)}\u0000${preset.unit}`;
}

function slugName(name) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return slug || 'preset';
}

function fallbackRecentId(preset) {
  return `recent-${slugName(preset.name)}-${preset.unit}-${formatPresetLength(preset.width, preset.unit)}x${formatPresetLength(preset.height, preset.unit)}`.replace(
    /[^A-Za-z0-9_.:-]/g,
    '-',
  );
}

export function validateProjectPreset(value) {
  const parsed = parsePreset(value, validPresetId(value?.id) ? value.id : 'preset');
  if (!parsed) throw Error('Invalid project preset');
  return parsed;
}

function normalizeLoadedPresets(entries, fallbackPrefix) {
  if (!Array.isArray(entries)) return [];
  const presets = [];
  const ids = new Set();
  const contents = new Set();
  for (const entry of entries) {
    const parsed = parsePreset(entry, `${fallbackPrefix}-${presets.length + 1}`);
    if (!parsed) continue;
    const content = presetContentKey(parsed);
    if (contents.has(content)) continue;
    if (ids.has(parsed.id)) parsed.id = `${fallbackPrefix}-${presets.length + 1}`;
    if (ids.has(parsed.id)) continue;
    ids.add(parsed.id);
    contents.add(content);
    presets.push(parsed);
  }
  return presets;
}

function readRawState(storage) {
  const source = safeStorage(storage);
  if (!source || typeof source.getItem !== 'function') return emptyProjectPresetState();
  const text = source.getItem(PROJECT_PRESET_STORAGE_KEY);
  if (typeof text !== 'string' || !text) return emptyProjectPresetState();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return emptyProjectPresetState();
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
    return emptyProjectPresetState();
  return {
    recent: normalizeLoadedPresets(parsed.recent, 'recent').slice(0, MAX_RECENT_PROJECT_PRESETS),
    custom: normalizeLoadedPresets(parsed.custom, 'custom').slice(0, MAX_CUSTOM_PROJECT_PRESETS),
  };
}

export function loadProjectPresetState(storage) {
  try {
    return readRawState(storage);
  } catch {
    return emptyProjectPresetState();
  }
}

export function saveProjectPresetState(state, storage) {
  const normalized = {
    recent: normalizeLoadedPresets(state?.recent, 'recent').slice(0, MAX_RECENT_PROJECT_PRESETS),
    custom: normalizeLoadedPresets(state?.custom, 'custom').slice(0, MAX_CUSTOM_PROJECT_PRESETS),
  };
  const source = safeStorage(storage);
  if (source && typeof source.setItem === 'function') {
    try {
      source.setItem(
        PROJECT_PRESET_STORAGE_KEY,
        JSON.stringify({ version: 1, recent: normalized.recent, custom: normalized.custom }),
      );
    } catch {}
  }
  return normalized;
}

export function presetsForCategory(category, state = emptyProjectPresetState()) {
  if (category === 'recent') return [...(state?.recent || [])];
  if (category === 'custom') return [...(state?.custom || [])];
  return [...(BUILTIN_PROJECT_PRESETS[category] || [])];
}

export function recordRecentPreset(value, storage) {
  const state = loadProjectPresetState(storage);
  const fallbackId = fallbackRecentId(
    parsePreset(value, 'recent') || {
      name: 'preset',
      width: 1,
      height: 1,
      unit: 'px',
    },
  );
  const recent = parsePreset(value, fallbackId);
  if (!recent) throw Error('Invalid project preset');
  const content = presetContentKey(recent);
  const next = [recent, ...state.recent.filter((item) => presetContentKey(item) !== content)].slice(
    0,
    MAX_RECENT_PROJECT_PRESETS,
  );
  return saveProjectPresetState({ ...state, recent: next }, storage);
}

export function addCustomPreset(value, storage) {
  const state = loadProjectPresetState(storage);
  const source = {
    ...value,
    id: validPresetId(value?.id)
      ? value.id
      : `custom-${Date.now().toString(36)}-${++customSequence}-${slugName(typeof value?.name === 'string' ? value.name : 'preset')}`,
  };
  const parsed = parsePreset(source, source.id);
  if (!parsed) throw Error('Invalid project preset');
  if (
    state.custom.length >= MAX_CUSTOM_PROJECT_PRESETS &&
    !state.custom.some((item) => item.id === parsed.id)
  )
    throw Error('Custom preset limit reached');
  const content = presetContentKey(parsed);
  const next = [
    parsed,
    ...state.custom.filter((item) => item.id !== parsed.id && presetContentKey(item) !== content),
  ].slice(0, MAX_CUSTOM_PROJECT_PRESETS);
  const saved = saveProjectPresetState({ ...state, custom: next }, storage);
  return { preset: parsed, state: saved };
}

export function removeCustomPreset(id, storage) {
  const state = loadProjectPresetState(storage);
  if (typeof id !== 'string' || !id) return state;
  return saveProjectPresetState(
    { ...state, custom: state.custom.filter((item) => item.id !== id) },
    storage,
  );
}
