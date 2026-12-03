import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { blankDocument, connect, node } from '../src/core.js';
import { BOOLEAN_EXPRESSION_SCHEMA_VERSION } from '../src/curve-point-reference.js';
import {
  migrateLegacyDocumentToCompositionProject,
  serializeCompositionProject,
  validateCompositionProject,
} from '../src/composition-project-model.js';
import { activateCommand } from './command-menu-actions.js';

const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (process.platform === 'win32'
      ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
      : '/usr/bin/chromium'),
  headless: true,
  chromiumSandbox: true,
});
const page = await browser.newPage({ viewport: { width: 900, height: 620 } });
const result = { steps: [], errors: [] };
page.on('pageerror', (error) => result.errors.push(error.message));
const record = (name, pass, detail = '') => result.steps.push({ name, pass, detail });
try {
  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:5173');
  await page.waitForSelector('.node');
  const authored = blankDocument();
  const [artwork] = authored.layers;
  const rectangle = node('Rectangle'),
    closure = node('Set Closure'),
    fill = node('Fill');
  closure.params.closed.expression = 'false';
  artwork.nodes.push(rectangle, closure, fill);
  connect(artwork, rectangle.id, closure.id, 'path');
  connect(artwork, closure.id, fill.id, 'path');
  connect(artwork, fill.id, artwork.output, 'path');
  authored.schemaVersion = BOOLEAN_EXPRESSION_SCHEMA_VERSION;
  const wide = migrateLegacyDocumentToCompositionProject(authored),
    tall = migrateLegacyDocumentToCompositionProject(blankDocument());
  wide.name = 'Import source';
  wide.compositions[0].id = 'source-wide';
  wide.compositions[0].name = 'Wide source';
  wide.compositions[0].width = 1280;
  wide.compositions[0].height = 720;
  tall.compositions[0].id = 'source-tall';
  tall.compositions[0].name = 'Tall source';
  tall.compositions[0].width = 320;
  tall.compositions[0].height = 960;
  const sourceProject = validateCompositionProject({
    ...wide,
    compositions: [wide.compositions[0], tall.compositions[0]],
  });
  const sourceText = serializeCompositionProject(sourceProject);
  const initial = await page.evaluate(() => window.nect.projectSnapshot());
  assert.equal(initial.compositions.length, 1);
  await page.waitForSelector('header .command-menu > summary');
  assert.deepEqual(page.viewportSize(), { width: 900, height: 620 });
  const menuSummaries = await page.locator('header .command-menu > summary').all(),
    menuLabels = await Promise.all(menuSummaries.map((summary) => summary.textContent())),
    [projectSummary, importSummary, exportSummary, buildSummary] = menuSummaries,
    projectMenu = projectSummary.locator('xpath=..'),
    importMenu = importSummary.locator('xpath=..'),
    exportMenu = exportSummary.locator('xpath=..');
  assert.deepEqual(menuLabels, ['Project', 'Import', 'Export', 'Build']);
  const rapid = await page.evaluate(() => {
    const menus = [...document.querySelectorAll('header .command-menu')];
    for (const menu of menus) menu.querySelector('summary').click();
    return menus.map((menu) => menu.open);
  });
  assert.deepEqual(
    rapid,
    [false, false, false, true],
    'rapid activation keeps only the latest menu open',
  );
  await page.waitForFunction(() => {
    const menus = [...document.querySelectorAll('header .command-menu')];
    return menus[3].open && menus.slice(0, 3).every((menu) => !menu.open);
  });
  await buildSummary.click();
  await projectSummary.focus();
  await page.keyboard.press('Enter');
  await importSummary.focus();
  await page.keyboard.press('Enter');
  assert.equal(await projectMenu.evaluate((menu) => menu.open), false);
  assert.equal(await importMenu.evaluate((menu) => menu.open), true);
  await importSummary.click();
  await projectSummary.click();
  assert.equal(await projectMenu.evaluate((menu) => menu.open), true);
  await importSummary.click();
  assert.equal(await importMenu.evaluate((menu) => menu.open), true);
  assert.equal(await projectMenu.evaluate((menu) => menu.open), false);
  await exportSummary.click();
  assert.equal(await exportMenu.evaluate((menu) => menu.open), true);
  assert.equal(await importMenu.evaluate((menu) => menu.open), false);
  record('Project, Import, and Export menus close their sibling on normal selection', true);
  await exportSummary.click();
  const pointerTarget = async (selector) =>
    page.locator(selector).evaluate((element) => {
      const rect = element.getBoundingClientRect(),
        target = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      return {
        isControl: target === element || element.contains(target),
        target: target
          ? {
              tag: target.tagName,
              action: target.getAttribute('data-action'),
              className: typeof target.className === 'string' ? target.className : '',
            }
          : null,
        point: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
      };
    });
  const openImportDialog = async () => {
    const chooser = page.waitForEvent('filechooser');
    await page.getByText('Import', { exact: true }).click();
    await page.getByText('Project composition', { exact: true }).click();
    await (
      await chooser
    ).setFiles({
      name: 'source.json',
      mimeType: 'application/json',
      buffer: Buffer.from(sourceText),
    });
    await page.waitForSelector('dialog[open] [data-composition-choice]');
  };

  await openImportDialog();
  const choices = page.locator('dialog[open] [data-composition-choice] input');
  assert.equal(await choices.count(), 2);
  assert.equal(await choices.nth(0).isChecked(), true);
  assert.equal(await choices.nth(1).isChecked(), true);
  await page.locator('dialog[open] button[value="import"]').click();
  await page.waitForFunction(() => window.nect.projectSnapshot().compositions.length === 3);
  const first = await page.evaluate(() => ({
    project: window.nect.projectSnapshot(),
    activeCompositionId: window.nect.activeCompositionId,
    openDialogs: document.querySelectorAll('dialog[open]').length,
  }));
  const firstImported = first.project.compositions.slice(1);
  record(
    'import all complete outer Compositions',
    first.activeCompositionId === firstImported[0].id &&
      firstImported.map(({ name, width, height }) => [name, width, height]).toString() ===
        [
          ['Wide source', 1280, 720],
          ['Tall source', 320, 960],
        ].toString() &&
      firstImported.every((composition) => composition.layers.length === 1) &&
      first.openDialogs === 0,
  );
  assert.ok(initial.schemaVersion < BOOLEAN_EXPRESSION_SCHEMA_VERSION);
  assert.equal(first.project.schemaVersion, BOOLEAN_EXPRESSION_SCHEMA_VERSION);
  assert.equal(
    firstImported[0].layers[0].nodes.find((n) => n.type === 'Set Closure').params.closed.expression,
    'false',
  );
  const importedSvg = await page.evaluate(() => window.nect.export());
  assert.match(importedSvg, /<path\b/);

  const beforeSecondImport = JSON.stringify(first.project);
  await openImportDialog();
  await page.locator('dialog[open] button[value="import"]').click();
  await page.waitForFunction(() => window.nect.projectSnapshot().compositions.length === 5);
  const second = await page.evaluate(() => window.nect.projectSnapshot());
  const compositionIds = second.compositions.map((composition) => composition.id),
    layerIds = second.compositions.flatMap((composition) =>
      composition.layers.map((layer) => layer.id),
    );
  record(
    'repeat import remaps outer and Layer IDs',
    new Set(compositionIds).size === compositionIds.length &&
      new Set(layerIds).size === layerIds.length,
  );

  const beforeUndo = JSON.stringify(second);
  await fs.mkdir('test-results', { recursive: true });
  await page.screenshot({ path: 'test-results/responsive-header-900x620.png' });
  const undoHit = await pointerTarget('[data-action="undo"]');
  assert.ok(undoHit.isControl, 'Undo center hit test failed: ' + JSON.stringify(undoHit));
  await page.locator('[data-action="undo"]').click();
  await page.waitForFunction(() => window.nect.projectSnapshot().compositions.length === 3);
  record(
    'normal Undo click hits Undo and removes exactly the second full import',
    JSON.stringify(await page.evaluate(() => window.nect.projectSnapshot())) === beforeSecondImport,
    JSON.stringify(undoHit),
  );
  await page.keyboard.press('Control+Shift+z');
  await page.waitForFunction(() => window.nect.projectSnapshot().compositions.length === 5);
  record(
    'keyboard Redo restores the whole import batch',
    JSON.stringify(await page.evaluate(() => window.nect.projectSnapshot())) === beforeUndo,
  );
  await page.keyboard.press('Control+z');
  await page.waitForFunction(() => window.nect.projectSnapshot().compositions.length === 3);
  record(
    'keyboard Undo removes the whole import batch',
    JSON.stringify(await page.evaluate(() => window.nect.projectSnapshot())) === beforeSecondImport,
  );
  const redoHit = await pointerTarget('[data-action="redo"]');
  assert.ok(redoHit.isControl, 'Redo center hit test failed: ' + JSON.stringify(redoHit));
  await page.locator('[data-action="redo"]').click();
  await page.waitForFunction(() => window.nect.projectSnapshot().compositions.length === 5);
  record(
    'normal Redo click hits Redo and restores the whole import batch',
    JSON.stringify(await page.evaluate(() => window.nect.projectSnapshot())) === beforeUndo,
    JSON.stringify(redoHit),
  );

  const expectedSave = await page.evaluate(() => window.nect.projectSnapshot());
  const downloading = page.waitForEvent('download');
  await activateCommand(page, 'save-as');
  const savedFile = 'test-results/boolean-composition-import.json';
  await (await downloading).saveAs(savedFile);
  await page.waitForFunction(() => !window.nect.fileState.saving && !window.nect.fileState.dirty);
  await page.evaluate((empty) => window.nect.load(empty), JSON.stringify(blankDocument()));
  const opening = page.waitForEvent('filechooser');
  await activateCommand(page, 'open');
  await page.getByRole('button', { name: 'Discard', exact: true }).click();
  await (await opening).setFiles(savedFile);
  await page.waitForFunction(() => window.nect.projectSnapshot().compositions.length === 5);
  record(
    'project file preserves the imported Boolean expression and both import batches',
    JSON.stringify(await page.evaluate(() => window.nect.projectSnapshot())) ===
      JSON.stringify(expectedSave),
  );
  await page.getByRole('tab', { name: 'Wide source', exact: true }).first().click();
  assert.equal(await page.evaluate(() => window.nect.export()), importedSvg);
  await page.evaluate((text) => window.nect.load(text), sourceText);
  record(
    'public load replaces the project',
    (await page.evaluate(() => window.nect.projectSnapshot().compositions.length)) === 2,
  );

  const beforeInvalid = JSON.stringify(await page.evaluate(() => window.nect.projectSnapshot()));
  const invalidChooser = page.waitForEvent('filechooser');
  await page.getByText('Import', { exact: true }).click();
  await page.getByText('Project composition', { exact: true }).click();
  await (
    await invalidChooser
  ).setFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  });
  await page.waitForFunction(() =>
    document.querySelector('.status .message')?.textContent.includes('rejected'),
  );
  record(
    'invalid project is rejected atomically',
    JSON.stringify(await page.evaluate(() => window.nect.projectSnapshot())) === beforeInvalid,
  );
  assert.equal(result.errors.length, 0, result.errors.join('; '));
  assert.ok(
    result.steps.every((step) => step.pass),
    JSON.stringify(result.steps),
  );
} catch (error) {
  result.failure = error.stack || String(error);
  throw error;
} finally {
  await fs.mkdir('test-results', { recursive: true });
  await fs.writeFile(
    'test-results/project-composition-import-ui.json',
    JSON.stringify(result, null, 2),
  );
  await browser.close();
}
