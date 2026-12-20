import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { activateBoundaryCommand } from './helpers/boundary-controls.js';

const base = process.env.BASE_URL || 'http://127.0.0.1:5173/';
const output = 'test-results/graph-wire-collapsed-anchor';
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
const page = await browser.newPage({
  viewport: { width: 1600, height: 1400 },
  deviceScaleFactor: 1.25,
});
page.setDefaultTimeout(8000);
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('dialog', (dialog) => dialog.accept());

const near = (actual, expected, tolerance, label, state = null) => {
  assert.ok(actual && expected, `${label}: missing endpoint`);
  const distance = Math.hypot(actual[0] - expected[0], actual[1] - expected[1]);
  assert.ok(
    distance <= tolerance,
    `${label}: distance ${distance.toFixed(3)}px > ${tolerance}px actual=${JSON.stringify(actual)} expected=${JSON.stringify(expected)} state=${JSON.stringify(state)}`,
  );
};
const rect = (value) =>
  value
    ? {
        left: value.left,
        top: value.top,
        width: value.width,
        height: value.height,
        right: value.right,
        bottom: value.bottom,
        cx: value.left + value.width / 2,
        cy: value.top + value.height / 2,
      }
    : null;

await page.goto(base);
await page.waitForFunction(() => !!window.nect);
await page.evaluate(() => {
  const rect = (value) =>
    value
      ? {
          left: value.left,
          top: value.top,
          width: value.width,
          height: value.height,
          right: value.right,
          bottom: value.bottom,
          cx: value.left + value.width / 2,
          cy: value.top + value.height / 2,
        }
      : null;
  window.__wireState = ({ source, target, key, rowSelector }) => {
    const graph = document.querySelector('.graph');
    const graphRect = graph?.getBoundingClientRect();
    if (!graph || !graphRect) return { error: 'no graph' };
    const zoom = new DOMMatrixReadOnly(getComputedStyle(graph).transform).a;
    const targetEl = document.querySelector(`.graph .node[data-id="${target}"]`);
    const sourceEl = document.querySelector(`.graph .node[data-id="${source}"]`);
    if (!targetEl) return { error: 'no target node' };
    const wire = [...document.querySelectorAll('.wire')].find(
      (item) =>
        item.dataset.wireSource === source &&
        item.dataset.wireTarget === target &&
        item.dataset.wireKey === key,
    );
    const field = [...targetEl.querySelectorAll('.field')].find((item) => item.dataset.key === key);
    const input = field?.querySelector('.input') || null;
    const row = rowSelector ? targetEl.querySelector(rowSelector) : null;
    const summary = row ? row.querySelector('summary') : null;
    const head = targetEl.querySelector('.node-head');
    const fieldRect = field?.getBoundingClientRect();
    const inputRect = input?.getBoundingClientRect();
    const summaryRect = summary?.getBoundingClientRect();
    const nodeRect = targetEl.getBoundingClientRect();
    const headRect = head?.getBoundingClientRect();
    const collapsed = targetEl.classList.contains('collapsed');
    const open = row ? row.open : null;
    const visible = (el) => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      if (!(r.width > 0 && r.height > 0)) return false;
      if (el.closest('details:not([open])')) return false;
      if (typeof el.checkVisibility === 'function')
        return el.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true });
      return true;
    };
    let expectedEndScreen = null;
    if (collapsed && headRect) {
      expectedEndScreen = [headRect.left, headRect.top + headRect.height / 2];
    } else if (row && !row.open && summaryRect) {
      expectedEndScreen = [summaryRect.left, summaryRect.top + summaryRect.height / 2];
    } else if (inputRect) {
      expectedEndScreen = [
        inputRect.left + inputRect.width / 2,
        inputRect.top + inputRect.height / 2,
      ];
    }
    const expectedEndLocal = expectedEndScreen
      ? [
          (expectedEndScreen[0] - graphRect.left) / zoom,
          (expectedEndScreen[1] - graphRect.top) / zoom,
        ]
      : null;
    const socket = sourceEl?.querySelector(`.socket.output[data-source="${source}"]`);
    const socketRect = socket?.getBoundingClientRect();
    const expectedStartScreen = socketRect
      ? [socketRect.left + socketRect.width / 2, socketRect.top + socketRect.height / 2]
      : null;
    let wireState = null;
    if (wire) {
      const matrix = wire.getScreenCTM();
      const start = wire.getPointAtLength(0);
      const end = wire.getPointAtLength(wire.getTotalLength());
      const screen = (point) => [
        point.x * matrix.a + point.y * matrix.c + matrix.e,
        point.x * matrix.b + point.y * matrix.d + matrix.f,
      ];
      wireState = {
        localStart: [start.x, start.y],
        localEnd: [end.x, end.y],
        screenStart: screen(start),
        screenEnd: screen(end),
      };
    }
    return {
      zoom,
      collapsed,
      open,
      inputVisible: visible(input),
      fieldRect: fieldRect
        ? {
            left: fieldRect.left,
            top: fieldRect.top,
            width: fieldRect.width,
            height: fieldRect.height,
          }
        : null,
      inputRect: inputRect ? rect(inputRect) : null,
      summaryRect: summaryRect ? rect(summaryRect) : null,
      nodeRect: rect(nodeRect),
      headRect: headRect ? rect(headRect) : null,
      expectedEndScreen,
      expectedEndLocal,
      expectedStartScreen,
      wire: wireState,
      sourceCollapsed: !!sourceEl?.classList.contains('collapsed'),
      sourceOutputRect: socketRect ? rect(socketRect) : null,
    };
  };
});

