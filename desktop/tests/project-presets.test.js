import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILTIN_PROJECT_PRESETS,
  MAX_RECENT_PROJECT_PRESETS,
  PROJECT_PRESET_CATEGORIES,
  PROJECT_PRESET_STORAGE_KEY,
  addCustomPreset,
  documentDimensionsToPreset,
  emptyProjectPresetState,
  formatPresetDimensions,
  formatPresetLength,
  loadProjectPresetState,
  presetDocumentDimensions,
  presetsForCategory,
  recordRecentPreset,
  removeCustomPreset,
  saveProjectPresetState,
  validateProjectPreset,
} from '../src/project-presets.js';
import {
  displayLengthToDocumentUnits,
  documentUnitsToDisplayLength,
} from '../src/artboard-units.js';

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, String(value)),
    dump: () => Object.fromEntries(values),
  };
}

test('categories and built-in presets match the Illustrator-style project list', () => {
  assert.deepEqual(
    PROJECT_PRESET_CATEGORIES.map((category) => [category.id, category.label]),
    [
      ['recent', 'Recent'],
      ['web', 'Web & UI'],
      ['social', 'Social'],
      ['video', 'Video'],
      ['print', 'Print'],
      ['custom', 'Custom'],
    ],
  );
  const summary = (category) =>
    BUILTIN_PROJECT_PRESETS[category].map((preset) => [
      preset.name,
      preset.width,
      preset.height,
      preset.unit,
    ]);
  assert.deepEqual(summary('web'), [
    ['Nect Default', 960, 540, 'px'],
    ['Desktop', 1440, 900, 'px'],
    ['Full HD', 1920, 1080, 'px'],
    ['Mobile', 390, 844, 'px'],
    ['Tablet', 1024, 768, 'px'],
  ]);
  assert.deepEqual(summary('social'), [
    ['Square', 1080, 1080, 'px'],
    ['Story / Reels', 1080, 1920, 'px'],
    ['OGP / Card', 1200, 630, 'px'],
    ['Thumbnail', 1280, 720, 'px'],
  ]);
  assert.deepEqual(summary('video'), [
    ['1080p HD', 1920, 1080, 'px'],
    ['4K UHD', 3840, 2160, 'px'],
    ['Vertical 4K', 2160, 3840, 'px'],
  ]);
  assert.deepEqual(summary('print'), [
    ['A4', 210, 297, 'mm'],
    ['A3', 297, 420, 'mm'],
    ['A5', 148, 210, 'mm'],
    ['B5', 182, 257, 'mm'],
    ['Business Card', 91, 55, 'mm'],
    ['Postcard', 100, 148, 'mm'],
  ]);
  const ids = [
    ...BUILTIN_PROJECT_PRESETS.web,
    ...BUILTIN_PROJECT_PRESETS.social,
    ...BUILTIN_PROJECT_PRESETS.video,
    ...BUILTIN_PROJECT_PRESETS.print,
  ].map((preset) => preset.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => /^[a-z0-9-]+$/.test(id)));
});

test('preset dimensions convert through the shared artboard unit helpers', () => {
  const a4 = BUILTIN_PROJECT_PRESETS.print[0];
  const documentSize = presetDocumentDimensions(a4);
  assert.equal(documentSize.width, displayLengthToDocumentUnits(210, 'mm'));
  assert.equal(documentSize.height, displayLengthToDocumentUnits(297, 'mm'));
  assert.ok(Math.abs(documentUnitsToDisplayLength(documentSize.width, 'cm') - 21) < 1e-12);
  assert.ok(Math.abs(documentUnitsToDisplayLength(documentSize.height, 'cm') - 29.7) < 1e-12);
  const reverse = documentDimensionsToPreset({
    ...documentSize,
    unit: 'mm',
    name: 'A4 Poster',
    id: 'custom-a4',
  });
  assert.deepEqual(reverse, {
    id: 'custom-a4',
    name: 'A4 Poster',
    width: 210,
    height: 297,
    unit: 'mm',
  });
  assert.equal(formatPresetDimensions(a4), '210 × 297 mm');
  assert.equal(formatPresetLength(210, 'mm'), '210');
  assert.equal(formatPresetLength(29.7, 'cm'), '29.7');
  assert.equal(formatPresetLength(960, 'px'), '960');
  assert.equal(formatPresetDimensions(BUILTIN_PROJECT_PRESETS.web[0]), '960 × 540 px');
});

