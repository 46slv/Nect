import test from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import {
  PROJECT_MANAGER_VIEW_KEY,
  createProjectManager,
  filterProjectEntries,
  formatProjectSize,
  formatProjectUpdated,
  loadProjectManagerView,
  normalizeProjectManagerView,
  saveProjectManagerView,
  sortProjectEntries,
} from '../src/project-manager.js';

function createFakeLibrary(options = {}) {
  const state = {
    defaultLocationId: options.defaultLocationId ?? null,
    locations: structuredClone(options.locations ?? []),
    recentFiles: structuredClone(options.recentFiles ?? []),
    fileAssociation: structuredClone(
      options.fileAssociation ?? {
        registered: false,
        registeredCommand: null,
        currentExe: 'C:\\Apps\\Nect.exe',
        matchesCurrentExe: false,
      },
    ),
    suggestedDefaultPath:
      typeof options.suggestedDefaultPath === 'string' ? options.suggestedDefaultPath : null,
  };
  const defaultLocation = options.defaultLocation ? structuredClone(options.defaultLocation) : null;
  const listings = new Map(Object.entries(options.listings ?? {}));
  const calls = [];
  const pickQueue = [...(options.pickQueue ?? [])];
  const failures = new Map();
  let recoveryCount = options.recoveryCount ?? 0;
  const key = (locationId, subpath = '') => `${locationId}|${subpath}`;
  const listingFor = (locationId, subpath = '') => {
    const k = key(locationId, subpath);
    if (!listings.has(k)) listings.set(k, { folders: [], files: [] });
    return listings.get(k);
  };
  const failIfNeeded = (name) => {
    if (!failures.has(name)) return;
    const error = failures.get(name);
    failures.delete(name);
    throw error;
  };
  const api = {
    state,
    listings,
    calls,
    pickQueue,
    failNext(name, error = Error(`${name} failed`)) {
      failures.set(name, error);
    },
    setRecoveryCount(value) {
      recoveryCount = value;
    },
    async getState() {
      calls.push(['getState']);
      failIfNeeded('getState');
      return structuredClone(state);
    },
    async ensureDefaultLocation() {
      calls.push(['ensureDefaultLocation']);
      failIfNeeded('ensureDefaultLocation');
      if (!defaultLocation) throw Error('The standard Documents folder is not available');
      let existing = state.locations.find(
        (entry) => entry.id === defaultLocation.id || entry.path === defaultLocation.path,
      );
      if (!existing) {
        existing = structuredClone(defaultLocation);
        state.locations.push(existing);
        listingFor(existing.id, '');
      }
      state.defaultLocationId = existing.id;
      return structuredClone(existing);
    },
    async pickAndAddLocation() {
      calls.push(['pickAndAddLocation']);
      failIfNeeded('pickAndAddLocation');
      const next = pickQueue.shift();
      if (!next) return null;
      state.locations.push(structuredClone(next));
      if (!state.defaultLocationId) state.defaultLocationId = next.id;
      return structuredClone(next);
    },
    async setDefaultLocation(id) {
      calls.push(['setDefaultLocation', id]);
      failIfNeeded('setDefaultLocation');
      state.defaultLocationId = id;
    },
    async renameLocation(id, name) {
      calls.push(['renameLocation', id, name]);
      failIfNeeded('renameLocation');
      const location = state.locations.find((entry) => entry.id === id);
      if (!location) throw Error('Unknown project folder');
      location.name = name;
      return structuredClone(location);
    },
    async removeLocation(id) {
      calls.push(['removeLocation', id]);
      failIfNeeded('removeLocation');
      const index = state.locations.findIndex((entry) => entry.id === id);
      if (index < 0) throw Error('Unknown project folder');
      state.locations.splice(index, 1);
      if (state.defaultLocationId === id)
        state.defaultLocationId =
          state.locations[Math.min(index, state.locations.length - 1)]?.id ?? null;
    },
    async listEntries(locationId, subpath = '') {
      calls.push(['listEntries', locationId, subpath]);
      failIfNeeded('listEntries');
      return structuredClone(listingFor(locationId, subpath));
    },
    async createFolder(locationId, subpath, folderName) {
      calls.push(['createFolder', locationId, subpath, folderName]);
      failIfNeeded('createFolder');
      const listing = listingFor(locationId, subpath);
      const relativePath = subpath ? `${subpath}/${folderName}` : folderName;
      if (listing.folders.some((entry) => entry.name === folderName))
        throw Error('A folder with that name already exists');
      const entry = { name: folderName, relativePath, modifiedAtMs: 5000 };
      listing.folders.push(entry);
      return structuredClone(entry);
    },
    async renameProject(path, newName) {
      calls.push(['renameProject', path, newName]);
      failIfNeeded('renameProject');
      return path.replace(/[^\\/]+(?=\.[^.\\/]+$)/, newName);
    },
    async duplicateProject(path) {
      calls.push(['duplicateProject', path]);
      failIfNeeded('duplicateProject');
      for (const listing of listings.values()) {
        const source = listing.files.find((entry) => entry.path === path);
        if (!source) continue;
        listing.files.push({
          ...source,
          name: `${source.name} copy`,
          path: source.path.replace(/(\.[^.\\/]+)$/, ' copy$1'),
        });
        return listing.files.at(-1).path;
      }
      return path;
    },
    async deleteProject(path) {
      calls.push(['deleteProject', path]);
      failIfNeeded('deleteProject');
      for (const listing of listings.values())
        listing.files = listing.files.filter((entry) => entry.path !== path);
    },
    async revealProject(path) {
      calls.push(['revealProject', path]);
      failIfNeeded('revealProject');
    },
    async registerFileAssociation() {
      calls.push(['registerFileAssociation']);
      failIfNeeded('registerFileAssociation');
      state.fileAssociation = {
        registered: true,
        registeredCommand: `"${state.fileAssociation.currentExe}" "%1"`,
        currentExe: state.fileAssociation.currentExe,
        matchesCurrentExe: true,
      };
      return structuredClone(state.fileAssociation);
    },
    async getRecoveryCount() {
      calls.push(['getRecoveryCount']);
      return recoveryCount;
    },
  };
  return api;
}

