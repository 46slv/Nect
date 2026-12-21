// Pure Rectangle Live Corners geometry and canvas handbook. Rectangle keeps a
// single authored cornerRadius; the resolved handles expose the same value at
// the four arc midpoints (or one representative corner on small shapes). This
// module has no DOM, graph-evaluation or History dependencies; callers commit
// through the normal parameter gesture contract.

export const RECTANGLE_CORNER_RADIUS_MAX = 100000;
export const RECTANGLE_CORNER_HANDLE_HIT_RADIUS = 14;
export const RECTANGLE_CORNER_FOUR_HANDLE_MIN_SCREEN = 56;
export const RECTANGLE_CORNER_MIN_SCREEN = 28;
// Standard four-segment cubic approximation of a quarter circle.
export const RECTANGLE_CORNER_CUBIC_K = (4 * (Math.SQRT2 - 1)) / 3;
const CORNER_DIAGONAL_FACTOR = 2 - Math.SQRT2;
const CORNERS = Object.freeze([
  { id: 'top-left', label: 'Top left corner', sign: [-1, -1] },
  { id: 'top-right', label: 'Top right corner', sign: [1, -1] },
  { id: 'bottom-right', label: 'Bottom right corner', sign: [1, 1] },
  { id: 'bottom-left', label: 'Bottom left corner', sign: [-1, 1] },
]);
const ROUTE_DEPTH_LIMIT = 64;
const PAINT_TYPES = Object.freeze([
  'Fill',
  'Stroke',
  'Linear Gradient Fill',
  'Radial Gradient Fill',
  'Angular Gradient Fill',
]);

const finitePoint = (value) =>
  Array.isArray(value) && value.length === 2 && value.every(Number.isFinite);
const unsupported = (code, reason, extra = {}) => ({ supported: false, code, reason, ...extra });

export function rectangleCornerMaxRadius(size) {
  if (!finitePoint(size)) return 0;
  const max = Math.min(Math.abs(size[0]), Math.abs(size[1])) / 2;
  return Number.isFinite(max) && max > 0 ? max : 0;
}

export function clampRectangleCornerRadius(value, size) {
  const radius = Number.isFinite(value) ? Math.max(0, value) : 0;
  return Math.min(radius, rectangleCornerMaxRadius(size));
}

const roundHundredth = (value) => {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
};

/**
 * Deterministic rounded Rectangle contour, or `null` when the effective
 * radius is zero (callers then keep the legacy 4-point rectangle path).
 *
 * Point order follows the existing Paper Rectangle traversal:
 * bottom-left arc start, bottom-left arc end, top-left start/end, top-right
 * start/end, bottom-right start/end. Every corner is an exact quarter-circle
 * cubic with control distance k = 4 * (sqrt(2) - 1) / 3 * r.
 */
export function roundedRectangleGeometry(nodeId, center, size, radius) {
  if (!finitePoint(center) || !finitePoint(size)) return null;
  const width = Math.abs(size[0]),
    height = Math.abs(size[1]),
    maxRadius = rectangleCornerMaxRadius([width, height]);
  if (!Number.isFinite(radius) || radius <= 0 || !(maxRadius > 0)) return null;
  const r = Math.min(radius, maxRadius),
    k = r * RECTANGLE_CORNER_CUBIC_K,
    x0 = center[0] - width / 2,
    y0 = center[1] - height / 2,
    x1 = center[0] + width / 2,
    y1 = center[1] + height / 2;
  if (![r, k, x0, y0, x1, y1].every(Number.isFinite)) return null;
  const point = (index, position, handleA, handleB) => ({
    id: `${nodeId}:c0:p${index}`,
    position,
    handleA,
    handleB,
  });
  return {
    contours: [
      {
        id: `${nodeId}:c0`,
        closed: true,
        points: [
          point(0, [x0 + r, y1], [0, 0], [-k, 0]),
          point(1, [x0, y1 - r], [0, k], [0, 0]),
          point(2, [x0, y0 + r], [0, 0], [0, -k]),
          point(3, [x0 + r, y0], [-k, 0], [0, 0]),
          point(4, [x1 - r, y0], [0, 0], [k, 0]),
          point(5, [x1, y0 + r], [0, -k], [0, 0]),
          point(6, [x1, y1 - r], [0, 0], [0, k]),
          point(7, [x1 - r, y1], [k, 0], [0, 0]),
        ],
      },
    ],
  };
}

