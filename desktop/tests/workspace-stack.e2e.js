import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { blankDocument, blankLayer, connect, node, serialize } from '../src/core.js';
import { revealBoundary } from './helpers/boundary-controls.js';

const output = resolve('test-results/workspace-stack');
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
const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
await page.addInitScript(() => {
  if (!sessionStorage.getItem('stack-test-seeded')) {
    localStorage.setItem(
      'nect.workspace-drawers.v1',
      JSON.stringify({
        left: null,
        right: 'layers',
        lastSide: 'right',
        splits: { editing: 61 },
      }),
    );
    sessionStorage.setItem('stack-test-seeded', 'yes');
  }
});
const doc = blankDocument(),
  layer = doc.layers[0],
  text = node('Text'),
  fill = node('Fill');
text.text = 'A';
layer.nodes.unshift(text, fill);
connect(layer, text.id, fill.id, 'path');
connect(layer, fill.id, layer.output, 'path');
for (let i = 0; i < 30; i++) doc.layers.push(blankLayer(`Extra ${i + 1}`));
const layers = page.locator('[data-drawer-side="right"] .layers');
const inspector = page.locator('[data-drawer-side="right"] .inspector');
const align = page.locator('.alignment-panel');
const layersRail = page.locator('[data-workspace-panel="layers"]');
const inspectorRail = page.locator('[data-workspace-panel="inspector"]');
const alignRail = page.locator('[data-workspace-panel="align"]');
const rightDrawer = page.locator('[data-drawer-side="right"]');
const toolbarAlign = page.locator('.canvas-toolbar [data-action="align-panel"]');
const snapshot = () => page.evaluate(() => window.nect.projectSnapshot());
const command = () => page.evaluate(() => window.nect.commandState);
const preference = () =>
  page.evaluate(() => JSON.parse(localStorage.getItem('nect.workspace-drawers.v1')));
const panelState = () =>
  page.evaluate(() => {
    const host = document.querySelector('[data-drawer-side="right"]');
    const panel = (selector) => {
      const element = document.querySelector(selector);
      const style = getComputedStyle(element);
      return {
        hidden: element.hidden,
        visible: !element.hidden && style.display !== 'none' && element.getClientRects().length > 0,
      };
    };
    return {
      drawer: { hidden: host.hidden, inert: host.inert },
      layers: panel('.layers'),
      inspector: panel('.inspector'),
      align: panel('.alignment-panel'),
      split: document.querySelector('[data-workspace-split], .workspace-split-handle') !== null,
      splitSize: host.style.getPropertyValue('--workspace-split-size'),
      visibleGroup: host.dataset.visibleGroup ?? null,
      buttons: [...document.querySelectorAll('.workspace-panel-bar-right button')].map(
        (button) => ({
          id: button.dataset.workspacePanel,
          label: button.getAttribute('aria-label'),
          expanded: button.getAttribute('aria-expanded'),
          pressed: button.getAttribute('aria-pressed'),
        }),
      ),
    };
  });
