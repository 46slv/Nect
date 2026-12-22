// Computed-style parity for the workspace drawer/rail cascade cleanup.
// Capture mode:  STYLE_PARITY_CAPTURE=<file> node tests/style-cascade-parity.e2e.js
// Compare mode:  STYLE_PARITY_BASELINE=<file> node tests/style-cascade-parity.e2e.js
// Default mode (CI): asserts the live 78px rail / drawer contract and dead-selector absence.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { document as demoDocument, serialize } from '../src/core.js';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:5173';
const CAPTURE = process.env.STYLE_PARITY_CAPTURE || '';
const BASELINE = process.env.STYLE_PARITY_BASELINE || '';
const SHOTS = process.env.STYLE_PARITY_SCREENSHOTS || '';
const SHOT_PREFIX = process.env.STYLE_PARITY_PREFIX || 'before';

const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1280, height: 800 },
  { width: 1000, height: 700 },
  { width: 640, height: 700 },
];

const SELECTORS = [
  ':root',
  '#app',
  '#app > header',
  'header',
  '.header-group',
  '.header-end',
  '.command-menu',
  '.command-menu-items',
  '.workspace',
  '.workspace > .middle',
  '.canvas-wrap',
  '.canvas-stage',
  '.graph-panel',
  '.graph-scroll',
  '.splitter',
  '.tools',
  '.tools button',
  '.canvas-toolbar',
  '.graph-toolbar',
  '.boundary-shoulder',
  '.viewer-tabs',
  '.canvas-wrap > .hint',
  '.canvas-wrap > .guides-panel',
  '.workspace-drawer',
  '.workspace-drawer[data-drawer-side="left"]',
  '.workspace-drawer[data-drawer-side="right"]',
  '.workspace-drawer-left',
  '.workspace-drawer > .layers',
  '.workspace-drawer > .layers > .panel-head',
  '.layers',
  '.inspector',
  '.alignment-panel',
  '.effects-panel',
  '.shared-colors-panel',
  '.asset-library',
  '.workspace-panel-bar',
  '.workspace-panel-bar-left',
  '.workspace-panel-bar-right',
  '.workspace-panel-bar button',
  '.workspace-panel-bar-left button',
  '.workspace-panel-bar-right button',
  '.workspace-panel-bar > svg',
  '.workspace-panel-bar-left > svg',
  '.workspace-panel-bar-right > svg',
  '.workspace-panel-bar > svg > path',
  '.workspace-tools-shelf',
  '.project-manager',
  '.pm-sidebar',
  '.pm-main',
  '.pm-toolbar',
  '.pm-content',
  '.pm-project-card',
  '.new-project-dialog',
  '.new-project-dialog .new-project-body',
  '.new-project-presets',
  '.new-project-settings',
];

const PSEUDO_SELECTORS = [
  '.workspace-drawer',
  '.workspace-drawer[data-drawer-side="left"]',
  '.workspace-drawer[data-drawer-side="right"]',
  '.workspace-drawer-left',
  '.workspace-panel-bar',
  '.workspace-panel-bar button',
  '.graph-toolbar',
  '.canvas-toolbar',
  '.splitter',
  '.tools button',
  '.command-menu summary',
  '.header-group',
  '.layer',
  '.panel-head',
];

const STYLE_PROPERTIES = [
  'display',
  'position',
  'top',
  'right',
  'bottom',
  'left',
  'width',
  'height',
  'min-width',
  'min-height',
  'max-width',
  'max-height',
  'box-sizing',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'border-top-style',
  'border-right-style',
  'border-bottom-style',
  'border-left-style',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-bottom-right-radius',
  'border-bottom-left-radius',
  'outline-style',
  'outline-width',
  'outline-color',
  'outline-offset',
  'background-color',
  'background-image',
  'background-size',
  'background-position',
  'background-attachment',
  'box-shadow',
  'color',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'line-height',
  'letter-spacing',
  'text-align',
  'text-overflow',
  'white-space',
  'grid-template-columns',
  'grid-template-rows',
  'gap',
  'row-gap',
  'column-gap',
  'flex-grow',
  'flex-shrink',
  'flex-basis',
  'flex-direction',
  'flex-wrap',
  'align-items',
  'align-self',
  'justify-content',
  'justify-self',
  'order',
  'transform',
  'transform-origin',
  'transition-property',
  'transition-duration',
  'transition-timing-function',
  'transition-delay',
  'animation-name',
  'z-index',
  'opacity',
  'overflow-x',
  'overflow-y',
  'visibility',
  'pointer-events',
  'cursor',
  'content',
  'filter',
  'stroke',
  'fill',
  'stroke-width',
  'isolation',
  'scroll-padding-top',
  'overscroll-behavior-x',
  'overscroll-behavior-y',
  'clip-path',
  'aspect-ratio',
];

