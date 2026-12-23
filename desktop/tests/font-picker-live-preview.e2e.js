import { ensureWorkspacePanel } from './helpers/workspace-panels.js';
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { document as newDocument, node, serialize } from '../src/core.js';
import { makeFontAsset } from '../src/fonts.js';

// Live canvas preview + zero-shift picker geometry. Native faces are a
// deterministic geometry adapter (like unified-font-picker), not real
// DirectWrite discovery; embedded preview uses the real document font asset.
const faceA = {
  family: 'PreviewNativeA',
  name: 'Regular',
  weight: 400,
  style: 0,
  stretch: 5,
  format: 1,
  color: false,
};
const faceB = { ...faceA, family: 'PreviewNativeB', name: 'Bold', weight: 700 };
const fontBytes = await fs.readFile(
  new URL('./fixtures/fonts/NectJPFixture-Regular.otf', import.meta.url),
);
const asset = makeFontAsset(
  fontBytes.buffer.slice(fontBytes.byteOffset, fontBytes.byteOffset + fontBytes.byteLength),
  'fixture.otf',
);
function fixture(text = 'ABC') {
  const doc = newDocument(),
    textNode = node('Text', 40, 60),
    output = node('Output', 450, 60);
  textNode.text = text;
  output.params.path.source = textNode.id;
  doc.layers[0].nodes = [textNode, output];
  doc.layers[0].output = output.id;
  doc.fontAssets = { [asset.id]: asset.asset };
  return { doc, textNode };
}
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
await page.route('**/src/storage.js', (route) =>
  route.fulfill({
    contentType: 'text/javascript',
    body: `export * from '/src/storage.js?font-preview-original';
export const desktop = true;
export const getProjectLibraryState = async () => null;
export const beginRecovery = async () => 'font-preview-test';
export const writeRecovery = async () => Date.now(), listRecovery = async () => [];
export const readRecovery = async () => '', acknowledgeRecovery = async () => {};
export const listSystemFonts = async () => [];
export const readSystemFont = async () => { throw Error('Preview must not read installed bytes'); };
export const listOsOutlineFonts = async () => [];
export const listDesktopFontFaces = async () => [
  ${JSON.stringify(faceA)},
  ${JSON.stringify(faceB)},
  ...Array.from({ length: 12 }, (_, i) => ({
    family: 'ManyFont' + i,
    name: 'Regular',
    weight: 400,
    style: 0,
    stretch: 5,
    format: 1,
    color: false,
  })),
];
export const listDesktopFontAxes = async () => [];
function prepared(request) {
  const modern = request.axes !== undefined || request.writingMode !== undefined;
  return {...request,engine:modern?'directwrite-v2':'directwrite-v1',
    ...(modern?{axes:[],advanceHeight:request.size*4}:{}),
    ascent:request.size*0.8,advanceWidth:request.size*2,lineCount:request.text.split('\\n').length,
    glyphCount:[...request.text].length,points:[[0,0],[20,0],[20,10],[0,10]],types:[0,1,1,129]};
}
export async function shapeDesktopText(request) {
  (window.__shapeRequests ||= []).push(structuredClone(request));
  if (window.__shapeDelay)
    return new Promise((resolve) => {
      (window.__shapeQueue ||= []).push({ resolve, request: structuredClone(request) });
    });
  return prepared(request);
}
export const outlineOsText = async () => { throw Error('No legacy font-name fallback'); };`,
  }),
);
await page.route('**/src/main.js*', async (route) => {
  const response = await route.fetch();
  const source = await response.text();
  await route.fulfill({
    response,
    body:
      source +
      `\nwindow.__fontPreviewState = () => {
        const found = fontPreview?.layers?.flatMap((l) => l.nodes).find((n) => n.type === 'Text');
        return { active: !!fontPreview, font: found?.font ?? null, osFontFamily: found?.osFont?.face?.family ?? null };
      };
      window.__fontHistory = () => ({ past: history.past.length, future: history.future.length });`,
  });
});
const picker = () => page.getByRole('dialog', { name: 'Font', exact: true });
const inspect = async (f) => {
  await page.evaluate((contents) => window.nect.load(contents), serialize(f.doc));
  await page.locator(`.graph .node[data-id="${f.textNode.id}"] .node-head strong`).click();
};
const open = async () => {
  await page.locator('.inspector-body [data-change-font]').click();
  await picker().waitFor();
  await page.waitForTimeout(150);
};
const search = async (value) => {
  await picker().locator('input[type="search"]').fill(value);
  await page.waitForTimeout(80);
};
const measure = () =>
  page.evaluate(() => {
    const dialog = document.querySelector('.search-panel[aria-label="Font"]');
    const box = (el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, top: r.top, width: r.width, height: r.height };
    };
    return {
      dialog: box(dialog),
      list: box(dialog.querySelector('.picker-list')),
      scrollTop: dialog.querySelector('.picker-list').scrollTop,
      rows: [...dialog.querySelectorAll('.picker-option')].map((el) => ({
        id: el.dataset.id,
        ...box(el),
        selected: el.getAttribute('aria-selected'),
      })),
      band: box(dialog.querySelector('.picker-preview')),
      sample: dialog.querySelector('.picker-preview-sample')?.textContent,
      bandTitle: dialog.querySelector('.picker-preview')?.title,
    };
  });
