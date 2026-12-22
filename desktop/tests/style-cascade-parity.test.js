import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8');
const sourceDir = new URL('../src/', import.meta.url);
const sourceFiles = (await readdir(sourceDir, { recursive: true }))
  .filter((file) => /\.(?:js|css)$/.test(file))
  .map((file) => new URL(file.replaceAll('\\', '/'), sourceDir));
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const sourceTexts = await Promise.all(
  sourceFiles.map(async (file) => ({ file: String(file), text: await readFile(file, 'utf8') })),
);

const ruleBody = (selector) => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`, 'm').exec(css);
  return match?.[1] ?? '';
};
const ruleBodies = (selector) => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return [...css.matchAll(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`, 'gm'))].map(
    (match) => match[1],
  );
};

const DEAD_SELECTORS = [
  'command-menu-scale',
  'color-fallback',
  'graph-hint',
  'artwork-align-controls',
  'artwork-distribute-controls',
  'artwork-distribute-status',
  'artwork-gap-status',
];

test('style.css defines a single :root with the final R1 material tokens', () => {
  const roots = [...css.matchAll(/(?:^|\n):root\s*\{([^}]*)\}/g)];
  assert.equal(roots.length, 1, 'only one :root token block remains');
  const root = roots[0][1];
  for (const [token, value] of Object.entries({
    '--ui-font-weight-base': '400',
    '--surface-workspace': '#dce4e9',
    '--surface-pane-solid': '#f3f6f7',
    '--surface-pane': '#f3f6f7',
    '--line': '#cbd5db',
    '--muted': '#53636d',
    '--selection': '#526a7c',
    '--surface-popover': '#fff',
    '--surface-control': '#fff',
  }))
    assert.match(root, new RegExp(`${token}:\\s*${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')};`));
  assert.match(root, /--ui-font-family:\s*'IBM Plex Sans JP'/);
});