function setupDom(t) {
  const win = new Window({ url: 'http://localhost:5173' });
  for (const key of ['window', 'document', 'HTMLElement', 'Event', 'KeyboardEvent'])
    globalThis[key] = win[key];
  globalThis.requestAnimationFrame = () => 0;
  t.after(() => win.happyDOM.abort());
  return win;
}

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, String(value)),
  };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
async function until(predicate, label = 'condition') {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (predicate()) return;
    await tick();
  }
  assert.fail(`Timed out waiting for ${label}`);
}

function mount(win, library, extra = {}) {
  const container = win.document.createElement('div');
  win.document.body.append(container);
  const opened = [];
  const openedFiles = [];
  const newProjects = [];
  let recoveryOpens = 0;
  const manager = createProjectManager({
    container,
    library,
    document: win.document,
    storage: extra.storage ?? memoryStorage(),
    onOpenProject: async (path) => {
      opened.push(path);
      await extra.onOpenProject?.(path);
    },
    onOpenFile: async () => {
      openedFiles.push(true);
    },
    onNewProject: async () => {
      newProjects.push(true);
    },
    onOpenRecovery: async () => {
      recoveryOpens++;
    },
    ...extra.options,
  });
  return {
    manager,
    container,
    root: manager.root,
    opened,
    openedFiles,
    newProjects,
    recoveryOpens: () => recoveryOpens,
    $: (selector) => manager.root.querySelector(selector),
    $$: (selector) => [...manager.root.querySelectorAll(selector)],
  };
}

function sampleLocations() {
  return [
    {
      id: 'loc-local',
      name: 'Projects',
      path: 'C:\\Projects',
      kind: 'local',
      addedAtMs: 1,
    },
    {
      id: 'loc-drive',
      name: 'Drive',
      path: 'H:\\My Drive\\Nect',
      kind: 'google_drive',
      addedAtMs: 2,
    },
  ];
}

test('project manager helpers format, filter and sort library entries', () => {
  assert.equal(normalizeProjectManagerView('list'), 'list');
  assert.equal(normalizeProjectManagerView('grid'), 'grid');
  assert.equal(normalizeProjectManagerView('bogus'), 'grid');
  assert.equal(normalizeProjectManagerView(null), 'grid');
  const storage = memoryStorage();
  assert.equal(loadProjectManagerView(storage), 'grid');
  assert.equal(saveProjectManagerView(storage, 'list'), 'list');
  assert.equal(storage.getItem(PROJECT_MANAGER_VIEW_KEY), 'list');
  assert.equal(loadProjectManagerView(storage), 'list');
  assert.equal(
    loadProjectManagerView({
      getItem: () => {
        throw Error('denied');
      },
    }),
    'grid',
  );
  assert.doesNotThrow(() =>
    saveProjectManagerView(
      {
        setItem: () => {
          throw Error('denied');
        },
      },
      'grid',
    ),
  );
  assert.equal(formatProjectSize(512), '512 B');
  assert.equal(formatProjectSize(2048), '2.0 KB');
  assert.equal(formatProjectSize(1536 * 1024), '1.5 MB');
  assert.equal(formatProjectSize(-1), '—');
  const timestamp = new Date(2026, 0, 2, 3, 4, 5).getTime();
  assert.equal(formatProjectUpdated(timestamp), '2026-01-02 03:04');
  assert.equal(formatProjectUpdated(null), '—');

  const files = [
    { name: 'Beta', fileName: 'Beta.nect', ext: 'nect', modifiedAtMs: 3000 },
    { name: 'Alpha', fileName: 'Alpha.json', ext: 'json', modifiedAtMs: 2000 },
    { name: 'Gamma', fileName: 'Gamma.nect', ext: 'nect', modifiedAtMs: 1000 },
  ];
  assert.deepEqual(
    sortProjectEntries(files, 'updated').map((entry) => entry.name),
    ['Beta', 'Alpha', 'Gamma'],
  );
  assert.deepEqual(
    sortProjectEntries(files, 'name').map((entry) => entry.name),
    ['Alpha', 'Beta', 'Gamma'],
  );
  assert.deepEqual(
    filterProjectEntries(files, 'alp').map((entry) => entry.name),
    ['Alpha'],
  );
  assert.deepEqual(
    filterProjectEntries(files, '.JSON').map((entry) => entry.name),
    ['Alpha'],
  );
  assert.equal(filterProjectEntries(files, '  ').length, 3);
});

