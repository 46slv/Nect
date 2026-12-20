// Canvas handle resolution and drag geometry for the three literal Gradient
// Fill nodes. Gradient coordinates are absolute artboard px, so every handle
// maps directly onto the authored parameter value. This module has no DOM,
// graph-evaluation or History dependencies; callers commit through the normal
// parameter gesture contract.
import { isGradientFill, finitePoint } from './artwork-gradient.js';

export const GRADIENT_HANDLE_ANGLE_STEP = 15;
export const GRADIENT_HANDLE_MIN_RADIUS = 1;
// Screen-space distance between Center and the Angular angle knob (artboard
// units are 56 / zoom so the knob stays a constant distance on screen).
export const GRADIENT_HANDLE_ANGLE_KNOB_DISTANCE = 56;
const MAX_GRADIENT_RADIUS = 100000;
const MAX_GRADIENT_COORDINATE = 100000;
const PAINT_ROUTE_DEPTH_LIMIT = 16;

const HANDLE_LABELS = Object.freeze({
  start: 'Start',
  end: 'End',
  center: 'Center',
  radius: 'Radius',
  angle: 'Angle',
});

const unsupported = (code, reason) => ({ supported: false, code, reason });

function accessFor(node, key, layerLocked) {
  const label = HANDLE_LABELS[key] || key;
  const q = node?.params?.[key];
  if (!q || typeof q !== 'object')
    return { editable: false, reason: `${label} is unavailable on this gradient` };
  if (layerLocked === true) return { editable: false, reason: 'Layer is locked' };
  if (node.locked === true) return { editable: false, reason: `${node.type} node is locked` };
  if (q.locked === true) return { editable: false, reason: `${label} is locked` };
  if (q.source || q.sourcePort !== undefined)
    return { editable: false, reason: `${label} is connected to a source` };
  if (typeof q.expression === 'string' && q.expression !== '')
    return { editable: false, reason: `${label} is driven by an expression` };
  return { editable: true, reason: null };
}

function validParameter(node, key, type) {
  const q = node?.params?.[key];
  if (!q || q.type !== type) return false;
  if (type === 'Vector2') return finitePoint(q.value);
  return Number.isFinite(q.value);
}

// Follow named PaintedPath sockets from the final Output through the paint
// stack. Gradient coordinates live after geometry and before Output, so only
// this single literal paint chain can supply editable canvas handles.
function resolveArtworkGradientNode(layer) {
  if (!Array.isArray(layer.nodes))
    return unsupported('invalid-layer', 'Artwork graph is unavailable.');
  if (layer.nodes.length > 2000)
    return unsupported('invalid-graph', 'Artwork graph is too large for canvas gradient handles.');
  const byId = new Map();
  for (const node of layer.nodes) {
    if (!node || typeof node.id !== 'string' || byId.has(node.id))
      return unsupported('invalid-graph', 'Artwork node IDs must be present and unique.');
    byId.set(node.id, node);
  }
  const output = byId.get(layer.output);
  if (!output || output.type !== 'Output')
    return unsupported('unsupported-route', 'Select one simple gradient artwork with an Output.');
  if (output.bypassed)
    return unsupported(
      'bypassed-route',
      'Restore the bypassed Output before editing the gradient on the canvas.',
    );

  let cursor = output;
  let depth = 0;
  const visited = new Set([output.id]);
  const paints = [];
  while (depth < PAINT_ROUTE_DEPTH_LIMIT) {
    const q = cursor.params?.path;
    if (
      !q ||
      q.type !== 'PaintedPath' ||
      q.value !== null ||
      typeof q.source !== 'string' ||
      q.sourcePort !== undefined ||
      q.expression !== ''
    )
      break;
    const source = byId.get(q.source);
    if (!source || visited.has(source.id)) break;
    visited.add(source.id);
    if (isGradientFill(source) || source.type === 'Fill' || source.type === 'Stroke') {
      paints.push(source);
      cursor = source;
      depth++;
      continue;
    }
    // Geometry, Transform, Boolean or any other upstream producer ends the
    // literal paint chain. Gradient coordinates do not need downstream
    // correction there because they are already absolute artboard values.
    break;
  }
  const ordered = [...paints].reverse();
  const gradients = ordered.filter(isGradientFill);
  if (gradients.length > 1)
    return unsupported(
      'gradient-route',
      'Only one Gradient Fill in a simple artwork route can show canvas handles.',
    );
  if (!gradients.length)
    return unsupported(
      'no-gradient',
      'Select a simple Linear, Radial or Angular Gradient artwork to show canvas handles.',
    );
  const pattern = ordered
    .map((paint) => (isGradientFill(paint) ? 'Gradient' : paint.type))
    .join('>');
  if (!['Gradient', 'Fill>Gradient', 'Gradient>Stroke', 'Fill>Gradient>Stroke'].includes(pattern))
    return unsupported(
      'gradient-route',
      'Canvas handles support one Fill before one Gradient Fill and one Stroke after it.',
    );
  const gradient = gradients[0];
  if (ordered.some((paint) => paint.bypassed))
    return unsupported(
      'bypassed-route',
      'Restore the bypassed paint route before editing the gradient on the canvas.',
    );
  return { supported: true, gradient };
}

