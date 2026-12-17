import { ensureWorkspacePanel } from './helpers/workspace-panels.js';
import { activateBoundaryCommand, revealBoundary } from './helpers/boundary-controls.js';
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('dialog', (d) => d.accept());
const stage = page.locator('.canvas-stage'),
  graph = page.locator('.graph-scroll');
const click = (action) => activateBoundaryCommand(page, action);
const graphToggle = page.getByRole('button', {
  name: 'Toggle node graph display controls',
  exact: true,
});
const canvasToggle = page.getByRole('button', {
  name: 'Toggle artboard display controls',
  exact: true,
});
const boundaryLayout = () =>
  page.evaluate(() => {
    const box = (selector) => {
      const r = document.querySelector(selector).getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom };
    };
    const extras = (selector) => {
      const el = document.querySelector(selector);
      return { clientWidth: el.clientWidth, scrollWidth: el.scrollWidth };
    };
    const zoom = (selector) => {
      const el = document.querySelector(selector);
      const r = el.getBoundingClientRect();
      return {
        text: el.textContent,
        visible: r.width > 0 && r.height > 0 && !el.closest('[hidden]'),
        inExtras: !!el.closest('#boundary-graph-extras, #boundary-canvas-extras'),
      };
    };
    const toggle = (selector) => {
      const el = document.querySelector(selector);
      return { text: el.textContent, expanded: el.getAttribute('aria-expanded') };
    };
    const panel = document.querySelector('.graph-panel');
    return {
      viewport: { width: innerWidth, height: innerHeight },
      panel: box('.graph-panel'),
      splitter: box('.splitter'),
      canvas: box('.graph-panel > .canvas-toolbar'),
      graph: box('.graph-panel > .graph-toolbar'),
      graphExtras: extras('#boundary-graph-extras'),
      canvasExtras: extras('#boundary-canvas-extras'),
      overflow: document.documentElement.scrollWidth > innerWidth,
      panelOverflow: panel.scrollWidth > panel.clientWidth,
      graphZoom: zoom('[data-zoom="graph"]'),
      canvasZoom: zoom('[data-zoom="canvas"]'),
      toggles: {
        graph: toggle('.graph-panel > .graph-toolbar > .boundary-toggle'),
        canvas: toggle('.graph-panel > .canvas-toolbar > .boundary-toggle'),
      },
    };
  });
const scale = () => page.locator('.artboard').evaluate((el) => el.getScreenCTM().a);
const graphScale = () =>
  page.locator('.graph').evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
const saved = () =>
  page.evaluate(() => [
    JSON.stringify(window.nect.document),
    window.nect.export(),
    document.querySelector('[data-action="undo"]').disabled,
  ]);
const scroll = () => graph.evaluate((el) => [el.scrollLeft, el.scrollTop]);
const center = (locator) =>
  locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return [r.left + el.clientWidth / 2, r.top + el.clientHeight / 2];
  });
const artPoint = (p) =>
  page.locator('.artboard').evaluate((el, p) => {
    const q = new DOMPoint(...p).matrixTransform(el.getScreenCTM().inverse());
    return [q.x, q.y];
  }, p);
const graphPoint = (p) =>
  page.locator('.graph').evaluate((el, p) => {
    const r = el.getBoundingClientRect(),
      z = new DOMMatrix(getComputedStyle(el).transform).a;
    return [(p[0] - r.left) / z, (p[1] - r.top) / z];
  }, p);
const near = (a, b, epsilon = 1) =>
  a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < epsilon, `${a} ≈ ${b}`));
