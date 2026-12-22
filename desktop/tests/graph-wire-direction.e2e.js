import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { activateBoundaryCommand } from './helpers/boundary-controls.js';

const base = process.env.BASE_URL || 'http://127.0.0.1:5173/';
const output = 'test-results/graph-wire-direction';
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
  viewport: { width: 1600, height: 1500 },
  deviceScaleFactor: 1.25,
});
page.setDefaultTimeout(8000);
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('dialog', (dialog) => dialog.accept());

await page.goto(base);
await page.waitForFunction(() => !!window.nect);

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
    const dpr = await page.evaluate(() => window.devicePixelRatio || 1);
    const delta = Math.round((-Math.log(target) / 0.002) * dpr);
    await page.mouse.move(box.x + 45, box.y + box.height - 45);
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, delta);
    await page.keyboard.up('Control');
    await page.waitForFunction((wanted) => {
      const graph = document.querySelector('.graph');
      const zoom = new DOMMatrixReadOnly(getComputedStyle(graph).transform).a;
      return Math.abs(zoom - wanted) < 0.025;
    }, target);
    await page.waitForTimeout(80);
  }
  await closeGraphControls();
}

async function settleWires(count) {
  await page.waitForFunction(
    (expected) => document.querySelectorAll('.wire:not(.wire-preview)').length === expected,
    count,
  );
  await page.waitForTimeout(120);
}

async function inspect() {
  return page.evaluate(() => {
    const graph = document.querySelector('.graph');
    const graphRect = graph.getBoundingClientRect();
    const zoom = new DOMMatrixReadOnly(getComputedStyle(graph).transform).a;
    const toLocal = (x, y) => [(x - graphRect.left) / zoom, (y - graphRect.top) / zoom];
    const center = (r) => [r.left + r.width / 2, r.top + r.height / 2];
    const nodes = [...document.querySelectorAll('.graph .node')].map((el) => {
      const r = el.getBoundingClientRect();
      return {
        id: el.dataset.id,
        title: el.querySelector('strong')?.textContent,
        collapsed: el.classList.contains('collapsed'),
        rect: {
          left: (r.left - graphRect.left) / zoom,
          top: (r.top - graphRect.top) / zoom,
          right: (r.right - graphRect.left) / zoom,
          bottom: (r.bottom - graphRect.top) / zoom,
        },
        header: (() => {
          const hr = el.querySelector('.node-head')?.getBoundingClientRect();
          if (!hr) return null;
          const [x, y] = toLocal(hr.left, hr.top + hr.height / 2);
          return { x, y };
        })(),
        sockets: [...el.querySelectorAll('.socket')].map((socket) => {
          const sr = socket.getBoundingClientRect();
          const [x, y] = toLocal(...center(sr));
          return {
            cls: socket.className,
            key: socket.closest('.field')?.dataset.key || null,
            center: [x, y],
            source: socket.dataset.source || null,
          };
        }),
      };
    });
    const wires = [...document.querySelectorAll('.wire:not(.wire-preview)')].map((wire) => {
      const marker = wire.getAttribute('marker-end') || '';
      const length = wire.getTotalLength();
      const matrix = wire.getScreenCTM();
      const toScreen = (point) => [
        point.x * matrix.a + point.y * matrix.c + matrix.e,
        point.x * matrix.b + point.y * matrix.d + matrix.f,
      ];
      const start = wire.getPointAtLength(0);
      const end = wire.getPointAtLength(length);
      const tailStart = length >= 12 ? wire.getPointAtLength(length - 12) : null;
      const samples = [];
      const steps = Math.max(24, Math.ceil(length));
      for (let i = 0; i <= steps; i++) {
        const point = wire.getPointAtLength((length * i) / steps);
        samples.push([point.x, point.y]);
      }
      const tailSamples = [];
      if (tailStart) {
        for (let i = 0; i <= 24; i++) {
          const point = wire.getPointAtLength(length - 12 + (12 * i) / 24);
          tailSamples.push([point.x, point.y]);
        }
      }
      return {
        source: wire.dataset.wireSource,
        target: wire.dataset.wireTarget,
        key: wire.dataset.wireKey,
        marker,
        length,
        start: [start.x, start.y],
        end: [end.x, end.y],
        screenStart: toScreen(start),
        screenEnd: toScreen(end),
        tailStart: tailStart ? [tailStart.x, tailStart.y] : null,
        tailSamples,
        samples,
      };
    });
    const rows = [...document.querySelectorAll('.graph details[data-tangent-row]')].map((el) => {
      const summary = el.querySelector(':scope > summary')?.getBoundingClientRect();
      return {
        row: el.dataset.tangentRow,
        open: el.open,
        summary: summary ? toLocal(summary.left, summary.top + summary.height / 2) : null,
      };
    });
    return { nodes, wires, rows, zoom, graphRect: { left: graphRect.left, top: graphRect.top } };
  });
}