function makeHandle(kind, type, position, value, access) {
  return {
    kind,
    key: kind,
    label: HANDLE_LABELS[kind],
    type,
    position: [...position],
    value: Array.isArray(value) ? [...value] : value,
    editable: access.editable,
    reason: access.reason,
  };
}

/**
 * Resolve gradient canvas handles for the active layer.
 *
 * Exactly one of these targets is used:
 *  - `selectedNodeId`: a single selected Linear / Radial / Angular Gradient
 *    Fill node in the graph; or
 *  - `artworkTarget`: the layer ID (or `true`) of a single selected simple
 *    Gradient Artwork, resolved through `layer.output`'s literal paint route.
 *
 * Every authored parameter is always represented by a handle, with
 * `editable: false` and a human-readable `reason` when the parameter is
 * locked, connected to a source, driven by an expression, or its layer/node
 * is locked. `zoom` is screen px per artboard unit and positions the Angular
 * knob at a constant on-screen radius (`56 / zoom`).
 */
export function resolveGradientHandles(
  layer,
  { selectedNodeId = null, artworkTarget = null, zoom = 1 } = {},
) {
  if (
    !layer ||
    typeof layer !== 'object' ||
    typeof layer.id !== 'string' ||
    !Array.isArray(layer.nodes)
  )
    return unsupported('invalid-layer', 'Select one artwork or Gradient Fill node.');

  const artworkSelected = artworkTarget === layer.id || artworkTarget === true;
  let node;
  let source;
  if (artworkSelected) {
    const resolved = resolveArtworkGradientNode(layer);
    if (!resolved.supported) return resolved;
    node = resolved.gradient;
    source = 'artwork';
  } else if (typeof selectedNodeId === 'string' && selectedNodeId) {
    node = layer.nodes.find((entry) => entry?.id === selectedNodeId);
    if (!node)
      return unsupported('missing-node', 'The selected Gradient Fill node is unavailable.');
    if (!isGradientFill(node))
      return unsupported(
        'unsupported-node',
        'Select a Linear, Radial or Angular Gradient Fill node to show canvas handles.',
      );
    if (node.bypassed)
      return unsupported(
        'bypassed-gradient',
        `Restore the bypassed ${node.type} before editing it on the canvas.`,
      );
    source = 'node';
  } else {
    return unsupported(
      'no-selection',
      'Select a Gradient Fill node or a simple gradient artwork to show canvas handles.',
    );
  }

  const layerLocked = layer.locked === true;
  // Guard against non-finite or non-positive zoom values.
  const scale = Number.isFinite(zoom) && zoom > 0 ? zoom : 1;
  let values;
  let handles;
  let guides;
  if (node.type === 'Linear Gradient Fill') {
    if (!validParameter(node, 'start', 'Vector2') || !validParameter(node, 'end', 'Vector2'))
      return unsupported(
        'invalid-parameters',
        'Linear Gradient Fill start and end must be finite Vector2 values.',
      );
    const start = [...node.params.start.value],
      end = [...node.params.end.value];
    values = { start, end };
    handles = [
      makeHandle('start', 'Vector2', start, start, accessFor(node, 'start', layerLocked)),
      makeHandle('end', 'Vector2', end, end, accessFor(node, 'end', layerLocked)),
    ];
    guides = [{ from: [...start], to: [...end] }];
  } else if (node.type === 'Radial Gradient Fill') {
    if (!validParameter(node, 'center', 'Vector2') || !validParameter(node, 'radius', 'Scalar'))
      return unsupported(
        'invalid-parameters',
        'Radial Gradient Fill center must be a finite Vector2 and radius a finite Scalar.',
      );
    const center = [...node.params.center.value],
      radius = node.params.radius.value,
      radiusPoint = [center[0] + radius, center[1]];
    values = { center, radius };
    handles = [
      makeHandle('center', 'Vector2', center, center, accessFor(node, 'center', layerLocked)),
      makeHandle('radius', 'Scalar', radiusPoint, radius, accessFor(node, 'radius', layerLocked)),
    ];
    guides = [{ from: [...center], to: [...radiusPoint] }];
  } else if (node.type === 'Angular Gradient Fill') {
    if (!validParameter(node, 'center', 'Vector2') || !validParameter(node, 'angle', 'Scalar'))
      return unsupported(
        'invalid-parameters',
        'Angular Gradient Fill center must be a finite Vector2 and angle a finite Scalar.',
      );
    const center = [...node.params.center.value],
      angle = node.params.angle.value,
      radians = (angle * Math.PI) / 180,
      knobDistance = GRADIENT_HANDLE_ANGLE_KNOB_DISTANCE / scale,
      knob = [
        center[0] + Math.cos(radians) * knobDistance,
        center[1] + Math.sin(radians) * knobDistance,
      ];
    values = { center, angle };
    handles = [
      makeHandle('center', 'Vector2', center, center, accessFor(node, 'center', layerLocked)),
      makeHandle('angle', 'Scalar', knob, angle, accessFor(node, 'angle', layerLocked)),
    ];
    guides = [{ from: [...center], to: knob }];
  } else {
    return unsupported(
      'unsupported-node',
      'Canvas handles support Linear, Radial and Angular Gradient Fill nodes.',
    );
  }

  return {
    supported: true,
    source,
    layerId: layer.id,
    nodeId: node.id,
    type: node.type,
    values,
    handles,
    guides,
  };
}

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
// Authored gradient values use clean hundredths after a drag; -0 is normalized
// so Inspector and node-card fields never show a negative zero.
const roundHundredth = (value) => {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
};
const roundPoint = (point) => [roundHundredth(point[0]), roundHundredth(point[1])];

