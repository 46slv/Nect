// Graph-space coordinates. Ordinary graph edges use one cubic. Repeater links
// in a manually arranged graph can leave their row to keep the connection in view.
export function graphWirePath(from, to, cards = []) {
  const [x, y] = from,
    [xx, yy] = to;
  const tangent = Math.min(80, Math.max(8, (xx - x) / 2));
  const direct = `M${x},${y} C${x + tangent},${y} ${xx - tangent},${yy} ${xx},${yy}`;
  if (!cards.length) return direct;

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
  return direct;
}

function overlaps(card, left, right, top, bottom) {
  return (
    left < card.right + 3 && right > card.left - 3 && top < card.bottom + 3 && bottom > card.top - 3
  );
}
