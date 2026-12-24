import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { blankDocument } from '../src/core.js';
import {
  migrateLegacyDocumentToCompositionProject,
  serializeCompositionProject,
} from '../src/composition-project-model.js';

const projectContents = (name, width, height) => {
  const doc = blankDocument();
  doc.name = name;
  doc.width = width;
  doc.height = height;
  return serializeCompositionProject(migrateLegacyDocumentToCompositionProject(doc));
};
const otherContents = projectContents('Other Project', 640, 480);
const cliContents = projectContents('CLI Project', 1234, 678);
const otherPath = 'C:\\NectProjects\\Other.nect';
const cliPath = 'C:\\NectProjects\\CLI Project.nect';
const a4Path = 'C:\\NectProjects\\Campaigns\\A4 Poster.nect';
const localLocation = {
  id: 'loc-local',
  name: 'Projects',
  path: 'C:\\NectProjects',
  kind: 'local',
  addedAtMs: 1700000000000,
};
const driveLocation = {
  id: 'loc-drive',
  name: 'Drive',
  path: 'H:\\My Drive\\Nect',
  kind: 'google_drive',
  addedAtMs: 1700000000001,
};
const documentsDefaultPath = 'C:\\Users\\shiro\\Documents\\Nect Projects';
const documentsDefaultLocation = {
  id: 'loc-documents',
  name: 'Nect Projects',
  path: documentsDefaultPath,
  kind: 'local',
  addedAtMs: 1700000000002,
};
const fileRecord = (path, locationId, folder, contents, modifiedAtMs) => {
  const fileName = path.split('\\').pop();
  const name = fileName.replace(/\.(?:nect|json)$/i, '');
  return {
    path,
    locationId,
    folder,
    name,
    fileName,
    ext: fileName.toLowerCase().endsWith('.json') ? 'json' : 'nect',
    contents,
    modifiedAtMs,
    size: new TextEncoder().encode(contents).length,
  };
};

function initialConfig() {
  return {
    locations: [],
    defaultLocationId: null,
    pickQueue: [localLocation, driveLocation],
    folders: { 'loc-local|': [] },
    files: [fileRecord(otherPath, 'loc-local', '', otherContents, 1700000010000)],
    recentFiles: [],
    fileAssociation: {
      registered: false,
      registeredCommand: null,
      currentExe: 'C:\\Apps\\Nect.exe',
      matchesCurrentExe: false,
    },
    recoveryCopies: [],
    startupOpenPath: null,
    chooseUnsavedResult: 'discard',
  };
}

