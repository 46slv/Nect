import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { ensureWorkspacePanel } from './helpers/workspace-panels.js';
import { activateCommand } from './command-menu-actions.js';

const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
const stage = page.locator('.canvas-stage');
const status = () => page.locator('.status .message').textContent();
const project = () => page.evaluate(() => window.nect.projectSnapshot());
const folders = async () => (await project()).compositions[0].editor?.layerFolders || [];
const layers = () =>
  page.evaluate(() =>
    window.nect.document.layers.map((layer) => ({
      id: layer.id,
      name: layer.name,
      locked: layer.locked,
      visible: layer.visible,
    })),
  );
const scale = () => page.locator('.artboard').evaluate((element) => element.getScreenCTM().a);
async function loadLayered() {
  const ids = await page.evaluate(async () => {
    const { blankDocument, blankLayer, node } = await import('/src/core.js');
    const doc = blankDocument();
    doc.name = 'Shortcut Layers';
    doc.layers = ['Back', 'Middle', 'Front', 'Top'].map((name, index) => {
      const layer = blankLayer(name),
        rectangle = node('Rectangle'),
        fill = node('Fill');
      rectangle.params.center.value = [170 + index * 190, 270];
      rectangle.params.size.value = [130, 130];
      fill.params.path.source = rectangle.id;
      fill.params.color.value = {
        hex: ['#e76f51', '#2a9d8f', '#457b9d', '#e9c46a'][index],
        alpha: 1,
      };
      layer.nodes.unshift(rectangle, fill);
      layer.nodes.find((item) => item.type === 'Output').params.path.source = fill.id;
      return layer;
    });
    window.nect.load(JSON.stringify(doc));
    return doc.layers.map((layer) => layer.id);
  });
  await page.waitForFunction((expected) => window.nect.document.layers.length === expected, 4);
  return ids;
}
async function loadBlank() {
  await page.evaluate(async () => {
    const { blankDocument } = await import('/src/core.js');
    window.nect.load(JSON.stringify(blankDocument()));
  });
  await page.waitForFunction(() => window.nect.document.layers.length === 1);
}
async function selectLayer(id, shift = false) {
  await ensureWorkspacePanel(page, 'layers');
  await page.locator(`[data-select-layer="${id}"]`).click({ modifiers: shift ? ['Shift'] : [] });
}
async function pressShortcut(combo, { onStage = false } = {}) {
  if (onStage) await stage.focus();
  await page.keyboard.press(combo);
  await page.waitForTimeout(30);
}

