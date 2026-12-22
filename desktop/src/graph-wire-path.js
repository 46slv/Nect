// Graph-space coordinates. Ordinary graph edges use one cubic whose final
// straight lead-in carries the direction arrow; reverse edges wrap around
// cards so they never tunnel through a node. Repeater links in a manually
// arranged graph keep their existing row-leaving orthogonal route.
const WIRE_LEAD = 12;
const WIRE_BLEND_START = 32;
const WIRE_BLEND_END = 96;
const WIRE_MAX_ARRIVAL = (75 * Math.PI) / 180;

export function graphWirePath(from, to, cards = []) {
  const [x, y] = from,
    [xx, yy] = to;
  const direct = directWirePath(from, to);
  if (!cards.length) return xx > x ? direct : reverseWirePath(from, to, []);
  const margin = 12,
    start = x + margin,
    end = xx - margin;
  const prior = cards[0],
    next = cards[1];
  const x1 = Math.max(start, prior.right + margin),
    x2 = Math.min(end, next.left - margin);
  const left = Math.min(x, xx, x1, x2),
    right = Math.max(x, xx, x1, x2),
    others = cards.slice(2).filter((card) => left < card.right + 3 && right > card.left - 3);
  if (x1 <= x2 && !others.some((card) => overlaps(card, x, xx, Math.min(y, yy), Math.max(y, yy))))
    return direct;

  const obstacles = [prior, next, ...others];
  const rows = new Set([Math.max(4, Math.min(y, yy) - margin), Math.max(y, yy) + margin]);
  for (const card of obstacles) {
    if (card.top >= margin + 4) rows.add(card.top - margin);
    rows.add(card.bottom + margin);
  }
  const distance = (row) => Math.abs(row - y) + Math.abs(row - yy);
  // Dense manual graphs can contain thousands of cards. Limit near-endpoint
  // trials and also try the corridor below all obstacles in this span.
  const nearestRows = [...rows].sort((a, b) => distance(a) - distance(b)).slice(0, 12);
  const bottomRow = Math.max(...obstacles.map((card) => card.bottom)) + margin;
  for (const row of new Set([...nearestRows, bottomRow])) {
    if (
      obstacles.some(
        (card) =>
          overlaps(card, x1, x1, Math.min(y, row), Math.max(y, row)) ||
          overlaps(card, x2, x2, Math.min(yy, row), Math.max(yy, row)) ||
          overlaps(card, Math.min(x1, x2), Math.max(x1, x2), row, row),
      ) ||
      others.some((card) => overlaps(card, x, x1, y, y) || overlaps(card, x2, xx, yy, yy))
    )
      continue;
    return `M${x},${y} H${x1} V${row} H${x2} V${yy} H${xx}`;
  }
  return xx > x ? direct : reverseWirePath(from, to, cards);
}

// The direction marker sits 12px behind the socket center (refX=13 with its
// 7px triangle ending 5px before the anchor). Ending the path with a straight
// segment of that length means the marker is placed exactly on the wire for
// every approach angle; for narrow gaps the arrival turns toward the chord so
// the wire does not have to hook into a horizontal tail.
function directWirePath(from, to) {
  const [x, y] = from,
    [xx, yy] = to;
  const dx = xx - x,
    dy = yy - y;
  if (!(dx > 0)) return reverseWirePath(from, to, []);
  const [ux, uy] = arrivalDirection(dx, dy);
  const ex = xx - WIRE_LEAD * ux,
    ey = yy - WIRE_LEAD * uy,
    dxE = ex - x,
    handle = Math.min(80, Math.max(0, dxE) / 2);
  return `M${x},${y} C${x + handle},${y} ${ex - handle * ux},${ey - handle * uy} ${ex},${ey} L ${xx},${yy}`;
}

function arrivalDirection(dx, dy) {
  if (dx >= WIRE_BLEND_END || dy === 0) return [1, 0];
  const chord = Math.atan2(dy, dx);
  const clamped = Math.max(-WIRE_MAX_ARRIVAL, Math.min(WIRE_MAX_ARRIVAL, chord));
  const progress = Math.min(
    1,
    Math.max(0, (dx - WIRE_BLEND_START) / (WIRE_BLEND_END - WIRE_BLEND_START)),
  );
  const eased = progress * progress * (3 - 2 * progress);
  const angle = clamped * (1 - eased);
  return [Math.cos(angle), Math.sin(angle)];
}

// Live preview has no direction marker, so it keeps a smooth direct loop when
// the pointer is left of the source instead of wrapping around cards.
export function graphWirePreviewPath(from, to) {
  const [x, y] = from,
    [xx, yy] = to;
  if (xx > x) return directWirePath(from, to);
  return `M${x},${y} C${x + 80},${y} ${xx - 80},${yy} ${xx},${yy}`;
}

function reverseWirePath(from, to, cards) {
  const [x, y] = from,
    [xx, yy] = to;
  const margin = 12;
  const bounds = cards.filter(
    (card) =>
      card &&
      Number.isFinite(card.left) &&
      Number.isFinite(card.top) &&
      Number.isFinite(card.right) &&
      Number.isFinite(card.bottom),
  );
  const xR = Math.max(x, xx, ...bounds.map((card) => card.right)) + margin;
  const xL = xx - WIRE_LEAD;
  const relevant = bounds.filter((card) => card.left < xR + margin && card.right > xL - margin);
  const topLane = Math.min(y, yy, ...relevant.map((card) => card.top)) - margin;
  const bottomLane = Math.max(y, yy, ...relevant.map((card) => card.bottom)) + margin;
  const top = topLane >= 4;
  const lane =
    top &&
    (!bottomLane ||
      Math.abs(topLane - y) + Math.abs(topLane - yy) <=
        Math.abs(bottomLane - y) + Math.abs(bottomLane - yy))
      ? topLane
      : bottomLane;
  return `M${x},${y} H${xR} V${lane} H${xL} V${yy} H${xx}`;
}

function overlaps(card, left, right, top, bottom) {
  return (
    left < card.right + 3 && right > card.left - 3 && top < card.bottom + 3 && bottom > card.top - 3
  );
}