test('empty library offers Choose Project Folder, Use Default Folder, Open File and New Project without prose', async (t) => {
  const win = setupDom(t);
  const library = createFakeLibrary({
    pickQueue: [sampleLocations()[0]],
  });
  const view = mount(win, library);
  await view.manager.refresh();
  assert.ok(view.root.matches('[data-project-manager]'));
  assert.equal(view.root.getAttribute('aria-label'), 'Project Manager');
  assert.ok(view.$('[data-pm-add-location]'));
  assert.equal(view.$$('[data-pm-location]').length, 0);
  assert.ok(view.$('[data-pm-choose-folder]'));
  assert.match(view.$('[data-pm-choose-folder]').textContent, /Choose Project Folder/);
  assert.ok(view.$('[data-pm-use-default-folder]'));
  assert.match(view.$('[data-pm-use-default-folder]').textContent, /Use Default Folder/);
  assert.equal(view.$('[data-pm-default-path]'), null);
  assert.ok(view.$('[data-pm-open-file]'));
  assert.match(view.$('[data-pm-open-file]').textContent, /Open File/);
  assert.ok(view.$('[data-pm-new]'));
  assert.match(view.$('[data-pm-new]').textContent, /New Project/);
  assert.equal(view.$('[data-pm-search]'), null);
  assert.equal(view.$('[data-pm-view="grid"]'), null);
  assert.equal(view.$('[data-pm-new-folder]'), null);
  assert.equal(view.$('[data-pm-associate]')?.textContent, 'Associate .nect');
  assert.equal(view.$$('.pm-location-actions button').length, 0);

  view.$('[data-pm-open-file]').click();
  view.$('[data-pm-new]').click();
  await tick();
  assert.equal(view.openedFiles.length, 1);
  assert.equal(view.newProjects.length, 1);

  view.$('[data-pm-choose-folder]').click();
  await until(() => view.$$('[data-pm-location]').length === 1, 'location added');
  assert.equal(
    view.$('[data-pm-select-location="loc-local"]').getAttribute('aria-current'),
    'true',
  );
  assert.equal(view.$('[data-badge="default"]').textContent, 'Default');
  assert.ok(view.$('[data-pm-search]'));
  assert.ok(view.$('[data-pm-view="grid"]'));
  assert.equal(view.$('[data-pm-choose-folder]'), null);
  assert.ok(view.$('[data-pm-new-folder]'));
  assert.equal(view.$('[data-pm-up]').disabled, true);
  assert.equal(view.$('[data-pm-recent]').textContent.includes('No recent projects'), true);
});

test('Use Default Folder restores the standard Documents library from the empty state', async (t) => {
  const win = setupDom(t);
  const defaultPath = 'C:\\Users\\shiro\\Documents\\Nect Projects';
  const defaultLocation = {
    id: 'loc-documents',
    name: 'Nect Projects',
    path: defaultPath,
    kind: 'local',
    addedAtMs: 3,
  };
  const library = createFakeLibrary({
    defaultLocation,
    suggestedDefaultPath: defaultPath,
  });
  const view = mount(win, library);
  await view.manager.refresh();
  assert.equal(view.$$('[data-pm-location]').length, 0);
  assert.equal(view.$('[data-pm-default-path]').textContent, defaultPath);
  assert.equal(view.$('[data-pm-use-default-folder]').disabled, false);

  view.$('[data-pm-use-default-folder]').click();
  await until(() => view.$$('[data-pm-location]').length === 1, 'default library restored');
  assert.deepEqual(library.calls.filter(([name]) => name === 'ensureDefaultLocation').length, 1);
  assert.equal(
    view.$('[data-pm-select-location="loc-documents"]').getAttribute('aria-current'),
    'true',
  );
  assert.equal(
    view.$('[data-pm-location="loc-documents"] .pm-location-name').textContent,
    'Nect Projects',
  );
  assert.equal(
    view.$('[data-pm-location="loc-documents"] [data-badge="default"]').textContent,
    'Default',
  );
  assert.equal(view.$('[data-pm-choose-folder]'), null);
  assert.equal(view.$('[data-pm-use-default-folder]'), null);
  assert.equal(view.$('[data-pm-default-path]'), null);
  assert.ok(view.$('[data-pm-search]'));
});

