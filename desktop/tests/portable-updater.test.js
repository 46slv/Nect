import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Window } from 'happy-dom';
import { ensureCommandMenus } from '../src/command-menus.js';
import { createPortableUpdater } from '../src/portable-updater.js';

function createEditorShell(document) {
  const app = document.createElement('div');
  app.id = 'app';
  app.innerHTML = `<header><div class="brand">Nect</div>
    <button data-action="new">New</button>
    <button data-action="open">Open</button>
    <button data-action="save">Save</button>
    <button data-action="save-as">Save As</button>
    <button data-action="add-composition">Add composition</button>
    <button data-action="asset-library">Assets</button>
    <button data-action="import-svg">Import SVG</button>
    <button data-action="import-image">Import image</button>
    <button data-action="add-svg-part">Add SVG</button>
    <button data-action="export">Export</button>
    <button data-action="export-png">PNG</button>
    <button data-action="undo">Undo</button>
    <button data-action="redo">Redo</button>
  </header>
  <div class="workspace"></div>
  <footer class="status"><span class="message">Ready</span><span class="spacer"></span><span>Local document · 1 nodes</span></footer>`;
  document.body.append(app);
  ensureCommandMenus(app, document);
  return app;
}

const SAMPLE_AVAILABLE = {
  status: 'update_available',
  current: {
    version: '0.1.0',
    commit: '1111111111111111111111111111111111111111',
    shortCommit: '11111111',
    isReleaseBuild: true,
  },
  latest: {
    schemaVersion: 1,
    channel: 'main',
    version: '0.1.0',
    commit: '2222222222222222222222222222222222222222',
    shortCommit: '22222222',
    commitSubject: 'Fix <script>alert(1)</script> portable update UI',
    publishedAt: '2026-12-18T10:00:00Z',
    assetName: 'nect-svg-desktop.exe',
    downloadUrl: 'https://github.com/46slv/Nect/releases/download/latest-main/nect-svg-desktop.exe',
    releaseUrl: 'https://github.com/46slv/Nect/releases/tag/latest-main',
    sha256: 'a'.repeat(64),
    size: 15261184,
  },
  reason: null,
  message: null,
};

test('browser mode hides all update UI and performs no update IPC calls', async () => {
  const window = new Window();
  const document = window.document;
  const app = createEditorShell(document);
  let checkCalls = 0;
  let applyCalls = 0;
  const updater = createPortableUpdater({
    isDesktop: false,
    document,
    checkForUpdate: async () => {
      checkCalls++;
      return SAMPLE_AVAILABLE;
    },
    applyPortableUpdate: async () => {
      applyCalls++;
      return { applied: true };
    },
    openReleasePage: async () => {},
  });

  updater.sync(app);
  assert.equal(await updater.startAutomaticCheck(app), null);
  assert.equal(await updater.checkManually(app), null);
  assert.equal(updater.openUpdateDialog(app), null);
  assert.equal(checkCalls, 0);
  assert.equal(applyCalls, 0);
  assert.equal(app.querySelector('[data-action="check-updates"]'), null);
  assert.equal(app.querySelector('[data-action="review-update"]'), null);
  assert.equal(document.querySelector('.portable-update-dialog'), null);
  await window.happyDOM.abort();
});

test('startup automatic check stays silent on offline, 404, up-to-date, and dev builds', async () => {
  for (const outcome of [
    {
      status: 'up_to_date',
      current: SAMPLE_AVAILABLE.current,
      latest: SAMPLE_AVAILABLE.latest,
      reason: null,
      message: null,
    },
    {
      status: 'dev_build',
      current: { ...SAMPLE_AVAILABLE.current, isReleaseBuild: false },
      latest: null,
      reason: 'dev-build',
      message: 'Development build',
    },
    {
      status: 'unavailable',
      current: SAMPLE_AVAILABLE.current,
      latest: null,
      reason: 'not-published',
      message: 'No published main build is available yet.',
    },
    new Error('Offline'),
  ]) {
    const window = new Window();
    const document = window.document;
    const app = createEditorShell(document);
    const notices = [];
    const updater = createPortableUpdater({
      isDesktop: true,
      document,
      checkForUpdate: async () => {
        if (outcome instanceof Error) throw outcome;
        return outcome;
      },
      applyPortableUpdate: async () => ({ applied: false }),
      openReleasePage: async () => {},
      notify: (text, bad = false) => notices.push({ text, bad }),
    });

    updater.sync(app);
    assert.ok(app.querySelector('[data-action="check-updates"]'));
    await updater.startAutomaticCheck(app);
    assert.deepEqual(notices, []);
    assert.equal(app.querySelector('[data-action="review-update"]'), null);
    assert.equal(document.querySelector('.portable-update-dialog'), null);
    await window.happyDOM.abort();
  }
});