const CUSTOM_PROPERTY_SELECTORS = new Set([
  ':root',
  '.canvas-wrap',
  '.workspace > .middle',
  '.workspace-drawer',
  '.workspace-panel-bar',
  '.graph-panel',
]);

const CUSTOM_PROPERTIES = [
  '--ui-font-family',
  '--ui-font-weight-base',
  '--ui-font-weight-medium',
  '--ui-font-weight-strong',
  '--line',
  '--muted',
  '--selection',
  '--surface-workspace',
  '--surface-pane-solid',
  '--surface-pane',
  '--surface-popover',
  '--surface-control',
  '--drawer-width',
  '--drawer-top',
  '--drawer-height',
  '--stage-left',
  '--stage-width',
  '--stage-right',
  '--boundary-toolbar-height',
  '--workspace-splitter-height',
  '--workspace-wheel-size',
  '--boundary-chrome-surface',
  '--boundary-chrome-line',
];

const DEAD_SELECTORS = [
  '.command-menu-scale',
  '.color-fallback',
  '.graph-hint',
  '.artwork-align-controls',
  '.artwork-distribute-controls',
  '.artwork-distribute-status',
  '.artwork-gap-status',
];

const collectSnapshot = ({
  selectors,
  pseudoSelectors,
  properties,
  customSelectors,
  customProperties,
  deadSelectors,
}) => {
  const round = (value) => Math.round(value * 100) / 100;
  const readElement = (el, pseudo) => {
    const style = getComputedStyle(el, pseudo || null);
    const propertiesOut = {};
    for (const property of properties) propertiesOut[property] = style.getPropertyValue(property);
    const rect = el.getBoundingClientRect();
    const entry = {
      tag: el.tagName.toLowerCase(),
      id: el.id || '',
      className: typeof el.className === 'string' ? el.className : el.className.baseVal || '',
      rect: {
        x: round(rect.x),
        y: round(rect.y),
        width: round(rect.width),
        height: round(rect.height),
      },
      style: propertiesOut,
    };
    if (pseudo) entry.pseudo = pseudo;
    return entry;
  };
  const out = {};
  for (const selector of selectors) {
    const elements = [...document.querySelectorAll(selector)];
    out[selector] = elements.map((el) => {
      const entry = readElement(el, null);
      if (customSelectors.includes(selector)) {
        const style = getComputedStyle(el);
        entry.custom = {};
        for (const name of customProperties)
          entry.custom[name] = style.getPropertyValue(name).trim();
      }
      return entry;
    });
  }
  for (const selector of pseudoSelectors) {
    for (const pseudo of ['::before', '::after']) {
      const key = `${selector}${pseudo}`;
      out[key] = [...document.querySelectorAll(selector)].map((el) => readElement(el, pseudo));
    }
  }
  out.__dead = Object.fromEntries(
    [
      ...deadSelectors,
      '.vector-marker',
      '.measure-outline-selected',
      '.workspace-panel-bar-right',
    ].map((selector) => [selector, document.querySelectorAll(selector).length]),
  );
  return out;
};

const settle = async (page) => {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((done) => setTimeout(done, 40));
    const running = document
      .getAnimations()
      .filter((animation) => animation.playState === 'running');
    await Promise.race([
      Promise.all(running.map((animation) => animation.finished.catch(() => {}))),
      new Promise((done) => setTimeout(done, 2000)),
    ]);
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
};

