import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const executablePath =
  process.env.CHROMIUM_PATH ||
  (process.platform === 'win32'
    ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
    : '/usr/bin/chromium');
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args:
    process.env.CHROMIUM_PATH || process.platform !== 'win32'
      ? ['--no-sandbox', '--disable-dev-shm-usage']
      : [],
});
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
page.setDefaultTimeout(6000);
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
const documentText = () =>
  page.evaluate(() => {
    const layer = window.nect.document.layers.find((item) =>
      item.nodes.some((node) => node.type === 'Text'),
    );
    return layer?.nodes.find((node) => node.type === 'Text')?.text ?? null;
  });
const evaluation = () =>
  page.evaluate(() => {
    const result = window.nect.evaluate();
    return {
      error: result.error == null ? null : String(result.error.message || result.error),
      hasPath: !!result.path && result.path.contours?.length > 0,
    };
  });
const exportRefusal = () =>
  page.evaluate(() => {
    try {
      window.nect.export();
      return null;
    } catch (error) {
      return error.message;
    }
  });
const message = () => page.locator('.status .message').textContent();
const shapeCount = () => page.locator('.artboard .shape').count();

try {
  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:5173');
  await page.waitForFunction(() => window.nect);
  await page.evaluate(async () => {
    const { blankDocument } = await import('/src/core.js');
    window.nect.load(JSON.stringify(blankDocument()));
  });
  // Real UI creation: Format Text tool then place the generated Text artwork.
  await page.locator('[data-tool="Text"]').click();
  await page.locator('.artboard').click({ position: { x: 480, y: 270 } });
  await page.waitForFunction(() =>
    window.nect.document.layers.some((layer) => layer.nodes.some((node) => node.type === 'Text')),
  );
  assert.equal(await documentText(), 'Nect');
  assert.equal(await shapeCount(), 1);
  const input = page.locator('.graph textarea[data-text]').first();
  await input.focus();
  await input.evaluate((el) => el.setSelectionRange(0, el.value.length));
  const cdp = await page.context().newCDPSession(page);
  // CDP's IME composition is Chromium's real composition event sequence.
  await cdp.send('Input.imeSetComposition', {
    text: 'にほん',
    selectionStart: 3,
    selectionEnd: 3,
  });
  await page.waitForTimeout(80);
  assert.equal(await documentText(), 'Nect', 'intermediate composition never commits');
  assert.equal(await shapeCount(), 1, 'existing artwork stays visible while composing');
  assert.equal((await evaluation()).error, null);
  await cdp.send('Input.insertText', { text: '日本' });
  await page.waitForTimeout(150);
  assert.equal(await input.inputValue(), '日本');
  assert.equal(await documentText(), 'Nect', 'committed composition stays a private draft');
  assert.equal(await shapeCount(), 1, 'missing glyphs keep placeholder outlines visible');
  assert.match(await message(), /Missing glyphs in selected font/);
  await fs.mkdir('test-results', { recursive: true });
  await page.screenshot({ path: 'test-results/text-ime-missing-glyphs.png', fullPage: true });
  // Blur commits one history transaction; the text is never silently erased.
  await input.press('Tab');
  await page.waitForTimeout(150);
  assert.equal(await documentText(), '日本');
  assert.equal(await shapeCount(), 1);
  assert.match(await message(), /Missing glyphs/);
  const missing = await evaluation();
  assert.match(missing.error, /Missing glyphs in selected font: 日 \(U\+65E5\), 本 \(U\+672C\)/);
  assert.equal(missing.hasPath, true, 'evaluation still exposes the visible placeholder path');
  assert.match(await page.locator('.warning').textContent(), /Missing glyphs/);
  await page.locator('[data-action="undo"]').click();
  await page.waitForTimeout(120);
  assert.equal(await documentText(), 'Nect');
  assert.equal((await evaluation()).error, null);
  assert.equal(await shapeCount(), 1);
  assert.equal(await page.locator('.warning').count(), 0);
  await page.locator('[data-action="redo"]').click();
  await page.waitForTimeout(120);
  assert.equal(await documentText(), '日本');
  assert.equal(await shapeCount(), 1);
  assert.match((await exportRefusal()) || '', /Missing glyphs/);
  // Canvas inline editing also opens over the placeholder boxes.
  await page.locator('[data-tool="select"]').click();
  await page
    .locator('.graph .node')
    .filter({ has: page.locator('[data-text]') })
    .locator('.node-head strong')
    .click();
  const shapeBox = await page
    .locator('.artboard .shape')
    .last()
    .evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    });
  // The .notdef placeholder is a hollow box: press its painted left stroke.
  await page.mouse.dblclick(shapeBox.x + shapeBox.width * 0.07, shapeBox.y + shapeBox.height / 2);
  await page.locator('.canvas-text-editor').waitFor();
  await page.locator('.canvas-text-editor').press('Escape');
  await page.waitForTimeout(100);
  assert.equal(await page.locator('.canvas-text-editor').count(), 0);
  assert.equal(await documentText(), '日本');

  // The same IME path renders real outlines once a Japanese-capable font is active.
  await page.evaluate(async () => {
    const { blankDocument, node, connect } = await import('/src/core.js');
    const { makeFontAsset } = await import('/src/fonts.js');
    const doc = blankDocument(),
      layer = doc.layers[0],
      text = node('Text'),
      fill = node('Fill'),
      out = node('Output');
    text.id = 'jp-ime-text';
    text.text = 'Hello';
    text.params.position.value = [180, 210];
    text.params.size.value = 64;
    const bytes = await (
      await fetch('/tests/fixtures/fonts/NectJPFixture-Regular.otf')
    ).arrayBuffer();
    const made = makeFontAsset(bytes, 'NectJPFixture-Regular.otf', {});
    doc.fontAssets = { [made.id]: made.asset };
    text.font = made.id;
    fill.params.path.source = text.id;
    out.params.path.source = fill.id;
    layer.nodes = [text, fill, out];
    layer.output = out.id;
    window.nect.load(JSON.stringify(doc));
  });
  const jpInput = page.locator('.graph textarea[data-text]').first();
  await jpInput.focus();
  await jpInput.evaluate((el) => el.setSelectionRange(el.value.length, el.value.length));
  await cdp.send('Input.imeSetComposition', {
    text: 'にほん',
    selectionStart: 3,
    selectionEnd: 3,
  });
  await cdp.send('Input.insertText', { text: '日本' });
  await page.waitForTimeout(120);
  assert.equal(await jpInput.inputValue(), 'Hello日本');
  assert.equal(await page.locator('.warning').count(), 0);
  await jpInput.press('Tab');
  await page.waitForTimeout(150);
  assert.equal(await documentText(), 'Hello日本');
  const rendered = await evaluation();
  assert.equal(rendered.error, null);
  assert.equal(rendered.hasPath, true);
  assert.equal(await shapeCount(), 1);
  assert.equal(await page.locator('.warning').count(), 0);
  const glyphs = await page.evaluate(() => {
    const layout = window.nect.evaluate().textLayout('jp-ime-text');
    return {
      missingGlyphs: layout.missingGlyphs?.length ?? 0,
      paths: layout.characters
        .filter((glyph) => ['日', '本'].includes(glyph.text))
        .map((glyph) => glyph.path.length),
    };
  });
  assert.equal(glyphs.missingGlyphs, 0);
  assert.equal(glyphs.paths.length, 2);
  assert.ok(
    glyphs.paths.every((length) => length > 0),
    JSON.stringify(glyphs),
  );
  const svg = await page.evaluate(() => window.nect.export());
  assert.match(svg, /<path/);
  assert.doesNotMatch(svg, /<text|NaN|Infinity/);
  assert.deepEqual(errors, []);
  console.log(
    'PASS: Japanese IME composition keeps placeholder outlines and error visible on the default font, preserves one-step Undo/Redo and export refusal, supports canvas inline editing, and renders real Japanese glyphs with a loaded font.',
  );
} catch (error) {
  await fs.mkdir('test-results', { recursive: true });
  await page.screenshot({
    path: 'test-results/text-ime-missing-glyphs-failure.png',
    fullPage: true,
  });
  console.error(
    JSON.stringify({
      pageErrors: errors,
      message: await message().catch(() => ''),
      status: await page.evaluate(() => ({
        shapes: document.querySelectorAll('.artboard .shape').length,
        textarea: document.querySelector('.graph textarea[data-text]')?.value,
        text: (() => {
          try {
            return window.nect.document.layers
              .flatMap((layer) => layer.nodes)
              .find((node) => node.type === 'Text')?.text;
          } catch {
            return null;
          }
        })(),
      })),
    }),
  );
  throw error;
} finally {
  await browser.close();
}