test('automatic check shows quiet status button when update is available and survives rerender', async () => {
  const window = new Window();
  const document = window.document;
  let app = createEditorShell(document);
  const notices = [];
  const updater = createPortableUpdater({
    isDesktop: true,
    document,
    checkForUpdate: async () => SAMPLE_AVAILABLE,
    applyPortableUpdate: async () => ({ applied: true }),
    openReleasePage: async () => {},
    notify: (text, bad = false) => notices.push({ text, bad }),
  });

  updater.sync(app);
  await updater.startAutomaticCheck(app);
  assert.deepEqual(notices, []);
  assert.equal(document.querySelector('.portable-update-dialog'), null);
  const button = app.querySelector('footer.status [data-action="review-update"]');
  assert.ok(button);
  assert.equal(button.textContent, 'Update available (22222222)');

  // Simulate full render() replacing #app DOM
  app.remove();
  app = createEditorShell(document);
  updater.sync(app);
  assert.equal(
    app.querySelector('footer.status [data-action="review-update"]')?.textContent,
    'Update available (22222222)',
  );
  assert.equal(
    app.querySelector('[data-action="check-updates"]')?.textContent,
    'Check for updates',
  );
  await window.happyDOM.abort();
});

test('manual check reports up-to-date, unavailable errors, and opens literal dialog on update', async () => {
  const window = new Window();
  const document = window.document;
  const app = createEditorShell(document);
  const notices = [];
  let nextResult = {
    status: 'up_to_date',
    current: SAMPLE_AVAILABLE.current,
    latest: SAMPLE_AVAILABLE.latest,
    reason: null,
    message: null,
  };
  const updater = createPortableUpdater({
    isDesktop: true,
    document,
    checkForUpdate: async () => nextResult,
    applyPortableUpdate: async () => ({ applied: true }),
    openReleasePage: async () => {},
    notify: (text, bad = false) => notices.push({ text, bad }),
  });

  updater.sync(app);
  await updater.checkManually(app);
  assert.deepEqual(notices.at(-1), { text: 'Nect is up to date (11111111)', bad: false });
  assert.equal(document.querySelector('.portable-update-dialog'), null);

  nextResult = {
    status: 'unavailable',
    current: SAMPLE_AVAILABLE.current,
    latest: null,
    reason: 'offline',
    message: 'Update server is unavailable (offline)',
  };
  await updater.checkManually(app);
  assert.deepEqual(notices.at(-1), {
    text: 'Update server is unavailable (offline)',
    bad: true,
  });

  nextResult = SAMPLE_AVAILABLE;
  await updater.checkManually(app);
  assert.deepEqual(notices.at(-1), { text: 'Update available (22222222)', bad: false });
  const dialog = document.querySelector('.portable-update-dialog');
  assert.ok(dialog);
  assert.equal(
    dialog.querySelector('[data-update-subject]').textContent,
    SAMPLE_AVAILABLE.latest.commitSubject,
  );
  assert.equal(dialog.querySelectorAll('script').length, 0);
  await window.happyDOM.abort();
});