function assertStraightTail(wire, label) {
  assert.ok(wire.tailStart, `${label}: wire is long enough for the marker offset`);
  assert.equal(wire.tailSamples.length, 25, `${label}: tail length 12px`);
  const [ex, ey] = wire.end;
  const [sx, sy] = wire.tailStart;
  const length = Math.hypot(ex - sx, ey - sy);
  assert.ok(Math.abs(length - 12) < 0.02, `${label}: lead length ${length}`);
  for (const [px, py] of wire.tailSamples) {
    const deviation = Math.abs((ex - sx) * (py - sy) - (ey - sy) * (px - sx)) / length;
    assert.ok(
      deviation < 0.02,
      `${label}: last 12px must be straight for the arrow, deviation ${deviation}`,
    );
  }
  return [(ex - sx) / length, (ey - sy) / length];
}

function wireBetween(state, source, target, key) {
  const wire = state.wires.find(
    (item) => item.source === source && item.target === target && item.key === key,
  );
  assert.ok(wire, `wire ${key} from ${source} to ${target} exists`);
  return wire;
}

function nodeById(state, id) {
  const node = state.nodes.find((item) => item.id === id);
  assert.ok(node, `node ${id} exists`);
  return node;
}

// --- Close lateral gap with Boolean A/B sockets (owner's repro) ---
const closeIds = await page.evaluate(async () => {
  const { blankDocument, node, connect } = await import('/src/core.js');
  const doc = blankDocument();
  const layer = doc.layers[0];
  const source = node('Rectangle', 80, 80);
  const boolean = node('Boolean', 80 + 264 + 24, 65);
  const output = node('Output', 80 + 264 + 24 + 300, 65);
  layer.nodes = [source, boolean, output];
  layer.output = output.id;
  connect(layer, source.id, boolean.id, 'a');
  connect(layer, source.id, boolean.id, 'b');
  connect(layer, boolean.id, output.id, 'path');
  window.nect.load(JSON.stringify(doc));
  return { source: source.id, boolean: boolean.id, output: output.id };
});
await settleWires(3);
let state = await inspect();
const closeSource = nodeById(state, closeIds.source);
const closeBoolean = nodeById(state, closeIds.boolean);
const closeOutput = nodeById(state, closeIds.output);
const sourceOutput = closeSource.sockets.find((socket) => socket.cls.includes('output'));
assert.ok(sourceOutput, 'source output socket is visible');
for (const key of ['a', 'b']) {
  const wire = wireBetween(state, closeIds.source, closeIds.boolean, key);
  assert.equal(wire.marker, 'url(#graph-wire-direction)');
  const targetSocket = closeBoolean.sockets.find((socket) => socket.key === key);
  assert.ok(targetSocket, `${key} input socket is visible`);
  assert.ok(
    Math.hypot(wire.end[0] - targetSocket.center[0], wire.end[1] - targetSocket.center[1]) < 0.05,
    `${key}: wire ends at the socket center`,
  );
  assert.ok(
    Math.hypot(wire.start[0] - sourceOutput.center[0], wire.start[1] - sourceOutput.center[1]) <
      0.05,
    `${key}: wire starts at the output socket center`,
  );
  const [ux, uy] = assertStraightTail(wire, `close ${key}`);
  assert.ok(ux > 0, `${key}: arrow approaches the socket from the left half-plane`);
  assert.ok(
    Math.abs(Math.atan2(uy, ux)) <= (75 * Math.PI) / 180 + 0.01,
    `${key}: arrival stays within 75 degrees`,
  );
  const baseCenter = [wire.end[0] - 12 * ux, wire.end[1] - 12 * uy];
  const baseMinX = baseCenter[0] - 3 * Math.abs(uy),
    baseMaxX = baseCenter[0] + 3 * Math.abs(uy);
  assert.ok(
    baseMinX >= closeSource.rect.right - 0.05,
    `${key}: arrow base clears the source card (${baseMinX} vs ${closeSource.rect.right})`,
  );
  assert.ok(
    baseMaxX <= closeBoolean.rect.left + 0.05,
    `${key}: arrow base clears the target card (${baseMaxX} vs ${closeBoolean.rect.left})`,
  );
  for (const [x, y] of wire.samples) {
    assert.ok(
      x >= closeSource.rect.right - 0.1 && x <= closeBoolean.rect.left + 0.1,
      `${key}: curve remains inside the card gap (${x})`,
    );
    assert.ok(y >= closeSource.rect.top && y <= closeBoolean.rect.bottom + 0.1);
  }
}
const normalWire = wireBetween(state, closeIds.boolean, closeIds.output, 'path');
const normalDir = assertStraightTail(normalWire, 'Boolean -> Output');
assert.ok(normalDir[0] > 0.5 && Math.abs(normalDir[1]) < 0.9);
await page.screenshot({ path: join(output, 'close-gap.png'), fullPage: true });

