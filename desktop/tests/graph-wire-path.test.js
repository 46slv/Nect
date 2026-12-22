import test from 'node:test';
import assert from 'node:assert/strict';
import { graphWirePath, graphWirePreviewPath } from '../src/graph-wire-path.js';

const LEAD = 12;
const ARROW_HALF_WIDTH = 3;
const numbers = (d) => d.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi).map(Number);

function directParts(d) {
  assert.match(d, /^M[^C]+ C[^L]+ L[^L]+$/, `direct cubic with straight lead: ${d}`);
  const n = numbers(d);
  assert.equal(n.length, 10, `M C L has ten numbers: ${d}`);
  return {
    p0: [n[0], n[1]],
    p1: [n[2], n[3]],
    p2: [n[4], n[5]],
    p3: [n[6], n[7]],
    end: [n[8], n[9]],
  };
}

function cubicAt({ p0, p1, p2, p3 }, t) {
  const u = 1 - t;
  return [0, 1].map(
    (axis) =>
      u * u * u * p0[axis] +
      3 * u * u * t * p1[axis] +
      3 * u * t * t * p2[axis] +
      t * t * t * p3[axis],
  );
}

function assertMonotoneBounds(parts, from, to) {
  const { p3 } = parts;
  const xValues = [from[0], p3[0]];
  const yValues = [from[1], p3[1]];
  const [xMin, xMax] = [Math.min(...xValues), Math.max(...xValues)];
  const [yMin, yMax] = [Math.min(...yValues), Math.max(...yValues)];
  for (let i = 0; i <= 40; i++) {
    const [x, y] = cubicAt(parts, i / 40);
    assert.ok(x >= xMin - 1e-6 && x <= xMax + 1e-6, `x ${x} stays in [${xMin}, ${xMax}]`);
    assert.ok(y >= yMin - 1e-6 && y <= yMax + 1e-6, `y ${y} stays in [${yMin}, ${yMax}]`);
  }
}

function assertStraightLead(parts, expectedEnd, label) {
  const { p3, end, p0, p1 } = parts;
  assert.ok(
    Math.abs(end[0] - expectedEnd[0]) < 1e-9 && Math.abs(end[1] - expectedEnd[1]) < 1e-9,
    `${label}: exact endpoint`,
  );
  const dx = end[0] - p3[0],
    dy = end[1] - p3[1],
    length = Math.hypot(dx, dy);
  assert.ok(Math.abs(length - LEAD) < 1e-9, `${label}: straight lead length ${length}`);
  assert.ok(dx > 0, `${label}: arrival points toward the socket`);
  // The start tangent remains horizontal to the right.
  assert.ok(Math.abs(p1[1] - p0[1]) < 1e-9 && p1[0] > p0[0], `${label}: horizontal start`);
  return [dx / length, dy / length];
}

test('graph wire close lateral gaps keep the arrow base and curve inside the card gap', () => {
  for (const gap of [15, 20, 24, 30, 40])
    for (const dy of [-170, -70, 70, 170]) {
      const from = [344, 99.5],
        to = [344 + gap, 99.5 + dy];
      const d = graphWirePath(from, to),
        parts = directParts(d),
        direction = assertStraightLead(parts, to, `gap ${gap} dy ${dy}`);
      assertMonotoneBounds(parts, from, to);
      const [ux, uy] = direction;
      assert.ok(Math.abs(Math.atan2(uy, ux)) <= (75 * Math.PI) / 180 + 1e-9);
      // The triangle base at p3 spans across the approach direction. Both
      // corners stay between the source card edge and the target card edge so
      // the arrow is never hidden behind either card.
      const baseMinX = parts.p3[0] - ARROW_HALF_WIDTH * Math.abs(uy);
      const baseMaxX = parts.p3[0] + ARROW_HALF_WIDTH * Math.abs(uy);
      assert.ok(baseMinX >= from[0] - 1e-6, `gap ${gap} dy ${dy}: base clears source ${baseMinX}`);
      assert.ok(baseMaxX <= to[0] + 1e-6, `gap ${gap} dy ${dy}: base clears target ${baseMaxX}`);
    }
});

test('graph wire normal horizontal and diagonal connections end horizontally on a straight lead', () => {
  for (const dx of [150, 250])
    for (const dy of [0, -80, 80, 200]) {
      const from = [100, 300],
        to = [100 + dx, 300 + dy];
      const parts = directParts(graphWirePath(from, to)),
        direction = assertStraightLead(parts, to, `dx ${dx} dy ${dy}`);
      assert.deepEqual(
        direction.map((v) => Math.abs(v)),
        [1, 0],
        `dx ${dx} dy ${dy}`,
      );
      assert.ok(Math.abs(parts.p3[1] - to[1]) < 1e-9);
      assertMonotoneBounds(parts, from, to);
    }
});