test('dead selectors stay absent from CSS, JS and HTML while dynamic classes remain', async () => {
  for (const name of DEAD_SELECTORS) {
    assert.equal(
      css.includes(`.${name}`),
      false,
      `style.css must not define dead selector .${name}`,
    );
    assert.equal(
      sourceTexts.some(({ file, text }) => !file.endsWith('/style.css') && text.includes(name)),
      false,
      `no JS/CSS source generates .${name}`,
    );
    assert.equal(html.includes(name), false, `index.html does not use .${name}`);
  }
  // Dynamically generated classes must stay styled.
  assert.match(css, /\.vector-marker\s*\{/);
  assert.match(css, /\.workspace-panel-bar-right\s*\{/);
  assert.match(css, /\.measure-outline-selected\s*\{/);
  const overlays = sourceTexts.find(({ file }) => file.endsWith('/canvas-overlays.js'));
  assert.match(overlays.text, /\$\{kind\}-marker/);
  const workspacePanels = sourceTexts.find(({ file }) => file.endsWith('/workspace-panels.js'));
  assert.match(workspacePanels.text, /workspace-panel-bar-\$\{side\}/);
});

test('workspace peek rail is consolidated on the final 78px contract', () => {
  const barRules = ruleBodies('.workspace-panel-bar');
  assert.equal(barRules.length, 1, 'one base .workspace-panel-bar rule remains');
  const bar = barRules[0];
  assert.match(bar, /position:\s*absolute;/);
  assert.match(bar, /z-index:\s*13;/);
  assert.match(bar, /width:\s*78px;/);
  assert.match(bar, /gap:\s*2px;/);
  assert.match(bar, /padding:\s*0;/);
  assert.match(bar, /border:\s*0;/);
  assert.match(bar, /background:\s*transparent;/);
  assert.match(bar, /overflow:\s*visible;/);
  assert.match(bar, /pointer-events:\s*none;/);
  for (const legacy of [46, 58, 72])
    assert.equal(
      new RegExp(`\\.workspace-panel-bar\\s*\\{[^}]*width:\\s*${legacy}px`).test(css),
      false,
      `legacy ${legacy}px rail width is gone`,
    );

  const button = ruleBodies('.workspace-panel-bar button')[0];
  assert.ok(button, 'rail button rule exists');
  assert.match(button, /flex:\s*0 0 30px;/);
  assert.match(button, /width:\s*30px;/);
  assert.match(button, /min-height:\s*30px;/);
  assert.match(button, /font-size:\s*14px;/);
  assert.match(button, /border:\s*0;/);
  assert.match(button, /background:\s*transparent;/);
  assert.match(button, /pointer-events:\s*auto;/);

  assert.match(
    ruleBody('.workspace-panel-bar-left'),
    /left:\s*calc\(var\(--stage-left, 48px\) - 6px\)/,
  );
  assert.match(
    ruleBody('.workspace-panel-bar-right'),
    /right:\s*calc\(var\(--stage-right, 0px\) - 6px\)/,
  );
  assert.match(
    ruleBody(".workspace-panel-bar-left[data-open='true']"),
    /left:\s*calc\(var\(--stage-left, 48px\) \+ var\(--drawer-width\) - 6px\)/,
  );
  assert.match(
    ruleBody(".workspace-panel-bar-right[data-open='true']"),
    /right:\s*calc\(var\(--stage-right, 0px\) \+ var\(--drawer-width\) - 6px\)/,
  );
  assert.match(ruleBody('.workspace-panel-bar-left > svg'), /transform:\s*none;/);
  assert.match(ruleBody('.workspace-panel-bar-right > svg'), /transform:\s*scaleX\(-1\);/);
  assert.match(ruleBody('.workspace-panel-bar-left button'), /margin-left:\s*6px;/);
  assert.match(ruleBody('.workspace-panel-bar-right button'), /margin-right:\s*6px;/);
});

test('workspace drawer uses the measured --drawer-width and keeps motion/accessibility branches', () => {
  const drawer = ruleBodies('.workspace-drawer')[0];
  assert.ok(drawer, 'drawer base rule exists');
  assert.match(drawer, /position:\s*absolute;/);
  assert.match(drawer, /z-index:\s*12;/);
  assert.match(drawer, /right:\s*var\(--stage-right, 0px\);/);
  assert.match(drawer, /width:\s*var\(--drawer-width\);/);
  assert.match(drawer, /padding:\s*0;/);
  assert.match(drawer, /border:\s*0;/);
  assert.match(drawer, /background:\s*transparent;/);
  assert.match(drawer, /box-shadow:\s*none;/);
  assert.match(drawer, /isolation:\s*isolate;/);
  assert.equal(
    ruleBodies(".workspace-drawer[data-active-panel='inspector']").length,
    0,
    'inspector uses the shared --drawer-width contract',
  );
  assert.match(
    ruleBody(".workspace-drawer[data-drawer-side='right']"),
    /padding-bottom:\s*var\(--boundary-toolbar-height, 32px\);/,
  );
  assert.match(ruleBody('.workspace-drawer-left'), /left:\s*var\(--stage-left, 48px\);/);
  assert.match(ruleBody('.workspace-drawer-left'), /right:\s*auto;/);
  assert.match(ruleBody('.workspace-drawer::before'), /inset:\s*0 0 0 6px;/);
  assert.match(ruleBody('.workspace-drawer-left::before'), /inset:\s*0 6px 0 0;/);
  assert.match(
    css,
    /\.canvas-wrap\s*\{[^}]*--drawer-width:\s*min\(320px, max\(0px, calc\(var\(--stage-width, 100%\) - 156px\)\)\);/,
  );
  for (const legacy of [46, 42]) {
    assert.equal(
      new RegExp(`\\.workspace-drawer(?:-left)?\\s*\\{[^}]*(?:left|right):\\s*${legacy}px`).test(
        css,
      ),
      false,
      `legacy ${legacy}px drawer inset is gone`,
    );
  }
  assert.equal(
    /\.workspace-drawer(?:-left)?\s*\{[^}]*padding-(?:left|right):\s*(?:58|78)px/.test(css),
    false,
  );
  // Motion, forced-colors and reduced-motion branches stay in place.
  assert.match(css, /@supports \(transition-behavior: allow-discrete\)/);
  assert.match(css, /@starting-style/);
  assert.match(css, /@media \(forced-colors: active\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /@media \(hover: none\)/);
});

test('duplicate legacy box-sizing declarations stay removed from regular elements', () => {
  assert.match(css, /\*\s*\{\s*box-sizing:\s*border-box;\s*\}/);
  const matches = [...css.matchAll(/box-sizing:\s*border-box;/g)];
  assert.equal(matches.length, 2, 'only the universal rule and the rail button ::before keep it');
});