// Collapse the Boolean node: the endpoint stays on the header left edge and
// the edge marker tip reaches the card border instead of floating outside a
// socket that is no longer rendered.
await page.evaluate(
  ({ layerId, nodeId }) => {
    window.nect.dispatch({
      ...window.nect.commandState,
      type: 'set-node-settings',
      payload: { layerId, nodeId, settings: { collapsed: true } },
    });
  },
  {
    layerId: await page.evaluate(() => window.nect.document.layers[0].id),
    nodeId: closeIds.boolean,
  },
);
await page.waitForTimeout(150);
state = await inspect();
const collapsedBoolean = nodeById(state, closeIds.boolean);
assert.equal(collapsedBoolean.collapsed, true);
for (const key of ['a', 'b']) {
  const wire = wireBetween(state, closeIds.source, closeIds.boolean, key);
  assert.equal(wire.marker, 'url(#graph-wire-direction-header)');
  assert.ok(
    Math.hypot(wire.end[0] - collapsedBoolean.header.x, wire.end[1] - collapsedBoolean.header.y) <
      0.05,
    `${key}: collapsed wire ends on the header left edge`,
  );
  const [ux, uy] = assertStraightTail(wire, `collapsed ${key}`);
  // Header marker refX=9: base sits 8px back and the tip lands 1px left of the
  // anchor, which is the node's outer border.
  const base = [wire.end[0] - 8 * ux, wire.end[1] - 8 * uy];
  assert.ok(wire.tailSamples.some(([x, y]) => Math.hypot(x - base[0], y - base[1]) < 0.05));
  assert.ok(
    Math.hypot(wire.tailSamples.at(-1)[0] - wire.end[0], wire.tailSamples.at(-1)[1] - wire.end[1]) <
      0.02,
  );
}
await page.evaluate(
  ({ layerId, nodeId }) => {
    window.nect.dispatch({
      ...window.nect.commandState,
      type: 'set-node-settings',
      payload: { layerId, nodeId, settings: { collapsed: false } },
    });
  },
  {
    layerId: await page.evaluate(() => window.nect.document.layers[0].id),
    nodeId: closeIds.boolean,
  },
);
await settleWires(3);