function snapVectorFromAnchor(anchor, point, stepDegrees) {
  const dx = point[0] - anchor[0],
    dy = point[1] - anchor[1],
    length = Math.hypot(dx, dy);
  if (!Number.isFinite(length) || !(length > 1e-9)) return null;
  const step = (stepDegrees * Math.PI) / 180,
    angle = Math.round(Math.atan2(dy, dx) / step) * step;
  return roundPoint([anchor[0] + Math.cos(angle) * length, anchor[1] + Math.sin(angle) * length]);
}

/**
 * Convert an absolute artboard pointer position into the next authored value
 * for one editable handle. Returns `{ kind, key, value }` or `null` when the
 * handle is missing/read-only, the pointer is invalid or the result would
 * collapse a linear gradient endpoint. Shift snaps Linear endpoint directions
 * and the Angular angle to 15° steps; Alt bypasses snapping. Radial radius is
 * always at least 1 px and both scalar values stay in their authored range.
 */
export function dragGradientHandle(
  resolved,
  kind,
  pointer,
  { shiftKey = false, altKey = false } = {},
) {
  if (!resolved?.supported || !Array.isArray(resolved.handles)) return null;
  if (!finitePoint(pointer)) return null;
  const handle = resolved.handles.find((entry) => entry.kind === kind);
  if (!handle || handle.editable !== true) return null;
  const values = resolved.values;
  const snap = shiftKey && !altKey;
  if (resolved.type === 'Linear Gradient Fill') {
    if (kind !== 'start' && kind !== 'end') return null;
    const anchor = kind === 'start' ? values.end : values.start;
    const next = snap
      ? snapVectorFromAnchor(anchor, pointer, GRADIENT_HANDLE_ANGLE_STEP)
      : roundPoint(pointer);
    if (!next || !finitePoint(next)) return null;
    if (Math.hypot(next[0] - anchor[0], next[1] - anchor[1]) <= 1e-9) return null;
    return { kind, key: kind, value: next };
  }
  if (resolved.type === 'Radial Gradient Fill') {
    if (kind === 'center')
      return {
        kind,
        key: kind,
        value: roundPoint([
          clamp(pointer[0], -MAX_GRADIENT_COORDINATE, MAX_GRADIENT_COORDINATE),
          clamp(pointer[1], -MAX_GRADIENT_COORDINATE, MAX_GRADIENT_COORDINATE),
        ]),
      };
    if (kind === 'radius') {
      const distance = Math.hypot(pointer[0] - values.center[0], pointer[1] - values.center[1]);
      if (!Number.isFinite(distance)) return null;
      return {
        kind,
        key: kind,
        value: roundHundredth(
          clamp(
            Math.max(GRADIENT_HANDLE_MIN_RADIUS, distance),
            GRADIENT_HANDLE_MIN_RADIUS,
            MAX_GRADIENT_RADIUS,
          ),
        ),
      };
    }
    return null;
  }
  if (resolved.type === 'Angular Gradient Fill') {
    if (kind === 'center')
      return {
        kind,
        key: kind,
        value: roundPoint([
          clamp(pointer[0], -MAX_GRADIENT_COORDINATE, MAX_GRADIENT_COORDINATE),
          clamp(pointer[1], -MAX_GRADIENT_COORDINATE, MAX_GRADIENT_COORDINATE),
        ]),
      };
    if (kind === 'angle') {
      const dx = pointer[0] - values.center[0],
        dy = pointer[1] - values.center[1];
      if (!Number.isFinite(dx) || !Number.isFinite(dy) || Math.hypot(dx, dy) < 1e-9) return null;
      let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (snap) angle = Math.round(angle / GRADIENT_HANDLE_ANGLE_STEP) * GRADIENT_HANDLE_ANGLE_STEP;
      return { kind, key: kind, value: roundHundredth(angle) };
    }
    return null;
  }
  return null;
}