async function wheelAt(locator, dx, dy, modifier) {
  const p = await center(locator);
  await page.mouse.move(...p);
  if (modifier) await page.keyboard.down(modifier);
  await page.mouse.wheel(dx, dy);
  if (modifier) await page.keyboard.up(modifier);
  await page.waitForTimeout(60);
}
async function truthful() {
  const actual = await scale(),
    label = await page.locator('[data-zoom="canvas"]').textContent();
  assert.ok(Math.abs(parseFloat(label) / 100 - actual) <= 0.005, `${label} reports ${actual}`);
}
async function fitVisible(selector = '.node') {
  const data = await graph.evaluate((el, selector) => {
    const r = el.getBoundingClientRect();
    return {
      view: { x: r.x, y: r.y, width: el.clientWidth, height: el.clientHeight },
      cards: [...el.querySelectorAll(selector)].map((card) => {
        const b = card.getBoundingClientRect();
        return { x: b.x, y: b.y, width: b.width, height: b.height };
      }),
    };
  }, selector);
  assert.ok(data.cards.length);
  for (const b of data.cards) {
    assert.ok(b.x >= data.view.x && b.y >= data.view.y, JSON.stringify(data));
    assert.ok(
      b.x + b.width <= data.view.x + data.view.width + 1 &&
        b.y + b.height <= data.view.y + data.view.height + 1,
      JSON.stringify(data),
    );
  }
}
try {
  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:5173');
  await page.waitForFunction(() => window.nect);
  // This scenario exercises Inspector behavior; opening it is explicit in the new default-closed UI.
  await ensureWorkspacePanel(page, 'inspector');
  await page.waitForTimeout(400);
  await fs.mkdir('test-results', { recursive: true });
  const ids = await page.evaluate(async () => {
    const { document: make, node } = await import('/src/core.js');
    const d = make(),
      rect = node('Rectangle', 100, 70),
      text = node('Text', 530, 130),
      out = node('Output', 1450, 60);
    text.text = 'View navigation';
    out.params.path.source = rect.id;
    out.collapsed = true;
    d.layers[0].nodes = [rect, text, out];
    d.layers[0].output = out.id;
    window.nect.load(JSON.stringify(d));
    return [rect.id, text.id, out.id];
  });
  await page.waitForTimeout(100);
  const original = await saved();
  await truthful();
  await click('actual-size');
  assert.equal(await scale(), 1);
  assert.equal(
    await stage.evaluate((el) => el === document.activeElement),
    true,
    'pointer view buttons focus their surface',
  );
  // Actual mouse wheel, pointer anchor and independent graph state.
  let p = await center(stage),
    before = await artPoint(p);
  await wheelAt(stage, 0, -110, 'Control');
  near(await artPoint(p), before, 0.01);
  const beforeAltScale = await scale();
  await wheelAt(stage, 0, -80, 'Alt');
  assert.ok((await scale()) > beforeAltScale, 'Alt wheel zooms the artboard');
  near(await artPoint(p), before, 0.01);
  assert.deepEqual(await saved(), original, 'Alt zoom does not author document changes');
  assert.equal(await graphScale(), 1);
  await truthful();
  const rectBefore = await page.locator('.artboard').boundingBox();
  await wheelAt(stage, 30, 45);
  const rectAfter = await page.locator('.artboard').boundingBox();
  near([rectAfter.x - rectBefore.x, rectAfter.y - rectBefore.y], [-30, -45], 0.01);
  // Shift-only vertical wheel has explicit horizontal semantics.
  const beforeShift = await page.locator('.artboard').boundingBox();
  await stage.dispatchEvent('wheel', { deltaX: 0, deltaY: 25, shiftKey: true });
  const afterShift = await page.locator('.artboard').boundingBox();
  near([afterShift.x - beforeShift.x, afterShift.y - beforeShift.y], [-25, 0], 0.01);
  // The center world point survives toolbar zoom and viewport resize in manual mode.
  await click('actual-size');
  const centerWorld = async () => {
    const r = await stage.boundingBox();
    return artPoint([r.x + r.width / 2, r.y + r.height / 2 + 10]);
  };
  before = await centerWorld();
  await click('zoom-in');
  near(await centerWorld(), before, 0.01);
  await page.setViewportSize({ width: 1280, height: 800 });
  near(await centerWorld(), before, 0.01);
  assert.ok(Math.abs((await scale()) - 1.2) < 1e-6);
  // Fit follows resizing; manual 100% does not.
  await click('fit');
  const smallFit = await scale();
  await truthful();
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.waitForFunction(
    (previous) => document.querySelector('.artboard')?.getScreenCTM()?.a > previous,
    smallFit,
    { timeout: 5000 },
  );
  assert.ok((await scale()) > smallFit);
  await truthful();
  await click('actual-size');
  await page.setViewportSize({ width: 1280, height: 800 });
  assert.equal(await scale(), 1);
  // Graph anchor away from the deliberate nonnegative origin clamp.
  await click('graph-reset');
  await graph.evaluate((el) => {
    el.scrollLeft = 400;
    el.scrollTop = 200;
  });
  p = await center(graph);
  before = await graphPoint(p);
  await wheelAt(graph, 0, -100, 'Control');
  near(await graphPoint(p), before, 1);
  assert.equal(await scale(), 1);
  before = await graphPoint(await center(graph));
  await click('graph-zoom-in');
  near(await graphPoint(await center(graph)), before, 1);
  // Full measured expanded Text height must fit, not only the title or 2400x1600 floor.
  await click('graph-fit');
  await fitVisible();
  assert.ok((await graphScale()) < 1);
  await click('graph-fit-selection');
  await fitVisible('.node.selected');
  // Centering a far-edge selection survives unrelated structural redraw and a frame.
  await page.locator(`.node[data-id="${ids[2]}"] .node-head strong`).click();
  await click('graph-fit-selection');
  const centeredScroll = await scroll();
  const centeredCard = await page.locator(`.node[data-id="${ids[2]}"]`).boundingBox();
  await click('guides-panel');
  await page.waitForTimeout(80);
  near(await scroll(), centeredScroll, 1);
  const afterRenderCard = await page.locator(`.node[data-id="${ids[2]}"]`).boundingBox();
  near([afterRenderCard.x, afterRenderCard.y], [centeredCard.x, centeredCard.y], 1);
  await click('guides-panel');
  await page
    .locator(`.node[data-id="${ids[2]}"] .node-head strong`)
    .click({ modifiers: ['Shift'] });
  assert.equal(await page.locator('[data-action="graph-fit-selection"]').isDisabled(), true);
  await graph.focus();
  await page.keyboard.press('Shift+2');
  await click('graph-fit');
  const fitPoint = await graphPoint(await center(graph));
  const fitScroll = await scroll();
  const boundaryToggle = page.getByRole('button', {
    name: 'Toggle node graph display controls',
    exact: true,
  });
  await boundaryToggle.press('Enter');
  await boundaryToggle.press('Enter');
  near(await graphPoint(await center(graph)), fitPoint, 1);
  near(await scroll(), fitScroll, 1);
  const firstTitle = page.locator(`.node[data-id="${ids[0]}"] .node-head strong`);
  assert.equal(
    await firstTitle.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    }),
    true,
    'Fit all keeps the node title reachable beside the boundary controls',
  );
  await firstTitle.click();
  // Focus-scoped keyboard shortcuts and native button Space.
  await stage.focus();
  await page.keyboard.press('Control+1');
  assert.equal(await scale(), 1);
  await page.keyboard.press('+');
  assert.ok(Math.abs((await scale()) - 1.2) < 1e-6);
  await page.keyboard.press('Shift+1');
  await truthful();
  await graph.focus();
  await page.keyboard.press('Control+1');
  assert.equal(await graphScale(), 1);
  await page.keyboard.press('Shift+1');
  await fitVisible();
  await page.keyboard.press('Shift+2');
  await fitVisible('.node.selected');
  await revealBoundary(page, 'canvas');
  const zoomButton = page.locator('[data-action="zoom-in"]');
  await zoomButton.focus();
  const oldScale = await scale(),
    oldInlineWidth = await page.locator('.artboard').evaluate((el) => parseFloat(el.style.width));
  await page.keyboard.press('Space');
  const nextScale = await scale(),
    documentWidth = await page.evaluate(() => window.nect.document.width);
  const nextInlineWidth = await page
    .locator('.artboard')
    .evaluate((el) => parseFloat(el.style.width));
  assert.ok(
    Math.abs(nextInlineWidth - oldInlineWidth * 1.2) < 0.001,
    JSON.stringify({ oldInlineWidth, nextInlineWidth }),
  );
  // Compare rendered distance: CSS subpixel layout rounds a fitted SVG before/after zoom.
  // This still rejects missed activation or a visible scale error (tolerance 0.1 CSS px).
  assert.ok(
    Math.abs(nextScale - oldScale * 1.2) * documentWidth < 0.1,
    JSON.stringify({
      oldScale,
      nextScale,
      expected: oldScale * 1.2,
      documentWidth,
      errorPx: Math.abs(nextScale - oldScale * 1.2) * documentWidth,
    }),
  );
  assert.equal(await zoomButton.evaluate((el) => el === document.activeElement), true);
  // No document/history/export effects from any preceding view operation.
  assert.deepEqual(await saved(), original);
  // Toolbar readability at all supported sizes and fitted evidence.
  for (const [width, height] of [
    [1280, 800],
    [1440, 900],
    [1600, 1000],
  ]) {
    await page.setViewportSize({ width, height });
    await click('fit');
    await click('graph-fit');
    await fitVisible();
    await truthful();
    const checkLayout = (layout, state) => {
      assert.equal(layout.overflow, false, `${width}: document has no horizontal scrollbar`);
      assert.equal(layout.panelOverflow, false, `${width}: graph panel has no horizontal overflow`);
      assert.ok(
        layout.canvas.bottom <= layout.splitter.y + 1,
        `${width}: Canvas tab ends at the splitter, on the row above it`,
      );
      assert.ok(
        layout.graph.y >= layout.splitter.bottom - 1,
        `${width}: Graph tab begins at the splitter, on the row below it`,
      );
      assert.ok(
        layout.canvas.bottom <= layout.graph.y + 1,
        `${width}: Artboard controls stay above graph controls on separate rows`,
      );
      for (const [label, tab] of [
        ['Canvas', layout.canvas],
        ['Graph', layout.graph],
      ]) {
        assert.ok(
          tab.x >= layout.panel.x - 1 && tab.right <= layout.panel.right + 1,
          `${width}: ${label} tab stays inside panel: ${JSON.stringify(tab)}`,
        );
        assert.ok(
          tab.x >= 0 && tab.right <= layout.viewport.width && tab.y >= 0,
          `${width}: ${label} tab stays inside viewport: ${JSON.stringify(tab)}`,
        );
      }
      for (const [label, zoom] of [
        ['Graph', layout.graphZoom],
        ['Canvas', layout.canvasZoom],
      ]) {
        assert.match(zoom.text, /^\d+(\.\d+)?%$/, `${width}: ${label} zoom shows a percentage`);
        assert.equal(zoom.visible, true, `${width}: ${label} zoom stays visible when ${state}`);
        assert.equal(zoom.inExtras, false, `${width}: ${label} zoom stays outside hidden extras`);
      }
      assert.equal(layout.toggles.graph.expanded, String(state === 'expanded'));
      assert.equal(layout.toggles.canvas.expanded, String(state === 'expanded'));
      assert.equal(
        layout.toggles.graph.text,
        state === 'expanded' ? 'Graph ▴' : 'Graph ▾',
        `${width}: graph disclosure label is symmetric`,
      );
      assert.equal(
        layout.toggles.canvas.text,
        state === 'expanded' ? 'Artboard ▴' : 'Artboard ▾',
        `${width}: artboard disclosure label is symmetric`,
      );
      if (state === 'expanded') {
        assert.ok(
          layout.graphExtras.scrollWidth <= layout.graphExtras.clientWidth,
          `${width}: graph extras have no horizontal scrollbar`,
        );
        assert.ok(
          layout.canvasExtras.scrollWidth <= layout.canvasExtras.clientWidth,
          `${width}: canvas extras have no horizontal scrollbar`,
        );
      } else {
        assert.ok(
          layout.graph.width < layout.panel.width - 200,
          `${width}: collapsed graph tab hugs its controls`,
        );
      }
    };
    checkLayout(await boundaryLayout(), 'expanded');
    assert.equal(await page.locator('#add-node').isVisible(), true);
    assert.equal(await canvasToggle.isVisible(), true);
    await page.screenshot({ path: `test-results/view-navigation-${width}x${height}.png` });
    await graphToggle.press('Enter');
    await canvasToggle.press('Enter');
    await page.evaluate(() => new Promise(requestAnimationFrame));
    checkLayout(await boundaryLayout(), 'collapsed');
  }
  // 1440x900 is the review target: both disclosures fit without stealing a
  // viewport pixel or producing a second horizontal scrollport.
  await page.setViewportSize({ width: 1440, height: 900 });
  await revealBoundary(page, 'graph');
  await revealBoundary(page, 'canvas');
  await page.evaluate(() => new Promise(requestAnimationFrame));
  const measureTabs = () =>
    page.evaluate(() => {
      const box = (el) => {
        const r = el.getBoundingClientRect();
        return {
          x: r.x,
          y: r.y,
          width: r.width,
          height: r.height,
          right: r.right,
          bottom: r.bottom,
        };
      };
      const textBox = (el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return box(range);
      };
      const panel = document.querySelector('.graph-panel');
      const graph = panel.querySelector(':scope > .graph-toolbar');
      const canvas = panel.querySelector(':scope > .canvas-toolbar');
      const graphExtras = graph.querySelector('#boundary-graph-extras');
      const canvasExtras = canvas.querySelector('#boundary-canvas-extras');
      const graphLabel = graph.querySelector('.graph-layer-name');
      const artboardSize = canvas.querySelector('[data-artboard-size]');
      const stage = document.querySelector('.canvas-stage');
      const scroll = document.querySelector('.graph-scroll');
      const graphSvg = document.querySelector('.graph');
      const artboard = document.querySelector('.artboard');
      return {
        viewport: { width: innerWidth, height: innerHeight },
        panel: box(panel),
        splitter: box(document.querySelector('.splitter')),
        graph: box(graph),
        canvas: box(canvas),
        graphExtras: {
          box: box(graphExtras),
          clientWidth: graphExtras.clientWidth,
          scrollWidth: graphExtras.scrollWidth,
        },
        canvasExtras: {
          box: box(canvasExtras),
          clientWidth: canvasExtras.clientWidth,
          scrollWidth: canvasExtras.scrollWidth,
        },
        graphLabel: {
          text: graphLabel.textContent,
          box: box(graphLabel),
          textBox: textBox(graphLabel),
          clientWidth: graphLabel.clientWidth,
          scrollWidth: graphLabel.scrollWidth,
        },
        artboardSize: {
          text: artboardSize.textContent.trim(),
          box: box(artboardSize),
          textBox: textBox(artboardSize),
        },
        stage: box(stage),
        graphViewport: box(scroll),
        graphTransform: graphSvg.style.transform,
        graphScroll: [scroll.scrollLeft, scroll.scrollTop],
        artboardWidth: artboard.style.width,
        toggles: {
          graph: graph.querySelector('.boundary-toggle').getAttribute('aria-expanded'),
          canvas: canvas.querySelector('.boundary-toggle').getAttribute('aria-expanded'),
        },
      };
    });
  const openTabs = await measureTabs();
  assert.deepEqual(openTabs.toggles, { graph: 'true', canvas: 'true' });
  assert.equal(
    openTabs.graphExtras.scrollWidth,
    openTabs.graphExtras.clientWidth,
    'Graph extras fit with no horizontal scrollbar at 1440x900',
  );
  assert.equal(
    openTabs.canvasExtras.scrollWidth,
    openTabs.canvasExtras.clientWidth,
    'Canvas extras fit with no horizontal scrollbar at 1440x900',
  );
  assert.ok(
    openTabs.canvas.bottom <= openTabs.splitter.y + 1 &&
      openTabs.canvas.bottom <= openTabs.graph.y + 1,
    'Canvas tab is wholly above the splitter and graph tab',
  );
  assert.ok(
    openTabs.graph.y >= openTabs.splitter.bottom - 1,
    'Graph tab is wholly below the splitter',
  );
  assert.ok(
    openTabs.canvas.right <= openTabs.panel.right + 1 &&
      openTabs.canvas.x >= openTabs.panel.x - 1 &&
      openTabs.graph.right <= openTabs.panel.right + 1 &&
      openTabs.graph.x >= openTabs.panel.x - 1,
    'Both floating tabs stay inside the graph panel horizontally',
  );
  for (const tab of [openTabs.canvas, openTabs.graph])
    assert.ok(
      tab.x >= 0 && tab.right <= openTabs.viewport.width && tab.y >= 0,
      `Tab stays inside viewport: ${JSON.stringify(tab)}`,
    );
  assert.equal(openTabs.graphLabel.text, 'Graph · Layer 1');
  assert.equal(openTabs.artboardSize.text, '960 × 540 px');
  assert.ok(
    openTabs.graphLabel.scrollWidth <= openTabs.graphLabel.clientWidth &&
      openTabs.graphLabel.textBox.x >= openTabs.graphLabel.box.x - 0.5 &&
      openTabs.graphLabel.textBox.right <= openTabs.graphLabel.box.right + 0.5,
    `Graph title is fully readable: ${JSON.stringify(openTabs.graphLabel)}`,
  );
  assert.ok(
    openTabs.artboardSize.textBox.x >= openTabs.canvasExtras.box.x - 0.5 &&
      openTabs.artboardSize.textBox.right <= openTabs.canvasExtras.box.right + 0.5 &&
      openTabs.artboardSize.textBox.right <= openTabs.canvas.right + 0.5,
    `Artboard size is fully readable: ${JSON.stringify(openTabs.artboardSize)}`,
  );
  const stableView = () =>
    page.evaluate(() => {
      const rect = (selector) => {
        const r = document.querySelector(selector).getBoundingClientRect();
        return [r.x, r.y, r.width, r.height];
      };
      return {
        stage: rect('.canvas-stage'),
        graph: rect('.graph-scroll'),
        artboardWidth: document.querySelector('.artboard').style.width,
        graphTransform: document.querySelector('.graph').style.transform,
        graphScroll: [
          document.querySelector('.graph-scroll').scrollLeft,
          document.querySelector('.graph-scroll').scrollTop,
        ],
      };
    });
  const viewBeforeToggles = await stableView();
  for (const [side, toggle, openText, closedText] of [
    ['graph', graphToggle, 'Graph ▴', 'Graph ▾'],
    ['canvas', canvasToggle, 'Artboard ▴', 'Artboard ▾'],
  ]) {
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    assert.equal(await toggle.textContent(), openText);
    await toggle.press('Enter');
    await page.evaluate(() => new Promise(requestAnimationFrame));
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    assert.equal(await toggle.textContent(), closedText);
    assert.equal(await page.locator('[data-zoom="graph"]').isVisible(), true);
    assert.equal(await page.locator('[data-zoom="canvas"]').isVisible(), true);
    assert.deepEqual(
      await stableView(),
      viewBeforeToggles,
      `Closing ${side} extras never moves either viewport`,
    );
    await toggle.press('Enter');
    await page.evaluate(() => new Promise(requestAnimationFrame));
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    assert.equal(await toggle.textContent(), openText);
    assert.deepEqual(
      await stableView(),
      viewBeforeToggles,
      `Opening ${side} extras never moves either viewport`,
    );
  }
  // The collapsed graph tab hugs its controls instead of spanning the panel.
  await graphToggle.press('Enter');
  await canvasToggle.press('Enter');
  await page.evaluate(() => new Promise(requestAnimationFrame));
  assert.equal(await graphToggle.getAttribute('aria-expanded'), 'false');
  assert.equal(await canvasToggle.getAttribute('aria-expanded'), 'false');
  assert.equal(await graphToggle.textContent(), 'Graph ▾');
  assert.equal(await canvasToggle.textContent(), 'Artboard ▾');
  assert.equal(await page.locator('[data-zoom="graph"]').isVisible(), true);
  assert.equal(await page.locator('[data-zoom="canvas"]').isVisible(), true);
  assert.match(await page.locator('[data-zoom="graph"]').textContent(), /^\d+(\.\d+)?%$/);
  assert.match(await page.locator('[data-zoom="canvas"]').textContent(), /^\d+(\.\d+)?%$/);
  const collapsed = await page.evaluate(() => {
    const graph = document.querySelector('.graph-panel > .graph-toolbar');
    const panel = document.querySelector('.graph-panel');
    const r = graph.getBoundingClientRect();
    const children = [...graph.children].filter(
      (el) =>
        !el.classList.contains('boundary-shoulder') && getComputedStyle(el).display !== 'none',
    );
    return {
      width: r.width,
      right: r.right,
      panelWidth: panel.getBoundingClientRect().width,
      contentRight: Math.max(...children.map((el) => el.getBoundingClientRect().right)),
      position: getComputedStyle(graph).position,
    };
  });
  assert.equal(collapsed.position, 'absolute');
  assert.ok(
    collapsed.width < collapsed.panelWidth - 200,
    `Collapsed graph tab wraps its controls: ${JSON.stringify(collapsed)}`,
  );
  assert.ok(
    collapsed.right - collapsed.contentRight >= 46 &&
      collapsed.right - collapsed.contentRight <= 50,
    `Collapsed graph tab keeps only its shoulder padding: ${JSON.stringify(collapsed)}`,
  );
  // Tall Inspector retains actual sidebar scroll and typed drafts on view updates/rerender.
  await click('graph-reset');
  await page.locator(`.node[data-id="${ids[1]}"] .node-head strong`).click();
  const textarea = page.locator('.inspector-body textarea');
  await textarea.fill('Uncommitted draft');
  await page.locator('.inspector').evaluate((el) => {
    el.scrollTop = 350;
  });
  const sidebar = await page.locator('.inspector').evaluate((el) => el.scrollTop);
  assert.ok(sidebar > 0);
  await stage.dispatchEvent('wheel', { ctrlKey: true, deltaY: -80, clientX: 350, clientY: 200 });
  assert.equal(await textarea.inputValue(), 'Uncommitted draft');
  assert.equal(await textarea.evaluate((el) => el === document.activeElement), true);
  assert.equal(await page.locator('.inspector').evaluate((el) => el.scrollTop), sidebar);
  // IME simulation: no browser navigation on the surface, no input wheel interception.
  await textarea.dispatchEvent('compositionstart', { data: 'あ' });
  const duringIME = await scale();
  await stage.dispatchEvent('wheel', { ctrlKey: true, deltaY: -100 });
  await page.locator('[data-action="zoom-in"]').evaluate((el) => el.click());
  assert.equal(await scale(), duringIME);
  await textarea.dispatchEvent('compositionend', { data: 'あ' });
  await textarea.fill('View navigation');
  await textarea.press('Tab');
  await page.waitForTimeout(100);
  await page.locator('.inspector').evaluate((el) => {
    el.scrollTop = 350;
  });
  const beforeRender = await page.locator('.inspector').evaluate((el) => el.scrollTop);
  await click('guides-panel');
  assert.equal(await page.locator('.inspector').evaluate((el) => el.scrollTop), beforeRender);
  // Busy wheel over an actual node field cannot native-scroll beneath a scrub.
  await click('graph-reset');
  const numeric = page
    .locator(`.node[data-id="${ids[0]}"] input[type="number"][data-scrub-step]`)
    .first();
  await numeric.scrollIntoViewIfNeeded();
  const b = await numeric.boundingBox();
  await page.mouse.move(b.x + 10, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + 25, b.y + b.height / 2);
  const busyScroll = await scroll(),
    busyScale = await graphScale();
  await page.mouse.wheel(0, 100);
  await page.waitForTimeout(60);
  assert.deepEqual(await scroll(), busyScroll);
  await graph.dispatchEvent('wheel', { ctrlKey: true, deltaY: -100 });
  assert.equal(await graphScale(), busyScale);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  // Large valid artboards never zoom in on a zoom-out gesture after fitting below 1%.
  await page.evaluate(() => {
    const d = structuredClone(window.nect.document);
    d.width = 100000;
    d.height = 100000;
    window.nect.load(JSON.stringify(d));
  });
  const tiny = await scale();
  assert.ok(tiny < 0.01);
  await stage.focus();
  await page.keyboard.press('-');
  assert.ok((await scale()) < tiny);
  await click('fit');
  await stage.dispatchEvent('wheel', { ctrlKey: true, deltaY: 100, clientX: 300, clientY: 200 });
  assert.ok((await scale()) < tiny);
  assert.deepEqual(errors, []);
  console.log(
    'View navigation Chrome: truthful scale, anchors, fit, resize, scoped input/IME, sidebar, busy guards, unchanged output and 1280/1440/1600 layout passed',
  );
} catch (error) {
  await page.screenshot({ path: 'test-results/view-navigation-failure.png' }).catch(() => {});
  const state = await page
    .evaluate(() => ({
      viewport: [innerWidth, innerHeight],
      artboard: document.querySelector('.artboard')?.getBoundingClientRect().toJSON(),
      scale: document.querySelector('.artboard')?.getScreenCTM().a,
      canvasLabel: document.querySelector('[data-zoom="canvas"]')?.textContent,
      graphZoom: document.querySelector('.graph')?.style.transform,
      graphScroll: [
        document.querySelector('.graph-scroll')?.scrollLeft,
        document.querySelector('.graph-scroll')?.scrollTop,
      ],
      focus: {
        tag: document.activeElement?.tagName,
        label: document.activeElement?.getAttribute('aria-label'),
      },
    }))
    .catch(() => ({}));
  await fs.writeFile(
    'test-results/workflow-view-navigation-failure.json',
    JSON.stringify({ error: error.message, state }, null, 2),
  );
  throw error;
} finally {
  await browser.close();
}