// --- Wide normal, steep vertical and reverse wrap-around mix ---
const wideIds = await page.evaluate(async () => {
  const { blankDocument, node, connect } = await import('/src/core.js');
  const doc = blankDocument();
  const layer = doc.layers[0];
  const rectangle = node('Rectangle', 60, 40);
  const fill = node('Fill', 60 + 264 + 150, 40);
  const output = node('Output', 60 + 264 + 150 + 264 + 190, 110);
  const ellipse = node('Ellipse', 60, 350);
  const boolean = node('Boolean', 60 + 264 + 150, 500);
  const target = node('Fill', 860, 470);
  const source = node('Rectangle', 1280, 500);
  layer.nodes = [rectangle, fill, output, ellipse, boolean, target, source];
  layer.output = output.id;
  connect(layer, rectangle.id, fill.id, 'path');
  connect(layer, fill.id, output.id, 'path');
  connect(layer, ellipse.id, boolean.id, 'a');
  connect(layer, source.id, target.id, 'path');
  window.nect.load(JSON.stringify(doc));
  return {
    rectangle: rectangle.id,
    fill: fill.id,
    output: output.id,
    ellipse: ellipse.id,
    boolean: boolean.id,
    target: target.id,
    source: source.id,
  };
});
await settleWires(4);
state = await inspect();
for (const [from, to, label, key] of [
  [wideIds.rectangle, wideIds.fill, 'normal horizontal', 'path'],
  [wideIds.fill, wideIds.output, 'normal diagonal', 'path'],
  [wideIds.ellipse, wideIds.boolean, 'steep vertical', 'a'],
]) {
  const wire = wireBetween(state, from, to, key);
  const fromNode = nodeById(state, from),
    toNode = nodeById(state, to),
    fromSocket = fromNode.sockets.find((socket) => socket.cls.includes('output')),
    toSocket =
      toNode.sockets.find((socket) => socket.key === 'path' && socket.cls.includes('input')) ||
      toNode.sockets.find((socket) => socket.key === 'a' && socket.cls.includes('input'));
  assert.ok(
    Math.hypot(wire.start[0] - fromSocket.center[0], wire.start[1] - fromSocket.center[1]) < 0.05,
    `${label}: starts at output socket`,
  );
  assert.ok(
    Math.hypot(wire.end[0] - toSocket.center[0], wire.end[1] - toSocket.center[1]) < 0.05,
    `${label}: ends at input socket`,
  );
  const [ux, uy] = assertStraightTail(wire, label);
  assert.ok(ux > 0.99 && Math.abs(uy) < 0.05, `${label}: horizontal lead into the socket`);
}
const reverse = wireBetween(state, wideIds.source, wideIds.target, 'path');
const reverseSource = nodeById(state, wideIds.source),
  reverseTarget = nodeById(state, wideIds.target);
const reverseSourceSocket = reverseSource.sockets.find((socket) => socket.cls.includes('output'));
const reverseTargetSocket = reverseTarget.sockets.find((socket) => socket.key === 'path');
assert.ok(
  Math.hypot(
    reverse.start[0] - reverseSourceSocket.center[0],
    reverse.start[1] - reverseSourceSocket.center[1],
  ) < 0.05,
  'reverse wire starts at the output socket',
);
assert.ok(
  Math.hypot(
    reverse.end[0] - reverseTargetSocket.center[0],
    reverse.end[1] - reverseTargetSocket.center[1],
  ) < 0.05,
  'reverse wire ends at the target socket',
);
const reverseDir = assertStraightTail(reverse, 'reverse wrap');
assert.ok(
  reverseDir[0] > 0.999 && Math.abs(reverseDir[1]) < 0.01,
  'reverse final lead is horizontal',
);
assert.ok(
  reverse.samples.every(
    ([x, y]) =>
      !(
        x > reverseSource.rect.left + 2 &&
        x < reverseSource.rect.right - 2 &&
        y > reverseSource.rect.top + 2 &&
        y < reverseSource.rect.bottom - 2
      ),
  ),
  'reverse wire never tunnels through the source card',
);
assert.ok(
  reverse.samples.every(
    ([x, y]) =>
      !(
        x > reverseTarget.rect.left + 2 &&
        x < reverseTarget.rect.right - 2 &&
        y > reverseTarget.rect.top + 2 &&
        y < reverseTarget.rect.bottom - 2
      ),
  ),
  'reverse wire never tunnels through the target card',
);
await page.screenshot({ path: join(output, 'wide-and-backward.png'), fullPage: true });