async function installTauriMock(page, initial) {
  await page.addInitScript((initial) => {
    window.isTauri = true;
    const mock = {
      locations: structuredClone(initial.locations),
      defaultLocationId: initial.defaultLocationId,
      pickQueue: structuredClone(initial.pickQueue),
      folders: new Map(Object.entries(structuredClone(initial.folders))),
      files: new Map(initial.files.map((entry) => [entry.path, structuredClone(entry)])),
      recentFiles: structuredClone(initial.recentFiles),
      fileAssociation: structuredClone(initial.fileAssociation),
      recoveryCopies: structuredClone(initial.recoveryCopies),
      startupOpenPath: initial.startupOpenPath,
      suggestedDefaultPath: initial.suggestedDefaultPath ?? null,
      defaultLocation: initial.defaultLocation ? structuredClone(initial.defaultLocation) : null,
      chooseUnsavedResult: initial.chooseUnsavedResult,
      chooseUnsavedCalls: [],
      calls: [],
      tokens: new Map(),
      nextToken: 0,
      clock: 1700000100000,
      thumbnails: new Map(),
      thumbnailCalls: [],
      eventHandlers: new Map(),
      closeChannel: null,
      finishCloseCalls: 0,
      callbacks: new Map(),
      nextCallback: 0,
      cloudEnabled: !!initial.cloudEnabled,
      cloudConfigured: false,
      cloudConnected: false,
      cloudFiles: new Map([
        ['file-fixture', { name: 'Cloud.nect', contents: initial.files[0]?.contents, version: 1 }],
      ]),
      cloudRecent: [],
      cloudTokens: new Map(),
      cloudOffline: false,
    };
    window.__mock = mock;
    const tick = () => {
      mock.clock += 1000;
      return mock.clock;
    };
    const location = (id) => mock.locations.find((entry) => entry.id === id);
    const fileSize = (contents) => new TextEncoder().encode(contents).length;
    const recordRecent = (path) => {
      const file = mock.files.get(path);
      if (!file) return;
      mock.recentFiles = [
        { path, name: file.name, updatedAtMs: tick() },
        ...mock.recentFiles.filter((entry) => entry.path !== path),
      ].slice(0, 30);
    };
    const requireFile = (path) => {
      const file = mock.files.get(path);
      if (!file) throw Error('Project file is not available');
      return file;
    };
    const relPath = (file) => (file.folder ? `${file.folder}/${file.fileName}` : file.fileName);
    const listingFor = (locationId, subpath) => {
      const key = `${locationId}|${subpath || ''}`;
      if (!mock.folders.has(key)) mock.folders.set(key, []);
      const files = [...mock.files.values()]
        .filter((file) => file.locationId === locationId && file.folder === (subpath || ''))
        .map((file) => ({
          name: file.name,
          fileName: file.fileName,
          path: file.path,
          relativePath: relPath(file),
          ext: file.ext,
          size: file.size,
          modifiedAtMs: file.modifiedAtMs,
          thumbnailDataUrl: mock.thumbnails.has(file.path)
            ? 'data:image/svg+xml;base64,' +
              btoa(unescape(encodeURIComponent(mock.thumbnails.get(file.path))))
            : null,
        }));
      return { folders: structuredClone(mock.folders.get(key)), files };
    };
    const uniquePath = (locationId, folder, stem, ext) => {
      const base = location(locationId);
      const prefix = folder ? `${base.path}\\${folder.replace(/\//g, '\\')}` : base.path;
      for (let index = 1; index <= 999; index++) {
        const fileName = index === 1 ? `${stem}.${ext}` : `${stem} (${index}).${ext}`;
        const candidate = `${prefix}\\${fileName}`;
        if (!mock.files.has(candidate)) return { path: candidate, fileName };
      }
      throw Error('Too many projects with that name');
    };
    const bind = (path, contents) => {
      const token = String(++mock.nextToken);
      mock.tokens.set(token, { path, contents });
      return token;
    };
    const cloudBind = (id) => {
      const file = mock.cloudFiles.get(id);
      if (!file) throw Error('Cloud file unavailable');
      const token = 'drive:' + ++mock.nextToken;
      mock.cloudTokens.set(token, { id, version: file.version });
      mock.cloudRecent = [
        { id, name: file.name },
        ...mock.cloudRecent.filter((item) => item.id !== id),
      ];
      return [token, 'Google Drive / ' + file.name, file.contents];
    };
    window.__TAURI_INTERNALS__ = {
      transformCallback: (handler) => {
        const id = ++mock.nextCallback;
        mock.callbacks.set(id, handler);
        return id;
      },
      unregisterCallback: (id) => mock.callbacks.delete(id),
      invoke: async (command, args = {}) => {
        let loggedArgs = {};
        try {
          loggedArgs = structuredClone(args);
        } catch {
          loggedArgs = { ...args, channel: undefined };
        }
        mock.calls.push({ command, args: loggedArgs });
        switch (command) {
          case 'query_build_identity':
            return { version: '0.1.0', commit: 'fixture', profile: 'test' };
          case 'enable_close_guard':
            mock.closeChannel = args.channel;
            return null;
          case 'finish_close':
            mock.finishCloseCalls++;
            return null;
          case 'choose_unsaved':
            mock.chooseUnsavedCalls.push(args.action);
            return mock.chooseUnsavedResult;
          case 'list_system_fonts':
          case 'list_os_outline_fonts':
          case 'list_desktop_font_faces':
          case 'list_private_font_files':
            return [];
          case 'list_recovery':
            return structuredClone(mock.recoveryCopies);
          case 'begin_recovery':
            return 'fixture-recovery';
          case 'write_recovery':
            return Date.now();
          case 'acknowledge_recovery':
            return null;
          case 'plugin:event|listen':
            mock.eventHandlers.set(args.event, args.handler);
            return mock.nextCallback;
          case 'plugin:event|unlisten':
            return null;
          case 'drive_get_state':
            return {
              available: mock.cloudEnabled,
              configured: mock.cloudConfigured,
              connected: mock.cloudConnected,
              accountLabel: 'Fixture',
              recentFiles: mock.cloudRecent,
            };
          case 'drive_import_client':
            mock.cloudConfigured = true;
            return true;
          case 'drive_connect':
            mock.cloudConnected = true;
            return {};
          case 'drive_disconnect':
            mock.cloudConnected = false;
            mock.cloudRecent = [];
            mock.cloudTokens.clear();
            return {};
          case 'drive_open_picker':
            return cloudBind('file-fixture');
          case 'drive_open_recent':
            return cloudBind(args.id);
          case 'drive_save':
            if (mock.cloudOffline) throw Error('Google Drive connection failed');
            {
              const b = mock.cloudTokens.get(args.token);
              const file = mock.cloudFiles.get(b.id);
              if (b.version !== file.version) throw Error('Drive conflict: cloud copy changed');
              file.contents = args.contents;
              b.version = ++file.version;
              return [args.token, 'Google Drive / ' + file.name, args.operation];
            }
          case 'drive_save_as':
            if (mock.cloudOffline) throw Error('Google Drive connection failed');
            {
              const id = 'file-new-' + ++mock.nextToken;
              const name = args.name.endsWith('.nect') ? args.name : args.name + '.nect';
              mock.cloudFiles.set(id, { name, contents: args.contents, version: 1 });
              const [token, path] = cloudBind(id);
              return [token, path, args.operation];
            }
          case 'drive_release':
            mock.cloudTokens.delete(args.token);
            return null;
          case 'get_project_library_state':
            return {
              defaultLocationId: mock.defaultLocationId,
              locations: structuredClone(mock.locations),
              recentFiles: structuredClone(mock.recentFiles),
              fileAssociation: structuredClone(mock.fileAssociation),
              startupOpenPath: mock.startupOpenPath,
              suggestedDefaultPath: mock.suggestedDefaultPath,
            };
          case 'ensure_default_project_location': {
            if (!mock.defaultLocation)
              throw Error('The standard Documents folder is not available');
            let target = mock.locations.find(
              (entry) =>
                entry.id === mock.defaultLocation.id ||
                entry.path.toLowerCase() === mock.defaultLocation.path.toLowerCase(),
            );
            if (!target) {
              target = structuredClone(mock.defaultLocation);
              mock.locations.push(target);
              if (!mock.folders.has(`${target.id}|`)) mock.folders.set(`${target.id}|`, []);
            }
            mock.defaultLocationId = target.id;
            return structuredClone(target);
          }
          case 'consume_startup_open_file': {
            const path = mock.startupOpenPath;
            mock.startupOpenPath = null;
            return path || null;
          }
          case 'pick_and_add_project_location': {
            const next = mock.pickQueue.shift();
            if (!next) return null;
            let existing = mock.locations.find((entry) => entry.id === next.id);
            if (!existing) {
              existing = structuredClone(next);
              mock.locations.push(existing);
              mock.folders.set(`${existing.id}|`, []);
              if (!mock.defaultLocationId) mock.defaultLocationId = existing.id;
            }
            return structuredClone(existing);
          }
          case 'set_default_project_location':
            if (!location(args.id)) throw Error('Unknown project folder');
            mock.defaultLocationId = args.id;
            return null;
          case 'rename_project_location': {
            const target = location(args.id);
            if (!target) throw Error('Unknown project folder');
            if (!args.name?.trim()) throw Error('Enter a folder name of 1 to 120 characters');
            target.name = args.name.trim();
            return structuredClone(target);
          }
          case 'remove_project_location': {
            const index = mock.locations.findIndex((entry) => entry.id === args.id);
            if (index < 0) throw Error('Unknown project folder');
            mock.locations.splice(index, 1);
            if (mock.defaultLocationId === args.id)
              mock.defaultLocationId = mock.locations[index]?.id || mock.locations[0]?.id || null;
            return null;
          }
          case 'list_library_entries':
            if (!location(args.locationId)) throw Error('Unknown project folder');
            return listingFor(args.locationId, args.subpath || '');
          case 'create_library_folder': {
            const base = location(args.locationId);
            if (!base) throw Error('Unknown project folder');
            const raw = (args.folderName || '').trim();
            if (!raw) throw Error('Enter a folder name');
            const subpath = args.subpath || '';
            const key = `${args.locationId}|${subpath}`;
            const folders = mock.folders.get(key) || [];
            if (folders.some((entry) => entry.name === raw))
              throw Error('A folder with that name already exists');
            const entry = {
              name: raw,
              relativePath: subpath ? `${subpath}/${raw}` : raw,
              modifiedAtMs: tick(),
            };
            folders.push(entry);
            mock.folders.set(key, folders);
            mock.folders.set(`${args.locationId}|${entry.relativePath}`, []);
            return structuredClone(entry);
          }
          case 'create_project_in_library': {
            const locationId = args.locationId || mock.defaultLocationId;
            if (!locationId) throw Error('Choose a default project folder first');
            if (!location(locationId)) throw Error('Unknown project folder');
            const subpath = args.subpath || '';
            const stem =
              String(args.projectName || 'Untitled')
                .trim()
                .replace(/\.nect$/i, '') || 'Untitled';
            const { path, fileName } = uniquePath(locationId, subpath, stem, 'nect');
            const modifiedAtMs = tick();
            mock.files.set(path, {
              path,
              locationId,
              folder: subpath,
              name: stem,
              fileName,
              ext: 'nect',
              contents: args.contents,
              modifiedAtMs,
              size: fileSize(args.contents),
            });
            const token = bind(path, args.contents);
            recordRecent(path);
            return [token, path];
          }
          case 'open_project_from_path': {
            const file = requireFile(args.path);
            const token = bind(file.path, file.contents);
            recordRecent(file.path);
            return [token, file.path, file.contents];
          }
          case 'save_project': {
            if (args.token) {
              const binding = mock.tokens.get(args.token);
              if (!binding) throw Error('Unknown file binding; use Save As');
              const file = requireFile(binding.path);
              file.contents = args.contents;
              file.size = fileSize(args.contents);
              file.modifiedAtMs = tick();
              binding.contents = args.contents;
              recordRecent(file.path);
              return [args.token, file.path, args.operation];
            }
            throw Error('Save As is not used by this fixture');
          }
          case 'release_project':
            mock.tokens.delete(args.token);
            return null;
          case 'save_project_thumbnail': {
            if (
              typeof args.svgMarkup !== 'string' ||
              !args.svgMarkup.trimStart().startsWith('<svg')
            )
              throw Error('Thumbnail must be SVG markup');
            requireFile(args.path);
            mock.thumbnails.set(args.path, args.svgMarkup);
            mock.thumbnailCalls.push({ path: args.path, svgMarkup: args.svgMarkup });
            return null;
          }
          case 'rename_library_project': {
            const file = requireFile(args.path);
            const stem =
              String(args.newName || 'Untitled')
                .trim()
                .replace(new RegExp(`\\.${file.ext}$`, 'i'), '') || 'Untitled';
            const parent = file.path.slice(0, file.path.lastIndexOf('\\'));
            const fileName = `${stem}.${file.ext}`;
            const target = `${parent}\\${fileName}`;
            if (target === file.path) return file.path;
            if (mock.files.has(target)) throw Error('A project with that name already exists');
            mock.files.delete(file.path);
            const oldPath = file.path;
            file.path = target;
            file.name = stem;
            file.fileName = fileName;
            file.modifiedAtMs = tick();
            mock.files.set(target, file);
            for (const binding of mock.tokens.values())
              if (binding.path === oldPath) binding.path = target;
            if (mock.thumbnails.has(oldPath)) {
              mock.thumbnails.set(target, mock.thumbnails.get(oldPath));
              mock.thumbnails.delete(oldPath);
            }
            for (const entry of mock.recentFiles)
              if (entry.path === oldPath) {
                entry.path = target;
                entry.name = stem;
              }
            recordRecent(target);
            return target;
          }
          case 'duplicate_library_project': {
            const file = requireFile(args.path);
            const { path, fileName } = uniquePath(
              file.locationId,
              file.folder,
              `${file.name} copy`,
              file.ext,
            );
            mock.files.set(path, {
              ...structuredClone(file),
              path,
              name: fileName.replace(new RegExp(`\\.${file.ext}$`, 'i'), ''),
              fileName,
              modifiedAtMs: tick(),
            });
            return path;
          }
          case 'delete_library_project': {
            if (!mock.files.has(args.path)) throw Error('Project file is not available');
            for (const binding of mock.tokens.values())
              if (binding.path === args.path)
                throw Error('Close or release this project before deleting it');
            mock.files.delete(args.path);
            mock.thumbnails.delete(args.path);
            mock.recentFiles = mock.recentFiles.filter((entry) => entry.path !== args.path);
            return null;
          }
          case 'reveal_in_explorer':
            requireFile(args.path);
            return null;
          case 'get_nect_file_association_status':
            return structuredClone(mock.fileAssociation);
          case 'register_nect_file_association':
            mock.fileAssociation = {
              registered: true,
              registeredCommand: `"${mock.fileAssociation.currentExe}" "%1"`,
              currentExe: mock.fileAssociation.currentExe,
              matchesCurrentExe: true,
            };
            return structuredClone(mock.fileAssociation);
          case 'open_project':
            return null;
          default:
            throw Error('Unexpected fixture IPC: ' + command);
        }
      },
    };
    window.__emitMockOpenFile = (path) => {
      const id = mock.eventHandlers.get('nect://open-file');
      const callback = id ? mock.callbacks.get(id) : null;
      if (!callback) throw Error('No nect://open-file listener registered');
      callback({ event: 'nect://open-file', id: 1, payload: path });
    };
    window.__closeMock = async () => {
      if (!mock.closeChannel) throw Error('No close channel');
      await mock.closeChannel.onmessage();
    };
  }, initial);
}