const assertStable = (before, after, label) => {
  for (const key of ['dialog', 'list', 'band'])
    for (const field of ['left', 'top', 'width', 'height'])
      assert.ok(
        Math.abs(before[key][field] - after[key][field]) < 0.5,
        `${label}: ${key}.${field} shifted ${before[key][field]} -> ${after[key][field]}`,
      );
  assert.equal(after.scrollTop, before.scrollTop, `${label}: scrollTop shifted`);
  assert.equal(after.rows.length, before.rows.length, `${label}: row count changed`);
  for (const [index, row] of after.rows.entries()) {
    assert.ok(
      Math.abs(row.top - before.rows[index].top) < 0.5,
      `${label}: row ${index} top shifted`,
    );
    assert.ok(
      Math.abs(row.height - before.rows[index].height) < 0.5,
      `${label}: row ${index} height shifted`,
    );
    assert.ok(Math.abs(row.height - 40) < 0.5, `${label}: row ${index} height is not fixed 40px`);
  }
};
const previewState = () => page.evaluate(() => window.__fontPreviewState());
const historyState = () => page.evaluate(() => window.__fontHistory());
try {
  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:5173');
  await page.waitForFunction(() => window.nect);
  await ensureWorkspacePanel(page, 'inspector');
  await fs.mkdir('test-results', { recursive: true });

  // Embedded font: pointer hover previews the real Text on canvas, detached.
  let f = fixture();
  await inspect(f);
  const committed = await page.evaluate(() => JSON.stringify(window.nect.document));
  await open();
  let m = await measure();
  assert.equal(m.bandTitle, 'ABC', 'preview band carries the actual Text content');
  assert.equal(
    await picker().locator('.picker-preview-sample svg.picker-preview-svg').count(),
    1,
    'initial embedded selection already previews as outlines',
  );
  await search(asset.asset.name);
  m = await measure();
  assert.equal(m.rows.length, 1);
  await picker().locator('.picker-option').first().hover();
  await page.waitForFunction(
    (id) => window.__fontPreviewState().active && window.__fontPreviewState().font === id,
    asset.id,
  );
  const afterHover = await measure();
  assertStable(m, afterHover, 'embedded hover');
  assert.equal(
    await picker().locator('.picker-preview-sample svg.picker-preview-svg').count(),
    1,
    'band shows the evaluated preview outlines, not only CSS text',
  );
  assert.ok(
    await picker()
      .locator('.picker-preview-svg path')
      .first()
      .evaluate((el) => {
        const box = el.getBBox();
        return box.width > 0 && box.height > 0;
      }),
    'band outline path has real glyph geometry',
  );
  assert.deepEqual(await historyState(), { past: 0, future: 0 });
  assert.equal(
    await page.evaluate(() => JSON.stringify(window.nect.document)),
    committed,
    'hover preview must not touch the committed document',
  );
  await page.screenshot({ path: 'test-results/font-picker-live-preview-embedded.png' });
  await page.keyboard.press('Escape');
  await picker().waitFor({ state: 'hidden' });
  assert.deepEqual(await previewState(), { active: false, font: null, osFontFamily: null });
  assert.equal(await page.evaluate(() => JSON.stringify(window.nect.document)), committed);

  // Keyboard browsing previews too; Escape restores, Enter commits once.
  await open();
  m = await measure();
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(() => window.__fontPreviewState().active, null);
  const afterArrow = await measure();
  assertStable(m, afterArrow, 'arrow preview');
  await page.keyboard.press('Escape');
  await picker().waitFor({ state: 'hidden' });
  assert.equal((await previewState()).active, false);
  assert.deepEqual(await historyState(), { past: 0, future: 0 });

  // Native (OS) font: hover shapes a detached preview; rapid movement keeps
  // only the newest face, and Apply still admits exactly one history entry.
  await page.evaluate(() => {
    window.__shapeDelay = true;
    window.__shapeQueue = [];
    window.__shapeRequests = [];
  });
  await open();
  await search('PreviewNative');
  const rowsByFamily = (family) =>
    picker().locator(`.picker-option[aria-label^="${family}"]`).first();
  m = await measure();
  await rowsByFamily('PreviewNativeA').hover();
  await page.waitForTimeout(200);
  await rowsByFamily('PreviewNativeB').hover();
  await page.waitForFunction(() => (window.__shapeQueue || []).length >= 2, null);
  await page.evaluate(() => {
    const finish = (family) => {
      const index = window.__shapeQueue.findIndex((entry) => entry.request.face.family === family);
      const [entry] = window.__shapeQueue.splice(index, 1);
      const modern = entry.request.axes !== undefined || entry.request.writingMode !== undefined;
      entry.resolve({
        ...entry.request,
        engine: modern ? 'directwrite-v2' : 'directwrite-v1',
        ...(modern ? { axes: [], advanceHeight: entry.request.size * 4 } : {}),
        ascent: entry.request.size * 0.8,
        advanceWidth: entry.request.size * 2,
        lineCount: entry.request.text.split('\n').length,
        glyphCount: [...entry.request.text].length,
        points: [
          [0, 0],
          [20, 0],
          [20, 10],
          [0, 10],
        ],
        types: [0, 1, 1, 129],
      });
    };
    finish('PreviewNativeB');
    window.__finishA = () => finish('PreviewNativeA');
  });
  await page.waitForFunction(
    () => window.__fontPreviewState().osFontFamily === 'PreviewNativeB',
    null,
  );
  const afterNative = await measure();
  assertStable(m, afterNative, 'native rapid hover');
  await page.evaluate(() => window.__finishA());
  await page.waitForTimeout(120);
  assert.equal(
    (await previewState()).osFontFamily,
    'PreviewNativeB',
    'late older native preview must not overwrite the newest',
  );
  assert.deepEqual(await historyState(), { past: 0, future: 0 });
  assert.equal(await page.evaluate(() => JSON.stringify(window.nect.document)), committed);
  assert.equal(
    await picker().locator('.picker-preview-sample svg.picker-preview-svg').count(),
    1,
    'native preview outlines reach the band as evaluated SVG',
  );
  await page.screenshot({ path: 'test-results/font-picker-live-preview-native.png' });
  await page.evaluate(() => {
    window.__shapeDelay = false;
  });
  await picker().locator('.picker-apply').click();
  await picker().waitFor({ state: 'hidden' });
  assert.deepEqual(await historyState(), { past: 1, future: 0 });
  const live = await page.evaluate(
    (id) => window.nect.document.layers[0].nodes.find((n) => n.id === id),
    f.textNode.id,
  );
  assert.equal(live.osFont?.face?.family, 'PreviewNativeB');
  assert.equal((await previewState()).active, false);
  await page.locator('[data-action="undo"]').click();
  assert.equal(await page.evaluate(() => JSON.stringify(window.nect.document)), committed);

  // Japanese actual text in the band and stable rows while previewing.
  f = fixture('日本語テスト');
  await inspect(f);
  await open();
  await search(asset.asset.name);
  m = await measure();
  assert.equal(m.bandTitle, '日本語テスト');
  await picker().locator('.picker-option').first().hover();
  await page.waitForFunction((id) => window.__fontPreviewState().font === id, asset.id);
  assertStable(m, await measure(), 'japanese preview');
  await page.screenshot({ path: 'test-results/font-picker-live-preview-japanese.png' });
  await picker().locator('.picker-cancel').click();
  await picker().waitFor({ state: 'hidden' });

  // Many-family stability: accordion toggles are non-exclusive and preserve
  // the viewport; hover/scroll/arrows never move the dialog or fixed rows.
  f = fixture();
  await inspect(f);
  await page.evaluate(() => {
    window.__shapeDelay = false;
  });
  await open();
  await search('ManyFont');
  m = await measure();
  assert.equal(m.rows.length, 12, 'twelve synthetic families are listed');
  await page.evaluate(() => {
    document.querySelector('.picker-list').scrollTop = 180;
  });
  await page.waitForTimeout(60);
  m = await measure();
  const familyExpanded = (name) =>
    picker().locator(`.picker-family[aria-label="${name}"]`).getAttribute('aria-expanded');
  const headingTop = (name) =>
    page.evaluate(
      (label) =>
        document
          .querySelector(`.picker-family[aria-label="${label}"] .picker-family-heading`)
          .getBoundingClientRect().top,
      name,
    );
  assert.equal(await familyExpanded('ManyFont3'), 'true');
  assert.equal(await familyExpanded('ManyFont5'), 'true');
  const topBeforeToggle = await headingTop('ManyFont3');
  await picker().locator('.picker-family[aria-label="ManyFont4"] .picker-family-heading').click();
  await page.waitForTimeout(80);
  let after = await measure();
  assert.equal(await familyExpanded('ManyFont4'), 'false');
  assert.equal(await familyExpanded('ManyFont3'), 'true', 'toggling one family keeps others open');
  assert.equal(await familyExpanded('ManyFont5'), 'true');
  assert.ok(Math.abs(after.dialog.top - m.dialog.top) < 0.5, 'dialog top moved on collapse');
  assert.ok(Math.abs(after.list.top - m.list.top) < 0.5, 'list top moved on collapse');
  assert.equal(after.scrollTop, m.scrollTop, 'collapse must not reset scrollTop');
  assert.ok(
    Math.abs((await headingTop('ManyFont3')) - topBeforeToggle) < 0.5,
    'a family above the toggle moved',
  );
  await picker().locator('.picker-family[aria-label="ManyFont4"] .picker-family-heading').click();
  await page.waitForTimeout(80);
  after = await measure();
  assert.equal(await familyExpanded('ManyFont4'), 'true');
  assert.equal(after.scrollTop, m.scrollTop, 'expand must not reset scrollTop');
  assert.ok(Math.abs(after.dialog.top - m.dialog.top) < 0.5, 'dialog top moved on expand');
  // Hover a row that is actually inside the viewport (real mouse move, so
  // the harness does not auto-scroll): no scroll jump, fixed row height.
  const visibleRow = await page.evaluate(() => {
    const list = document.querySelector('.picker-list').getBoundingClientRect();
    const row = [...document.querySelectorAll('.picker-option')].find((el) => {
      const r = el.getBoundingClientRect();
      return (
        r.top >= list.top && r.bottom <= list.bottom && el.getAttribute('aria-disabled') === 'false'
      );
    });
    if (!row) return null;
    const r = row.getBoundingClientRect();
    return {
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      label: row.getAttribute('aria-label'),
    };
  });
  assert.ok(visibleRow, 'a font row is visible inside the list viewport');
  await page.mouse.move(visibleRow.x, visibleRow.y);
  await page.waitForTimeout(200);
  after = await measure();
  assert.equal(after.scrollTop, m.scrollTop, 'hover must not scroll the list');
  assert.ok(Math.abs(after.dialog.top - m.dialog.top) < 0.5, 'dialog top moved on hover');
  for (const row of after.rows)
    assert.ok(Math.abs(row.height - 40) < 0.5, `row height drifted to ${row.height}`);
  await page.keyboard.press('Escape');
  await picker().waitFor({ state: 'hidden' });

  assert.deepEqual(errors, []);
  console.log(
    'Font live preview: hover/keyboard canvas preview, Escape restore, rapid-hover race guard, one-Undo apply and 0px picker geometry PASS',
  );
} finally {
  await browser.close();
}