test('unsaved changes guard blocks restart when cancelled or pending edits exist', async () => {
  const window = new Window();
  const document = window.document;
  const app = createEditorShell(document);
  const notices = [];
  let dirty = true;
  let pendingEdits = false;
  let guardResult = false;
  let guardCalls = 0;
  let flushCalls = 0;
  let applyCalls = 0;

  const updater = createPortableUpdater({
    isDesktop: true,
    document,
    checkForUpdate: async () => SAMPLE_AVAILABLE,
    applyPortableUpdate: async () => {
      applyCalls++;
      return { applied: true, status: 'restarting', message: 'Update verified. Restarting Nect…' };
    },
    openReleasePage: async () => {},
    isDirty: () => dirty,
    hasPendingEdits: () => pendingEdits,
    guardUnsaved: async (action) => {
      guardCalls++;
      assert.equal(action, 'updating Nect');
      return guardResult;
    },
    flushRecovery: async () => {
      flushCalls++;
    },
    notify: (text, bad = false) => notices.push({ text, bad }),
  });

  await updater.checkManually(app);
  const dialog = document.querySelector('.portable-update-dialog');
  const dirtyNote = dialog.querySelector('.portable-update-dirty');
  assert.equal(dirtyNote.hidden, false);

  const applyButton = dialog.querySelector('[data-update-action="apply"]');
  pendingEdits = true;
  applyButton.click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(guardCalls, 0);
  assert.equal(applyCalls, 0);
  assert.match(dialog.querySelector('output').textContent, /Finish or cancel the active edit/);

  pendingEdits = false;
  applyButton.click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(guardCalls, 1);
  assert.equal(flushCalls, 0);
  assert.equal(applyCalls, 0);
  assert.match(dialog.querySelector('output').textContent, /Update cancelled/);

  guardResult = true;
  dirty = false;
  applyButton.click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(guardCalls, 2);
  assert.equal(flushCalls, 1);
  assert.equal(applyCalls, 1);
  assert.equal(applyButton.disabled, true);
  assert.match(dialog.querySelector('output').textContent, /Restarting Nect/);
  await window.happyDOM.abort();
});

test('apply failure restores controls and falls back to release page', async () => {
  const window = new Window();
  const document = window.document;
  const app = createEditorShell(document);
  const notices = [];
  const openedUrls = [];
  const updater = createPortableUpdater({
    isDesktop: true,
    document,
    checkForUpdate: async () => SAMPLE_AVAILABLE,
    applyPortableUpdate: async () => ({
      applied: false,
      status: 'failed',
      reason: 'folder-not-writable',
      message: 'The Nect app folder is not writable.',
      releaseUrl: 'https://github.com/46slv/Nect/releases/tag/latest-main',
    }),
    openReleasePage: async (url) => {
      openedUrls.push(url);
    },
    notify: (text, bad = false) => notices.push({ text, bad }),
  });

  await updater.checkManually(app);
  const dialog = document.querySelector('.portable-update-dialog');
  const applyButton = dialog.querySelector('[data-update-action="apply"]');
  const releaseButton = dialog.querySelector('[data-update-action="release"]');
  applyButton.click();
  await new Promise((resolve) => setTimeout(resolve, 0));

  assert.equal(applyButton.disabled, false);
  assert.equal(dialog.querySelector('output').dataset.error, 'true');
  assert.match(dialog.querySelector('output').textContent, /not writable/);
  assert.deepEqual(notices.at(-1), {
    text: 'The Nect app folder is not writable.',
    bad: true,
  });

  releaseButton.click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(openedUrls, ['https://github.com/46slv/Nect/releases/tag/latest-main']);
  await window.happyDOM.abort();
});

test('modal progress stages update the status bar and progress element during apply', async () => {
  const window = new Window();
  const document = window.document;
  const app = createEditorShell(document);
  const notices = [];
  let progressCallback = null;
  let resolveApply = null;
  const updater = createPortableUpdater({
    isDesktop: true,
    document,
    checkForUpdate: async () => SAMPLE_AVAILABLE,
    applyPortableUpdate: (onProgress) => {
      progressCallback = onProgress;
      return new Promise((resolve) => {
        resolveApply = resolve;
      });
    },
    openReleasePage: async () => {},
    notify: (text, bad = false) => notices.push({ text, bad }),
  });

  await updater.checkManually(app);
  const dialog = document.querySelector('.portable-update-dialog');
  const applyButton = dialog.querySelector('[data-update-action="apply"]');
  const progress = dialog.querySelector('[data-update-progress]');
  const status = dialog.querySelector('output');
  applyButton.click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(typeof progressCallback, 'function');
  assert.equal(applyButton.disabled, true);
  assert.equal(progress.hidden, false);

  progressCallback({
    stage: 'downloading',
    message: 'Downloading update… 42%',
    downloaded: 42,
    total: 100,
    percent: 42,
  });
  assert.equal(status.textContent, 'Downloading update… 42%');
  assert.equal(progress.hidden, false);
  assert.equal(progress.value, 42);

  progressCallback({
    stage: 'verifying',
    message: 'Verifying update size and SHA-256…',
    percent: null,
  });
  assert.equal(status.textContent, 'Verifying update size and SHA-256…');
  assert.equal(progress.hidden, false);
  assert.equal(progress.hasAttribute('value'), false);

  progressCallback({
    stage: 'restarting',
    message: 'Update verified. Restarting Nect…',
    percent: 100,
  });
  assert.equal(status.textContent, 'Update verified. Restarting Nect…');
  assert.equal(progress.value, 100);

  resolveApply({
    applied: true,
    status: 'restarting',
    message: 'Update verified. Restarting Nect…',
  });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(applyButton.disabled, true);
  assert.deepEqual(notices.at(-1), {
    text: 'Update verified. Restarting Nect…',
    bad: false,
  });
  await window.happyDOM.abort();
});

