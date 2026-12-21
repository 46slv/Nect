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

const projectContents = serializeCompositionProject(
  migrateLegacyDocumentToCompositionProject(blankDocument()),
);

const AVAILABLE = {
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
    commitSubject: 'Fix portable updater dialog and release build identity',
    publishedAt: '2026-12-20T18:27:36Z',
    assetName: 'nect-svg-desktop.exe',
    downloadUrl: 'https://github.com/46slv/Nect/releases/download/latest-main/nect-svg-desktop.exe',
    releaseUrl: 'https://github.com/46slv/Nect/releases/tag/latest-main',
    sha256: 'a'.repeat(64),
    size: 15823360,
  },
  reason: null,
  message: null,
};

const UP_TO_DATE = {
  status: 'up_to_date',
  current: AVAILABLE.current,
  latest: AVAILABLE.latest,
  reason: null,
  message: null,
};

const APPLY_FAILURE = {
  applied: false,
  status: 'failed',
  reason: 'download-failed',
  message: 'Update server is unavailable (offline or network error: simulated failure)',
  releaseUrl: AVAILABLE.latest.releaseUrl,
};

async function installTauriMock(page, initial) {
  await page.addInitScript((initial) => {
    window.isTauri = true;
    const mock = {
      checkQueue: structuredClone(initial.checkQueue ?? []),
      checkResult: structuredClone(initial.checkResult ?? null),
      checkCalls: [],
      applyMode: initial.applyMode ?? 'progress-error',
      applyFailure: structuredClone(initial.applyFailure ?? null),
      applyCalls: [],
      pendingChecks: [],
      resolveApply: null,
      openedUrls: [],
      chooseUnsavedCalls: [],
      closeChannel: null,
      eventHandlers: new Map(),
      callbacks: new Map(),
      nextCallback: 0,
      calls: [],
    };
    window.__mock = mock;
    const tick = () => 1700000000000;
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
          loggedArgs = { ...args, channel: undefined, onProgress: undefined };
        }
        mock.calls.push({ command, args: loggedArgs });
        switch (command) {
          case 'query_build_identity':
            return {
              authority: 'native',
              integrity: 'verified',
              appId: 'com.nect.svg',
              appVersion: '0.1.0',
              commit: AVAILABLE.current.commit,
              shortCommit: AVAILABLE.current.shortCommit,
              isReleaseBuild: true,
              buildFlavor: 'normal',
              assetMode: 'static',
              runtimeIsolation: 'ordinary',
            };
          case 'enable_close_guard':
            mock.closeChannel = args.channel;
            return null;
          case 'finish_close':
            return null;
          case 'check_for_update': {
            mock.checkCalls.push(loggedArgs);
            const spec = mock.checkQueue.length ? mock.checkQueue.shift() : mock.checkResult;
            if (spec?.defer) {
              return new Promise((resolveResult) => {
                mock.pendingChecks.push(() => resolveResult(structuredClone(spec.result)));
              });
            }
            return structuredClone(spec);
          }
          case 'apply_portable_update': {
            mock.applyCalls.push({
              hasProgressChannel: typeof args.onProgress?.onmessage === 'function',
            });
            if (mock.applyMode === 'progress-error') {
              args.onProgress.onmessage({
                stage: 'downloading',
                message: 'Downloading update… 42%',
                downloaded: 42,
                total: 100,
                percent: 42,
              });
              await new Promise((resolveApply) => {
                mock.resolveApply = resolveApply;
              });
              return structuredClone(mock.applyFailure);
            }
            if (mock.applyMode === 'success') {
              args.onProgress.onmessage({
                stage: 'downloading',
                message: 'Downloading update… 100%',
                downloaded: 100,
                total: 100,
                percent: 100,
              });
              args.onProgress.onmessage({
                stage: 'verifying',
                message: 'Verifying update size and SHA-256…',
                downloaded: null,
                total: null,
                percent: null,
              });
              args.onProgress.onmessage({
                stage: 'restarting',
                message: 'Update verified. Restarting Nect…',
                downloaded: null,
                total: null,
                percent: null,
              });
              return {
                applied: true,
                status: 'restarting',
                reason: null,
                message: 'Update verified. Restarting Nect…',
                releaseUrl: null,
              };
            }
            throw Error('Unexpected apply mode');
          }
          case 'open_release_page':
            mock.openedUrls.push(args.url);
            return null;
          case 'choose_unsaved':
            mock.chooseUnsavedCalls.push(args.action);
            return 'discard';
          case 'list_system_fonts':
          case 'list_os_outline_fonts':
          case 'list_desktop_font_faces':
          case 'list_private_font_files':
            return [];
          case 'list_recovery':
            return [];
          case 'begin_recovery':
            return 'fixture-recovery';
          case 'write_recovery':
            return tick();
          case 'acknowledge_recovery':
            return null;
          case 'plugin:event|listen':
            mock.eventHandlers.set(args.event, args.handler);
            return mock.nextCallback;
          case 'plugin:event|unlisten':
            return null;
          case 'get_project_library_state':
            return {
              defaultLocationId: null,
              locations: [],
              recentFiles: [],
              fileAssociation: {
                registered: false,
                registeredCommand: null,
                currentExe: 'C:\\Apps\\nect-svg-desktop.exe',
                matchesCurrentExe: false,
              },
              startupOpenPath: null,
            };
          case 'consume_startup_open_file':
            return null;
          case 'pick_and_add_project_location':
            return null;
          case 'get_nect_file_association_status':
            return {
              registered: false,
              registeredCommand: null,
              currentExe: 'C:\\Apps\\nect-svg-desktop.exe',
              matchesCurrentExe: false,
            };
          default:
            throw Error('Unexpected fixture IPC: ' + command);
        }
      },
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
  const track = (page) => page.on('pageerror', (error) => errors.push(error.message));

  // ---------------------------------------------------------------------------
  // Project Manager + Editor flow: pending auto check updates the visible PM
  // button; PM opens the dialog above #app; modal Check for updates works;
  // window.nect.load enters the editor and keeps the status-bar Update button;
  // Project -> Check for updates works; a dirty document guards via choose_unsaved
  // and still reaches the backend while the update dialog is open; progress is
  // rendered from Rust Channel events; failure restores controls and exposes the
  // release page; a later modal check can report up-to-date.
  // ---------------------------------------------------------------------------
  page1 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  track(page1);
  page1.setDefaultTimeout(20000);
  await page1.route(/\.(?:ttf|otf|ttc|otc|woff2?)(?:\?|$)/i, (route) => route.abort());
  await installTauriMock(page1, {
    checkQueue: [{ defer: true, result: AVAILABLE }],
    applyMode: 'progress-error',
    applyFailure: APPLY_FAILURE,
  });
  await page1.goto(baseURL);
  await page1.waitForFunction(() => !!window.nect);
  const manager = page1.locator('[data-project-manager]');
  await manager.waitFor({ state: 'visible' });
  assert.equal(await page1.locator('#app').isHidden(), true, 'editor starts hidden behind manager');
  const pmUpdate = page1.locator('[data-pm-update-action]');
  await pmUpdate.waitFor({ state: 'visible' });
  assert.equal(await pmUpdate.textContent(), 'Checking for updates…');
  assert.equal(await pmUpdate.isDisabled(), true);
  await page1.evaluate(() => window.__mock.pendingChecks.shift()());
  await page1.waitForFunction(
    () =>
      document.querySelector('[data-pm-update-action]')?.textContent ===
      'Update available (22222222)',
  );
  assert.equal(await pmUpdate.isEnabled(), true);
  assert.equal(await page1.locator('#app').isHidden(), true);
  await page1.screenshot({
    path: resolve('test-results/portable-updater-pm-button.png'),
  });

  await pmUpdate.click();
  const dialog = page1.locator('.portable-update-dialog[open]');
  await dialog.waitFor({ state: 'visible' });
  assert.equal(
    await dialog.locator('[data-update-subject]').textContent(),
    AVAILABLE.latest.commitSubject,
  );
  assert.equal(await dialog.locator('[data-update-action="apply"]').isEnabled(), true);
  assert.equal(
    await dialog.locator('[data-update-action="check"]').textContent(),
    'Check for updates',
  );
  await page1.evaluate((result) => window.__mock.checkQueue.push(result), AVAILABLE);
  await dialog.locator('[data-update-action="check"]').click();
  await page1.waitForFunction(() =>
    /Update available \(22222222\)\. You can update now\./.test(
      document.querySelector('.portable-update-dialog output')?.textContent || '',
    ),
  );
  await dialog.locator('[data-update-action="close"]').click();
  await dialog.waitFor({ state: 'detached' });

  await page1.evaluate((text) => window.nect.load(text), projectContents);
  await page1.locator('#app:not([hidden]) .canvas-stage').waitFor();
  assert.equal(await manager.isHidden(), true);
  const statusButton = page1.locator('footer.status [data-action="review-update"]');
  await statusButton.waitFor({ state: 'visible' });
  assert.equal(await statusButton.textContent(), 'Update available (22222222)');
  await page1.screenshot({
    path: resolve('test-results/portable-updater-01-update-button-visible.png'),
  });

  await page1.evaluate((result) => window.__mock.checkQueue.push(result), AVAILABLE);
  await page1.locator('header .command-menu summary', { hasText: 'Project' }).click();
  await page1.locator('[data-action="check-updates"]').click();
  await dialog.waitFor({ state: 'visible' });
  assert.equal((await page1.evaluate(() => window.__mock.checkCalls.length)) >= 3, true);
  await dialog.locator('[data-update-action="close"]').click();
  await dialog.waitFor({ state: 'detached' });

  // A dirty editor document must still pass through choose_unsaved and reach the
  // backend even though the update dialog itself is open.
  await page1.evaluate(() => {
    window.nect.dispatch({
      ...window.nect.commandState,
      type: 'set-document-settings',
      payload: { key: 'width', value: 800 },
    });
  });
  assert.equal(await page1.evaluate(() => window.nect.fileState.dirty), true);
  await statusButton.click();
  await dialog.waitFor({ state: 'visible' });
  assert.equal(await dialog.locator('.portable-update-dirty').isVisible(), true);
  await page1.screenshot({
    path: resolve('test-results/portable-updater-02-update-modal-open.png'),
  });

  await dialog.locator('[data-update-action="apply"]').click();
  await page1.waitForFunction(
    () =>
      document.querySelector('.portable-update-dialog output')?.textContent ===
      'Downloading update… 42%',
  );
  assert.deepEqual(await page1.evaluate(() => window.__mock.chooseUnsavedCalls), ['updating Nect']);
  const progress = dialog.locator('[data-update-progress]');
  assert.equal(await progress.isVisible(), true);
  assert.equal(await progress.getAttribute('value'), '42');
  assert.equal(await dialog.locator('[data-update-action="apply"]').isDisabled(), true);
  assert.deepEqual(await page1.evaluate(() => window.__mock.applyCalls), [
    { hasProgressChannel: true },
  ]);
  await page1.screenshot({
    path: resolve('test-results/portable-updater-03-update-progress-or-error-visible.png'),
  });

  await page1.evaluate(() => window.__mock.resolveApply());
  await page1.waitForFunction(
    () => document.querySelector('.portable-update-dialog output')?.dataset.error === 'true',
  );
  const failureText = await dialog.locator('output').textContent();
  assert.match(failureText, /Update server is unavailable/);
  assert.match(failureText, /Open release page/);
  assert.equal(await dialog.locator('[data-update-action="apply"]').isEnabled(), true);
  assert.equal(await progress.isVisible(), false);

  await dialog.locator('[data-update-action="release"]').click();
  await page1.waitForFunction(() => window.__mock.openedUrls.length === 1);
  assert.deepEqual(await page1.evaluate(() => window.__mock.openedUrls), [
    AVAILABLE.latest.releaseUrl,
  ]);

  await page1.evaluate((result) => window.__mock.checkQueue.push(result), UP_TO_DATE);
  await dialog.locator('[data-update-action="check"]').click();
  await page1.waitForFunction(() =>
    /Nect is up to date \(11111111\)/.test(
      document.querySelector('.portable-update-dialog output')?.textContent || '',
    ),
  );
  assert.equal(await dialog.locator('[data-update-action="apply"]').isDisabled(), true);
  await dialog.locator('[data-update-action="close"]').click();
  await dialog.waitFor({ state: 'detached' });
  await page1.waitForFunction(
    () => !document.querySelector('footer.status [data-action="review-update"]'),
  );

  // ---------------------------------------------------------------------------
  // Project Manager success flow: apply succeeds after verifying/restarting
  // progress stages and leaves the busy dialog controls disabled.
  // ---------------------------------------------------------------------------
  page2 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  track(page2);
  page2.setDefaultTimeout(20000);
  await page2.route(/\.(?:ttf|otf|ttc|otc|woff2?)(?:\?|$)/i, (route) => route.abort());
  await installTauriMock(page2, {
    checkQueue: [AVAILABLE],
    applyMode: 'success',
  });
  await page2.goto(baseURL);
  await page2.waitForFunction(() => !!window.nect);
  await page2.locator('[data-project-manager]').waitFor({ state: 'visible' });
  const pmUpdate2 = page2.locator('[data-pm-update-action]');
  await page2.waitForFunction(
    () =>
      document.querySelector('[data-pm-update-action]')?.textContent ===
      'Update available (22222222)',
  );
  assert.equal(await page2.locator('#app').isHidden(), true);
  await pmUpdate2.click();
  const dialog2 = page2.locator('.portable-update-dialog[open]');
  await dialog2.waitFor({ state: 'visible' });
  await dialog2.locator('[data-update-action="apply"]').click();
  await page2.waitForFunction(() =>
    /Update verified\. Restarting Nect…/.test(
      document.querySelector('.portable-update-dialog output')?.textContent || '',
    ),
  );
  assert.equal(await dialog2.locator('[data-update-action="apply"]').isDisabled(), true);
  assert.equal(await dialog2.locator('[data-update-action="close"]').isDisabled(), true);
  assert.equal(await dialog2.locator('[data-update-action="check"]').isDisabled(), true);
  assert.equal(await dialog2.locator('[data-update-progress]').getAttribute('value'), '100');
  assert.deepEqual(await page2.evaluate(() => window.__mock.applyCalls), [
    { hasProgressChannel: true },
  ]);

  assert.deepEqual(errors, []);
  console.log(
    'PASS portable updater: PM Update button while editor hidden, modal Check/Update & Restart, dirty guard with open dialog, Channel progress stages, error + release page, editor status button, Project -> Check for updates, up-to-date removal and Restarting state.',
  );
} finally {
  await page2?.close().catch(() => {});
  await page1?.close().catch(() => {});
  await browser?.close().catch(() => {});
  await server?.close().catch(() => {});
}
