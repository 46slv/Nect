import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { document as makeDoc, node, point, connect, serialize } from '../src/core.js';
import { ensureWorkspacePanel } from './helpers/workspace-panels.js';

const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (process.platform === 'win32'
      ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
      : '/usr/bin/chromium'),
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1800, height: 1100 } });
page.setDefaultTimeout(30000);
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
let curve, pt;
const field = (key, axis = 0) =>
  page.locator(
    `.inspector .field[data-node="${curve.id}"][data-key="${pt.id}.${key}"] [data-value][data-axis="${axis}"]`,
  );
const showPoints = async () => {
  if (!(await field('handleA').count()))
    await page.locator(`.inspector [data-point-panel-mode="${curve.id}"]`).click();
  await field('handleA').waitFor({ state: 'visible' });
};
const seed = async (handleA = [219, 0]) => {
  const doc = makeDoc(),
    layer = doc.layers[0],
    output = node('Output', 700, 40);
  curve = node('Curve');
  pt = point(200, 180);
  pt.position.value = [200, 180];
  pt.handleA.value = [...handleA];
  pt.handleB.value = [0, 0];
  curve.points = [pt, point(450, 200), point(400, 400)];
  layer.nodes = [curve, output];
  layer.output = output.id;
  connect(layer, curve.id, output.id, 'path');
  await page.evaluate((json) => window.nect.load(json), serialize(doc));
  await page.locator(`.node[data-id="${curve.id}"] .node-head`).click();
  await showPoints();
};
const pointValue = () =>
  page.evaluate(
    (id) => window.nect.document.layers[0].nodes.find((n) => n.id === id).points[0],
    curve.id,
  );
const settled = () =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
const statusMessage = () => page.locator('.status .message').textContent();
const noUndo = async () =>
  assert.equal(await page.locator('[data-action="undo"]').isDisabled(), true);
const undo = async () => {
  await page.locator('[data-action="undo"]').click();
  await settled();
};
const beginScrub = async (el) => {
  await el.scrollIntoViewIfNeeded();
  const box = await el.boundingBox();
  const x = box.x + box.width * 0.4,
    y = box.y + box.height / 2;
  const hit = await el.evaluate(
    (target, point) => document.elementFromPoint(point.x, point.y) === target,
    { x, y },
  );
  assert.equal(hit, true, 'scrub hit target should be the numeric control');
  await page.mouse.move(x, y);
  await page.mouse.down();
  return { x, y };
};
const activeField = (key, axis = 0) =>
  field(key, axis).evaluate((el) => el === document.activeElement);