const panelOpen = async (page, id) =>
  page.evaluate((panelId) => {
    const button = document.querySelector(`[data-workspace-panel="${panelId}"]`);
    return button ? button.getAttribute('aria-expanded') === 'true' : false;
  }, id);

const closeAllPanels = async (page) => {
  for (const id of ['assets', 'colors', 'effects', 'layers', 'align', 'inspector']) {
    if (await panelOpen(page, id)) {
      await page.locator(`[data-workspace-panel="${id}"]`).click();
      await settle(page);
    }
  }
  await page.mouse.move(2, 2);
  await page.evaluate(() => document.activeElement?.blur?.());
};

const openPanel = async (page, id) => {
  await closeAllPanels(page);
  await page.locator(`[data-workspace-panel="${id}"]`).click();
  await page.waitForFunction(
    (panelId) =>
      document
        .querySelector(`[data-workspace-panel="${panelId}"]`)
        ?.getAttribute('aria-expanded') === 'true',
    id,
  );
  await settle(page);
};

const hoverPanel = async (page, id) => {
  await closeAllPanels(page);
  await page.locator(`[data-workspace-panel="${id}"]`).hover();
  await settle(page);
};

const nearRail = async (page, side) => {
  await closeAllPanels(page);
  const box = await page.locator(`.workspace-panel-bar-${side}`).boundingBox();
  assert.ok(box, `rail ${side} is measurable`);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await settle(page);
};

const focusPanelButton = async (page, id) => {
  await closeAllPanels(page);
  await page.locator('.canvas-stage').focus();
  let reached = false;
  for (let index = 0; index < 80; index++) {
    await page.keyboard.press('Tab');
    const active = await page.evaluate(() => document.activeElement?.dataset?.workspacePanel || '');
    if (active === id) {
      reached = true;
      break;
    }
  }
  assert.equal(reached, true, `keyboard focus reaches ${id}`);
  await settle(page);
};

const openHeaderMenu = async (page) => {
  await closeAllPanels(page);
  const summary = page.locator('.command-menu > summary').first();
  await summary.click();
  await page.waitForSelector('.command-menu[open]');
  await settle(page);
};

const closeHeaderMenu = async (page) => {
  await page.keyboard.press('Escape');
  await page.mouse.click(4, 4);
  await settle(page);
};

const EDITOR_STATES = [
  { name: 'initial', action: async () => {} },
  { name: 'left-assets', action: (page) => openPanel(page, 'assets') },
  { name: 'left-colors', action: (page) => openPanel(page, 'colors') },
  { name: 'left-effects', action: (page) => openPanel(page, 'effects') },
  { name: 'left-closed', action: (page) => closeAllPanels(page) },
  { name: 'right-layers', action: (page) => openPanel(page, 'layers') },
  { name: 'right-align', action: (page) => openPanel(page, 'align') },
  { name: 'right-inspector', action: (page) => openPanel(page, 'inspector') },
  { name: 'right-closed', action: (page) => closeAllPanels(page) },
  { name: 'rail-left-hover', action: (page) => hoverPanel(page, 'assets') },
  { name: 'rail-left-near', action: (page) => nearRail(page, 'left') },
  { name: 'rail-right-hover', action: (page) => hoverPanel(page, 'layers') },
  { name: 'rail-right-near', action: (page) => nearRail(page, 'right') },
  { name: 'rail-left-focus', action: (page) => focusPanelButton(page, 'assets') },
  { name: 'rail-right-focus', action: (page) => focusPanelButton(page, 'layers') },
  { name: 'header-menu', action: (page) => openHeaderMenu(page), after: closeHeaderMenu },
];

