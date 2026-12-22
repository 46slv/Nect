import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { Window } from 'happy-dom';
import { blankDocument, connect, node, serialize } from '../src/core.js';
import { tangentCircleParameters } from '../src/tangent-circles-protocol.js';

test('graph wires keep collapsed-section and collapsed-node anchors through redraws', async (t) => {
  const win = new Window({ url: 'http://localhost:5173' });
  t.after(() => win.happyDOM.abort());
  win.document.body.innerHTML = '<div id="app"></div>';
  for (const key of ['window', 'document', 'HTMLElement', 'MutationObserver'])
    globalThis[key] = win[key];
  const resizeCallbacks = new Set();
  win.ResizeObserver = class {
    constructor(callback) {
      this.callback = callback;
    }
    observe() {
      resizeCallbacks.add(this.callback);
    }
    disconnect() {
      resizeCallbacks.delete(this.callback);
    }
  };
  const frames = new Map();
  let nextFrame = 0;
  globalThis.requestAnimationFrame = win.requestAnimationFrame = (callback) => {
    frames.set(++nextFrame, callback);
    return nextFrame;
  };
  win.cancelAnimationFrame = (id) => frames.delete(id);
  const flush = () => {
    for (let round = 0; round < 6; round++) {
      const jobs = [...frames.values()];
      frames.clear();
      if (!jobs.length) break;
      jobs.forEach((callback) => callback(0));
    }
  };
  for (const [key, read] of Object.entries({
    offsetLeft: (el) => parseFloat(el.style.left) || 0,
    offsetTop: (el) => parseFloat(el.style.top) || 0,
    offsetWidth: (el) => parseFloat(el.style.width) || 264,
    offsetHeight: (el) => (el.classList?.contains('collapsed') ? 100 : 220),
    clientWidth: () => 800,
    clientHeight: () => 300,
  }))
    Object.defineProperty(win.HTMLElement.prototype, key, {
      configurable: true,
      get() {
        return read(this);
      },
    });
  const $ = (selector) => win.document.querySelector(selector);
  const scroll = { left: 0, top: 0 };
  const graphRect = () => {
    const graph = $('.graph');
    if (!graph) return { x: 0, y: 0, left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 };
    const zoom = Number(graph.style.transform.match(/scale\(([^)]+)\)/)?.[1] || 1);
    const left = parseFloat(graph.style.left) - scroll.left,
      top = parseFloat(graph.style.top) - scroll.top;
    const width = parseFloat(graph.style.width) * zoom,
      height = parseFloat(graph.style.height) * zoom;
    return { x: left, y: top, left, top, width, height, right: left + width, bottom: top + height };
  };
  win.HTMLElement.prototype.getBoundingClientRect = function () {
    const rect = (left, top, width, height) => ({
      x: left,
      y: top,
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
    });
    const graph = $('.graph');
    if (!graph) return rect(0, 0, 0, 0);
    if (this.matches('.graph')) return graphRect();
    if (this.matches('.graph-scroll')) return rect(0, 0, 800, 300);
    const nodeEl = this.closest('.node');
    if (!nodeEl) return rect(0, 0, 0, 0);
    const zoom = Number(graph.style.transform.match(/scale\(([^)]+)\)/)?.[1] || 1);
    const g = graphRect();
    const nLeft = parseFloat(nodeEl.style.left) || 0,
      nTop = parseFloat(nodeEl.style.top) || 0,
      nWidth = parseFloat(nodeEl.style.width) || 264;
    const collapsed = nodeEl.classList.contains('collapsed');
    const box = (left, top, width, height) =>
      rect(g.left + left * zoom, g.top + top * zoom, width * zoom, height * zoom);
    const headHeight = collapsed ? 30 : 38;
    if (this.matches('.node')) return box(nLeft, nTop, nWidth, collapsed ? 100 : 220);
    if (this.matches('.node-head')) return box(nLeft + 1, nTop + 1, nWidth - 2, headHeight);
    const row = this.closest('[data-tangent-row]');
    if (this.matches('summary') && row) {
      const index = [...nodeEl.querySelectorAll('[data-tangent-row]')].indexOf(row);
      return box(nLeft + 10, nTop + 70 + index * 42, nWidth - 20, 30);
    }
    if (this.matches('.socket.output')) {
      const headCenter = nTop + 1 + headHeight / 2;
      return box(nLeft + nWidth - 6, headCenter - 6, 12, 12);
    }
    if (this.matches('.socket.input, .socket.available-input')) {
      const details = this.closest('details.tangent-circle-row');
      if (collapsed) return box(nLeft - 6, nTop + 35, 12, 12);
      if (details) {
        const index = [...nodeEl.querySelectorAll('[data-tangent-row]')].indexOf(details);
        if (!details.open) return box(nLeft - 6, nTop + 260 + index * 40, 12, 12);
        const field = this.closest('.field');
        const fieldIndex = [...details.querySelectorAll('.field')].indexOf(field);
        return box(nLeft - 6, nTop + 70 + index * 42 + 42 + fieldIndex * 34, 12, 12);
      }
      const field = this.closest('.field');
      const fieldIndex = [...nodeEl.querySelectorAll('.field')].indexOf(field);
      return box(nLeft - 6, nTop + 60 + fieldIndex * 34, 12, 12);
    }
    return box(nLeft, nTop, nWidth, 20);
  };
  Object.defineProperty(win.HTMLElement.prototype, 'scrollLeft', {
    configurable: true,
    get() {
      return this.matches('.graph-scroll') ? scroll.left : 0;
    },
    set(value) {
      if (this.matches('.graph-scroll')) scroll.left = value;
    },
  });
  Object.defineProperty(win.HTMLElement.prototype, 'scrollTop', {
    configurable: true,
    get() {
      return this.matches('.graph-scroll') ? scroll.top : 0;
    },
    set(value) {
      if (this.matches('.graph-scroll')) scroll.top = value;
    },
  });
  globalThis.fetch = async () => ({
    ok: true,
    arrayBuffer: async () => {
      const b = await fs.readFile(new URL('../public/fonts/DejaVuSans.ttf', import.meta.url));
      return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
    },
  });
  let source = await fs.readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  source = source
    .replace("import './style.css';", '')
    .replace(
      /from '(\.\/[^']+)'/g,
      (_, p) => `from '${new URL('../src/' + p.slice(2), import.meta.url)}'`,
    );
  assert.match(source, /function drawWires\(\) \{/);
  source = source.replace('function drawWires() {', 'function drawWires() { window.anchorDraws++;');
  source +=
    '\nwindow.anchorDraws = 0; window.anchorTestView = (zoom, left, top) => { graphZoom = zoom; const vp = document.querySelector(".graph-scroll"); updateGraphBounds([left, top]); vp.scrollLeft = left; vp.scrollTop = top; drawWires(); };';
  source +=
    '\nconst anchorFontDeadline = Date.now() + 5000; while (!bundledFont) { if (Date.now() > anchorFontDeadline) throw Error("Bundled test font did not load"); await new Promise((resolve) => setTimeout(resolve, 10)); }';
  await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));

  const doc = blankDocument();
  const layer = doc.layers[0];
  const value = node('Value', 40, 40),
    tangent = node('Tangent Path', 360, 40),
    out = node('Output', 760, 40);
  tangent.tangentCircleIds = ['c1', 'c2', 'c3'];
  tangent.params = {};
  for (const id of tangent.tangentCircleIds)
    Object.assign(tangent.params, tangentCircleParameters(id, { center: [200, 200], radius: 60 }));
  layer.nodes = [value, tangent, out];
  layer.output = out.id;
  connect(layer, tangent.id, out.id, 'path');
  connect(layer, value.id, tangent.id, 'circle_c2_radius');
  win.nect.load(serialize(doc));
  flush();
  const nodeEl = () => $(`.graph .node[data-id="${tangent.id}"]`);
  const row = () => nodeEl().querySelector('[data-tangent-row="c2"]');
  const input = () => nodeEl().querySelector('[data-key="circle_c2_radius"] .input');
  const wire = () =>
    $(
      `.wire[data-wire-source="${value.id}"][data-wire-target="${tangent.id}"][data-wire-key="circle_c2_radius"]`,
    );
  const wireEnd = () => {
    const numbers = wire()
      .getAttribute('d')
      .match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi)
      .map(Number);
    return numbers.slice(-2);
  };
  const wireMarker = () => wire().getAttribute('marker-end');
  const assertStraightLead = (label) => {
    const numbers = wire()
      .getAttribute('d')
      .match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi)
      .map(Number);
    assert.equal(numbers.length, 10, `${label}: cubic path has a straight lead`);
    assert.equal(wire().getAttribute('d').startsWith('M'), true);
    assert.ok(
      Math.abs(Math.hypot(numbers[8] - numbers[6], numbers[9] - numbers[7]) - 12) < 1e-6,
      `${label}: final straight lead is 12px`,
    );
  };
  const local = (point) => {
    const graph = $('.graph');
    const zoom = Number(graph.style.transform.match(/scale\(([^)]+)\)/)?.[1] || 1),
      g = graphRect();
    return [(point[0] - g.left) / zoom, (point[1] - g.top) / zoom];
  };
  const center = (element) => {
    const r = element.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  const expectedEnd = () => {
    const nodeAt = nodeEl();
    if (nodeAt.classList.contains('collapsed')) {
      const head = nodeAt.querySelector('.node-head').getBoundingClientRect();
      return local([head.left, head.top + head.height / 2]);
    }
    if (row().open) return local(center(input()));
    const summary = row().querySelector('summary').getBoundingClientRect();
    return local([summary.left, summary.top + summary.height / 2]);
  };
  const assertEndNear = (label) => {
    const actual = wireEnd(),
      expected = expectedEnd();
    assert.ok(
      Math.hypot(actual[0] - expected[0], actual[1] - expected[1]) < 1e-6,
      `${label}: ${JSON.stringify({ actual, expected })}`,
    );
  };

  // The connected parameter lives in Circle 2, whose row starts closed. Chromium
  // keeps a stale, non-zero box for its hidden input; the wire must ignore it.
  assert.equal(row().open, false);
  assertEndNear('closed row uses its summary left edge');
  assert.equal(wireMarker(), 'url(#graph-wire-direction)');
  assertStraightLead('closed row');
  const stalePoint = local(center(input()));
  assert.notEqual(stalePoint[1], expectedEnd()[1], 'stale hidden box is below the card');
  const nodeTop = parseFloat(nodeEl().style.top);
  assert.ok(
    wireEnd()[1] > nodeTop && wireEnd()[1] < nodeTop + 220,
    'wire endpoint stays inside the card instead of hidden content',
  );

  let draws = win.anchorDraws;
  row().open = true;
  row().dispatchEvent(new win.Event('toggle'));
  flush();
  assert.ok(win.anchorDraws > draws, 'opening a row redraws wires');
  assertEndNear('expanded row returns to the parameter socket center');
  assert.equal(wireMarker(), 'url(#graph-wire-direction)');
  assertStraightLead('expanded row');

  draws = win.anchorDraws;
  row().open = false;
  row().dispatchEvent(new win.Event('toggle'));
  flush();
  assert.ok(win.anchorDraws > draws, 'closing a row redraws wires');
  assertEndNear('collapsed row returns to its summary left edge');

  // Zoom and pan change viewport coordinates without changing graph anchors.
  for (const [zoom, left, top] of [
    [0.66, 120, 80],
    [1.5, 30, 20],
    [1, 0, 0],
  ]) {
    win.anchorTestView(zoom, left, top);
    flush();
    assertEndNear(`zoom ${zoom} pan ${left}/${top}`);
  }
  draws = win.anchorDraws;
  scroll.left += 45;
  scroll.top += 25;
  $('.graph-scroll').dispatchEvent(new win.Event('scroll', { bubbles: true }));
  flush();
  assert.ok(win.anchorDraws > draws, 'panning schedules a wire recomputation');
  assertEndNear('panning preserves the summary anchor');

  // A card resize observed without a render still recomputes wire geometry.
  draws = win.anchorDraws;
  for (const callback of resizeCallbacks) callback();
  flush();
  assert.ok(win.anchorDraws > draws, 'ResizeObserver reflows redraw wires');

  // Collapsing the whole node moves the input anchor to the header's left edge.
  win.nect.dispatch({
    ...win.nect.commandState,
    type: 'set-node-settings',
    payload: { layerId: layer.id, nodeId: tangent.id, settings: { collapsed: true } },
  });
  flush();
  assert.equal(nodeEl().classList.contains('collapsed'), true);
  assertEndNear('collapsed node anchors at the header left edge');
  assert.equal(wireMarker(), 'url(#graph-wire-direction-header)');
  assertStraightLead('collapsed node');
  const compactPoint = local(center(input()));
  assert.ok(
    Math.abs(compactPoint[1] - expectedEnd()[1]) > 10,
    'the visible compact socket is not the collapsed-node anchor',
  );
  assert.ok(Math.hypot(wireEnd()[0] - expectedEnd()[0], wireEnd()[1] - expectedEnd()[1]) < 1e-6);
  win.nect.dispatch({
    ...win.nect.commandState,
    type: 'set-node-settings',
    payload: { layerId: layer.id, nodeId: tangent.id, settings: { collapsed: false } },
  });
  flush();
  assertEndNear('expanding the node restores the row fallback');
  assert.equal(wireMarker(), 'url(#graph-wire-direction)');
  assertStraightLead('restored closed row');

  // Selecting Circle 2 makes it the active open row and re-render keeps it open.
  nodeEl().querySelector('[data-tangent-select="c2"]').click();
  flush();
  assert.equal(row().open, true);
  assertEndNear('selected Circle 2 restores the socket center');
  win.nect.dispatch({
    ...win.nect.commandState,
    type: 'set-node-settings',
    payload: { layerId: layer.id, nodeId: tangent.id, settings: { collapsed: true } },
  });
  flush();
  assertEndNear('selected circle while collapsed uses the header');
  win.nect.dispatch({
    ...win.nect.commandState,
    type: 'set-node-settings',
    payload: { layerId: layer.id, nodeId: tangent.id, settings: { collapsed: false } },
  });
  flush();
  assertEndNear('re-expanding restores the open socket center');
});