test('Use Default Folder reports a missing standard folder without changing the empty state', async (t) => {
  const win = setupDom(t);
  const library = createFakeLibrary({
    suggestedDefaultPath: 'C:\\Users\\shiro\\Documents\\Nect Projects',
  });
  library.failNext(
    'ensureDefaultLocation',
    Error('The standard Documents folder is not available'),
  );
  const view = mount(win, library);
  await view.manager.refresh();
  view.$('[data-pm-use-default-folder]').click();
  await until(
    () => view.$('[data-pm-status]').textContent.includes('standard Documents folder'),
    'error status',
  );
  assert.equal(view.$$('[data-pm-location]').length, 0);
  assert.ok(view.$('[data-pm-choose-folder]'));
  assert.ok(view.$('[data-pm-use-default-folder]'));
  assert.equal(view.$('[data-pm-status]').classList.contains('error'), true);
});

test('locations add/switch, badges, Set Default, Rename and Remove are independent controls', async (t) => {
  const win = setupDom(t);
  const [local, drive] = sampleLocations();
  const library = createFakeLibrary({
    locations: [local],
    defaultLocationId: local.id,
    pickQueue: [drive],
    listings: {
      [`${local.id}|`]: {
        folders: [{ name: 'Campaigns', relativePath: 'Campaigns', modifiedAtMs: 1 }],
        files: [],
      },
      [`${drive.id}|`]: { folders: [], files: [] },
    },
  });
  const view = mount(win, library);
  await view.manager.refresh();
  assert.equal(
    view.$('[data-badge="default"]').closest('[data-pm-location]').dataset.pmLocation,
    local.id,
  );
  assert.equal(view.$('[data-badge="google-drive"]'), null);
  assert.equal(view.$('[data-pm-location] .pm-location-name').textContent, 'Projects');

  view.$('[data-pm-add-location]').click();
  await until(() => view.$$('[data-pm-location]').length === 2, 'second location');
  const driveRow = view.$(`[data-pm-location="${drive.id}"]`);
  assert.ok(driveRow);
  assert.match(driveRow.textContent, /Drive/);
  assert.equal(driveRow.querySelector('[data-badge="default"]'), null);
  assert.equal(driveRow.querySelector('[data-badge="google-drive"]').textContent, 'Google Drive');
  assert.equal(
    view.$(`[data-pm-select-location="${drive.id}"]`).getAttribute('aria-current'),
    'true',
    'newly added location is selected',
  );
  assert.equal(view.$('[data-pm-up]').disabled, true);

  view.$('[data-pm-select-location="loc-local"]').click();
  await until(
    () => view.$('[data-pm-select-location="loc-local"]').getAttribute('aria-current') === 'true',
    'select local location',
  );
  assert.ok(view.$('[data-pm-folder="Campaigns"]'));

  view.$('[data-pm-select-location="loc-drive"]').click();
  await until(
    () => view.$('[data-pm-select-location="loc-drive"]').getAttribute('aria-current') === 'true',
    'select drive location',
  );
  view.$('[data-pm-set-default]').click();
  await until(
    () =>
      view.$(`[data-pm-location="${drive.id}"] [data-badge="default"]`)?.textContent === 'Default',
    'default badge moves to drive',
  );
  assert.ok(library.calls.some(([name, id]) => name === 'setDefaultLocation' && id === drive.id));
  assert.equal(library.state.defaultLocationId, drive.id);

  view.$('[data-pm-rename-location]').click();
  const renameDialog = win.document.querySelector('dialog[data-pm-dialog="rename-location"]');
  assert.ok(renameDialog);
  const renameInput = renameDialog.querySelector('[data-pm-dialog-input]');
  assert.equal(renameInput.value, 'Drive');
  renameInput.value = 'Google Drive Work';
  renameDialog
    .querySelector('form')
    .dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
  await until(
    () => !win.document.querySelector('dialog[data-pm-dialog="rename-location"]'),
    'rename closes',
  );
  await until(
    () => view.$('[data-pm-location="loc-drive"]').textContent.includes('Google Drive Work'),
    'renamed',
  );
  assert.ok(
    library.calls.some(
      ([name, id, value]) =>
        name === 'renameLocation' && id === drive.id && value === 'Google Drive Work',
    ),
  );

  view.$('[data-pm-remove-location]').click();
  await until(() => view.$$('[data-pm-location]').length === 1, 'remove location');
  assert.equal(library.state.locations.length, 1);
  assert.equal(
    view.$('[data-pm-select-location="loc-local"]').getAttribute('aria-current'),
    'true',
  );
  assert.ok(view.$('[data-pm-location="loc-local"] [data-badge="default"]'));
});