const stateFor = (ids, rowSelector = null) =>
  page.evaluate(({ ids, rowSelector }) => window.__wireState({ ...ids, rowSelector }), {
    ids,
    rowSelector,
  });
async function settle(label, ids, { rowSelector = null, tolerance = 1.25, start = false } = {}) {
  await page.waitForFunction(
    ({ ids, rowSelector, tolerance, start }) => {
      const state = window.__wireState({ ...ids, rowSelector });
      if (!state.wire || !state.expectedEndScreen || !state.expectedEndLocal) return false;
      const endDistance = Math.hypot(
        state.wire.screenEnd[0] - state.expectedEndScreen[0],
        state.wire.screenEnd[1] - state.expectedEndScreen[1],
      );
      const localDistance = Math.hypot(
        state.wire.localEnd[0] - state.expectedEndLocal[0],
        state.wire.localEnd[1] - state.expectedEndLocal[1],
      );
      if (endDistance > tolerance || localDistance > tolerance) return false;
      if (start && state.expectedStartScreen) {
        const startDistance = Math.hypot(
          state.wire.screenStart[0] - state.expectedStartScreen[0],
          state.wire.screenStart[1] - state.expectedStartScreen[1],
        );
        if (startDistance > tolerance) return false;
      }
      return true;
    },
    { ids, rowSelector, tolerance, start },
    { timeout: 6000 },
  );
  const state = await stateFor(ids, rowSelector);
  assert.ok(state.wire, `${label}: wire missing ${JSON.stringify(state)}`);
  near(state.wire.screenEnd, state.expectedEndScreen, tolerance, `${label} screen end`, state);
  near(state.wire.localEnd, state.expectedEndLocal, tolerance, `${label} local end`, state);
  if (start)
    near(
      state.wire.screenStart,
      state.expectedStartScreen,
      tolerance,
      `${label} screen start`,
      state,
    );
  return state;
}

async function clickSummary(nodeId, rowSelector, open) {
  const summary = page.locator(`.graph .node[data-id="${nodeId}"] ${rowSelector} > summary`);
  await summary.scrollIntoViewIfNeeded();
  const box = await summary.boundingBox();
  assert.ok(box, 'row summary is rendered');
  await summary.click({ position: { x: Math.max(16, box.width - 12), y: box.height / 2 } });
  await page.waitForFunction(
    ({ nodeId, rowSelector, open }) =>
      document.querySelector(`.graph .node[data-id="${nodeId}"] ${rowSelector}`).open === open,
    { nodeId, rowSelector, open },
  );
}