const paintLike = (node) => PAINT_TYPES.includes(node?.type);

function validLiteralSource(node, key, type) {
  const q = node?.params?.[key];
  return !!(
    q &&
    q.type === type &&
    q.value === null &&
    typeof q.source === 'string' &&
    q.sourcePort === undefined &&
    q.expression === ''
  );
}

// Follow one literal downstream route from Output to its Rectangle generator.
// A Transform or any other non-paint producer ends the route; when the route
// still reaches a Rectangle we report it so the UI can explain the refusal.
function traceArtworkRoute(layer, byId) {
  const output = byId.get(layer.output);
  if (!output || output.type !== 'Output')
    return unsupported('missing-output', 'Select one simple Rectangle artwork with an Output.');
  if (output.bypassed)
    return unsupported(
      'bypassed-route',
      'Restore the bypassed Output before editing corner radius.',
    );
  let cursor = output,
    sawTransform = false,
    depth = 0;
  const visited = new Set([output.id]);
  while (depth < ROUTE_DEPTH_LIMIT) {
    if (!validLiteralSource(cursor, 'path', cursor.type === 'Transform' ? 'Path' : 'PaintedPath'))
      return unsupported('missing-source', 'Connect a Fill, Stroke or Rectangle to the Output.');
    const source = byId.get(cursor.params.path.source);
    if (!source || visited.has(source.id))
      return unsupported('missing-source', 'The artwork route is unavailable.');
    visited.add(source.id);
    if (source.bypassed)
      return unsupported(
        'bypassed-route',
        `Restore the bypassed ${source.type} before editing corner radius.`,
      );
    if (paintLike(source)) {
      cursor = source;
      depth++;
      continue;
    }
    if (source.type === 'Transform') {
      sawTransform = true;
      cursor = source;
      depth++;
      continue;
    }
    if (source.type === 'Rectangle') return { supported: true, node: source, sawTransform };
    return unsupported(
      'unsupported-route',
      'Select one simple Rectangle artwork to show corner handles.',
    );
  }
  return unsupported('unsupported-route', 'The artwork route is too deep for corner handles.');
}

// A selected Rectangle node can still be edited before paint nodes, but a
// downstream Transform would move the rendered shape away from its handles.
function downstreamTransform(layer, nodeId) {
  const reverse = new Map();
  for (const node of layer.nodes) {
    for (const q of Object.values(node.params || {})) {
      if (!q || typeof q.source !== 'string') continue;
      if (q.expression !== '' || q.sourcePort !== undefined) continue;
      if (!reverse.has(q.source)) reverse.set(q.source, []);
      reverse.get(q.source).push(node);
    }
  }
  const visited = new Set([nodeId]),
    queue = [...(reverse.get(nodeId) || [])];
  while (queue.length) {
    const node = queue.shift();
    if (!node || visited.has(node.id)) continue;
    visited.add(node.id);
    if (node.type === 'Transform' && node.bypassed !== true) return true;
    queue.push(...(reverse.get(node.id) || []));
  }
  return false;
}

function cornerHandle(corner, center, size, effectiveRadius, editable, reason) {
  const [sx, sy] = corner.sign,
    offset = effectiveRadius * (1 - 1 / Math.SQRT2),
    x = center[0] + (sx * Math.abs(size[0])) / 2 - sx * offset,
    y = center[1] + (sy * Math.abs(size[1])) / 2 - sy * offset;
  return {
    id: corner.id,
    key: corner.id,
    label: corner.label,
    position: [x, y],
    inward: [-sx, -sy],
    editable,
    reason,
  };
}