test('folders navigate with breadcrumbs, Up, root and inline create', async (t) => {
  const win = setupDom(t);
  const [local] = sampleLocations();
  const library = createFakeLibrary({
    locations: [local],
    defaultLocationId: local.id,
    listings: {
      [`${local.id}|`]: {
        folders: [{ name: 'Campaigns', relativePath: 'Campaigns', modifiedAtMs: 1 }],
        files: [],
      },
      [`${local.id}|Campaigns`]: {
        folders: [{ name: 'Spring', relativePath: 'Campaigns/Spring', modifiedAtMs: 2 }],
        files: [],
      },
    },
  });
  const view = mount(win, library);
  await view.manager.refresh();
  assert.ok(view.$('[data-pm-folder="Campaigns"]'));
  view.$('[data-pm-new-folder]').click();
  const form = view.$('[data-pm-folder-form]');
  assert.ok(form);
  assert.equal(win.document.activeElement, form.querySelector('[data-pm-folder-name]'));
  form.querySelector('[data-pm-folder-name]').value = 'Archive';
  form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
  await until(
    () =>
      library.calls.some(([name, , , folder]) => name === 'createFolder' && folder === 'Archive'),
    'create folder call',
  );
  await until(() => view.$('[data-pm-folder="Archive"]'), 'new folder appears');
  assert.equal(view.$('[data-pm-folder-form]'), null);

  view.$('[data-pm-folder="Campaigns"]').click();
  await until(() => view.$('[data-pm-folder="Campaigns/Spring"]'), 'nested folder listing');
  assert.equal(view.manager.getContext().subpath, 'Campaigns');
  assert.equal(view.$('[data-pm-root]').textContent, 'Projects');
  assert.ok(view.$('[data-pm-crumb="Campaigns"]'));
  assert.equal(view.$('[data-pm-up]').disabled, false);
  view.$('[data-pm-crumb="Campaigns"]').click();

  view.$('[data-pm-up]').click();
  await until(() => view.manager.getContext().subpath === '', 'up to root');
  assert.equal(view.$('[data-pm-up]').disabled, true);
  assert.equal(view.$('[data-pm-crumb]'), null);

  view.$('[data-pm-folder="Campaigns"]').click();
  await until(() => view.manager.getContext().subpath === 'Campaigns', 'enter campaigns again');
  view.$('[data-pm-root]').click();
  await until(() => view.manager.getContext().subpath === '', 'root breadcrumb');
});

test('rename dialog and folder form ignore IME-composing submits', async (t) => {
  const win = setupDom(t);
  const [local] = sampleLocations();
  const library = createFakeLibrary({
    locations: [local],
    defaultLocationId: local.id,
    listings: { [`${local.id}|`]: { folders: [], files: [] } },
  });
  const view = mount(win, library);
  await view.manager.refresh();

  view.$('[data-pm-rename-location]').click();
  const dialog = win.document.querySelector('dialog[data-pm-dialog="rename-location"]');
  assert.ok(dialog);
  const input = dialog.querySelector('[data-pm-dialog-input]');
  input.value = 'Edited during IME';
  input.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
  dialog
    .querySelector('form')
    .dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
  await tick();
  assert.ok(win.document.querySelector('dialog[data-pm-dialog="rename-location"]'));
  assert.equal(
    library.calls.some(([name]) => name === 'renameLocation'),
    false,
    'composing submit does not rename',
  );
  input.dispatchEvent(new win.CompositionEvent('compositionend', { bubbles: true }));
  dialog
    .querySelector('form')
    .dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
  await until(
    () => !win.document.querySelector('dialog[data-pm-dialog="rename-location"]'),
    'rename completes after composition',
  );
  assert.ok(
    library.calls.some(
      ([name, id, value]) =>
        name === 'renameLocation' && id === local.id && value === 'Edited during IME',
    ),
  );

  view.$('[data-pm-new-folder]').click();
  const form = view.$('[data-pm-folder-form]');
  const folderInput = form.querySelector('[data-pm-folder-name]');
  folderInput.value = '丁寧';
  folderInput.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
  form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
  await tick();
  assert.equal(
    library.calls.some(([name]) => name === 'createFolder'),
    false,
    'composing submit does not create a folder',
  );
  assert.ok(view.$('[data-pm-folder-form]'));
  folderInput.dispatchEvent(new win.FocusEvent('focusout', { bubbles: true }));
  form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
  await until(
    () => library.calls.some(([name, , , folder]) => name === 'createFolder' && folder === '丁寧'),
    'folder creation after blur',
  );
  view.manager.destroy();
});