const installDesktopMock = async (page) => {
  await page.addInitScript(() => {
    const location = {
      id: 'loc-local',
      name: 'Projects',
      path: 'C:\\NectProjects',
      kind: 'local',
      addedAtMs: 1700000000000,
    };
    const project = (name, width, height, modifiedAtMs) => ({
      name,
      fileName: `${name}.nect`,
      path: `C:\\NectProjects\\${name}.nect`,
      relativePath: `${name}.nect`,
      ext: 'nect',
      size: 2048,
      modifiedAtMs,
      thumbnailDataUrl: null,
      width,
      height,
    });
    const state = {
      defaultLocationId: location.id,
      locations: [location],
      recentFiles: [],
      fileAssociation: {
        registered: false,
        registeredCommand: null,
        currentExe: 'C:\\Apps\\Nect.exe',
        matchesCurrentExe: false,
      },
      startupOpenPath: null,
      suggestedDefaultPath: 'C:\\Users\\shiro\\Documents\\Nect Projects',
    };
    const files = [
      project('Poster Study', 1440, 900, 1700000010000),
      project('Campaign Grid', 800, 600, 1700000020000),
    ];
    const callbacks = new Map();
    let nextCallback = 0;
    let closeChannel = null;
    window.isTauri = true;
    window.__TAURI_INTERNALS__ = {
      transformCallback: (handler) => {
        const id = ++nextCallback;
        callbacks.set(id, handler);
        return id;
      },
      unregisterCallback: (id) => callbacks.delete(id),
      invoke: async (command, args = {}) => {
        switch (command) {
          case 'query_build_identity':
            return { version: '0.1.0', commit: 'fixture', profile: 'test' };
          case 'enable_close_guard':
            closeChannel = args.channel;
            return null;
          case 'finish_close':
            return null;
          case 'choose_unsaved':
            return 'discard';
          case 'list_system_fonts':
          case 'list_os_outline_fonts':
          case 'list_desktop_font_faces':
          case 'list_private_font_files':
          case 'list_recovery':
            return [];
          case 'begin_recovery':
            return 'fixture-recovery';
          case 'write_recovery':
            return Date.now();
          case 'acknowledge_recovery':
            return null;
          case 'plugin:event|listen':
            return nextCallback + 1;
          case 'plugin:event|unlisten':
            return null;
          case 'get_project_library_state':
            return structuredClone(state);
          case 'ensure_default_project_location':
            return structuredClone(location);
          case 'consume_startup_open_file':
            return null;
          case 'pick_and_add_project_location':
            return null;
          case 'get_nect_file_association_status':
            return structuredClone(state.fileAssociation);
          case 'list_library_entries':
            return { folders: [], files: structuredClone(files) };
          case 'check_for_update':
            return null;
          case 'open_project':
            return null;
          default:
            return null;
        }
      },
    };
    window.__closeMock = async () => {
      if (closeChannel) await closeChannel.onmessage();
    };
  });
};

const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (process.platform === 'win32'
      ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
      : '/usr/bin/chromium'),
  headless: true,
  chromiumSandbox: true,
});
const errors = [];
const record = {};
const takeShot = async (page, name) => {
  if (!SHOTS) return;
  await mkdir(SHOTS, { recursive: true });
  await page.screenshot({
    path: resolve(SHOTS, `${SHOT_PREFIX}-${name}.png`),
    animations: 'disabled',
  });
};