function cornerReason(layer, node, q) {
  if (layer.locked === true) return 'Layer is locked';
  if (node.locked === true) return `${node.type} node is locked`;
  if (layer.locked !== false && layer.locked !== undefined) return 'Layer is locked';
  if (q.locked === true) return 'Corner radius is locked';
  if (typeof q.source === 'string' || q.sourcePort !== undefined)
    return 'Corner radius is connected to a source';
  if (typeof q.expression === 'string' && q.expression !== '')
    return 'Corner radius is driven by an expression';
  return null;
}

/**
 * Resolve Rectangle Live Corners handles for the active layer.
 *
 * Exactly one target is expected:
 *  - `selectedNodeId`: a single selected Rectangle node; or
 *  - `artworkTarget`: the layer id (or `true`) of one selected Rectangle
 *    artwork, traced through its literal paint chain.
 *
 * `zoom` is screen pixels per artboard unit. Small shapes drop to a single
 * representative corner, and shapes below the minimum screen size hide handles
 * so they never collide with object-resize controls. `readCornerRadius`, when
 * supplied, returns the evaluated radius so driven parameters position handles
 * at the rendered roundness while remaining read-only.
 */
export function resolveRectangleCorners(
  layer,
  { selectedNodeId = null, artworkTarget = null, zoom = 1, readCornerRadius = null } = {},
) {
  if (
    !layer ||
    typeof layer !== 'object' ||
    typeof layer.id !== 'string' ||
    !Array.isArray(layer.nodes)
  )
    return unsupported('invalid-layer', 'Select one Rectangle node or artwork.');
  if (layer.nodes.length > 2000)
    return unsupported('invalid-graph', 'Artwork graph is too large for corner handles.');
  const byId = new Map();
  for (const node of layer.nodes) {
    if (!node || typeof node.id !== 'string' || byId.has(node.id))
      return unsupported('invalid-graph', 'Artwork node IDs must be present and unique.');
    byId.set(node.id, node);
  }
  const artworkSelected = artworkTarget === layer.id || artworkTarget === true;
  let node = null,
    source = null,
    routeTransform = false;
  if (artworkSelected) {
    const route = traceArtworkRoute(layer, byId);
    if (!route.supported) return route;
    node = route.node;
    routeTransform = route.sawTransform;
    source = 'artwork';
  } else if (typeof selectedNodeId === 'string' && selectedNodeId) {
    node = byId.get(selectedNodeId);
    if (!node) return unsupported('missing-node', 'The selected Rectangle node is unavailable.');
    if (node.type !== 'Rectangle')
      return unsupported('not-rectangle', 'Select a Rectangle node or Rectangle artwork.');
    if (node.bypassed)
      return unsupported('bypassed-node', 'Restore the bypassed Rectangle before editing corners.');
    routeTransform = downstreamTransform(layer, node.id);
    source = 'node';
  } else {
    return unsupported('no-selection', 'Select a Rectangle node or Rectangle artwork.');
  }

  const centerQ = node.params?.center,
    sizeQ = node.params?.size;
  if (
    !centerQ ||
    centerQ.type !== 'Vector2' ||
    !finitePoint(centerQ.value) ||
    !sizeQ ||
    sizeQ.type !== 'Vector2' ||
    !finitePoint(sizeQ.value)
  )
    return unsupported(
      'invalid-parameters',
      'Rectangle center and size must be finite Vector2 values.',
    );
  const center = [...centerQ.value],
    size = sizeQ.value.map(Math.abs),
    maxRadius = rectangleCornerMaxRadius(size),
    q = node.params?.cornerRadius || {
      type: 'Scalar',
      value: 0,
      expression: '',
      locked: false,
    },
    parametersValid =
      !!q &&
      q.type === 'Scalar' &&
      Number.isFinite(q.value) &&
      q.value >= 0 &&
      q.value <= RECTANGLE_CORNER_RADIUS_MAX;
  if (!parametersValid)
    return unsupported(
      'invalid-parameters',
      `Corner radius must be a finite Scalar from 0 to ${RECTANGLE_CORNER_RADIUS_MAX} px.`,
    );
  let authoredRadius = q.value;
  if (typeof readCornerRadius === 'function') {
    try {
      const evaluated = readCornerRadius(node.id);
      if (Number.isFinite(evaluated) && evaluated >= 0) authoredRadius = evaluated;
    } catch {
      // Keep the authored fallback when evaluation is unavailable.
    }
  }
  if (routeTransform)
    return unsupported(
      'transform-route',
      'Live corner handles are unavailable while a Transform is downstream; select the Rectangle node or edit Corner radius in Quick Properties.',
      {
        rectangle: true,
        layerId: layer.id,
        nodeId: node.id,
        center,
        size,
        cornerRadius: authoredRadius,
        effectiveRadius: clampRectangleCornerRadius(authoredRadius, size),
        maxRadius,
      },
    );

  const reason = cornerReason(layer, node, q),
    editable = reason === null,
    effectiveRadius = clampRectangleCornerRadius(authoredRadius, size),
    scale = Number.isFinite(zoom) && zoom > 0 ? zoom : 1,
    minScreen = Math.min(size[0], size[1]) * scale;
  let handles = [];
  if (
    minScreen >= RECTANGLE_CORNER_MIN_SCREEN &&
    size[0] > 0 &&
    size[1] > 0 &&
    Number.isFinite(effectiveRadius)
  ) {
    const chosen = minScreen >= RECTANGLE_CORNER_FOUR_HANDLE_MIN_SCREEN ? CORNERS : [CORNERS[0]];
    handles = chosen.map((corner) =>
      cornerHandle(corner, center, size, effectiveRadius, editable, reason),
    );
  }
  return {
    supported: true,
    source,
    layerId: layer.id,
    nodeId: node.id,
    type: 'Rectangle',
    values: { center, size, cornerRadius: authoredRadius },
    center,
    size,
    cornerRadius: authoredRadius,
    effectiveRadius,
    maxRadius,
    editable,
    reason,
    handles,
  };
}