// --- Live drag preview across 50 / 100 / 150% zoom ---
const previewIds = await page.evaluate(async () => {
  const { blankDocument, node, connect } = await import('/src/core.js');
  const doc = blankDocument();
  const layer = doc.layers[0];
  const source = node('Rectangle', 80, 80);
  const boolean = node('Boolean', 80 + 264 + 24, 65);
  const out = node('Output', 80 + 264 + 24 + 300, 65);
  layer.nodes = [source, boolean, out];
  layer.output = out.id;
  connect(layer, source.id, boolean.id, 'a');
  connect(layer, boolean.id, out.id, 'path');
  window.nect.load(JSON.stringify(doc));
  return { source: source.id, boolean: boolean.id };
});
await settleWires(2);
const previewChecks = [];
for (const zoom of [0.5, 1, 1.5]) {
  await setZoom(zoom);
  await page.evaluate(() => {
    const viewport = document.querySelector('.graph-scroll');
    viewport.scrollLeft = 0;
    viewport.scrollTop = 0;
  });
  await page.waitForTimeout(120);
  const beforeDoc = await page.evaluate(() => JSON.stringify(window.nect.document));
  const sourceBox = await page.locator(`.graph [data-source="${previewIds.source}"]`).boundingBox();
  const targetBox = await page
    .locator(`.graph [data-node="${previewIds.boolean}"][data-key="a"] .socket`)
    .boundingBox();
  assert.ok(sourceBox && targetBox, `zoom ${zoom}: sockets are rendered`);
  const sourcePoint = [sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2];
  const pointer = [targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2];
  await page.mouse.move(...sourcePoint);
  await page.mouse.down();
  await page.waitForFunction(() => document.querySelectorAll('.wire-preview').length === 1);
  await page.mouse.move(...pointer, { steps: 6 });
  await page.waitForTimeout(60);
  const preview = await page.evaluate(() => {
    const element = document.querySelector('.wire-preview');
    const matrix = element.getScreenCTM();
    const length = element.getTotalLength();
    const toScreen = (point) => [
      point.x * matrix.a + point.y * matrix.c + matrix.e,
      point.x * matrix.b + point.y * matrix.d + matrix.f,
    ];
    const end = element.getPointAtLength(length),
      tailStart = element.getPointAtLength(length - 12);
    return {
      d: element.getAttribute('d'),
      screenEnd: toScreen(end),
      screenStart: toScreen(element.getPointAtLength(0)),
      tailStart: toScreen(tailStart),
      tailEnd: toScreen(end),
      tailSample: toScreen(element.getPointAtLength(length - 6)),
    };
  });
  assert.ok(
    Math.hypot(preview.screenStart[0] - sourcePoint[0], preview.screenStart[1] - sourcePoint[1]) <
      1.5,
    `zoom ${zoom}: preview starts at the source socket`,
  );
  assert.ok(
    Math.hypot(preview.screenEnd[0] - pointer[0], preview.screenEnd[1] - pointer[1]) < 1.5,
    `zoom ${zoom}: preview ends at the pointer`,
  );
  const tailLength = Math.hypot(
    preview.tailEnd[0] - preview.tailStart[0],
    preview.tailEnd[1] - preview.tailStart[1],
  );
  assert.ok(
    Math.abs(tailLength - 12 * zoom) < 0.25,
    `zoom ${zoom}: preview tail scales with the graph (${tailLength})`,
  );
  const deviation =
    Math.abs(
      (preview.tailEnd[0] - preview.tailStart[0]) * (preview.tailSample[1] - preview.tailStart[1]) -
        (preview.tailEnd[1] - preview.tailStart[1]) *
          (preview.tailSample[0] - preview.tailStart[0]),
    ) / Math.max(tailLength, 1e-6);
  assert.ok(deviation < 0.2, `zoom ${zoom}: preview tail is straight (${deviation})`);
  assert.match(preview.d, /L[^L]+$/);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await page.waitForFunction(() => document.querySelectorAll('.wire-preview').length === 0);
  assert.equal(
    await page.evaluate(() => JSON.stringify(window.nect.document)),
    beforeDoc,
    `zoom ${zoom}: cancelled drag leaves authored state unchanged`,
  );
  previewChecks.push({ zoom, tailLength, deviation });
}

assert.deepEqual(errors, []);
const receipt = {
  status: 'PASS',
  checks: [
    'close lateral Boolean A/B wires: exact socket anchors, straight 12px lead, arrow aligned and inside gap',
    'normal horizontal/diagonal/steep wires: straight lead, exact endpoints, horizontal tail where expected',
    'reverse connection wraps around both cards without entering their interiors, horizontal lead',
    'collapsed node uses header anchor and edge marker with tip reaching the card border',
    'live preview starts at source socket, ends at pointer, straight tail at 50/100/150% zoom and cancels cleanly',
  ],
  previewChecks,
  browserErrors: errors,
};
await writeFile(join(output, 'result.json'), JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify(receipt));
await browser.close();