try {
  for (const viewport of VIEWPORTS) {
    const label = `${viewport.width}x${viewport.height}`;
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    page.on('pageerror', (error) => errors.push(`${label}: ${error.message}`));
    await page.goto(BASE_URL);
    await page.waitForFunction(() => typeof window.nect?.load === 'function');
    await page.evaluate((json) => window.nect.load(json), serialize(demoDocument()));
    await settle(page);
    const editorStates = {};
    for (const state of EDITOR_STATES) {
      await state.action(page);
      await settle(page);
      const snapshotArgs = {
        selectors: SELECTORS,
        pseudoSelectors: PSEUDO_SELECTORS,
        properties: STYLE_PROPERTIES,
        customSelectors: [...CUSTOM_PROPERTY_SELECTORS],
        customProperties: CUSTOM_PROPERTIES,
        deadSelectors: DEAD_SELECTORS,
      };
      editorStates[state.name] = await page.evaluate(collectSnapshot, snapshotArgs);
      if (viewport.width === 1440 && viewport.height === 900) {
        if (state.name === 'initial') await takeShot(page, 'editor');
        if (state.name === 'right-inspector') await takeShot(page, 'inspector-open');
      }
      if (state.after) await state.after(page);
    }
    await context.close();

    const pmContext = await browser.newContext({ viewport });
    const pmPage = await pmContext.newPage();
    pmPage.setDefaultTimeout(30000);
    pmPage.on('pageerror', (error) => errors.push(`${label} pm: ${error.message}`));
    await installDesktopMock(pmPage);
    await pmPage.goto(BASE_URL);
    await pmPage.waitForFunction(() => typeof window.nect?.load === 'function');
    await pmPage.locator('[data-project-manager]').waitFor({ state: 'visible' });
    await settle(pmPage);
    const pmStates = {};
    const pmSnapshotArgs = {
      selectors: SELECTORS,
      pseudoSelectors: PSEUDO_SELECTORS,
      properties: STYLE_PROPERTIES,
      customSelectors: [...CUSTOM_PROPERTY_SELECTORS],
      customProperties: CUSTOM_PROPERTIES,
      deadSelectors: DEAD_SELECTORS,
    };
    pmStates.pm = await pmPage.evaluate(collectSnapshot, pmSnapshotArgs);
    if (viewport.width === 1440 && viewport.height === 900) await takeShot(pmPage, 'pm');
    await pmPage.locator('[data-pm-new]').click();
    await pmPage.locator('.new-project-dialog[open]').waitFor({ state: 'visible' });
    await settle(pmPage);
    pmStates['new-project'] = await pmPage.evaluate(collectSnapshot, pmSnapshotArgs);
    await pmContext.close();

    record[label] = { editor: editorStates, projectManager: pmStates };
  }

  if (CAPTURE) {
    await mkdir(dirname(resolve(CAPTURE)), { recursive: true });
    await writeFile(resolve(CAPTURE), JSON.stringify(record, null, 1));
    console.log(`Captured style parity snapshot to ${CAPTURE}`);
  } else if (BASELINE) {
    const baseline = JSON.parse(await readFile(resolve(BASELINE), 'utf8'));
    const diffs = [];
    const walk = (before, after, path) => {
      if (before === after) return;
      if (
        before &&
        after &&
        typeof before === 'object' &&
        typeof after === 'object' &&
        Array.isArray(before) === Array.isArray(after)
      ) {
        const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
        for (const key of keys) walk(before[key], after[key], `${path}.${key}`);
        return;
      }
      diffs.push({ path, before, after });
    };
    walk(baseline, record, 'root');
    if (diffs.length) {
      for (const diff of diffs.slice(0, 200))
        console.error(
          `${diff.path}: ${JSON.stringify(diff.before)} -> ${JSON.stringify(diff.after)}`,
        );
      console.error(`Computed-style parity failed: ${diffs.length} differences`);
      process.exitCode = 1;
    } else {
      console.log('Computed-style parity OK: 0 differences across all viewports and states');
    }
  } else {
    // Stable CI invariants: the 78px rail, drawer slot and dead-selector absence.
    const expectedTokens = {
      '--ui-font-weight-base': '400',
      '--surface-workspace': '#dce4e9',
      '--surface-pane-solid': '#f3f6f7',
      '--surface-pane': '#f3f6f7',
      '--line': '#cbd5db',
      '--muted': '#53636d',
    };
    for (const viewport of VIEWPORTS) {
      const label = `${viewport.width}x${viewport.height}`;
      const { editor, projectManager } = record[label];
      const initial = editor.initial;
      const tokens = initial[':root'][0].custom;
      for (const [name, value] of Object.entries(expectedTokens))
        assert.equal(tokens[name], value, `${label}: ${name} token`);
      for (const selector of DEAD_SELECTORS)
        for (const state of Object.values(editor))
          assert.equal(state.__dead[selector], 0, `${label}: dead selector ${selector} absent`);
      assert.equal(initial.__dead['.workspace-panel-bar-right'], 1, `${label}: right rail exists`);
      assert.equal(initial.__dead['.vector-marker'], 0, `${label}: no stray marker in idle editor`);
      const leftBar = initial['.workspace-panel-bar-left'][0];
      const rightBar = initial['.workspace-panel-bar-right'][0];
      assert.equal(leftBar.style.width, '78px', `${label}: left rail width 78px`);
      assert.equal(rightBar.style.width, '78px', `${label}: right rail width 78px`);
      assert.equal(leftBar.style.gap, '2px', `${label}: rail gap 2px`);
      assert.equal(leftBar.style['pointer-events'], 'none', `${label}: rail ignores pointer`);
      const leftSvg = initial['.workspace-panel-bar-left > svg'][0];
      const rightSvg = initial['.workspace-panel-bar-right > svg'][0];
      assert.equal(leftSvg.style.transform, 'none', `${label}: left rail svg not mirrored`);
      assert.match(
        rightSvg.style.transform,
        /matrix\(-1, 0, 0, 1, 0, 0\)/,
        `${label}: right mirrored`,
      );
      const buttons = initial['.workspace-panel-bar button'];
      assert.equal(buttons.length, 6, `${label}: six rail buttons`);
      for (const button of buttons) {
        assert.equal(button.style.width, '30px', `${label}: 30px rail hit target`);
        assert.equal(button.style['min-height'], '30px', `${label}: 30px rail min height`);
        assert.equal(button.style['font-size'], '14px', `${label}: 14px rail font size`);
        assert.equal(button.style['pointer-events'], 'auto', `${label}: buttons receive pointer`);
        assert.equal(button.style['border-top-width'], '0px', `${label}: borderless rail button`);
      }
      const leftButtons = initial['.workspace-panel-bar-left button'];
      const rightButtons = initial['.workspace-panel-bar-right button'];
      assert.equal(leftButtons[0].style['margin-left'], '6px', `${label}: left button margin`);
      assert.equal(rightButtons[0].style['margin-right'], '6px', `${label}: right button margin`);
      for (const [side, states] of [
        ['left', ['left-assets', 'left-colors', 'left-effects']],
        ['right', ['right-layers', 'right-align', 'right-inspector']],
      ]) {
        for (const stateName of states) {
          const state = editor[stateName];
          const drawer = state[`.workspace-drawer[data-drawer-side="${side}"]`][0];
          const stageWidth = parseFloat(state['.canvas-wrap'][0].custom['--stage-width']);
          const expectedWidth = `${Math.min(320, Math.max(0, stageWidth - 156))}px`;
          assert.equal(
            drawer.style.width,
            expectedWidth,
            `${label} ${stateName}: drawer uses --drawer-width`,
          );
          assert.equal(drawer.style['padding-top'], '0px', `${label} ${stateName}: no top padding`);
          if (side === 'left') {
            assert.equal(drawer.style.left, state['.canvas-wrap'][0].custom['--stage-left']);
            const wrapWidth = state['.canvas-wrap'][0].rect.width;
            assert.equal(
              drawer.style.right,
              `${wrapWidth - parseFloat(drawer.style.left) - parseFloat(drawer.style.width)}px`,
              `${label} ${stateName}: left drawer is not pinned to the right edge`,
            );
            assert.equal(drawer.style['padding-left'], '0px');
            assert.equal(drawer.style['padding-right'], '0px');
            assert.equal(drawer.style['padding-bottom'], '0px');
          } else {
            assert.equal(drawer.style.right, state['.canvas-wrap'][0].custom['--stage-right']);
            assert.equal(drawer.style['padding-left'], '0px');
            assert.equal(drawer.style['padding-right'], '0px');
            assert.equal(drawer.style['padding-bottom'], '32px');
          }
          const face = state[`.workspace-drawer[data-drawer-side="${side}"]::before`];
          assert.ok(face && face.length === 1, `${label} ${stateName}: drawer face captured`);
        }
      }
      for (const state of Object.values(editor))
        for (const selector of SELECTORS)
          for (const entry of state[selector])
            assert.ok(entry.style, `${label}: ${selector} computed style captured`);
      for (const state of Object.values(projectManager)) {
        assert.equal(state['.project-manager'].length, 1, `${label}: project manager present`);
        assert.ok(state['.pm-sidebar'].length >= 1, `${label}: PM sidebar present`);
      }
      assert.ok(projectManager.pm['.pm-project-card'].length >= 2, `${label}: PM project cards`);
      assert.equal(projectManager['new-project']['.new-project-dialog'][0].style.display, 'block');
    }
    console.log('Style cascade parity invariants OK across all viewports and states');
  }
  assert.deepEqual(errors, [], 'no page errors');
} finally {
  await browser.close();
}