test('grid and list views, thumbnails, search, sort, selection, keyboard/double-click open, and menus', async (t) => {
  const win = setupDom(t);
  const [local] = sampleLocations();
  const storage = memoryStorage();
  const alpha = {
    name: 'Alpha',
    fileName: 'Alpha.nect',
    path: 'C:\\Projects\\Alpha.nect',
    relativePath: 'Alpha.nect',
    ext: 'nect',
    size: 2048,
    modifiedAtMs: 2000,
    thumbnailDataUrl: 'data:image/svg+xml;base64,AAAA',
  };
  const beta = {
    name: 'Beta',
    fileName: 'Beta.json',
    path: 'C:\\Projects\\Beta.json',
    relativePath: 'Beta.json',
    ext: 'json',
    size: 1536 * 1024,
    modifiedAtMs: 3000,
    thumbnailDataUrl: null,
  };
  const gamma = {
    name: 'Gamma',
    fileName: 'Gamma.nect',
    path: 'C:\\Projects\\Gamma.nect',
    relativePath: 'Gamma.nect',
    ext: 'nect',
    size: 512,
    modifiedAtMs: 1000,
  };
  const library = createFakeLibrary({
    locations: [local],
    defaultLocationId: local.id,
    listings: { [`${local.id}|`]: { folders: [], files: [alpha, beta, gamma] } },
  });
  const view = mount(win, library, { storage });
  await view.manager.refresh();
  assert.ok(view.$('.pm-projects.pm-grid'));
  assert.equal(view.$$('[data-pm-project]').length, 3);
  assert.deepEqual(
    view.$$('[data-pm-project]').map((element) => element.dataset.path),
    [beta.path, alpha.path, gamma.path],
    'updated sort puts newest first',
  );
  const card = (path) =>
    view.$$('[data-pm-project]').find((element) => element.dataset.path === path);
  const alphaCard = card(alpha.path);
  assert.ok(alphaCard.querySelector('.pm-thumb img[src^="data:image/svg+xml"]'));
  assert.match(alphaCard.textContent, /Alpha/);
  assert.match(alphaCard.textContent, /\.nect/);
  assert.match(alphaCard.textContent, /2\.0 KB/);
  assert.match(alphaCard.textContent, /2026|1970/);
  const betaCard = card(beta.path);
  assert.equal(betaCard.querySelector('.pm-thumb img'), null);
  assert.ok(betaCard.querySelector('.pm-placeholder'));
  assert.match(betaCard.textContent, /\.json/);
  assert.match(betaCard.textContent, /1\.5 MB/);
  assert.equal(view.$('[data-pm-view="grid"]').getAttribute('aria-pressed'), 'true');

  view.$('[data-pm-view="list"]').click();
  assert.ok(view.$('.pm-projects.pm-list'));
  assert.equal(view.$('[data-pm-view="list"]').getAttribute('aria-pressed'), 'true');
  assert.equal(storage.getItem(PROJECT_MANAGER_VIEW_KEY), 'list');
  const headers = [...view.$$('.pm-list-head span')].map((element) => element.textContent);
  assert.deepEqual(headers, ['Name', 'Type', 'Updated', 'Size', '']);
  const betaRow = card(beta.path);
  assert.ok(betaRow.classList.contains('pm-project-row'));
  assert.match(betaRow.textContent, /Beta/);
  assert.match(betaRow.textContent, /\.json/);
  assert.match(betaRow.textContent, /1\.5 MB/);
  view.$('[data-pm-view="grid"]').click();
  assert.equal(storage.getItem(PROJECT_MANAGER_VIEW_KEY), 'grid');
  assert.ok(view.$('.pm-projects.pm-grid'));

  const search = view.$('[data-pm-search]');
  search.value = 'alp';
  search.dispatchEvent(new win.Event('input', { bubbles: true }));
  assert.equal(view.$$('[data-pm-project]').length, 1);
  assert.equal(view.$('[data-pm-project]').dataset.path, alpha.path);
  search.value = 'missing';
  search.dispatchEvent(new win.Event('input', { bubbles: true }));
  assert.equal(view.$$('[data-pm-project]').length, 0);
  assert.match(view.$('[data-pm-projects]').textContent, /No projects/);
  search.value = '';
  search.dispatchEvent(new win.Event('input', { bubbles: true }));
  assert.equal(view.$$('[data-pm-project]').length, 3);

  view.$('[data-pm-sort="name"]').click();
  assert.deepEqual(
    view.$$('[data-pm-project]').map((element) => element.dataset.path),
    [alpha.path, beta.path, gamma.path],
  );
  assert.equal(view.$('[data-pm-sort="name"]').getAttribute('aria-pressed'), 'true');
  view.$('[data-pm-sort="updated"]').click();
  assert.equal(view.$('[data-pm-project]').dataset.path, beta.path);

  const gammaCard = () => card(gamma.path);
  gammaCard().click();
  assert.equal(gammaCard().classList.contains('selected'), true);
  assert.equal(gammaCard().getAttribute('aria-selected'), 'true');
  gammaCard().focus();
  gammaCard().dispatchEvent(
    new win.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
  );
  await tick();
  assert.deepEqual(view.opened, [gamma.path]);

  const alphaTarget = () => card(alpha.path);
  alphaTarget().dispatchEvent(new win.MouseEvent('dblclick', { bubbles: true }));
  await tick();
  assert.deepEqual(view.opened, [gamma.path, alpha.path]);

  const openMenu = (path, action) => {
    const targetCard = card(path);
    const details = targetCard.querySelector('.pm-project-menu');
    details.open = true;
    targetCard.querySelector(`[data-pm-action="${action}"]`).click();
  };
  openMenu(alpha.path, 'open');
  await tick();
  assert.equal(view.opened.at(-1), alpha.path);

  openMenu(gamma.path, 'rename');
  let dialog = win.document.querySelector('dialog[data-pm-dialog="rename-project"]');
  assert.ok(dialog);
  assert.equal(dialog.querySelector('[data-pm-dialog-input]').value, 'Gamma');
  dialog.querySelector('[data-pm-dialog-input]').value = 'Gamma 2';
  dialog
    .querySelector('form')
    .dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
  await until(
    () => !win.document.querySelector('dialog[data-pm-dialog="rename-project"]'),
    'rename project closes',
  );
  assert.ok(
    library.calls.some(
      ([name, path, value]) =>
        name === 'renameProject' && path === gamma.path && value === 'Gamma 2',
    ),
  );

  openMenu(gamma.path, 'reveal');
  await tick();
  assert.ok(library.calls.some(([name, path]) => name === 'revealProject' && path === gamma.path));

  openMenu(gamma.path, 'duplicate');
  await until(
    () => library.calls.some(([name, path]) => name === 'duplicateProject' && path === gamma.path),
    'duplicate',
  );
  await until(() => view.$$('[data-pm-project]').length === 4, 'duplicate card appears');

  const beforeDelete = library.calls.filter(([name]) => name === 'deleteProject').length;
  openMenu(gamma.path, 'delete');
  dialog = win.document.querySelector('dialog[data-pm-dialog="delete-project"]');
  assert.ok(dialog);
  assert.match(dialog.textContent, /Delete Gamma\.nect/);
  dialog.querySelector('[data-pm-delete-cancel]').click();
  await tick();
  assert.equal(win.document.querySelector('dialog[data-pm-dialog="delete-project"]'), null);
  assert.equal(library.calls.filter(([name]) => name === 'deleteProject').length, beforeDelete);

  openMenu(gamma.path, 'delete');
  dialog = win.document.querySelector('dialog[data-pm-dialog="delete-project"]');
  dialog
    .querySelector('form')
    .dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
  await until(
    () => library.calls.filter(([name]) => name === 'deleteProject').length === beforeDelete + 1,
    'delete called',
  );
  await until(() => view.$$('[data-pm-project]').length === 3, 'deleted card removed');

  view.manager.destroy();
  const persisted = mount(win, library, { storage });
  await persisted.manager.refresh();
  assert.equal(storage.getItem(PROJECT_MANAGER_VIEW_KEY), 'grid');
  persisted.$('[data-pm-view="list"]').click();
  assert.equal(storage.getItem(PROJECT_MANAGER_VIEW_KEY), 'list');
  persisted.manager.destroy();
  const reloaded = mount(win, library, { storage });
  await reloaded.manager.refresh();
  assert.ok(reloaded.$('.pm-projects.pm-list'));
  assert.equal(reloaded.$('[data-pm-view="list"]').getAttribute('aria-pressed'), 'true');
  reloaded.manager.destroy();
});