// The Artboard boundary bar floats over the drawer's bottom-right corner. An
// open panel's scrollport must stop above that bar so its lowest controls stay
// hit-testable instead of being intercepted by the boundary chrome.
const assertBoundaryClearance = async (selector, label) => {
  const panel = page.locator(`[data-drawer-side="right"] ${selector}`);
  await panel.waitFor({ state: 'visible' });
  const report = await panel.evaluate((element) => {
    const bar = document.querySelector('.graph-panel > .canvas-toolbar').getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.right - 24, rect.bottom - 6);
    return {
      bottom: rect.bottom,
      barTop: bar.top,
      bottomRightHit: !!hit && (element === hit || element.contains(hit)),
    };
  });
  assert.ok(
    report.bottom <= report.barTop + 1,
    `${label}: ${selector} scrollport clears the artboard boundary bar: ${JSON.stringify(report)}`,
  );
  assert.equal(
    report.bottomRightHit,
    true,
    `${label}: ${selector} bottom-right content stays hit-testable: ${JSON.stringify(report)}`,
  );
};
try {
  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:5173');
  await page.waitForFunction(() => window.nect);
  await page.evaluate((data) => window.nect.load(data), serialize(doc));
  // Legacy split data is ignored while the active panel still restores alone.
  const initial = await panelState();
  assert.deepEqual(
    initial.buttons.map((button) => [button.id, button.label]),
    [
      ['layers', 'Toggle Layers panel'],
      ['align', 'Toggle Alignment panel'],
      ['inspector', 'Toggle Inspector panel'],
    ],
  );
  assert.deepEqual(
    initial.buttons.map((button) => button.pressed),
    ['true', 'false', 'false'],
  );
  assert.deepEqual(
    initial.buttons.map((button) => button.expanded),
    ['true', 'false', 'false'],
  );
  assert.deepEqual(initial.drawer, { hidden: false, inert: false });
  assert.deepEqual(initial.layers, { hidden: false, visible: true });
  assert.deepEqual(initial.inspector, { hidden: true, visible: false });
  assert.deepEqual(initial.align, { hidden: true, visible: false });
  assert.equal(initial.split, false);
  assert.equal(initial.splitSize, '');
  assert.equal(initial.visibleGroup, null);
  assert.equal(await page.locator('[data-workspace-split], .workspace-split-handle').count(), 0);
  assert.equal(
    await rightDrawer.evaluate((host) =>
      getComputedStyle(host).getPropertyValue('--workspace-split-size').trim(),
    ),
    '',
  );
  const before = await snapshot();
  const beforeCommand = await command();
  const settings = layers.locator('.artboard-settings');
  assert.equal(await settings.isVisible(), true);
  assert.match(await settings.innerText(), /Artboard units/);
  assert.match(await settings.innerText(), /Artboard W \(px\)/);
  assert.match(await settings.innerText(), /Artboard H \(px\)/);
  assert.equal(await settings.locator('[data-artboard-unit]').count(), 1);
  assert.equal(await settings.locator('[data-dimension="width"]').count(), 1);
  assert.equal(await settings.locator('[data-dimension="height"]').count(), 1);
  const oldWidth = await page.evaluate(() => window.nect.document.width);
  await settings.locator('[data-dimension="width"]').fill(String(oldWidth + 7));
  await settings.locator('[data-dimension="width"]').press('Tab');
  await page.waitForFunction((value) => window.nect.document.width === value, oldWidth + 7);
  await page.locator('[data-action="undo"]').click();
  assert.deepEqual(await snapshot(), before);
  assert.equal(await settings.isVisible(), true);
  const handles = await page.evaluate(() => {
    window.stackLayers = document.querySelector('.layers');
    window.stackInspector = document.querySelector('.inspector');
    window.stackAlign = document.querySelector('.alignment-panel');
    return true;
  });
  assert.equal(handles, true);
  // Pressing the active rail closes; pressing it again reopens only that panel.
  await layersRail.click();
  const closed = await panelState();
  assert.deepEqual(closed.drawer, { hidden: true, inert: true });
  assert.deepEqual(
    closed.buttons.map((button) => button.expanded),
    ['false', 'false', 'false'],
  );
  assert.equal(await layersRail.evaluate((button) => button === document.activeElement), true);
  await layersRail.click();
  assert.equal((await panelState()).layers.visible, true);
  await assertBoundaryClearance('.layers', 'layers open');
  // Switching among the three right rail buttons always shows exactly one panel.
  await inspectorRail.click();
  let state = await panelState();
  assert.equal(state.layers.visible, false);
  assert.equal(state.inspector.visible, true);
  assert.equal(state.align.visible, false);
  assert.deepEqual(
    state.buttons.map((button) => button.pressed),
    ['false', 'false', 'true'],
  );
  assert.equal(await inspector.evaluate((element) => element === document.activeElement), true);
  await assertBoundaryClearance('.inspector', 'inspector open');
  await alignRail.click();
  state = await panelState();
  assert.equal(state.layers.visible, false);
  assert.equal(state.inspector.visible, false);
  assert.equal(state.align.visible, true);
  assert.deepEqual(
    state.buttons.map((button) => button.pressed),
    ['false', 'true', 'false'],
  );
  assert.equal(await toolbarAlign.getAttribute('aria-pressed'), 'true');
  await assertBoundaryClearance('.alignment-panel', 'alignment open');
  await alignRail.click();
  assert.deepEqual((await panelState()).drawer, { hidden: true, inert: true });
  assert.equal(await toolbarAlign.getAttribute('aria-pressed'), 'false');
  await inspectorRail.click();
  assert.equal((await panelState()).inspector.visible, true);
  await inspectorRail.click();
  assert.deepEqual((await panelState()).drawer, { hidden: true, inert: true });
  await layersRail.click();
  // The canvas toolbar Align control still opens and closes the Alignment panel.
  await revealBoundary(page, 'canvas');
  await toolbarAlign.click();
  state = await panelState();
  assert.equal(state.align.visible, true);
  assert.equal(state.layers.visible, false);
  assert.equal(state.inspector.visible, false);
  assert.equal(await toolbarAlign.getAttribute('aria-pressed'), 'true');
  assert.equal(await alignRail.getAttribute('aria-pressed'), 'true');
  await toolbarAlign.click();
  assert.deepEqual((await panelState()).drawer, { hidden: true, inert: true });
  assert.equal(await toolbarAlign.getAttribute('aria-pressed'), 'false');
  await toolbarAlign.click();
  assert.equal((await panelState()).align.visible, true);
  await align.locator('[data-action="align-panel"]').click();
  assert.deepEqual((await panelState()).drawer, { hidden: true, inert: true });
  assert.equal(await toolbarAlign.getAttribute('aria-pressed'), 'false');
  // The same live panel elements are retained across switches and renders.
  assert.deepEqual(
    await page.evaluate(() => [
      window.stackLayers === document.querySelector('.layers'),
      window.stackInspector === document.querySelector('.inspector'),
      window.stackAlign === document.querySelector('.alignment-panel'),
    ]),
    [true, true, true],
  );
  await layersRail.click();
  await layers.evaluate((element) => {
    element.scrollTop = 60;
  });
  const layersScroll = await layers.evaluate((element) => element.scrollTop);
  assert.ok(layersScroll > 0, 'the single Layers panel scrolls independently');
  await inspectorRail.click();
  await inspector.evaluate((element) => {
    element.scrollTop = 40;
  });
  const inspectorScroll = await inspector.evaluate((element) => element.scrollTop);
  assert.ok(inspectorScroll > 0, 'the single Inspector panel scrolls independently');
  await assertBoundaryClearance('.inspector', 'inspector scrolled');
  await layersRail.click();
  assert.equal(await layers.evaluate((element) => element.scrollTop), layersScroll);
  await inspectorRail.click();
  assert.equal(await inspector.evaluate((element) => element.scrollTop), inspectorScroll);
  // Escape closes the active right panel and returns focus to its rail.
  await inspector.focus();
  await page.keyboard.press('Escape');
  assert.deepEqual((await panelState()).drawer, { hidden: true, inert: true });
  assert.equal(await inspectorRail.getAttribute('aria-expanded'), 'false');
  assert.equal(await inspectorRail.evaluate((button) => button === document.activeElement), true);
  assert.deepEqual(await snapshot(), before);
  assert.equal((await command()).expectedRevision, beforeCommand.expectedRevision);
  // Selection remains in one panel; composition in Inspector guards rail switching.
  await page
    .locator(`.graph .node[data-id="${text.id}"] .node-head strong`)
    .evaluate((element) => element.click());
  await inspectorRail.click();
  const textInput = page.locator(`.inspector textarea[data-text="${text.id}"]`);
  await textInput.waitFor({ state: 'visible' });
  await textInput.focus();
  await textInput.evaluate((element) => {
    element.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  });
  await textInput.press('ControlOrMeta+A');
  await page.keyboard.insertText('編集中');
  const beforeIme = await command();
  await layersRail.evaluate((element) => element.click());
  await alignRail.evaluate((element) => element.click());
  assert.equal(await textInput.evaluate((element) => element === document.activeElement), true);
  assert.equal(await textInput.inputValue(), '編集中');
  assert.equal(await inspectorRail.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await command(), beforeIme);
  assert.deepEqual(await snapshot(), before);
  await textInput.evaluate((element) =>
    element.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '中' })),
  );
  await layersRail.click();
  state = await panelState();
  assert.equal(state.layers.visible, true);
  assert.equal(state.inspector.visible, false);
  await inspectorRail.click();
  assert.equal(await textInput.inputValue(), '編集中');
  await page.waitForFunction(
    (id) => window.nect.document.layers[0].nodes.find((entry) => entry.id === id).text === '編集中',
    text.id,
  );
  // Active preference is saved without split ratios and restored alone on reload.
  assert.deepEqual(await preference(), {
    left: null,
    right: 'inspector',
    lastSide: 'right',
  });
  await page.reload();
  await page.waitForFunction(() => window.nect);
  state = await panelState();
  assert.equal(state.inspector.visible, true);
  assert.equal(state.layers.visible, false);
  assert.equal(state.align.visible, false);
  assert.equal(state.split, false);
  assert.deepEqual(
    state.buttons.map((button) => button.pressed),
    ['false', 'false', 'true'],
  );
  await layersRail.click();
  assert.deepEqual(await preference(), {
    left: null,
    right: 'layers',
    lastSide: 'right',
  });
  // Corrupt or obsolete preferences never block editing or restore a split.
  await page.evaluate(() =>
    localStorage.setItem(
      'nect.workspace-drawers.v1',
      JSON.stringify({
        left: null,
        right: 'align',
        lastSide: 'right',
        splits: { editing: 73 },
        splitMode: 'stack',
      }),
    ),
  );
  await page.reload();
  await page.waitForFunction(() => window.nect);
  state = await panelState();
  assert.equal(state.align.visible, true);
  assert.equal(state.layers.visible, false);
  assert.equal(state.inspector.visible, false);
  assert.equal(state.split, false);
  assert.equal(state.splitSize, '');
  await page.evaluate(() => localStorage.setItem('nect.workspace-drawers.v1', '{broken'));
  await page.reload();
  await page.waitForFunction(() => window.nect);
  state = await panelState();
  assert.deepEqual(state.drawer, { hidden: true, inert: true });
  assert.equal(state.split, false);
  await layersRail.click();
  assert.equal((await panelState()).layers.visible, true);
  assert.deepEqual(errors, []);
  console.log(
    'Workspace single panels: 3-button toggles, no split, Align/Artboard, legacy storage and IME passed',
  );
} finally {
  await browser.close();
}