test('preset validation rejects unsupported units, dimensions, and names', () => {
  assert.throws(() => validateProjectPreset({ name: 'Bad', width: 10, height: 10, unit: 'pt' }));
  assert.throws(() => validateProjectPreset({ name: '', width: 10, height: 10, unit: 'px' }));
  assert.throws(() => validateProjectPreset({ name: 'Bad', width: 0, height: 10, unit: 'px' }));
  assert.throws(() =>
    validateProjectPreset({ name: 'Huge', width: 30000, height: 10, unit: 'mm' }),
  );
  assert.throws(() =>
    documentDimensionsToPreset({ width: 0, height: 10, unit: 'px', name: 'Bad' }),
  );
  assert.throws(() => formatPresetLength(10, 'pt'));
  assert.deepEqual(
    validateProjectPreset({ name: '  Square  ', width: 1080, height: 1080, unit: 'px' }),
    { id: 'preset', name: 'Square', width: 1080, height: 1080, unit: 'px' },
  );
});

test('recent presets persist to localStorage, deduplicate, and keep only the newest twelve', () => {
  const storage = memoryStorage();
  assert.deepEqual(loadProjectPresetState(storage), emptyProjectPresetState());
  assert.deepEqual(loadProjectPresetState(null), emptyProjectPresetState());

  const first = recordRecentPreset({ name: 'A4', width: 210, height: 297, unit: 'mm' }, storage);
  assert.equal(first.recent.length, 1);
  assert.equal(first.recent[0].name, 'A4');
  assert.equal(first.recent[0].unit, 'mm');
  assert.equal(first.custom.length, 0);
  const stored = JSON.parse(storage.getItem(PROJECT_PRESET_STORAGE_KEY));
  assert.equal(stored.version, 1);
  assert.equal(stored.recent.length, 1);
  assert.deepEqual(loadProjectPresetState(storage), first);

  const duplicate = recordRecentPreset(
    { name: 'A4', width: 210, height: 297, unit: 'mm' },
    storage,
  );
  assert.equal(duplicate.recent.length, 1);

  for (let index = 0; index < 16; index++)
    recordRecentPreset(
      { name: `Preset ${index}`, width: 100 + index, height: 80 + index, unit: 'px' },
      storage,
    );
  const latest = loadProjectPresetState(storage);
  assert.equal(latest.recent.length, MAX_RECENT_PROJECT_PRESETS);
  assert.equal(latest.recent[0].name, 'Preset 15');
  assert.equal(latest.recent.at(-1).name, 'Preset 4');
  assert.ok(latest.recent.every((preset) => preset.id));
});

test('custom presets persist, can be removed, and malformed storage is safely ignored', () => {
  const storage = memoryStorage();
  const added = addCustomPreset({ name: 'Poster', width: 300, height: 400, unit: 'mm' }, storage);
  assert.equal(added.state.custom.length, 1);
  assert.equal(added.preset.name, 'Poster');
  assert.match(added.preset.id, /^custom-/);
  assert.deepEqual(presetsForCategory('custom', added.state), [added.state.custom[0]]);
  assert.equal(
    presetsForCategory('print', added.state).length,
    BUILTIN_PROJECT_PRESETS.print.length,
  );
  assert.deepEqual(loadProjectPresetState(storage).custom, added.state.custom);
  const removed = removeCustomPreset(added.preset.id, storage);
  assert.deepEqual(removed.custom, []);

  const broken = memoryStorage({ [PROJECT_PRESET_STORAGE_KEY]: '{not-json' });
  assert.deepEqual(loadProjectPresetState(broken), { recent: [], custom: [] });
  const invalid = memoryStorage({
    [PROJECT_PRESET_STORAGE_KEY]: JSON.stringify({
      version: 1,
      recent: [
        null,
        { name: 'Bad', width: 10, height: 10, unit: 'pt' },
        { name: 'Good', width: 20, height: 30, unit: 'px' },
        { name: 'Good', width: 20, height: 30, unit: 'px' },
      ],
      custom: [{ name: ' ', width: 10, height: 10, unit: 'px' }],
    }),
  });
  const restored = loadProjectPresetState(invalid);
  assert.equal(restored.recent.length, 1);
  assert.equal(restored.recent[0].name, 'Good');
  assert.deepEqual(restored.custom, []);
  assert.deepEqual(
    loadProjectPresetState({
      getItem: () => {
        throw Error('denied');
      },
    }),
    {
      recent: [],
      custom: [],
    },
  );
  const denied = {
    getItem: () => {
      throw Error('denied');
    },
    setItem: () => {
      throw Error('denied');
    },
  };
  assert.doesNotThrow(() =>
    recordRecentPreset({ name: 'A', width: 10, height: 10, unit: 'px' }, denied),
  );
  assert.deepEqual(saveProjectPresetState({ recent: [], custom: [] }, denied), {
    recent: [],
    custom: [],
  });
});