try {
  await mkdir('test-results', { recursive: true });
  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:5173');
  await page.waitForFunction(() => window.nect);
  await page.evaluate(() => document.fonts.ready);

  // 1. M/L tool shortcuts, toolbar controls, and existing R/C creation remain.
  await loadBlank();
  assert.equal(
    await page.locator('[data-tool="Ellipse"]').getAttribute('aria-label'),
    'Add Ellipse',
  );
  assert.equal(
    await page.locator('[data-tool="Ellipse"]').getAttribute('title'),
    'Add Ellipse (L)',
  );
  assert.equal(
    await page.locator('[data-tool="Ellipse"] svg').getAttribute('data-icon'),
    'Ellipse',
  );
  assert.equal(
    await page.locator('[data-tool="Rectangle"]').getAttribute('title'),
    'Add Rectangle (M / R)',
  );
  assert.equal(
    await page.locator('[data-action="fit"]').getAttribute('title'),
    'Fit artboard (Ctrl/Cmd+0 or Shift+1)',
  );
  await stage.focus();
  await page.keyboard.press('m');
  await page.waitForFunction(() => window.nect.document.layers.length === 2);
  let docLayers = await layers();
  assert.equal(docLayers[1].name, 'Rectangle');
  assert.equal(
    await page.evaluate(() =>
      window.nect.document.layers[1].nodes.some((node) => node.type === 'Rectangle'),
    ),
    true,
  );
  await page.keyboard.press('l');
  await page.waitForFunction(() => window.nect.document.layers.length === 3);
  docLayers = await layers();
  assert.equal(docLayers[2].name, 'Ellipse');
  assert.equal(
    await page.evaluate(() =>
      window.nect.document.layers[2].nodes.some((node) => node.type === 'Ellipse'),
    ),
    true,
  );
  assert.equal(await page.locator('.shape').count(), 2);
  await page.keyboard.press('r');
  await page.waitForFunction(() => window.nect.document.layers.length === 4);
  assert.equal((await layers())[3].name, 'Rectangle');
  await page.keyboard.press('c');
  await page.waitForFunction(() => window.nect.document.layers.length === 5);
  assert.equal((await layers())[4].name, 'Circle');
  assert.equal(await page.locator('.shape').count(), 4);

  // 2. Ctrl+0 fits the artboard and prevents the browser zoom reset.
  await loadBlank();
  const initialScale = await scale();
  await stage.focus();
  await page.keyboard.press('+');
  await page.waitForTimeout(60);
  assert.ok((await scale()) > initialScale * 1.1, 'zoom increased before Ctrl+0');
  await page.evaluate(() => {
    window.__shortcutPrevented = null;
    document.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === '0')
        window.__shortcutPrevented = event.defaultPrevented;
    });
  });
  await page.keyboard.press('Control+0');
  await page.waitForTimeout(80);
  assert.ok(Math.abs((await scale()) - initialScale) < 0.01, 'Ctrl+0 restores fit scale');
  assert.equal(await page.evaluate(() => window.__shortcutPrevented), true);

  // 3. Ctrl+G groups, Ctrl+2 locks, Ctrl+Alt+2 unlocks, Ctrl+3 hides and
  // Ctrl+Alt+3 shows with one Undo and clear status feedback.
  let ids = await loadLayered();
  await selectLayer(ids[1]);
  await selectLayer(ids[2], true);
  await pressShortcut('Control+g');
  let [folder] = await folders();
  assert.ok(folder);
  assert.deepEqual(folder.members, [{ layerId: ids[1] }, { layerId: ids[2] }]);
  assert.equal(await status(), 'Layers grouped into Folder');
  assert.equal(await page.locator('.layer.folder-member').count(), 2);
  await pressShortcut('Control+2');
  docLayers = await layers();
  assert.deepEqual(
    docLayers.map((layer) => layer.locked),
    [false, true, true, false],
  );
  assert.equal(await status(), 'Locked 2 layers');
  await pressShortcut('Control+Alt+2');
  assert.deepEqual(
    (await layers()).map((layer) => layer.locked),
    [false, false, false, false],
  );
  assert.equal(await status(), 'Unlocked 2 layers');
  const unlockedProject = JSON.stringify(await project());
  await pressShortcut('Control+Alt+2');
  assert.equal(await status(), 'No locked layers to unlock');
  assert.equal(JSON.stringify(await project()), unlockedProject);
  await selectLayer(ids[1]);
  await selectLayer(ids[2], true);
  await pressShortcut('Control+3');
  docLayers = await layers();
  assert.deepEqual(
    docLayers.map((layer) => layer.visible),
    [true, false, false, true],
  );
  assert.equal(await status(), 'Hidden 2 layers');
  assert.equal(await page.locator(`.shape[data-layer="${ids[1]}"]`).count(), 0);
  assert.equal(await page.locator(`.shape[data-layer="${ids[3]}"]`).count(), 1);
  await pressShortcut('Control+Alt+3');
  assert.deepEqual(
    (await layers()).map((layer) => layer.visible),
    [true, true, true, true],
  );
  assert.equal(await status(), 'Shown 2 layers');
  assert.equal(await page.locator('.shape').count(), 4);
  const shownProject = JSON.stringify(await project());
  await pressShortcut('Control+Alt+3');
  assert.equal(await status(), 'No hidden layers to show');
  assert.equal(JSON.stringify(await project()), shownProject);

  // 4. Ctrl+Shift+G ungroups a selected Folder and Ctrl+G rejects gaps safely.
  await page.locator(`[data-folder-select="${folder.id}"]`).click();
  await pressShortcut('Control+Shift+g');
  assert.equal((await folders()).length, 0);
  assert.equal(await status(), 'Folder ungrouped');
  await page.locator('[data-action="undo"]').click();
  await page.waitForFunction(
    () => window.nect.projectSnapshot().compositions[0].editor?.layerFolders?.length === 1,
  );
  await page.locator('[data-action="redo"]').click();
  await page.waitForFunction(
    () => !window.nect.projectSnapshot().compositions[0].editor?.layerFolders?.length,
  );
  await selectLayer(ids[0]);
  await selectLayer(ids[3], true);
  const gapBefore = JSON.stringify(await project());
  await pressShortcut('Control+g');
  assert.equal((await folders()).length, 0);
  assert.match(await status(), /adjacent/i);
  assert.equal(JSON.stringify(await project()), gapBefore);
  assert.equal(
    await page.locator('.status').evaluate((el) => el.classList.contains('error')),
    true,
  );

  // 5. Grouped, locked and hidden Layers survive Save As JSON and reload.
  ids = await loadLayered();
  await selectLayer(ids[1]);
  await selectLayer(ids[2], true);
  await pressShortcut('Control+g');
  await pressShortcut('Control+2');
  await selectLayer(ids[0]);
  await pressShortcut('Control+3');
  assert.equal(await status(), 'Hidden 1 layer');
  const saved = await project();
  const savedSvg = await page.evaluate(() => window.nect.export());
  const downloading = page.waitForEvent('download');
  await activateCommand(page, 'save-as');
  const savedFile = resolve('test-results/illustrator-shortcuts-project.json');
  await (await downloading).saveAs(savedFile);
  assert.deepEqual(JSON.parse(await readFile(savedFile, 'utf8')), saved);
  await page.waitForFunction(() => !window.nect.fileState.saving && !window.nect.fileState.dirty);
  await page.reload();
  await page.waitForFunction(() => window.nect);
  const chooser = page.waitForEvent('filechooser');
  await activateCommand(page, 'open');
  const discard = page.locator('dialog[open] button[value="discard"]');
  if (await discard.isVisible()) await discard.click();
  await (await chooser).setFiles(savedFile);
  await page.waitForFunction(
    (expected) => JSON.stringify(window.nect.projectSnapshot()) === expected,
    JSON.stringify(saved),
  );
  assert.equal(await page.evaluate(() => window.nect.export()), savedSvg);
  await ensureWorkspacePanel(page, 'layers');
  assert.equal(await page.locator('.layer.folder-member').count(), 2);
  assert.equal(await page.locator('.layer.is-hidden').count(), 1);
  assert.equal(
    await page.locator('.layer.is-hidden .layer-visibility[aria-pressed="false"]').count(),
    1,
  );

  // 6. Typing, IME composition, help dialog and Pen drafts do not misfire.
  ids = await loadLayered();
  await selectLayer(ids[0]);
  await page.locator(`[data-select-layer="${ids[0]}"]`).focus();
  await page.keyboard.press('F2');
  await page.locator('[data-rename-name]').fill('m');
  await page.locator('[data-rename-name]').press('Control+2');
  await page.waitForTimeout(30);
  assert.equal((await layers())[0].locked, false);
  assert.equal((await layers()).length, 4);
  await page.locator('[data-rename-name]').press('Escape');

  await loadBlank();
  await page.evaluate(() =>
    document
      .querySelector('.canvas-stage')
      .dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })),
  );
  await stage.focus();
  await page.keyboard.press('l');
  await page.waitForTimeout(30);
  assert.equal((await layers()).length, 1);
  await page.evaluate(() =>
    document
      .querySelector('.canvas-stage')
      .dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })),
  );
  await page.keyboard.press('l');
  await page.waitForFunction(() => window.nect.document.layers.length === 2);

  await loadBlank();
  await page.locator('[data-action="help"]').click();
  const dialog = page.locator('dialog[open]');
  await dialog.waitFor();
  const help = await dialog.textContent();
  assert.match(help, /M or R Rectangle, L Ellipse/);
  assert.match(help, /Ctrl\/Cmd\+0 fits the artboard/);
  assert.match(help, /Ctrl\/Cmd\+2 locks the selected artwork or Layers/);
  assert.match(help, /Ctrl\/Cmd\+Alt\+2 unlocks all Layers/);
  assert.match(help, /Ctrl\/Cmd\+3 hides the selection/);
  assert.match(help, /Ctrl\/Cmd\+Alt\+3 shows all Layers/);
  assert.match(help, /Ctrl\/Cmd\+G groups selected Layers into a Folder/);
  assert.match(help, /Ctrl\/Cmd\+Shift\+G ungroups the selected Folder or its member Layers/);
  await page.keyboard.press('m');
  await page.keyboard.press('Control+2');
  await page.waitForTimeout(30);
  assert.equal((await layers()).length, 1);
  assert.equal((await layers())[0].locked, false);
  await dialog.locator('button').click();
  await dialog.waitFor({ state: 'detached' });

  await loadBlank();
  await page.locator('[data-tool="pen"]').click();
  await page.locator('.artboard').click({ position: { x: 160, y: 160 } });
  await page.locator('[data-pen-draft]').waitFor({ state: 'attached' });
  await stage.focus();
  await page.keyboard.press('l');
  await page.keyboard.press('Control+2');
  await page.waitForTimeout(30);
  assert.equal((await layers()).length, 1);
  assert.equal((await layers())[0].locked, false);
  await page.locator('[data-pen-draft]').waitFor({ state: 'attached' });
  await page.keyboard.press('Escape');
  await page.locator('[data-pen-draft]').waitFor({ state: 'detached' });

  assert.deepEqual(errors, []);
  console.log(
    'Illustrator shortcuts: tools, fit, Lock/Hide, Group/Ungroup, persistence and guards passed',
  );
} finally {
  await browser.close();
}