test('graph wire forward approach blends smoothly as horizontal room grows', () => {
  let previous = 90;
  for (let dx = 32; dx <= 100; dx += 4) {
    const from = [100, 100],
      to = [100 + dx, 300];
    const direction = assertStraightLead(directParts(graphWirePath(from, to)), to, `dx ${dx}`);
    const angle = (Math.atan2(direction[1], direction[0]) * 180) / Math.PI;
    assert.ok(angle <= previous + 1e-6, `arrival angle does not jump at dx ${dx}`);
    previous = angle;
  }
});

function segments(d) {
  assert.match(d, /^M[^C]+ /);
  const tokens = d.match(/[MHVL]|-?\d+(?:\.\d+)?/gi);
  const points = [];
  let x = 0,
    y = 0;
  for (let i = 0; i < tokens.length; ) {
    const command = tokens[i++];
    if (command === 'M' || command === 'L') {
      x = Number(tokens[i++]);
      y = Number(tokens[i++]);
    } else if (command === 'H') x = Number(tokens[i++]);
    else if (command === 'V') y = Number(tokens[i++]);
    else throw new Error(`Unsupported command ${command} in ${d}`);
    points.push([x, y]);
  }
  return points;
}

function inside(point, card, inset = 2) {
  return (
    point[0] > card.left + inset &&
    point[0] < card.right - inset &&
    point[1] > card.top + inset &&
    point[1] < card.bottom - inset
  );
}

function assertRouteAvoids(d, cards) {
  const points = segments(d);
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1],
      [bx, by] = points[i];
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 2));
    for (let step = 0; step <= steps; step++) {
      const t = step / steps,
        point = [ax + (bx - ax) * t, ay + (by - ay) * t];
      for (const card of cards)
        assert.equal(inside(point, card), false, `${point} crosses card ${JSON.stringify(card)}`);
    }
  }
}

test('graph wire reverse connections wrap around cards and keep a straight horizontal lead', () => {
  const source = { left: 700, top: 100, right: 964, bottom: 300 },
    target = { left: 200, top: 120, right: 464, bottom: 280 },
    from = [964, 120],
    to = [200, 160];
  const d = graphWirePath(from, to, [source, target]);
  assert.equal(d, 'M964,120 H976 V88 H188 V160 H200');
  assertRouteAvoids(d, [source, target]);
  const points = segments(d),
    last = points.at(-1),
    before = points.at(-2);
  assert.deepEqual(last, to);
  assert.equal(before[1], to[1], 'final lead is horizontal');
  assert.equal(to[0] - before[0], LEAD, 'final lead is exactly the marker offset');

  // Other cards in the corridor are also avoided by the fallback wrap.
  const blocker = { left: 500, top: 40, right: 650, bottom: 220 };
  const avoided = graphWirePath(from, to, [source, target, blocker]);
  assertRouteAvoids(avoided, [source, target, blocker]);
  assert.ok(avoided.endsWith('H200'));
});

test('graph wire reverse connections without card bounds still wrap and end at the anchor', () => {
  const from = [500, 100],
    to = [200, 180];
  const d = graphWirePath(from, to),
    points = segments(d);
  assert.deepEqual(points[0], from);
  assert.deepEqual(points.at(-1), to);
  assert.equal(points.at(-1)[1], points.at(-2)[1]);
  assert.equal(to[0] - points.at(-2)[0], LEAD);
  assert.ok(points[1][0] > from[0], 'leaves the source to the right before wrapping');
});

test('graph wire direct repeater edges keep the cubic start and gain the straight lead', () => {
  const source = { left: 660, top: 50, right: 924, bottom: 160 },
    target = { left: 350, top: 50, right: 614, bottom: 130 },
    neighbor = { left: 40, top: 50, right: 304, bottom: 250 };
  const d = graphWirePath([614, 65], [660, 100], [target, source, neighbor]);
  assert.match(d, /^M614,65 C/);
  assertStraightLead(directParts(d), [660, 100], 'repeater direct');
  assert.equal(
    graphWirePath([924, 65], [350, 100], [source, target, neighbor]),
    'M924,65 H936 V38 H338 V100 H350',
  );
});

test('graph wire live preview ends at the pointer with the same forward approach', () => {
  const from = [344, 99.5],
    to = [368, 166];
  const preview = graphWirePreviewPath(from, to),
    wire = graphWirePath(from, to);
  assert.equal(preview, wire);
  assertStraightLead(directParts(preview), to, 'forward preview');

  const backward = graphWirePreviewPath([500, 100], [250, 160]);
  const n = numbers(backward);
  assert.deepEqual(n.slice(0, 2), [500, 100]);
  assert.deepEqual(n.slice(-2), [250, 160]);
  assert.match(backward, /^M500,100 C/);
});