/** Nearest corner handle within `tolerance` artboard units, or `null`. */
export function hitRectangleCornerHandle(
  resolved,
  point,
  tolerance = RECTANGLE_CORNER_HANDLE_HIT_RADIUS,
) {
  if (!resolved?.supported || !Array.isArray(resolved.handles) || !finitePoint(point)) return null;
  if (!Number.isFinite(tolerance) || tolerance <= 0) return null;
  let best = null,
    bestDistance = Infinity;
  for (const handle of resolved.handles) {
    const distance = Math.hypot(handle.position[0] - point[0], handle.position[1] - point[1]);
    if (distance <= tolerance && distance < bestDistance) {
      best = handle;
      bestDistance = distance;
    }
  }
  return best;
}

/**
 * Convert an inward diagonal drag into a clean authored corner radius.
 * Knobs sit at each corner's arc midpoint, so moving the pointer along the
 * inward diagonal tracks the rendered radius exactly. The result is rounded
 * to hundredths, normalized away from -0 and clamped to 0..min(w,h)/2.
 */
export function rectangleCornerDragRadius(resolved, cornerId, start, pointer) {
  if (!resolved?.supported || resolved.editable !== true || !finitePoint(start)) return null;
  if (!finitePoint(pointer)) return null;
  const handle = resolved.handles?.find((entry) => entry.id === cornerId);
  if (!handle) return null;
  const [sx, sy] = handle.inward,
    delta = (pointer[0] - start[0]) * sx + (pointer[1] - start[1]) * sy,
    raw = resolved.effectiveRadius + delta / CORNER_DIAGONAL_FACTOR,
    rounded = roundHundredth(raw),
    clamped = Math.max(0, Math.min(resolved.maxRadius, rounded));
  return Object.is(clamped, -0) ? 0 : clamped;
}