test('recent list, recovery count and .nect association update independently', async (t) => {
  const win = setupDom(t);
  const [local] = sampleLocations();
  const library = createFakeLibrary({
    locations: [local],
    defaultLocationId: local.id,
    recentFiles: [
      { path: 'C:\\Projects\\Recent One.nect', name: 'Recent One', updatedAtMs: 10 },
      { path: 'C:\\Projects\\Recent Two.json', name: 'Recent Two', updatedAtMs: 20 },
    ],
    recoveryCount: 2,
    listings: { [`${local.id}|`]: { folders: [], files: [] } },
  });
  const view = mount(win, library);
  await view.manager.refresh();
  const recentButtons = view.$$('[data-pm-recent-path]');
  assert.equal(recentButtons.length, 2);
  assert.match(recentButtons[0].textContent, /Recent One/);
  recentButtons[0].click();
  await tick();
  assert.deepEqual(view.opened, ['C:\\Projects\\Recent One.nect']);

  const recovery = view.$('[data-pm-recovery]');
  assert.ok(recovery);
  assert.equal(recovery.textContent, 'Recovery (2)');
  recovery.click();
  await tick();
  assert.equal(view.recoveryOpens(), 1);

  assert.ok(view.$('[data-pm-associate]'));
  assert.equal(view.$('[data-pm-association="associated"]'), null);
  view.$('[data-pm-associate]').click();
  await until(
    () => view.$('[data-pm-association="associated"]')?.textContent === 'Associated',
    'association updates',
  );
  assert.equal(view.$('[data-pm-associate]'), null);
  assert.ok(library.calls.some(([name]) => name === 'registerFileAssociation'));

  library.setRecoveryCount(0);
  await view.manager.refresh();
  assert.equal(view.$('[data-pm-recovery]'), null);
  assert.match(view.$('[data-pm-recent]').textContent, /Recent One/);
});