const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (process.platform === 'win32'
      ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
      : '/usr/bin/chromium'),
  headless: true,
  chromiumSandbox: true,
});
let server = null;
let baseURL = process.env.BASE_URL;
let page1 = null;
let page2 = null;
let page3 = null;
let page4 = null;
const errors = [];
try {
  if (!baseURL) {
    server = await createServer({
      logLevel: 'error',
      server: { host: '127.0.0.1', port: 0 },
    });
    await server.listen();
    baseURL = `http://127.0.0.1:${server.httpServer.address().port}`;
  }
  await mkdir(resolve('test-results'), { recursive: true });
  const track = (page) => {
    page.on('pageerror', (error) => errors.push(error.message));
  };
  const calls = (page, name) =>
    page.evaluate(
      (command) => window.__mock.calls.filter((call) => call.command === command),
      name,
    );

  // ---------------------------------------------------------------------------
  // Main project manager flow: no location → add/switch → folders → A4 new project
  // → library save/bind → Ctrl+S → Home → grid/list/search/menus → reopen →
  // single-instance event → manager close.
  // ---------------------------------------------------------------------------
  page1 = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  track(page1);
  page1.setDefaultTimeout(20000);
  await page1.route(/\.(?:ttf|otf|ttc|otc|woff2?)(?:\?|$)/i, (route) => route.abort());
  await installTauriMock(page1, initialConfig());
  await page1.goto(baseURL);
  await page1.waitForFunction(() => !!window.nect);
  const manager = page1.locator('[data-project-manager]');
  await manager.waitFor({ state: 'visible' });
  assert.equal(await page1.locator('#app').isHidden(), true, 'editor is hidden behind the manager');
  assert.equal(
    (await page1.locator('.graph .node').count()) > 0,
    true,
    'editor session still exists behind manager',
  );
  assert.equal(await page1.locator('[data-pm-choose-folder]').count(), 1);
  assert.equal(await page1.locator('[data-pm-open-file]').count(), 1);
  assert.equal(await page1.locator('[data-pm-new]').count(), 1);
  assert.equal(await page1.locator('[data-pm-associate]').textContent(), 'Associate .nect');

  // Native file association status updates to Associated.
  await page1.locator('[data-pm-associate]').click();
  await page1.locator('[data-pm-association="associated"]').waitFor();
  assert.equal(
    await page1.locator('[data-pm-association="associated"]').textContent(),
    'Associated',
  );
  assert.equal((await calls(page1, 'register_nect_file_association')).length, 1);

  // Add local library and Google Drive library, badges and switching.
  await page1.locator('[data-pm-choose-folder]').click();
  await page1.locator('[data-pm-location="loc-local"]').waitFor();
  assert.equal(
    await page1.locator('[data-pm-location="loc-local"] [data-badge="default"]').textContent(),
    'Default',
  );
  await page1.locator('[data-pm-location="loc-local"] [data-pm-select-location]').click();
  await page1.locator('[data-pm-project]').first().waitFor();
  assert.match(await page1.locator('[data-pm-project]').first().textContent(), /Other.*\.nect/);
  assert.equal(
    await page1.locator('[data-pm-project] .pm-thumb img').count(),
    0,
    'projects without a thumbnail use the minimal placeholder',
  );
  assert.ok(await page1.locator('[data-pm-project] .pm-placeholder').count());

  await page1.locator('[data-pm-add-location]').click();
  await page1.locator('[data-pm-location="loc-drive"]').waitFor();
  assert.equal(
    await page1.locator('[data-pm-location="loc-drive"] [data-badge="google-drive"]').textContent(),
    'Google Drive',
  );
  assert.equal(
    await page1.locator('[data-pm-location="loc-drive"] [data-badge="default"]').count(),
    0,
  );
  await page1.locator('[data-pm-location="loc-local"] [data-pm-select-location]').click();
  await page1.locator('[data-pm-project]').first().waitFor();

  // Set Default and Rename are single-purpose controls.
  await page1.locator('[data-pm-location="loc-drive"] [data-pm-select-location]').click();
  await page1.locator('[data-pm-set-default]').click();
  await page1.locator('[data-pm-location="loc-drive"] [data-badge="default"]').waitFor();
  assert.equal(
    await page1.locator('[data-pm-location="loc-local"] [data-badge="default"]').count(),
    0,
  );
  await page1.locator('[data-pm-location="loc-local"] [data-pm-select-location]').click();
  await page1.locator('[data-pm-set-default]').click();
  await page1.locator('[data-pm-location="loc-local"] [data-badge="default"]').waitFor();

  await page1.locator('[data-pm-location="loc-drive"] [data-pm-select-location]').click();
  await page1.locator('[data-pm-rename-location]').click();
  const renameLocationDialog = page1.locator('dialog[data-pm-dialog="rename-location"]');
  await renameLocationDialog.waitFor();
  await renameLocationDialog.locator('[data-pm-dialog-input]').fill('Google Drive Work');
  await renameLocationDialog.locator('[data-pm-dialog-confirm]').click();
  await renameLocationDialog.waitFor({ state: 'detached' });
  await page1.locator('[data-pm-location="loc-drive"]', { hasText: 'Google Drive Work' }).waitFor();
  await page1.locator('[data-pm-location="loc-local"] [data-pm-select-location]').click();
  await page1.locator('[data-pm-project]').first().waitFor();

  // Create and enter a subfolder; projects are created inside the current folder.
  await page1.locator('[data-pm-new-folder]').click();
  const folderForm = page1.locator('[data-pm-folder-form]');
  await folderForm.waitFor();
  await folderForm.locator('[data-pm-folder-name]').fill('Campaigns');
  await folderForm.locator('button[type="submit"]').click();
  const campaignFolder = page1.locator('[data-pm-folder="Campaigns"]');
  await campaignFolder.waitFor();
  await campaignFolder.click();
  await page1.locator('[data-pm-crumb="Campaigns"]').waitFor();
  assert.equal(await page1.locator('[data-pm-up]').isEnabled(), true);
  await page1.locator('[data-pm-projects]', { hasText: 'No projects' }).waitFor();

  // Illustrator-style New Project dialog: A4 mm, unit conversion, orientation,
  // custom preset persistence and selected subfolder display.
  await page1.locator('[data-pm-new]').click();
  const dialog = page1.locator('.new-project-dialog[open]');
  await dialog.waitFor();
  assert.equal(await dialog.locator('[data-preset-tab="recent"]').textContent(), 'Recent');
  assert.equal(await dialog.locator('[data-preset-tab="web"]').textContent(), 'Web & UI');
  assert.equal(await dialog.locator('[data-preset-tab="social"]').textContent(), 'Social');
  assert.equal(await dialog.locator('[data-preset-tab="video"]').textContent(), 'Video');
  assert.equal(await dialog.locator('[data-preset-tab="print"]').textContent(), 'Print');
  assert.equal(await dialog.locator('[data-preset-tab="custom"]').textContent(), 'Custom');
  await dialog.locator('[data-preset-tab="print"]').click();
  assert.equal(await dialog.locator('[data-preset-card]').count(), 6);
  await dialog.locator('[data-preset-select="print-a4"]').click();
  assert.equal(await dialog.locator('[name="width"]').inputValue(), '210');
  assert.equal(await dialog.locator('[name="height"]').inputValue(), '297');
  assert.equal(await dialog.locator('[name="unit"]').inputValue(), 'mm');
  assert.equal(
    await dialog.locator('[data-orientation="portrait"]').getAttribute('aria-pressed'),
    'true',
  );
  assert.equal(
    await dialog.locator('[data-orientation="landscape"]').getAttribute('aria-pressed'),
    'false',
  );
  await dialog.locator('[data-orientation="landscape"]').click();
  assert.equal(await dialog.locator('[name="width"]').inputValue(), '297');
  assert.equal(await dialog.locator('[name="height"]').inputValue(), '210');
  assert.equal(
    await dialog.locator('[data-orientation="landscape"]').getAttribute('aria-pressed'),
    'true',
  );
  await dialog.locator('[data-orientation="portrait"]').click();
  assert.equal(await dialog.locator('[name="width"]').inputValue(), '210');
  assert.equal(await dialog.locator('[name="height"]').inputValue(), '297');

  await dialog.locator('[name="unit"]').selectOption('cm');
  assert.equal(await dialog.locator('[name="width"]').inputValue(), '21');
  assert.equal(await dialog.locator('[name="height"]').inputValue(), '29.7');
  await dialog.locator('[name="unit"]').selectOption('mm');
  assert.equal(await dialog.locator('[name="width"]').inputValue(), '210');
  assert.equal(await dialog.locator('[name="height"]').inputValue(), '297');

  await dialog.locator('[name="projectName"]').fill('A4 Poster');
  await page1.screenshot({
    path: resolve('test-results/new-project-dialog.png'),
    fullPage: true,
  });
  await dialog.locator('[data-save-preset]').click();
  assert.equal(
    await dialog.locator('[data-preset-tab="custom"]').getAttribute('aria-selected'),
    'true',
  );
  await dialog.locator('[data-preset-card]', { hasText: 'A4 Poster' }).waitFor();
  const presetStorage = await page1.evaluate(() =>
    JSON.parse(localStorage.getItem('nect.project-presets.v1')),
  );
  assert.equal(presetStorage.custom.length, 1);
  assert.equal(presetStorage.custom[0].width, 210);
  assert.equal(presetStorage.custom[0].unit, 'mm');
  assert.equal(await dialog.locator('[name="locationId"]').inputValue(), 'loc-local');
  assert.match(
    await dialog.locator('[data-selected-subpath]').textContent(),
    /Projects \/ Campaigns/,
  );

  await dialog.locator('button[type="submit"]').click();
  await dialog.waitFor({ state: 'detached' });
  await page1.locator('#app:not([hidden]) .canvas-stage').waitFor();
  await page1.waitForFunction(
    (path) => window.nect.fileState.binding?.path === path && window.nect.fileState.dirty === false,
    a4Path,
  );
  const created = await page1.evaluate(() => ({
    width: window.nect.document.width,
    height: window.nect.document.height,
    projectName: window.nect.projectSnapshot().name,
    binding: window.nect.fileState.binding,
    unit: document.querySelector('[data-artboard-unit]')?.value,
  }));
  assert.ok(Math.abs(created.width - 793.7007874015748) < 1e-9);
  assert.ok(Math.abs(created.height - 1122.5196850393702) < 1e-9);
  assert.equal(created.projectName, 'A4 Poster');
  assert.equal(created.binding.path, a4Path);
  assert.equal(created.unit, 'mm');
  const createCall = (await calls(page1, 'create_project_in_library')).at(-1);
  assert.equal(createCall.args.locationId, 'loc-local');
  assert.equal(createCall.args.subpath, 'Campaigns');
  assert.equal(createCall.args.projectName, 'A4 Poster');
  assert.equal(await page1.evaluate((path) => window.__mock.files.has(path), a4Path), true);
  await page1.waitForFunction(
    (path) => window.__mock.thumbnailCalls.some((call) => call.path === path),
    a4Path,
  );
  assert.equal((await page1.evaluate(() => window.__mock.chooseUnsavedCalls)).length, 0);
  await page1.screenshot({
    path: resolve('test-results/project-manager-editor.png'),
    fullPage: true,
  });

  // Dirty document + Ctrl+S saves directly to the bound .nect without any dialog
  // and refreshes the SVG thumbnail cache.
  await page1.evaluate(() => {
    window.nect.dispatch({
      ...window.nect.commandState,
      type: 'set-document-settings',
      payload: { key: 'width', value: 800 },
    });
  });
  assert.equal(await page1.evaluate(() => window.nect.fileState.dirty), true);
  const thumbnailCountBefore = await page1.evaluate(() => window.__mock.thumbnailCalls.length);
  await page1.keyboard.press('Control+s');
  await page1.waitForFunction(() => window.nect.fileState.dirty === false);
  assert.equal(await page1.locator('dialog[open]').count(), 0, 'Ctrl+S never opens a save dialog');
  const savedCall = (await calls(page1, 'save_project')).at(-1);
  assert.equal(savedCall.args.token, created.binding.token);
  assert.equal(savedCall.args.contents.includes('"width":800'), true);
  assert.equal(
    await page1.evaluate(
      (path) => window.__mock.files.get(path).contents.includes('"width":800'),
      a4Path,
    ),
    true,
  );
  await page1.waitForFunction(
    (count) => window.__mock.thumbnailCalls.length > count,
    thumbnailCountBefore,
  );
  assert.equal(await page1.evaluate(() => window.__mock.thumbnailCalls.at(-1).path), a4Path);
  assert.match(await page1.evaluate(() => window.__mock.thumbnailCalls.at(-1).svgMarkup), /^<svg/);

  // Leaving for the manager guards unsaved changes and shows the thumbnail card.
  await page1.evaluate(() => {
    window.nect.dispatch({
      ...window.nect.commandState,
      type: 'set-document-settings',
      payload: { key: 'width', value: 810 },
    });
  });
  assert.equal(await page1.evaluate(() => window.nect.fileState.dirty), true);
  await page1.locator('[data-action="project-manager"]').click();
  await manager.waitFor({ state: 'visible' });
  assert.equal((await page1.evaluate(() => window.__mock.chooseUnsavedCalls)).length, 1);
  assert.match(await page1.evaluate(() => window.__mock.chooseUnsavedCalls[0]), /project manager/i);
  assert.equal(await page1.locator('#app').isHidden(), true);
  const a4Card = page1.locator('[data-pm-project]', { hasText: 'A4 Poster' });
  await a4Card.waitFor();
  const thumbSource = await a4Card.locator('.pm-thumb img').getAttribute('src');
  assert.match(thumbSource, /^data:image\/svg\+xml;base64,/);
  assert.match(await a4Card.textContent(), /\.nect/);
  assert.match(await a4Card.textContent(), /\d{4}-\d{2}-\d{2} \d{2}:\d{2}/);
  assert.match(await a4Card.textContent(), /\d+(?:\.\d+)? (?:B|KB|MB)/);
  await page1.locator('[data-pm-recent] [data-pm-recent-path]', { hasText: 'A4 Poster' }).waitFor();
  await page1.screenshot({
    path: resolve('test-results/project-manager-grid.png'),
    fullPage: true,
  });

  // Grid/List are independent buttons and persist in localStorage.
  assert.equal(await page1.locator('[data-pm-view="grid"]').getAttribute('aria-pressed'), 'true');
  await page1.locator('[data-pm-view="list"]').click();
  await page1.locator('.pm-projects.pm-list').waitFor();
  assert.deepEqual(await page1.locator('.pm-list-head span').allTextContents(), [
    'Name',
    'Type',
    'Updated',
    'Size',
    '',
  ]);
  assert.equal(await page1.locator('[data-pm-view="list"]').getAttribute('aria-pressed'), 'true');
  assert.equal(
    await page1.evaluate(() => localStorage.getItem('nect.project-manager-view.v1')),
    'list',
  );
  await page1.locator('[data-pm-view="grid"]').click();
  await page1.locator('.pm-projects.pm-grid').waitFor();
  assert.equal(
    await page1.evaluate(() => localStorage.getItem('nect.project-manager-view.v1')),
    'grid',
  );

  // Search filters in real time.
  const search = page1.locator('[data-pm-search]');
  await search.fill('A4');
  assert.equal(await page1.locator('[data-pm-project]').count(), 1);
  await search.fill('no-such-project');
  await page1.locator('[data-pm-projects]', { hasText: 'No projects' }).waitFor();
  await search.fill('');
  assert.equal(await page1.locator('[data-pm-project]').count(), 1);

  // ⋯ menu: Duplicate, Rename, Reveal and confirmed Delete.
  const openCardMenu = async (card, label) => {
    await card.locator('.pm-project-menu summary').click();
    await card.locator('.pm-menu-items button', { hasText: label }).click();
  };
  await openCardMenu(a4Card, 'Duplicate');
  await page1.locator('[data-pm-project]', { hasText: 'A4 Poster copy' }).waitFor();
  assert.equal(await page1.locator('[data-pm-project]').count(), 2);
  const copyCard = page1.locator('[data-pm-project]', { hasText: 'A4 Poster copy' });
  await openCardMenu(copyCard, 'Rename');
  const renameProjectDialog = page1.locator('dialog[data-pm-dialog="rename-project"]');
  await renameProjectDialog.waitFor();
  await renameProjectDialog.locator('[data-pm-dialog-input]').fill('A4 Copy Renamed');
  await renameProjectDialog.locator('[data-pm-dialog-confirm]').click();
  await renameProjectDialog.waitFor({ state: 'detached' });
  const renamedCard = page1.locator('[data-pm-project]', { hasText: 'A4 Copy Renamed' });
  await renamedCard.waitFor();
  await openCardMenu(renamedCard, 'Reveal in Explorer');
  await page1.waitForFunction(() =>
    window.__mock.calls.some((call) => call.command === 'reveal_in_explorer'),
  );
  await openCardMenu(renamedCard, 'Delete');
  const deleteDialog = page1.locator('dialog[data-pm-dialog="delete-project"]');
  await deleteDialog.waitFor();
  assert.match(await deleteDialog.textContent(), /A4 Copy Renamed\.nect/);
  await deleteDialog.locator('[data-pm-delete-cancel]').click();
  await deleteDialog.waitFor({ state: 'detached' });
  assert.equal(await page1.locator('[data-pm-project]').count(), 2);
  assert.equal(
    await page1.evaluate(() =>
      window.__mock.files.has('C:\\NectProjects\\Campaigns\\A4 Copy Renamed.nect'),
    ),
    true,
  );
  await openCardMenu(renamedCard, 'Delete');
  await deleteDialog.waitFor();
  await deleteDialog.locator('[data-pm-delete-confirm]').click();
  await deleteDialog.waitFor({ state: 'detached' });
  await page1.waitForFunction(() => document.querySelectorAll('[data-pm-project]').length === 1);
  assert.equal(
    await page1.evaluate(() =>
      window.__mock.files.has('C:\\NectProjects\\Campaigns\\A4 Copy Renamed.nect'),
    ),
    false,
  );

  // Double-click opens the project immediately from the card.
  const remainingCard = page1.locator('[data-pm-project]', { hasText: 'A4 Poster' });
  await remainingCard.dblclick();
  await page1.locator('#app:not([hidden]) .canvas-stage').waitFor();
  await page1.waitForFunction(
    (path) => window.nect.fileState.binding?.path === path && window.nect.document.width === 800,
    a4Path,
  );
  assert.equal(await manager.isHidden(), true);
  assert.equal((await page1.evaluate(() => window.__mock.chooseUnsavedCalls)).length, 1);

  await page1.locator('[data-action="project-manager"]').click();
  await manager.waitFor({ state: 'visible' });
  await page1.locator('[data-pm-project]', { hasText: 'A4 Poster' }).waitFor();

  // Selecting a card and pressing Enter also opens it.
  const remainingAgain = page1.locator('[data-pm-project]', { hasText: 'A4 Poster' });
  await remainingAgain.click();
  assert.equal(await remainingAgain.getAttribute('aria-selected'), 'true');
  await remainingAgain.focus();
  await page1.keyboard.press('Enter');
  await page1.locator('#app:not([hidden]) .canvas-stage').waitFor();
  await page1.waitForFunction(
    (path) => window.nect.fileState.binding?.path === path && window.nect.document.width === 800,
    a4Path,
  );
  assert.equal(await manager.isHidden(), true);
  assert.equal((await page1.evaluate(() => window.__mock.chooseUnsavedCalls)).length, 1);

  await page1.locator('[data-action="project-manager"]').click();
  await manager.waitFor({ state: 'visible' });
  await page1.locator('[data-pm-project]', { hasText: 'A4 Poster' }).waitFor();
  assert.equal((await page1.evaluate(() => window.__mock.chooseUnsavedCalls)).length, 1);

  // Single-instance nect://open-file while the manager is visible opens directly.
  await page1.evaluate((path) => window.__emitMockOpenFile(path), otherPath);
  await page1.locator('#app:not([hidden]) .canvas-stage').waitFor();
  await page1.waitForFunction(
    (path) => window.nect.fileState.binding?.path === path && window.nect.document.width === 640,
    otherPath,
  );
  assert.equal(await manager.isHidden(), true);
  assert.equal(await page1.evaluate(() => window.nect.projectSnapshot().name), 'Other Project');
  assert.equal((await page1.evaluate(() => window.__mock.chooseUnsavedCalls)).length, 1);

  // From a dirty editor the event passes through the existing unsaved guard.
  await page1.evaluate(() => {
    window.nect.dispatch({
      ...window.nect.commandState,
      type: 'set-document-settings',
      payload: { key: 'width', value: 650 },
    });
  });
  assert.equal(await page1.evaluate(() => window.nect.fileState.dirty), true);
  await page1.evaluate((path) => window.__emitMockOpenFile(path), a4Path);
  await page1.waitForFunction(
    (path) =>
      window.nect.fileState.binding?.path === path &&
      window.nect.document.width === 800 &&
      window.nect.fileState.dirty === false,
    a4Path,
  );
  const guardCalls = await page1.evaluate(() => window.__mock.chooseUnsavedCalls);
  assert.equal(guardCalls.length, 2);
  assert.equal(guardCalls[1], 'opening a project');

  // Closing while the manager is visible finishes without an unsaved prompt.
  await page1.locator('[data-action="project-manager"]').click();
  await manager.waitFor({ state: 'visible' });
  await page1.evaluate(() => window.__closeMock());
  await page1.waitForFunction(() => window.__mock.finishCloseCalls === 1);
  assert.equal((await page1.evaluate(() => window.__mock.chooseUnsavedCalls)).length, 2);

  // ---------------------------------------------------------------------------
  // CLI launch: consume_startup_open_file + open_project_from_path skip the
  // manager and open the editor directly; window.nect.load also closes it.
  // ---------------------------------------------------------------------------
  page2 = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  track(page2);
  page2.setDefaultTimeout(20000);
  await page2.route(/\.(?:ttf|otf|ttc|otc|woff2?)(?:\?|$)/i, (route) => route.abort());
  await installTauriMock(page2, {
    ...initialConfig(),
    locations: [localLocation],
    defaultLocationId: localLocation.id,
    pickQueue: [],
    folders: { 'loc-local|': [] },
    files: [fileRecord(cliPath, 'loc-local', '', cliContents, 1700000020000)],
    startupOpenPath: cliPath,
  });
  await page2.goto(baseURL);
  await page2.waitForFunction(() => !!window.nect);
  await page2.locator('#app:not([hidden]) .canvas-stage').waitFor();
  await page2.waitForFunction(
    (path) => window.nect.fileState.binding?.path === path && window.nect.document.width === 1234,
    cliPath,
  );
  assert.equal(await page2.locator('[data-project-manager]').count(), 0);
  assert.equal(await page2.evaluate(() => window.nect.fileState.dirty), false);
  assert.equal(await page2.evaluate(() => window.nect.projectSnapshot().name), 'CLI Project');
  const cliCommands = await page2.evaluate(() => window.__mock.calls.map((call) => call.command));
  assert.ok(cliCommands.includes('get_project_library_state'));
  assert.ok(cliCommands.includes('consume_startup_open_file'));
  assert.ok(cliCommands.includes('open_project_from_path'));
  assert.equal((await page2.evaluate(() => window.__mock.chooseUnsavedCalls)).length, 0);

  await page2.locator('[data-action="project-manager"]').click();
  await page2.locator('[data-project-manager]').waitFor({ state: 'visible' });
  const replacement = projectContents('Loaded By Hook', 321, 123);
  await page2.evaluate((text) => window.nect.load(text), replacement);
  await page2.waitForFunction(() => window.nect.document.width === 321);
  await page2.locator('#app:not([hidden]) .canvas-stage').waitFor();
  assert.equal(await page2.locator('[data-project-manager]').isHidden(), true);

  // ---------------------------------------------------------------------------
  // Standard Documents library: first run starts with Nect Projects registered
  // and selected as default, New Project presets that location, and removing
  // every location leaves an empty state that can restore the default in one
  // click without duplicating the registration.
  // ---------------------------------------------------------------------------
  page3 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  track(page3);
  page3.setDefaultTimeout(20000);
  await page3.route(/\.(?:ttf|otf|ttc|otc|woff2?)(?:\?|$)/i, (route) => route.abort());
  await installTauriMock(page3, {
    ...initialConfig(),
    locations: [documentsDefaultLocation],
    defaultLocationId: documentsDefaultLocation.id,
    defaultLocation: documentsDefaultLocation,
    suggestedDefaultPath: documentsDefaultPath,
    pickQueue: [],
    folders: { [`${documentsDefaultLocation.id}|`]: [] },
    files: [],
  });
  await page3.goto(baseURL);
  await page3.waitForFunction(() => !!window.nect);
  const manager3 = page3.locator('[data-project-manager]');
  await manager3.waitFor({ state: 'visible' });
  const standardLocation = page3.locator('[data-pm-location="loc-documents"]');
  await standardLocation.waitFor();
  assert.match(await standardLocation.textContent(), /Nect Projects/);
  assert.equal(await standardLocation.locator('[data-badge="default"]').textContent(), 'Default');
  assert.equal(
    await page3.locator('[data-pm-select-location="loc-documents"]').getAttribute('aria-current'),
    'true',
    'standard Documents library is selected on first run',
  );
  assert.equal(await page3.locator('[data-pm-choose-folder]').count(), 0);

  await page3.locator('[data-pm-new]').click();
  const defaultDialog = page3.locator('.new-project-dialog[open]');
  await defaultDialog.waitFor();
  assert.equal(
    await defaultDialog.locator('[name="locationId"]').inputValue(),
    'loc-documents',
    'New Project presets the standard library as save location',
  );
  assert.match(
    await defaultDialog.locator('[data-selected-subpath]').textContent(),
    /Nect Projects/,
  );
  await defaultDialog.locator('[name="projectName"]').fill('Default Project');
  await defaultDialog.locator('button[type="submit"]').click();
  await defaultDialog.waitFor({ state: 'detached' });
  await page3.locator('#app:not([hidden]) .canvas-stage').waitFor();
  await page3.waitForFunction(
    (path) => window.nect.fileState.binding?.path === path,
    'C:\\Users\\shiro\\Documents\\Nect Projects\\Default Project.nect',
  );
  const defaultCreateCall = (await calls(page3, 'create_project_in_library')).at(-1);
  assert.equal(defaultCreateCall.args.locationId, 'loc-documents');
  assert.equal(defaultCreateCall.args.projectName, 'Default Project');
  assert.equal(
    await page3.evaluate(() =>
      window.__mock.files.has('C:\\Users\\shiro\\Documents\\Nect Projects\\Default Project.nect'),
    ),
    true,
  );

  await page3.locator('[data-action="project-manager"]').click();
  await manager3.waitFor({ state: 'visible' });
  await page3.locator('[data-pm-location="loc-documents"]').waitFor();
  await page3.locator('[data-pm-remove-location]').click();
  await page3.locator('[data-pm-use-default-folder]').waitFor();
  assert.equal(await page3.locator('[data-pm-location]').count(), 0);
  assert.equal(await page3.locator('[data-pm-choose-folder]').count(), 1);
  assert.equal(await page3.locator('[data-pm-use-default-folder]').count(), 1);
  assert.equal(await page3.locator('[data-pm-default-path]').textContent(), documentsDefaultPath);
  assert.match(
    await page3.locator('[data-pm-use-default-folder]').textContent(),
    /^Use Default Folder$/,
  );
  assert.match(
    await page3.locator('[data-pm-choose-folder]').textContent(),
    /^Choose Project Folder…$/,
  );

  await page3.locator('[data-pm-use-default-folder]').click();
  await page3.locator('[data-pm-location="loc-documents"]').waitFor();
  assert.equal(await page3.locator('[data-pm-location="loc-documents"]').count(), 1);
  assert.equal(
    await page3.locator('[data-pm-select-location="loc-documents"]').getAttribute('aria-current'),
    'true',
  );
  assert.equal(
    await page3.locator('[data-pm-location="loc-documents"] [data-badge="default"]').textContent(),
    'Default',
  );
  assert.equal(await page3.locator('[data-pm-use-default-folder]').count(), 0);
  assert.equal((await calls(page3, 'ensure_default_project_location')).length, 1);
  assert.equal(
    await page3.evaluate(
      () => window.__mock.locations.filter((entry) => entry.id === 'loc-documents').length,
    ),
    1,
  );

  // Direct cloud path uses exactly the same UI, lifecycle and guarded IPC contract.
  page4 = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  track(page4);
  page4.setDefaultTimeout(20000);
  await page4.route(/\\.(?:ttf|otf|ttc|otc|woff2?)(?:\\?|$)/i, (route) => route.abort());
  await installTauriMock(page4, {
    ...initialConfig(),
    cloudEnabled: true,
    locations: [localLocation, driveLocation],
    defaultLocationId: localLocation.id,
  });
  await page4.goto(baseURL);
  await page4.locator('[data-pm-cloud-import]').click();
  await page4.locator('[data-pm-cloud-connect]').click();
  await page4.locator('[data-pm-cloud-open]').click();
  await page4.locator('#app:not([hidden]) .canvas-stage').waitFor();
  assert.match(await page4.evaluate(() => window.nect.fileState.binding.token), /^drive:/);
  const originalToken = await page4.evaluate(() => window.nect.fileState.binding.token);
  const changeWidth = (value) =>
    page4.evaluate(
      (value) =>
        window.nect.dispatch({
          ...window.nect.commandState,
          type: 'set-document-settings',
          payload: { key: 'width', value },
        }),
      value,
    );
  await changeWidth(789);
  await page4.keyboard.press('Control+s');
  await page4.waitForFunction(() => !window.nect.fileState.dirty);
  assert.equal((await calls(page4, 'drive_save')).at(-1).args.token, originalToken);
  assert.equal(
    await page4.evaluate(() =>
      window.__mock.cloudFiles.get('file-fixture').contents.includes('"width":789'),
    ),
    true,
  );
  assert.equal((await calls(page4, 'save_project')).length, 0);
  assert.equal((await calls(page4, 'save_project_thumbnail')).length, 0);
  await page4.locator('[data-action="project-manager"]').click();
  await page4.locator('[data-pm-cloud-recent="file-fixture"]').click();
  await page4.locator('#app:not([hidden]) .canvas-stage').waitFor();
  assert.equal(await page4.evaluate(() => window.nect.document.width), 789);
  await changeWidth(790);
  await page4.evaluate(() => window.__mock.cloudFiles.get('file-fixture').version++);
  await page4.keyboard.press('Control+s');
  await page4.waitForFunction(
    () => window.__mock.calls.filter((c) => c.command === 'drive_save').length === 2,
  );
  assert.equal(await page4.evaluate(() => window.nect.fileState.dirty), true);
  assert.equal(
    await page4.evaluate(() =>
      window.__mock.cloudFiles.get('file-fixture').contents.includes('"width":789'),
    ),
    true,
  );
  await page4.locator('[data-action="save-drive-as"]').click();
  const cloudDialog = page4.locator('dialog[open]');
  await cloudDialog.locator('input[name=name]').fill('Cloud Copy');
  await cloudDialog.locator('button[value=save]').click();
  await page4.waitForFunction(
    () =>
      !window.nect.fileState.dirty &&
      window.nect.fileState.binding.path === 'Google Drive / Cloud Copy.nect',
  );
  assert.equal(
    await page4.evaluate(() =>
      [...window.__mock.cloudFiles.values()].some(
        (f) => f.name === 'Cloud Copy.nect' && f.contents.includes('"width":790'),
      ),
    ),
    true,
  );
  await changeWidth(791);
  await page4.evaluate(() => (window.__mock.cloudOffline = true));
  await page4.keyboard.press('Control+s');
  await page4.waitForFunction(
    () => window.__mock.calls.filter((c) => c.command === 'drive_save').length === 3,
  );
  assert.equal(await page4.evaluate(() => window.nect.fileState.dirty), true);
  assert.equal(await page4.evaluate(() => window.nect.document.width), 791);
  await page4.evaluate(() => (window.__mock.cloudOffline = false));
  await page4.keyboard.press('Control+s');
  await page4.waitForFunction(() => !window.nect.fileState.dirty);
  await page4.locator('[data-action="project-manager"]').click();
  await page4.locator('[data-pm-new]').click();
  const cloudNew = page4.locator('.new-project-dialog[open]');
  await cloudNew.locator('[name=locationId]').selectOption('__nect_drive_direct');
  await cloudNew.locator('[name=projectName]').fill('Cloud New');
  await cloudNew.locator('button[type=submit]').click();
  await page4.waitForFunction(
    () =>
      window.nect.fileState.binding?.path === 'Google Drive / Cloud New.nect' &&
      !window.nect.fileState.dirty,
  );
  await page4.locator('[data-action="project-manager"]').click();
  await page4.locator('[data-pm-cloud-disconnect]').click();
  await page4.locator('[data-pm-cloud-connect]').waitFor();
  assert.equal(await page4.locator('[data-pm-cloud-recent]').count(), 0);
  assert.equal(
    await page4.locator('[data-pm-location="loc-drive"] [data-badge="google-drive"]').count(),
    1,
  );
  console.log(
    'PASS direct Google Drive (native IPC mock): setup, connect, Picker open, same-ID save, recent reopen, conflict, copy, offline dirty retention and retry, New cloud, disconnect and H: library retained.',
  );
  assert.deepEqual(errors, []);
  console.log(
    'PASS project manager: manager startup, libraries/badges/folders, Illustrator new-project A4 mm & orientation, library create/save/Ctrl+S/thumbnail, grid/list/search/menus, double-click reopen, nect://open-file, .nect association, CLI startup, standard Documents default library first-run/restore and manager close.',
  );
} finally {
  await page4?.close().catch(() => {});
  await page3?.close().catch(() => {});
  await page2?.close().catch(() => {});
  await page1?.close().catch(() => {});
  await browser?.close().catch(() => {});
  await server?.close().catch(() => {});
}
