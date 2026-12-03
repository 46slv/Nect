import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { chromium } from 'playwright-core';
import { ensureWorkspacePanel } from './helpers/workspace-panels.js';
import { activateCommand } from './command-menu-actions.js';

const base = process.env.BASE_URL || 'http://127.0.0.1:5173/';
const output = 'test-results/tangent-path';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (process.platform === 'win32'
      ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
      : '/usr/bin/chromium'),
  headless: true,
  chromiumSandbox: true,
});
const id = 'tangent-example-generator';
const initial = 'circle-1';
const errors = [];
async function open(file) {
  const p = await browser.newPage({
    acceptDownloads: true,
    viewport: { width: 1600, height: 1000 },
  });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('dialog', (d) => d.accept());
  await p.goto(base);
  await p.waitForFunction(() => !!window.nect);
  await p.locator('#open-file').setInputFiles(file);
  await p.waitForFunction(() => window.nect.activeCompositionId === 'tangent-example-composition');
  await p.locator('.graph').waitFor();
  const card = p.locator('.node[data-id="' + id + '"]');
  await card.locator('.node-head').click({ position: { x: 100, y: 11 } });
  await ensureWorkspacePanel(p, 'inspector');
  await p.locator('[data-tangent-handle="radius"]').waitFor();
  return p;
}
const node = (p) =>
  p.evaluate(
    (id) => window.nect.projectSnapshot().compositions[0].layers[0].nodes.find((n) => n.id === id),
    id,
  );
const registry = (p) => p.locator('.inspector [data-tangent-node="' + id + '"]');
const waitIds = (p, ids) =>
  p.waitForFunction(
    ({ id, ids }) => {
      const n = window.nect
        .projectSnapshot()
        .compositions[0].layers[0].nodes.find((n) => n.id === id);
      return Array.isArray(ids)
        ? JSON.stringify(n.tangentCircleIds) === JSON.stringify(ids)
        : n.tangentCircleIds.length === ids;
    },
    { id, ids },
  );
const circleKey = (id, field) => 'circle_' + id + '_' + field;
const row = (panel, id) => panel.locator('[data-tangent-row="' + id + '"]');
async function drag(p, kind, id, delta, cancel = false) {
  const locator = p.locator('[data-tangent-handle="' + kind + '"][data-tangent-id="' + id + '"]');
  const points = await locator.evaluate((g, d) => {
    const x = Number(g.getAttribute('cx')),
      y = Number(g.getAttribute('cy')),
      m = g.getScreenCTM();
    const start = new DOMPoint(x, y).matrixTransform(m),
      end = new DOMPoint(x + d[0], y + d[1]).matrixTransform(m);
    return [start.x, start.y, end.x, end.y];
  }, delta);
  await p.keyboard.down('Alt');
  await p.mouse.move(points[0], points[1]);
  await p.mouse.down();
  await p.mouse.move(points[2], points[3], { steps: 5 });
  if (cancel) await p.keyboard.press('Escape');
  await p.mouse.up();
  await p.keyboard.up('Alt');
}
try {
  const p = await open('examples/tangent-path-nine-circles.json');
  const panel = registry(p);
  const before = await node(p);
  assert.equal(before.tangentCircleIds.length, 9);
  const baseline = await p.evaluate(() => window.nect.export());
  assert.match(baseline, /<path\b/);
  await p.screenshot({ path: join(output, 'nine-circles-browser.png') });
  await panel.locator('[data-tangent-action="add"]').click();
  await waitIds(p, 10);
  const added = (await node(p)).tangentCircleIds.at(-1);
  await row(panel, added).locator('[data-tangent-select]').click();
  await row(panel, added).locator('[data-tangent-action="duplicate"]').click();
  await waitIds(p, 11);
  const copied = (await node(p)).tangentCircleIds.at(-1);
  await row(panel, copied).locator('[data-tangent-select]').click();
  const grip = row(panel, copied).locator('[data-tangent-grip]');
  const target = row(panel, added).locator('summary');
  await grip.scrollIntoViewIfNeeded();
  await target.scrollIntoViewIfNeeded();
  const from = await grip.boundingBox();
  const to = await target.boundingBox();
  assert.ok(from && to);
  await p.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await p.mouse.down();
  await p.mouse.move(from.x + from.width / 2 + 7, from.y + from.height / 2, { steps: 4 });
  await p.mouse.move(to.x + 18, to.y + 4, { steps: 8 });
  await p.mouse.move(to.x + 20, to.y + 4);
  await p.mouse.up();
  await waitIds(p, [...before.tangentCircleIds, copied, added]);
  for (const circle of [copied, added]) {
    await row(panel, circle).locator('[data-tangent-select]').click();
    await row(panel, circle).locator('[data-tangent-action="delete"]').click();
    await waitIds(p, circle === copied ? 10 : 9);
  }
  await row(panel, initial).locator('[data-tangent-select]').click();
  const center = circleKey(initial, 'center');
  const radius = circleKey(initial, 'radius');
  await drag(p, 'center', initial, [9, 5], true);
  assert.deepEqual((await node(p)).params[center].value, before.params[center].value);
  await drag(p, 'center', initial, [8, 4]);
  const moved = (await node(p)).params[center].value;
  assert.ok(Math.abs(moved[0] - 95) < 2 && Math.abs(moved[1] - 132) < 2, JSON.stringify(moved));
  await drag(p, 'radius', initial, [6, 0]);
  assert.ok((await node(p)).params[radius].value > 33);
  const committed = await node(p);
  const downloaded = p.waitForEvent('download');
  await activateCommand(p, 'save-as');
  const file = join(output, 'nine-circles-reedited.json');
  await (await downloaded).saveAs(file);
  assert.equal(JSON.parse(await readFile(file, 'utf8')).compositions[0].layers[0].nodes[0].id, id);
  await p.close();
  const reopened = await open(file);
  assert.deepEqual((await node(reopened)).params, committed.params);
  const result = await reopened.evaluate(() => window.nect.export());
  assert.match(result, /<path\b/);
  assert.doesNotMatch(result, /tangent-circle-outline|tangent-center-hit|tangent-contact/);
  const beforePen = await node(reopened);
  const handle = reopened.locator(
    '[data-tangent-handle="center"][data-tangent-id="' + initial + '"]',
  );
  const penStart = await handle.evaluate((element) => {
    const point = new DOMPoint(
      Number(element.getAttribute('cx')),
      Number(element.getAttribute('cy')),
    ).matrixTransform(element.getScreenCTM());
    return [point.x, point.y];
  });
  await reopened.locator('[data-tool="pen"]').click();
  await reopened.mouse.move(...penStart);
  await reopened.mouse.down();
  await reopened.mouse.move(penStart[0] + 10, penStart[1] + 8, { steps: 4 });
  await reopened.mouse.up();
  await reopened.locator('[data-pen-cancel]').waitFor({ state: 'visible', timeout: 5000 });
  assert.deepEqual((await node(reopened)).params, beforePen.params);
  await reopened.locator('[data-pen-cancel]').click();
  assert.deepEqual(errors, []);
  const receipt = {
    status: 'PASS',
    circleCount: 9,
    browserErrors: errors,
    center: moved,
    radius: committed.params[radius].value,
    saved: file,
  };
  await writeFile(join(output, 'result.json'), JSON.stringify(receipt, null, 2) + '\n');
  console.log(JSON.stringify(receipt));
} finally {
  await browser.close();
}