test('library errors surface in the status line without throwing', async (t) => {
  const win = setupDom(t);
  const [local] = sampleLocations();
  const library = createFakeLibrary({
    locations: [local],
    defaultLocationId: local.id,
    listings: { [`${local.id}|`]: { folders: [], files: [] } },
  });
  library.failNext('listEntries', Error('Folder is not available'));
  const view = mount(win, library);
  await view.manager.refresh();
  assert.equal(view.$('[data-pm-status]').hidden, false);
  assert.equal(view.$('[data-pm-status]').textContent, 'Folder is not available');
  assert.equal(view.$('[data-pm-status]').classList.contains('error'), true);
  assert.match(view.$('[data-pm-projects]').textContent, /No projects/);
  library.failNext('createFolder', Error('A folder with that name already exists'));
  view.$('[data-pm-new-folder]').click();
  const form = view.$('[data-pm-folder-form]');
  form.querySelector('[data-pm-folder-name]').value = 'Duplicate';
  form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
  await until(
    () => view.$('[data-pm-status]').textContent === 'A folder with that name already exists',
    'folder error',
  );
  assert.ok(view.$('[data-pm-folder-form]'), 'form stays open on error');
});

test('project manager shows updater controls visible while the editor is hidden', async (t) => {
  const win = setupDom(t);
  const [local] = sampleLocations();
  const library = createFakeLibrary({
    locations: [local],
    defaultLocationId: local.id,
    listings: { [`${local.id}|`]: { folders: [], files: [] } },
  });
  let updateState = { checking: true, applying: false, result: null };
  let actions = 0;
  const view = mount(win, library, {
    options: {
      update: {
        getState: () => updateState,
        onAction: async () => {
          actions++;
        },
      },
    },
  });
  await view.manager.refresh();
  const initial = view.$('[data-pm-update-action]');
  assert.ok(initial);
  assert.equal(initial.textContent, 'Checking for updates…');
  assert.equal(initial.disabled, true);
  assert.equal(view.$('[data-pm-update-status]').hidden, true);

  updateState = {
    checking: false,
    applying: false,
    result: {
      status: 'update_available',
      latest: { shortCommit: '22222222', commitSubject: 'Fix portable updater' },
    },
  };
  view.manager.syncUpdate();
  const available = view.$('[data-pm-update-action]');
  assert.equal(available.textContent, 'Update available (22222222)');
  assert.equal(available.title, 'Fix portable updater');
  assert.equal(available.disabled, false);
  available.click();
  await tick();
  assert.equal(actions, 1);

  view.manager.reportUpdateStatus('Update server is unavailable (offline)', true);
  const status = view.$('[data-pm-update-status]');
  assert.equal(status.hidden, false);
  assert.equal(status.textContent, 'Update server is unavailable (offline)');
  assert.equal(status.dataset.error, 'true');

  updateState = { checking: false, applying: true, result: updateState.result };
  view.manager.syncUpdate();
  assert.equal(view.$('[data-pm-update-action]').textContent, 'Updating Nect…');
  assert.equal(view.$('[data-pm-update-action]').disabled, true);
  assert.equal(
    view.$('[data-pm-update-status]').textContent,
    'Update server is unavailable (offline)',
  );
});
