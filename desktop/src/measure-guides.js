// Read-only measurement geometry for the canvas measurement overlay.
// Every coordinate is in document units; display formatting follows the
// active artboard unit (px / mm / cm). Nothing here mutates a document.
import { documentUnitsToDisplayLength } from './artboard-units.js';

export const MEASURE_DIGITS = 2;

export function roundMeasure(value, digits = MEASURE_DIGITS) {
  if (typeof value !== 'number' || !Number.isFinite(value))
    throw Error('Measurement must be a finite number');
  const factor = 10 ** digits;
  // Shift through an exponent string so values such as 1.005 round to 1.01
  // instead of falling to the binary representation below the midpoint.
  const shifted = Number(`${value}e${digits}`);
  const rounded = Number.isFinite(shifted)
    ? Math.round(shifted) / factor
    : Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function formatMeasureNumber(value, unit = 'px', digits = MEASURE_DIGITS) {
  const display = documentUnitsToDisplayLength(value, unit);
  const rounded = roundMeasure(display, digits);
  return rounded === 0 ? '0' : String(rounded);
}

export function formatMeasureLength(value, unit = 'px', digits = MEASURE_DIGITS) {
  return `${formatMeasureNumber(value, unit, digits)} ${unit}`;
}

export function toMeasureBounds(bounds) {
  if (!bounds || typeof bounds !== 'object' || Array.isArray(bounds)) throw Error('Invalid bounds');
  const { x, y, width, height } = bounds;
  if (![x, y, width, height].every((value) => typeof value === 'number' && Number.isFinite(value)))
    throw Error('Invalid bounds');
  if (width < 0 || height < 0) throw Error('Invalid bounds');
  return {
    x,
    y,
    width,
    height,
    right: x + width,
    bottom: y + height,
    cx: x + width / 2,
    cy: y + height / 2,
  };
}

export function boundsFromPathBounds(pathBounds) {
  if (!Array.isArray(pathBounds) || pathBounds.length !== 2) throw Error('Invalid path bounds');
  const [[left, , right], [top, , bottom]] = pathBounds;
  const bounds = { x: left, y: top, width: right - left, height: bottom - top };
  if (![bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite))
    throw Error('Invalid path bounds');
  return bounds;
}

export function unionMeasureBounds(rects) {
  if (!Array.isArray(rects) || rects.length === 0) return null;
  const bounds = rects.map(toMeasureBounds);
  const left = Math.min(...bounds.map((b) => b.x)),
    top = Math.min(...bounds.map((b) => b.y)),
    right = Math.max(...bounds.map((b) => b.right)),
    bottom = Math.max(...bounds.map((b) => b.bottom));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

const rectOf = (b) => ({ x: b.x, y: b.y, width: b.width, height: b.height });

function sizeChip(prefix, value, unit) {
  return `${prefix} ${formatMeasureNumber(value, unit)} ${unit}`;
}

export function measureHoverSize(target, unit = 'px') {
  const b = toMeasureBounds(target);
  return {
    kind: 'size',
    bounds: rectOf(b),
    x: b.x,
    y: b.y,
    width: b.width,
    height: b.height,
    outlines: [{ role: 'target', rect: rectOf(b) }],
    guides: [],
    chips: [
      {
        id: 'size',
        text: `${sizeChip('W', b.width, unit)} × ${sizeChip('H', b.height, unit)}`,
        x: b.cx,
        y: b.y,
        placement: 'above',
      },
      {
        id: 'position',
        text: `X ${formatMeasureNumber(b.x, unit)} ${unit} · Y ${formatMeasureNumber(b.y, unit)} ${unit}`,
        x: b.cx,
        y: b.bottom,
        placement: 'below',
      },
    ],
  };
}

function gapGuide(axis, from, to, value, id, text) {
  return {
    guide: { id, axis, from, to, value },
    chip: { id, text, x: (from[0] + to[0]) / 2, y: (from[1] + to[1]) / 2, placement: 'center' },
  };
}

export function measureBetweenBounds(selected, target, unit = 'px') {
  const a = toMeasureBounds(selected),
    b = toMeasureBounds(target),
    overlapX = Math.min(a.right, b.right) - Math.max(a.x, b.x),
    overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y),
    gapX = overlapX <= 0 ? (overlapX === 0 ? 0 : -overlapX) : null,
    gapY = overlapY <= 0 ? (overlapY === 0 ? 0 : -overlapY) : null,
    overlapping = overlapX > 0 && overlapY > 0,
    guides = [],
    chips = [];

  if (gapX !== null) {
    const y =
      overlapY > 0
        ? (Math.max(a.y, b.y) + Math.min(a.bottom, b.bottom)) / 2
        : b.y >= a.bottom
          ? (a.bottom + b.y) / 2
          : (b.bottom + a.y) / 2;
    const [x1, x2] =
      b.x >= a.right ? [a.right, b.x] : a.x >= b.right ? [b.right, a.x] : [a.cx, b.cx];
    const { guide, chip } = gapGuide(
      'x',
      [x1, y],
      [x2, y],
      gapX,
      'gap-x',
      `X gap ${formatMeasureNumber(gapX, unit)} ${unit}`,
    );
    guides.push(guide);
    chips.push(chip);
  }
  if (gapY !== null) {
    const x =
      overlapX > 0
        ? (Math.max(a.x, b.x) + Math.min(a.right, b.right)) / 2
        : b.x >= a.right
          ? (a.right + b.x) / 2
          : (b.right + a.x) / 2;
    const [y1, y2] =
      b.y >= a.bottom ? [a.bottom, b.y] : a.y >= b.bottom ? [b.bottom, a.y] : [a.cy, b.cy];
    const { guide, chip } = gapGuide(
      'y',
      [x, y1],
      [x, y2],
      gapY,
      'gap-y',
      `Y gap ${formatMeasureNumber(gapY, unit)} ${unit}`,
    );
    guides.push(guide);
    chips.push(chip);
  }
  if (overlapping) {
    // Overlapping shapes have no gap; show the top-left offset as ΔX / ΔY.
    const dx = b.x - a.x,
      dy = b.y - a.y;
    const xGuide = gapGuide(
      'x',
      [a.x, a.y],
      [b.x, a.y],
      dx,
      'offset-x',
      `ΔX ${formatMeasureNumber(dx, unit)} ${unit}`,
    );
    const yGuide = gapGuide(
      'y',
      [b.x, a.y],
      [b.x, b.y],
      dy,
      'offset-y',
      `ΔY ${formatMeasureNumber(dy, unit)} ${unit}`,
    );
    guides.push(xGuide.guide, yGuide.guide);
    chips.push(xGuide.chip, yGuide.chip);
  }
  return {
    kind: 'distance',
    selected: rectOf(a),
    target: rectOf(b),
    overlapping,
    gapX,
    gapY,
    dx: b.x - a.x,
    dy: b.y - a.y,
    centerDx: b.cx - a.cx,
    centerDy: b.cy - a.cy,
    outlines: [
      { role: 'selected', rect: rectOf(a) },
      { role: 'target', rect: rectOf(b) },
    ],
    guides,
    chips,
  };
}

export function measureArtboardEdges(selection, artboard, unit = 'px') {
  const b = toMeasureBounds(selection);
  if (
    !artboard ||
    typeof artboard !== 'object' ||
    !Number.isFinite(artboard.width) ||
    !Number.isFinite(artboard.height) ||
    artboard.width <= 0 ||
    artboard.height <= 0
  )
    throw Error('Invalid artboard');
  const distances = {
    left: b.x,
    right: artboard.width - b.right,
    top: b.y,
    bottom: artboard.height - b.bottom,
  };
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const midX = clamp(b.cx, 0, artboard.width),
    midY = clamp(b.cy, 0, artboard.height);
  const segments = [
    ['edge-left', 'x', [0, midY], [b.x, midY], distances.left, 'Left'],
    ['edge-right', 'x', [b.right, midY], [artboard.width, midY], distances.right, 'Right'],
    ['edge-top', 'y', [midX, 0], [midX, b.y], distances.top, 'Top'],
    ['edge-bottom', 'y', [midX, b.bottom], [midX, artboard.height], distances.bottom, 'Bottom'],
  ];
  const guides = [],
    chips = [];
  for (const [id, axis, from, to, value, label] of segments) {
    const { guide, chip } = gapGuide(
      axis,
      from,
      to,
      value,
      id,
      `${label} ${formatMeasureNumber(value, unit)} ${unit}`,
    );
    guides.push(guide);
    chips.push(chip);
  }
  return {
    kind: 'edges',
    bounds: rectOf(b),
    distances,
    outlines: [{ role: 'selected', rect: rectOf(b) }],
    guides,
    chips,
  };
}

export function formatDragDelta(delta, unit = 'px') {
  if (!Array.isArray(delta) || delta.length !== 2 || !delta.every(Number.isFinite))
    throw Error('Invalid drag delta');
  const [dx, dy] = delta;
  return `ΔX ${formatMeasureNumber(dx, unit)} ${unit} · ΔY ${formatMeasureNumber(dy, unit)} ${unit}`;
}