async function closeGraphControls() {
  const toggle = page.getByRole('button', {
    name: 'Toggle node graph display controls',
    exact: true,
  });
  if ((await toggle.getAttribute('aria-expanded')) === 'true') await toggle.press('Enter');
}

async function setZoom(target) {
  await activateBoundaryCommand(page, 'graph-reset');
  await page.waitForTimeout(60);
  if (Math.abs(target - 1) > 0.001) {
    const box = await page.locator('.graph-scroll').boundingBox();
    // Playwright wheel deltas scale with deviceScaleFactor while the app's
    // ctrl-wheel zoom factor is defined in CSS pixels.
    const dpr = await page.evaluate(() => window.devicePixelRatio || 1);
    const delta = Math.round((-Math.log(target) / 0.002) * dpr);
    await page.mouse.move(box.x + 45, box.y + box.height - 45);
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, delta);
    await page.keyboard.up('Control');
    await page.waitForFunction((target) => {
      const graph = document.querySelector('.graph');
      const zoom = new DOMMatrixReadOnly(getComputedStyle(graph).transform).a;
      return Math.abs(zoom - target) < 0.025;
    }, target);
    await page.waitForTimeout(60);
  }
  await closeGraphControls();
}

try {
  const ids = await page.evaluate(async () => {
    const { blankDocument, node, connect } = await import('/src/core.js');
    const { tangentCircleParameters } = await import('/src/tangent-circles-protocol.js');
    const doc = blankDocument();
    const layer = doc.layers[0];
    const value = node('Value', 40, 90),
      tangent = node('Tangent Path', 420, 90),
      out = node('Output', 900, 90);
    tangent.tangentCircleIds = ['c1', 'c2', 'c3'];
    tangent.params = {};
    for (const id of tangent.tangentCircleIds)
      Object.assign(
        tangent.params,
        tangentCircleParameters(id, { center: [200, 200], radius: 60 }),
      );
    layer.nodes = [value, tangent, out];
    layer.output = out.id;
    connect(layer, tangent.id, out.id, 'path');
    window.nect.load(JSON.stringify(doc));
    return { value: value.id, tangent: tangent.id, out: out.id };
  });
  const nodeSel = `.graph .node[data-id="${ids.tangent}"]`;
  const rowSelector = '[data-tangent-row="c2"]';
  const wireIds = { source: ids.value, target: ids.tangent, key: 'circle_c2_radius' };
  const normalIds = { source: ids.tangent, target: ids.out, key: 'path' };
  await page.waitForFunction(
    ({ out }) =>
      [...document.querySelectorAll('.wire')].some((el) => el.dataset.wireTarget === out),
    ids,
  );
  await page.waitForTimeout(120);

  // Connect Value -> Circle 2 Radius through the real socket drag surface.
  await page.locator(`${nodeSel} [data-tangent-select="c2"]`).click();
  await page.waitForFunction(
    ({ tangent }) =>
      document.querySelector(`.graph .node[data-id="${tangent}"] [data-tangent-row="c2"]`).open,
    ids,
  );
  const inputLocator = page.locator(`${nodeSel} [data-key="circle_c2_radius"] .socket`);
  await inputLocator.waitFor({ state: 'visible' });
  const sourceBox = await page.locator(`.graph [data-source="${ids.value}"]`).boundingBox();
  const inputBox = await inputLocator.boundingBox();
  assert.ok(sourceBox && inputBox, 'source and target sockets are visible');
  await page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(inputBox.x + inputBox.width / 2, inputBox.y + inputBox.height / 2, {
    steps: 8,
  });
  await page.mouse.up();
  await page.waitForFunction(({ value, tangent }) => {
    const n = window.nect.document.layers[0].nodes.find((item) => item.id === tangent);
    return n?.params.circle_c2_radius?.source === value;
  }, ids);
  const connected = await settle('connected and expanded Circle 2', wireIds, { rowSelector });
  assert.equal(connected.open, true);
  assert.equal(connected.inputVisible, true);
  await settle('normal Tangent Path -> Output connection', normalIds, { start: true });

  // Collapse Circle 2: the hidden input's stale box must not be used.
  await clickSummary(ids.tangent, rowSelector, false);
  const collapsedRow = await settle('collapsed Circle 2 row', wireIds, { rowSelector });
  assert.equal(collapsedRow.open, false);
  assert.equal(collapsedRow.inputVisible, false);
  near(
    collapsedRow.wire.screenEnd,
    [collapsedRow.summaryRect.left, collapsedRow.summaryRect.cy],
    1.25,
    'Circle 2 row left edge',
    collapsedRow,
  );
  const staleDistance = Math.hypot(
    collapsedRow.wire.screenEnd[0] - collapsedRow.inputRect.cx,
    collapsedRow.wire.screenEnd[1] - collapsedRow.inputRect.cy,
  );
  assert.ok(
    staleDistance > 20,
    `wire end ignored the stale hidden input box by ${staleDistance.toFixed(1)}px`,
  );
  assert.ok(
    collapsedRow.wire.screenEnd[1] > collapsedRow.nodeRect.top &&
      collapsedRow.wire.screenEnd[1] < collapsedRow.nodeRect.bottom,
    'wire end sits on the visible card, not below it',
  );
  await page.screenshot({ path: join(output, 'circle2-collapsed.png'), fullPage: true });

  // Re-expanding restores the original parameter socket center.
  await clickSummary(ids.tangent, rowSelector, true);
  const expandedRow = await settle('re-expanded Circle 2 row', wireIds, { rowSelector });
  assert.equal(expandedRow.open, true);
  assert.equal(expandedRow.inputVisible, true);
  near(
    expandedRow.wire.screenEnd,
    [expandedRow.inputRect.cx, expandedRow.inputRect.cy],
    1.25,
    'Circle 2 socket center',
    expandedRow,
  );

  // Zoom 66%, 150% and 100% while the row is collapsed.
  await clickSummary(ids.tangent, rowSelector, false);
  await settle('collapsed before zoom', wireIds, { rowSelector });
  for (const zoom of [0.66, 1.5, 1]) {
    await setZoom(zoom);
    const state = await settle(`zoom ${zoom} collapsed row`, wireIds, {
      rowSelector,
      tolerance: 1.5,
    });
    assert.ok(Math.abs(state.zoom - zoom) < 0.03, `zoom ${zoom} applied (${state.zoom})`);
    await settle(`zoom ${zoom} normal connection`, normalIds, {
      start: true,
      tolerance: 1.5,
    });
  }

  // Panning keeps graph-space anchors attached.
  const viewport = page.locator('.graph-scroll');
  const beforePan = await viewport.evaluate((el) => [el.scrollLeft, el.scrollTop]);
  await viewport.evaluate((el) => {
    el.scrollLeft += 90;
    el.scrollTop += 45;
  });
  await page.waitForTimeout(100);
  const afterPan = await viewport.evaluate((el) => [el.scrollLeft, el.scrollTop]);
  assert.notDeepEqual(afterPan, beforePan, 'graph viewport panned');
  await settle('pan while collapsed', wireIds, { rowSelector, tolerance: 1.5 });
  await viewport.evaluate((el) => el.scrollTo(0, 0));
  await page.waitForTimeout(100);
  await settle('pan restored before node drag', wireIds, { rowSelector, tolerance: 1.5 });

  // Node drag while the row is closed: intermediate and committed geometry.
  await page.keyboard.down('Control');
  const before = await page.evaluate(
    (id) => window.nect.document.layers[0].nodes.find((n) => n.id === id).position,
    ids.value,
  );
  const valueHead = await page
    .locator(`.graph .node[data-id="${ids.value}"] .node-head strong`)
    .boundingBox();
  assert.equal(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.closest('.node')?.dataset.id,
      { x: valueHead.x + valueHead.width / 2, y: valueHead.y + valueHead.height / 2 },
    ),
    ids.value,
    'Value header is unobstructed for dragging',
  );
  await page.mouse.move(valueHead.x + valueHead.width / 2, valueHead.y + valueHead.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    valueHead.x + valueHead.width / 2,
    valueHead.y + valueHead.height / 2 + 110,
    {
      steps: 8,
    },
  );
  const valuePreview = await page.evaluate((id) => {
    const card = document.querySelector(`.graph .node[data-id="${id}"]`);
    return [parseFloat(card.style.left), parseFloat(card.style.top)];
  }, ids.value);
  assert.ok(
    Math.hypot(valuePreview[0] - before[0], valuePreview[1] - before[1]) > 40,
    'Value node drag preview follows the pointer',
  );
  await settle('Value node drag preview', wireIds, {
    rowSelector,
    tolerance: 1.5,
  });
  await page.mouse.up();
  await page.keyboard.up('Control');
  await page.waitForFunction(
    ({ id, before }) => {
      const n = window.nect.document.layers[0].nodes.find((item) => item.id === id);
      return Math.hypot(n.position[0] - before[0], n.position[1] - before[1]) > 40;
    },
    { id: ids.value, before },
  );
  const afterValueDrag = await settle('Value node drag committed', wireIds, {
    rowSelector,
    tolerance: 1.5,
  });
  assert.equal(afterValueDrag.inputVisible, true, 'render restores the active row');

  // Move the Tangent Path card itself while Circle 2 is closed.
  await clickSummary(ids.tangent, rowSelector, false);
  await settle('collapsed before Tangent Path drag', wireIds, { rowSelector });
  const tangentHead = await page.locator(`${nodeSel} .node-head strong`).boundingBox();
  const oldTangent = await page.evaluate(
    (id) => window.nect.document.layers[0].nodes.find((n) => n.id === id).position,
    ids.tangent,
  );
  await page.keyboard.down('Control');
  assert.equal(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.closest('.node')?.dataset.id,
      {
        x: tangentHead.x + tangentHead.width / 2,
        y: tangentHead.y + tangentHead.height / 2,
      },
    ),
    ids.tangent,
    'Tangent Path header is unobstructed for dragging',
  );
  await page.mouse.move(
    tangentHead.x + tangentHead.width / 2,
    tangentHead.y + tangentHead.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(tangentHead.x + tangentHead.width / 2 - 70, tangentHead.y + 45, {
    steps: 8,
  });
  const tangentPreview = await page.evaluate((id) => {
    const card = document.querySelector(`.graph .node[data-id="${id}"]`);
    return [parseFloat(card.style.left), parseFloat(card.style.top)];
  }, ids.tangent);
  assert.ok(
    Math.hypot(tangentPreview[0] - oldTangent[0], tangentPreview[1] - oldTangent[1]) > 30,
    'Tangent Path drag preview follows the pointer',
  );
  await settle('Tangent Path drag preview', wireIds, {
    rowSelector,
    tolerance: 1.5,
  });
  await page.mouse.up();
  await page.keyboard.up('Control');
  await page.waitForFunction(
    ({ id, oldTangent }) => {
      const n = window.nect.document.layers[0].nodes.find((item) => item.id === id);
      return Math.hypot(n.position[0] - oldTangent[0], n.position[1] - oldTangent[1]) > 30;
    },
    { id: ids.tangent, oldTangent },
  );
  await settle('Tangent Path drag committed', wireIds, { rowSelector, tolerance: 1.5 });
  await settle('normal connection after navigation', normalIds, { start: true });

  // Node-body collapse: input wire snaps to the header left edge.
  await page.locator(`${nodeSel} [data-collapse="${ids.tangent}"]`).click();
  await page.waitForFunction(
    (id) => document.querySelector(`.graph .node[data-id="${id}"]`).classList.contains('collapsed'),
    ids.tangent,
  );
  const nodeCollapsed = await settle('Tangent Path node collapsed', wireIds, {
    rowSelector,
    tolerance: 1.5,
  });
  assert.equal(nodeCollapsed.collapsed, true);
  assert.equal(nodeCollapsed.inputVisible, true, 'compact sockets stay visible below the header');
  near(
    nodeCollapsed.wire.screenEnd,
    [nodeCollapsed.headRect.left, nodeCollapsed.headRect.cy],
    1.25,
    'Tangent Path header left edge',
    nodeCollapsed,
  );
  const compactDistance = Math.hypot(
    nodeCollapsed.wire.screenEnd[0] - nodeCollapsed.inputRect.cx,
    nodeCollapsed.wire.screenEnd[1] - nodeCollapsed.inputRect.cy,
  );
  assert.ok(compactDistance > 10, 'collapsed node ignores the lower compact socket position');
  await setZoom(0.66);
  await settle('collapsed node at 66% zoom', wireIds, { rowSelector, tolerance: 1.5 });
  await setZoom(1);
  await settle('collapsed node restored to 100%', wireIds, { rowSelector, tolerance: 1.5 });

  // Collapsing the source keeps its output on the header right edge.
  await page.locator(`.graph .node[data-id="${ids.value}"] [data-collapse="${ids.value}"]`).click();
  await page.waitForFunction(
    (id) => document.querySelector(`.graph .node[data-id="${id}"]`).classList.contains('collapsed'),
    ids.value,
  );
  const sourceCollapsed = await settle('source node collapsed', wireIds, {
    rowSelector,
    tolerance: 1.5,
  });
  assert.equal(sourceCollapsed.sourceCollapsed, true);
  near(
    sourceCollapsed.wire.screenStart,
    [sourceCollapsed.sourceOutputRect.cx, sourceCollapsed.sourceOutputRect.cy],
    1.25,
    'collapsed source output right edge',
    sourceCollapsed,
  );
  await page.screenshot({ path: join(output, 'node-collapsed.png'), fullPage: true });

  // Re-expanding both nodes restores socket geometry.
  await page.locator(`.graph .node[data-id="${ids.value}"] [data-collapse="${ids.value}"]`).click();
  await page.locator(`${nodeSel} [data-collapse="${ids.tangent}"]`).click();
  await page.waitForFunction(
    ({ tangent, value }) =>
      !document
        .querySelector(`.graph .node[data-id="${tangent}"]`)
        .classList.contains('collapsed') &&
      !document.querySelector(`.graph .node[data-id="${value}"]`).classList.contains('collapsed'),
    ids,
  );
  const reexpanded = await settle('nodes re-expanded', wireIds, { rowSelector });
  assert.equal(reexpanded.collapsed, false);
  assert.equal(reexpanded.inputVisible, true);
  near(
    reexpanded.wire.screenEnd,
    [reexpanded.inputRect.cx, reexpanded.inputRect.cy],
    1.25,
    're-expanded socket center',
    reexpanded,
  );

  // Add, reorder and delete circles while the connection stays live.
  await page.locator(`${nodeSel} [data-tangent-action="add"]`).click();
  await page.waitForFunction(
    ({ tangent }) =>
      window.nect.document.layers[0].nodes.find((item) => item.id === tangent).tangentCircleIds
        .length === 4 &&
      document.querySelectorAll(`.graph .node[data-id="${tangent}"] [data-tangent-row]`).length ===
        4,
    ids,
  );
  await page.waitForTimeout(80);
  const addedCycle = await settle('after adding a circle', wireIds, { rowSelector });
  assert.equal(addedCycle.open, false);
  const addedId = await page.evaluate(
    (id) =>
      window.nect.document.layers[0].nodes
        .find((item) => item.id === id)
        .tangentCircleIds.find((circle) => !['c1', 'c2', 'c3'].includes(circle)),
    ids.tangent,
  );
  await page.locator(`${nodeSel} [data-tangent-select="c2"]`).click();
  await page.waitForFunction(
    ({ tangent }) =>
      document.querySelector(`.graph .node[data-id="${tangent}"] [data-tangent-row="c2"]`).open,
    ids,
  );
  await settle('selecting Circle 2 after add', wireIds, { rowSelector });
  await page.locator(`${nodeSel} [data-tangent-action="up"][data-tangent-id="c2"]`).click();
  await page.waitForFunction(
    ({ tangent }) =>
      window.nect.document.layers[0].nodes.find((item) => item.id === tangent)
        .tangentCircleIds[0] === 'c2' &&
      document.querySelector(`.graph .node[data-id="${tangent}"] [data-tangent-row]`)?.dataset
        .tangentRow === 'c2',
    ids,
  );
  await page.waitForTimeout(80);
  const reordered = await settle('after reordering Circle 2', wireIds, { rowSelector });
  assert.equal(reordered.open, true);
  near(
    reordered.wire.screenEnd,
    [reordered.inputRect.cx, reordered.inputRect.cy],
    1.25,
    'reordered Circle 2 socket center',
    reordered,
  );
  await page.locator(`${nodeSel} [data-tangent-select="${addedId}"]`).click();
  await page.waitForFunction(
    ({ tangent, addedId }) =>
      document.querySelector(`.graph .node[data-id="${tangent}"] [data-tangent-row="${addedId}"]`)
        ?.open,
    { tangent: ids.tangent, addedId },
  );
  await page
    .locator(`${nodeSel} [data-tangent-action="delete"][data-tangent-id="${addedId}"]`)
    .click();
  await page.waitForFunction(
    ({ tangent }) =>
      window.nect.document.layers[0].nodes.find((item) => item.id === tangent).tangentCircleIds
        .length === 3 &&
      document.querySelectorAll(`.graph .node[data-id="${tangent}"] [data-tangent-row]`).length ===
        3,
    ids,
  );
  await page.waitForTimeout(80);
  await settle('after deleting the extra circle', wireIds, { rowSelector });
  assert.equal(
    await page.evaluate(
      ({ tangent, value }) =>
        window.nect.document.layers[0].nodes.find((item) => item.id === tangent).params
          .circle_c2_radius.source === value,
      { tangent: ids.tangent, value: ids.value },
    ),
    true,
    'the Value connection survived add/reorder/delete',
  );

  // Generic non-Tangent disclosure: a Curve point row and its node header.
  const curveIds = await page.evaluate(async () => {
    const { blankDocument, node, connect } = await import('/src/core.js');
    const doc = blankDocument();
    const layer = doc.layers[0];
    const vector = node('Vector', 40, 60),
      curve = node('Curve', 420, 60),
      out = node('Output', 940, 60);
    const pointId = curve.points[0].id;
    layer.nodes = [vector, curve, out];
    layer.output = out.id;
    connect(layer, vector.id, curve.id, pointId + '.position');
    connect(layer, curve.id, out.id, 'path');
    window.nect.load(JSON.stringify(doc));
    return {
      source: vector.id,
      vector: vector.id,
      target: curve.id,
      curve: curve.id,
      out: out.id,
      key: pointId + '.position',
      pointId,
      rowSelector: `[data-point-row="${pointId}"]`,
      curvePath: { source: curve.id, target: out.id, key: 'path' },
    };
  });
  const curveWire = { source: curveIds.source, target: curveIds.curve, key: curveIds.key };
  const curveNodeSel = `.graph .node[data-id="${curveIds.curve}"]`;
  await page.waitForFunction(
    ({ out }) =>
      [...document.querySelectorAll('.wire')].some((el) => el.dataset.wireTarget === out),
    curveIds,
  );
  await page.waitForTimeout(120);
  await page.locator(`${curveNodeSel} [data-point-panel-mode="${curveIds.curve}"]`).click();
  await page.waitForFunction(
    (id) =>
      document.querySelectorAll(`.graph .node[data-id="${id}"] details[data-point-row]`).length > 0,
    curveIds.curve,
  );
  const curvePointRow = page.locator(`${curveNodeSel} ${curveIds.rowSelector} > summary`);
  await curvePointRow.scrollIntoViewIfNeeded();
  const curveOpen = await settle('Curve point row expanded', curveWire, {
    rowSelector: curveIds.rowSelector,
  });
  assert.equal(curveOpen.open, true);
  await clickSummary(curveIds.curve, curveIds.rowSelector, false);
  const curveClosed = await settle('Curve point row collapsed', curveWire, {
    rowSelector: curveIds.rowSelector,
  });
  assert.equal(curveClosed.open, false);
  assert.equal(curveClosed.inputVisible, false);
  near(
    curveClosed.wire.screenEnd,
    [curveClosed.summaryRect.left, curveClosed.summaryRect.cy],
    1.25,
    'Curve point row left edge',
    curveClosed,
  );
  await page.screenshot({ path: join(output, 'curve-point-collapsed.png'), fullPage: true });
  await clickSummary(curveIds.curve, curveIds.rowSelector, true);
  const curveExpanded = await settle('Curve point row re-expanded', curveWire, {
    rowSelector: curveIds.rowSelector,
  });
  assert.equal(curveExpanded.inputVisible, true);
  near(
    curveExpanded.wire.screenEnd,
    [curveExpanded.inputRect.cx, curveExpanded.inputRect.cy],
    1.25,
    'Curve point socket center',
    curveExpanded,
  );
  await page.locator(`${curveNodeSel} [data-collapse="${curveIds.curve}"]`).click();
  await page.waitForFunction(
    (id) => document.querySelector(`.graph .node[data-id="${id}"]`).classList.contains('collapsed'),
    curveIds.curve,
  );
  const curveNodeCollapsed = await settle('Curve node collapsed', curveWire, {
    rowSelector: curveIds.rowSelector,
  });
  near(
    curveNodeCollapsed.wire.screenEnd,
    [curveNodeCollapsed.headRect.left, curveNodeCollapsed.headRect.cy],
    1.25,
    'Curve header left edge',
    curveNodeCollapsed,
  );
  await page.locator(`${curveNodeSel} [data-collapse="${curveIds.curve}"]`).click();
  await settle('Curve node re-expanded', curveWire, { rowSelector: curveIds.rowSelector });

  // Collapsing the Output card anchors its Path input at the header left edge.
  await page
    .locator(`.graph .node[data-id="${curveIds.out}"] [data-collapse="${curveIds.out}"]`)
    .click();
  await page.waitForFunction(
    (id) => document.querySelector(`.graph .node[data-id="${id}"]`).classList.contains('collapsed'),
    curveIds.out,
  );
  const outputCollapsed = await settle('Output node collapsed', curveIds.curvePath, {
    start: true,
  });
  assert.equal(outputCollapsed.collapsed, true);
  near(
    outputCollapsed.wire.screenEnd,
    [outputCollapsed.headRect.left, outputCollapsed.headRect.cy],
    1.25,
    'Output header left edge',
    outputCollapsed,
  );
  await page
    .locator(`.graph .node[data-id="${curveIds.out}"] [data-collapse="${curveIds.out}"]`)
    .click();
  await settle('Output node re-expanded', curveIds.curvePath, { start: true });

  assert.deepEqual(errors, []);
  const receipt = {
    status: 'PASS',
    checks: [
      'Value -> Tangent Path Circle 2 connection via real pointer drag',
      'collapsed Circle 2 row anchors at row left edge (stale hidden input ignored)',
      're-expanded Circle 2 row returns to parameter socket center',
      'zoom 66% / 150% / 100% and pan preserve anchors',
      'Value and Tangent Path node drag preview and commit preserve anchors',
      'collapsed Tangent Path node anchors at header left edge',
      'collapsed source keeps output at header right edge',
      'add / reorder / delete Circle keeps Circle 2 wiring',
      'Curve point row disclosure and Curve node collapse',
      'Output node collapse anchors Path input at header left edge',
    ],
    views: ['circle2-collapsed.png', 'node-collapsed.png', 'curve-point-collapsed.png'],
    browserErrors: errors,
  };
  await writeFile(join(output, 'result.json'), JSON.stringify(receipt, null, 2) + '\n');
  console.log(JSON.stringify(receipt));
} finally {
  await browser.close();
}
