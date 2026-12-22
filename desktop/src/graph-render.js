// Read-only node graph rendering: wires, bounds, viewport overview and pan joystick mounting.
// State and callbacks are injected through ctx; this module never imports main.js.
import { parameters, parameter } from './core.js';
import { resolvePortAnchor, graphAnchor } from './graph-wire-anchor.js';
import { graphWirePath, graphWirePreviewPath } from './graph-wire-path.js';
import { createGraphPanJoystick } from './graph-pan-joystick.js';
import { unionBounds } from './layout.js';
export function createGraphRender(ctx) {
  const {
    current,
    esc,
    navigationBusy,
    documents,
    canvasTextEdit,
    sourcePicker,
    penDraft,
    nameEdit,
    variableAction,
    editingControl,
    cancelInteraction,
    moveGraphNodes,
    onDrawWires,
    onUpdateGraphBounds,
  } = ctx;
  let wireDrawPending = false;

  function mountGraphPanJoystick() {
    const container = document.querySelector('.graph-toolbar'),
      toggle = container?.querySelector('.boundary-toggle'),
      viewport = document.querySelector('.graph-scroll');
    if (!toggle || !viewport || ctx.graphPanJoystick?.element.parentElement === container) return;
    ctx.graphPanJoystick?.destroy();
    let intent = null,
      observed = null;
    ctx.graphPanJoystick = createGraphPanJoystick({
      visible: ctx.graphPanJoystickVisible,
      container,
      viewport,
      canPan: () =>
        !navigationBusy(false) &&
        !documents.hasDraft() &&
        !canvasTextEdit &&
        !sourcePicker &&
        !penDraft &&
        !nameEdit &&
        !variableAction &&
        !editingControl(document.activeElement) &&
        !document.querySelector('dialog[open], .node-context-menu, .command-menu[open]'),
      pan(delta) {
        const current = [viewport.scrollLeft, viewport.scrollTop];
        if (!observed || current.some((value, axis) => value !== observed[axis])) intent = current;
        // Move the viewport toward the knob; visible content travels the other way.
        // Retain fractional intent even on browsers rounding native scroll offsets.
        intent = intent.map((value, axis) => Math.max(0, value + delta[axis]));
        if (
          intent[0] + viewport.clientWidth > viewport.scrollWidth ||
          intent[1] + viewport.clientHeight > viewport.scrollHeight
        )
          onUpdateGraphBounds(intent);
        viewport.scrollLeft = intent[0];
        viewport.scrollTop = intent[1];
        observed = [viewport.scrollLeft, viewport.scrollTop];
        if (observed.some((value, axis) => value !== current[axis])) updateGraphOverview(false);
      },
    });
    toggle.after(ctx.graphPanJoystick.element);
  }
  function scheduleWireDraw() {
    if (wireDrawPending) return;
    wireDrawPending = true;
    requestAnimationFrame(() => {
      wireDrawPending = false;
      onDrawWires();
    });
  }
  function drawWires() {
    updateGraphOverview();
    let graph = document.querySelector('.graph'),
      svg = document.querySelector('.wires');
    if (!graph) return;
    const nodes = current().nodes,
      repeaters = new Set(
        nodes.filter((node) => node.type === 'Geometry Repeater').map((node) => node.id),
      );
    let rect = graph.getBoundingClientRect(),
      html = '',
      fields,
      cardBounds;
    for (const n of nodes)
      for (const [key, q] of parameters(n)) {
        if (!q.source) continue;
        // Reuse target discovery only within this draw. Structural/field changes
        // are resolved afresh next time; duplicate addresses retain find-first.
        if (!fields) {
          fields = new Map();
          for (const el of graph.querySelectorAll('.field')) {
            const id = el.dataset.node,
              key = el.dataset.key;
            if (!fields.has(id)) fields.set(id, new Map());
            const nodeFields = fields.get(id);
            if (!nodeFields.has(key)) nodeFields.set(key, el);
          }
        }
        let from = graph.querySelector(
            `[data-source="${q.source}"]${q.sourcePort ? `[data-source-port="${q.sourcePort}"]` : ':not([data-source-port])'}`,
          ),
          to = fields.get(n.id)?.get(key)?.querySelector('.input');
        if (!from || !to) continue;
        const fromAnchor = resolvePortAnchor(from, 'output'),
          toAnchor = resolvePortAnchor(to, 'input');
        if (!fromAnchor || !toAnchor) continue;
        let [x, y] = graphAnchor(rect, ctx.graphZoom, fromAnchor),
          [xx, yy] = graphAnchor(rect, ctx.graphZoom, toAnchor);
        let cards;
        const repeaterWire = repeaters.has(n.id) || repeaters.has(q.source);
        // Reversed edges wrap around cards like repeater links do; ordinary
        // forward edges keep their direct curve unless a repeater owns them.
        if (repeaterWire || xx <= x) {
          cardBounds ??= new Map(
            [...graph.querySelectorAll('.node')].map((card) => [
              card.dataset.id,
              {
                left: card.offsetLeft,
                top: card.offsetTop,
                right: card.offsetLeft + card.offsetWidth,
                bottom: card.offsetTop + card.offsetHeight,
              },
            ]),
          );
          const prior = cardBounds.get(q.source),
            next = cardBounds.get(n.id),
            usable = (box) => box.right > box.left && box.bottom > box.top;
          if (prior && next && (repeaterWire || (usable(prior) && usable(next))))
            cards = [
              prior,
              next,
              ...[...cardBounds.values()].filter(
                (box) => box !== prior && box !== next && (repeaterWire || usable(box)),
              ),
            ];
        }
        const marker =
          toAnchor.edge === 'header' ? 'graph-wire-direction-header' : 'graph-wire-direction';
        html += `<path class="wire" data-wire-source="${esc(q.source)}" data-wire-target="${esc(n.id)}" data-wire-key="${esc(key)}"${q.sourcePort ? ` data-wire-port="${esc(q.sourcePort)}"` : ''} marker-end="url(#${marker})" d="${graphWirePath([x, y], [xx, yy], cards)}"/>`;
      }
    if (ctx.wiring?.pointer) {
      const target = ctx.wiring.disconnect && current().nodes.find((n) => n.id === ctx.wiring.node);
      const q = target ? parameter(target, ctx.wiring.key) : null;
      const source = q?.source || ctx.wiring.source,
        port = q?.sourcePort || ctx.wiring.port;
      const from = graph.querySelector(
        `[data-source="${source}"]${port ? `[data-source-port="${port}"]` : ':not([data-source-port])'}`,
      );
      if (from) {
        const fromAnchor = resolvePortAnchor(from, 'output');
        if (fromAnchor) {
          const [x, y] = graphAnchor(rect, ctx.graphZoom, fromAnchor);
          const [xx, yy] = graphAnchor(rect, ctx.graphZoom, {
            x: ctx.wiring.pointer[0],
            y: ctx.wiring.pointer[1],
          });
          html += `<path class="wire wire-preview" d="${graphWirePreviewPath([x, y], [xx, yy])}"/>`;
        }
      }
    }
    const direction =
      '<defs><marker id="graph-wire-direction" viewBox="0 0 9 8" markerWidth="9" markerHeight="8" markerUnits="userSpaceOnUse" refX="13" refY="4" orient="auto" overflow="visible"><path d="M1 1L8 4L1 7Z" fill="#507080"/></marker><marker id="graph-wire-direction-header" viewBox="0 0 9 8" markerWidth="9" markerHeight="8" markerUnits="userSpaceOnUse" refX="9" refY="4" orient="auto" overflow="visible"><path d="M1 1L8 4L1 7Z" fill="#507080"/></marker></defs>';
    svg.innerHTML = html ? direction + html : '';
  }
  function updateGraphBounds(requiredScroll = null) {
    const viewport = document.querySelector('.graph-scroll');
    requiredScroll ||= viewport ? [viewport.scrollLeft, viewport.scrollTop] : null;
    const graph = document.querySelector('.graph');
    if (!graph) return;
    const nodes = [...graph.querySelectorAll('.node')];
    graph.style.width =
      Math.max(
        2400,
        requiredScroll
          ? (Math.max(0, requiredScroll[0]) + document.querySelector('.graph-scroll').clientWidth) /
              ctx.graphZoom
          : 0,
        ...nodes.map((el) => el.offsetLeft + el.offsetWidth + 80),
      ) + 'px';
    graph.style.height =
      Math.max(
        1600,
        requiredScroll
          ? (Math.max(0, requiredScroll[1]) +
              document.querySelector('.graph-scroll').clientHeight) /
              ctx.graphZoom
          : 0,
        ...nodes.map((el) => el.offsetTop + el.offsetHeight + 100),
      ) + 'px';
    // Scale the rendered graph without relaying inherited CSS zoom through every
    // control. The outer space owns scroll extents, including both 16px margins.
    graph.style.transform = `scale(${ctx.graphZoom})`;
    graph.style.left = 16 * ctx.graphZoom + 'px';
    graph.style.top = (16 + ctx.graphFitInset) * ctx.graphZoom + 'px';
    const space = graph.parentElement;
    space.style.width = (parseFloat(graph.style.width) + 32) * ctx.graphZoom + 'px';
    space.style.height =
      (parseFloat(graph.style.height) + 32 + ctx.graphFitInset) * ctx.graphZoom + 'px';
  }
  function graphPoint(x, y) {
    const r = document.querySelector('.graph').getBoundingClientRect();
    return [(x - r.x) / ctx.graphZoom, (y - r.y) / ctx.graphZoom];
  }
  function edgeVelocity(value, low, high) {
    const band = Math.min(64, (high - low) / 3);
    if (band <= 0) return 0;
    if (value < low + band) return -720 * Math.min(1, (low + band - value) / band) ** 2;
    if (value > high - band) return 720 * Math.min(1, (value - high + band) / band) ** 2;
    return 0;
  }
  function graphAutoPan(time) {
    ctx.graphFrame = null;
    const motion = ctx.drag?.type === 'node' ? ctx.drag : ctx.wiring;
    if (!motion) return;
    if (current().locked) {
      cancelInteraction();
      return;
    }
    const dt = Math.min(0.05, Math.max(0, (time - (motion.frameTime ?? time)) / 1000));
    motion.frameTime = time;
    const viewport = document.querySelector('.graph-scroll'),
      r = viewport.getBoundingClientRect();
    const vx = edgeVelocity(motion.pointer[0], r.left, r.left + viewport.clientWidth),
      vy = edgeVelocity(motion.pointer[1], r.top, r.top + viewport.clientHeight);
    // Grow ahead of the pointer, including when the node itself is beyond the viewport.
    const graph = document.querySelector('.graph');
    if (vx > 0)
      graph.style.width =
        Math.max(
          graph.offsetWidth,
          (viewport.scrollLeft + viewport.clientWidth + 160) / ctx.graphZoom,
        ) + 'px';
    if (vy > 0)
      graph.style.height =
        Math.max(
          graph.offsetHeight,
          (viewport.scrollTop + viewport.clientHeight + 160) / ctx.graphZoom,
        ) + 'px';
    const left = viewport.scrollLeft,
      top = viewport.scrollTop;
    viewport.scrollLeft += vx * dt;
    viewport.scrollTop += vy * dt;
    // Pointer moves update synchronously; a frame needs another preview only after
    // actual scrolling, including browsers clamping motion at the top/left edge.
    if (viewport.scrollLeft !== left || viewport.scrollTop !== top) {
      if (ctx.wiring) onDrawWires();
      else moveGraphNodes();
    }
    if (ctx.wiring || ctx.drag?.type === 'node')
      ctx.graphFrame = requestAnimationFrame(graphAutoPan);
  }
  function graphOverviewGeometry(remeasure = true) {
    const viewport = document.querySelector('.graph-scroll');
    if (!viewport || !viewport.clientWidth || !viewport.clientHeight) return null;
    const view = {
      x: viewport.scrollLeft / ctx.graphZoom,
      y: viewport.scrollTop / ctx.graphZoom,
      width: viewport.clientWidth / ctx.graphZoom,
      height: viewport.clientHeight / ctx.graphZoom,
    };
    if (remeasure || !ctx.graphOverviewNodes)
      ctx.graphOverviewNodes = [...document.querySelectorAll('.graph .node')].map((el) => ({
        x: el.offsetLeft + 16,
        y: el.offsetTop + 16 + ctx.graphFitInset,
        width: el.offsetWidth,
        height: el.offsetHeight,
      }));
    const nodes = ctx.graphOverviewNodes;
    const bounds = unionBounds([{ x: 0, y: 0, width: 1, height: 1 }, view, ...nodes]);
    // Preserve aspect ratio in world units while keeping the small window a fixed 2:1 shape.
    const width = Math.max(bounds.width + 64, (bounds.height + 64) * 2);
    const height = width / 2;
    return { nodes, viewport: view, bounds: { x: -32, y: -32, width, height } };
  }
  function updateGraphOverview(remeasure = true) {
    const panel = document.querySelector('.graph-overview');
    const toggle = document.querySelector('[data-action="graph-overview"]');
    if (!panel || !toggle) return;
    panel.hidden = !ctx.graphOverviewOpen;
    toggle.setAttribute('aria-expanded', String(ctx.graphOverviewOpen));
    if (!ctx.graphOverviewOpen) return;
    const viewport = document.querySelector('.graph-scroll');
    const width = Math.max(
      0,
      Math.min(240, viewport.clientWidth - 32, (viewport.clientHeight - 18) * 2),
    );
    panel.style.width = width + 'px';
    const geometry = graphOverviewGeometry(remeasure);
    const map = panel.querySelector('svg');
    if (!geometry) {
      map.innerHTML = '';
      return;
    }
    const bounds = ctx.drag?.type === 'graph-overview' ? ctx.drag.bounds : geometry.bounds;
    map.setAttribute('viewBox', `${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`);
    const rect = (r, cls) =>
      `<rect class="${cls}" x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}" vector-effect="non-scaling-stroke"/>`;
    if (remeasure || !map.querySelector('.overview-viewport'))
      map.innerHTML =
        geometry.nodes.map((r) => rect(r, 'overview-node')).join('') +
        rect(geometry.viewport, 'overview-viewport');
    else {
      const frame = map.querySelector('.overview-viewport');
      for (const [key, value] of Object.entries(geometry.viewport)) frame.setAttribute(key, value);
    }
  }
  function observeGraphOverview() {
    if (!window.ResizeObserver) return;
    ctx.graphOverviewObserver ||= new window.ResizeObserver(() => {
      updateGraphOverview();
      // Disclosure, content and font reflow can resize a card without a render.
      scheduleWireDraw();
    });
    for (const element of document.querySelectorAll('.graph-scroll,.graph .node'))
      ctx.graphOverviewObserver.observe(element);
  }
  function graphOverviewPoint(event, map, bounds) {
    const rect = map.getBoundingClientRect();
    return [
      bounds.x + ((event.clientX - rect.left) / Math.max(1, rect.width)) * bounds.width,
      bounds.y + ((event.clientY - rect.top) / Math.max(1, rect.height)) * bounds.height,
    ];
  }
  function moveGraphOverview(event) {
    const point = graphOverviewPoint(event, ctx.drag.capture, ctx.drag.bounds);
    const scroll = point.map((value, axis) =>
      Math.max(0, (value - ctx.drag.offset[axis]) * ctx.graphZoom),
    );
    onUpdateGraphBounds(scroll);
    const viewport = document.querySelector('.graph-scroll');
    viewport.scrollLeft = scroll[0];
    viewport.scrollTop = scroll[1];
    updateGraphOverview(false);
  }

  return {
    mountGraphPanJoystick,
    scheduleWireDraw,
    drawWires,
    updateGraphBounds,
    graphPoint,
    edgeVelocity,
    graphAutoPan,
    graphOverviewGeometry,
    updateGraphOverview,
    observeGraphOverview,
    graphOverviewPoint,
    moveGraphOverview,
  };
}