try {
  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:5173');
  await page.waitForFunction(() => window.nect);
  await ensureWorkspacePanel(page, 'inspector');

  // 1. Empty blur keeps the authored 219 and restores the field without history.
  await seed([219, 0]);
  let input = field('handleA', 0);
  assert.equal(await input.inputValue(), '219');
  assert.equal(await input.evaluate((el) => el.defaultValue), '219');
  await input.fill('');
  await input.press('Tab');
  await settled();
  assert.deepEqual((await pointValue()).handleA.value, [219, 0]);
  assert.equal(await field('handleA', 0).inputValue(), '219');
  assert.equal(await field('handleA', 0).evaluate((el) => el.defaultValue), '219');
  assert.equal(await statusMessage(), 'Expected a finite number');
  await noUndo();

  // 2. An empty draft scrubbed with the mouse rejects once and keeps the model editable.
  await seed([219, 0]);
  input = field('handleA', 0);
  await input.fill('');
  let start = await beginScrub(input);
  await page.mouse.move(start.x + 44, start.y, { steps: 5 });
  await page.mouse.up();
  await settled();
  assert.deepEqual((await pointValue()).handleA.value, [219, 0]);
  assert.equal(await field('handleA', 0).inputValue(), '219');
  assert.equal(await statusMessage(), 'Expected a finite number');
  await field('handleA', 0).fill('240');
  await field('handleA', 0).press('Enter');
  await settled();
  assert.deepEqual((await pointValue()).handleA.value, [240, 0]);
  await undo();
  assert.deepEqual((await pointValue()).handleA.value, [219, 0]);
  await noUndo();

  // 3. Enter commits plain numbers and keeps focus; undo render preserves drafts.
  await seed([219, 0]);
  input = field('handleA', 0);
  await input.fill('123');
  await input.press('Enter');
  await settled();
  assert.deepEqual((await pointValue()).handleA.value, [123, 0]);
  assert.equal(await field('handleA', 0).inputValue(), '123');
  assert.equal(await field('handleA', 0).evaluate((el) => el.defaultValue), '123');
  assert.equal(await activeField('handleA', 0), true);
  await field('handleA', 0).fill('');
  await field('handleA', 0).press('-');
  assert.equal(await field('handleA', 0).evaluate((el) => el.type), 'text');
  assert.equal(await field('handleA', 0).inputValue(), '-');
  await page.keyboard.type('5');
  await page.keyboard.press('Enter');
  await settled();
  assert.deepEqual((await pointValue()).handleA.value, [-5, 0]);
  assert.equal(await field('handleA', 0).inputValue(), '-5');
  assert.equal(await activeField('handleA', 0), true);
  assert.equal(await field('handleA', 0).evaluate((el) => el.type), 'number');
  await field('handleA', 0).fill('');
  await field('handleA', 0).press('.');
  await page.keyboard.type('5');
  await page.keyboard.press('Enter');
  await settled();
  assert.deepEqual((await pointValue()).handleA.value, [0.5, 0]);
  assert.equal(await field('handleA', 0).inputValue(), '0.5');
  assert.equal(await field('handleA', 0).evaluate((el) => el.defaultValue), '0.5');
  assert.equal(await activeField('handleA', 0), true);

  // 4. Real scrubs preview, Escape cancels, and repeated point/handle edits stay stable.
  await seed([219, 0]);
  input = field('handleA', 0);
  start = await beginScrub(input);
  await page.mouse.move(start.x + 44, start.y, { steps: 5 });
  assert.equal(await input.inputValue(), '259');
  assert.deepEqual((await pointValue()).handleA.value, [219, 0]);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await settled();
  assert.equal(await field('handleA', 0).inputValue(), '219');
  assert.deepEqual((await pointValue()).handleA.value, [219, 0]);
  await noUndo();
  await field('handleA', 0).fill('77');
  await field('handleA', 0).press('Enter');
  await settled();
  assert.deepEqual((await pointValue()).handleA.value, [77, 0]);
  const yHandle = field('handleA', 1);
  start = await beginScrub(yHandle);
  await page.mouse.move(start.x + 24, start.y, { steps: 5 });
  await page.mouse.up();
  await settled();
  assert.deepEqual((await pointValue()).handleA.value, [77, 20]);
  const positionY = field('position', 1);
  start = await beginScrub(positionY);
  await page.mouse.move(start.x + 24, start.y, { steps: 5 });
  await page.mouse.up();
  await settled();
  assert.equal((await pointValue()).position.value[1], 200);
  assert.equal(await field('position', 1).inputValue(), '200');
  await field('handleB', 1).fill('12');
  await field('handleB', 1).press('Enter');
  await settled();
  assert.equal((await pointValue()).handleB.value[1], 12);
  await undo();
  assert.equal((await pointValue()).handleB.value[1], 0);
  await undo();
  await showPoints();
  assert.equal(await field('position', 1).inputValue(), '180');

  // 5. Composition on a number field must not freeze render.
  await seed([219, 0]);
  await field('handleA', 0).evaluate((el) =>
    el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })),
  );
  await page.evaluate(() =>
    window.nect.dispatch({
      ...window.nect.commandState,
      type: 'set-document-settings',
      payload: { key: 'width', value: 1234 },
    }),
  );
  assert.equal(await page.locator('[data-dimension="width"]').inputValue(), '1234');
  await field('handleA', 1).fill('77');
  await field('handleA', 1).press('Enter');
  await settled();
  assert.deepEqual((await pointValue()).handleA.value, [219, 77]);
  await page.evaluate(() => document.querySelector('[data-action="undo"]').click());
  await settled();
  assert.deepEqual((await pointValue()).handleA.value, [219, 0]);
  await showPoints();
  assert.equal(await field('handleA', 1).inputValue(), '0');
  assert.deepEqual(errors, []);
  console.log('PASS Curve numeric empty/blur/scrub/Enter/cancel/expression/composition stability');
} finally {
  await browser.close();
}