test('modal Check for updates refreshes status and disables apply when up to date', async () => {
  const window = new Window();
  const document = window.document;
  const app = createEditorShell(document);
  const notices = [];
  let result = SAMPLE_AVAILABLE;
  const updater = createPortableUpdater({
    isDesktop: true,
    document,
    checkForUpdate: async () => result,
    applyPortableUpdate: async () => ({ applied: true }),
    openReleasePage: async () => {},
    notify: (text, bad = false) => notices.push({ text, bad }),
  });

  await updater.checkManually(app);
  const dialog = document.querySelector('.portable-update-dialog');
  const applyButton = dialog.querySelector('[data-update-action="apply"]');
  const checkButton = dialog.querySelector('[data-update-action="check"]');
  assert.equal(checkButton.textContent, 'Check for updates');
  assert.equal(applyButton.disabled, false);

  result = {
    status: 'up_to_date',
    current: SAMPLE_AVAILABLE.current,
    latest: SAMPLE_AVAILABLE.latest,
    reason: null,
    message: null,
  };
  checkButton.click();
  for (let attempt = 0; attempt < 50; attempt++) {
    if (/up to date/.test(dialog.querySelector('output').textContent)) break;
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  assert.match(dialog.querySelector('output').textContent, /Nect is up to date \(11111111\)/);
  assert.equal(dialog.querySelector('output').dataset.error, 'false');
  assert.equal(dialog.querySelector('[data-update-progress]').hidden, true);
  assert.equal(applyButton.disabled, true);
  assert.equal(checkButton.disabled, false);
  assert.equal(notices.at(-1).text, 'Nect is up to date (11111111)');
  await window.happyDOM.abort();
});

test('project manager primary action opens available update or runs a manual check', async () => {
  const window = new Window();
  const document = window.document;
  const app = createEditorShell(document);
  let checkCalls = 0;
  let result = {
    status: 'unavailable',
    current: SAMPLE_AVAILABLE.current,
    latest: null,
    reason: 'offline',
    message: 'Update server is unavailable (offline)',
  };
  const updater = createPortableUpdater({
    isDesktop: true,
    document,
    checkForUpdate: async () => {
      checkCalls++;
      return result;
    },
    applyPortableUpdate: async () => ({ applied: false }),
    openReleasePage: async () => {},
  });

  await updater.handlePrimaryAction(app);
  assert.equal(checkCalls, 1);
  assert.equal(document.querySelector('.portable-update-dialog'), null);
  assert.equal(updater.getState().available, false);

  result = SAMPLE_AVAILABLE;
  await updater.handlePrimaryAction(app);
  assert.equal(checkCalls, 2);
  assert.ok(document.querySelector('.portable-update-dialog'));
  assert.equal(updater.getState().available, true);
  await window.happyDOM.abort();
});

test('portable release workflow only publishes main runs after verification and uses exact head_sha', () => {
  const workflow = readFileSync(
    new URL('../../.github/workflows/release-portable.yml', import.meta.url),
    'utf8',
  );
  assert.match(workflow, /workflows:\s*\["Verify Windows desktop"\]/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.doesNotMatch(workflow, /pull_request:|pull_request_target:/);
  assert.match(workflow, /github\.event\.workflow_run\.event == 'push'/);
  assert.match(workflow, /github\.event\.workflow_run\.head_branch == 'main'/);
  assert.match(workflow, /github\.event\.workflow_run\.conclusion == 'success'/);
  assert.match(workflow, /github\.event\.workflow_run\.head_sha/);
  assert.match(workflow, /GITHUB_SHA:\s*\$\{\{\s*steps\.target\.outputs\.sha\s*\}\}/);
  assert.match(workflow, /contents:\s*write/);
  assert.match(workflow, /latest-main/);
  assert.match(workflow, /latest\.json/);
  assert.match(workflow, /nect-svg-desktop\.exe/);
});
