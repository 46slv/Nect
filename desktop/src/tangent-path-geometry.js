const TAU = 2 * Math.PI;
const geometryDiagnostics = new Set([
  'TANGENT_PATH_NO_TANGENT',
  'TANGENT_PATH_DEGENERATE',
  'TANGENT_PATH_INVALID_RADIUS',
  'TANGENT_PATH_INVALID_CENTER',
  'TANGENT_PATH_OUT_OF_RANGE',
]);
export const isTangentPathUnavailable = (error) => geometryDiagnostics.has(error?.code);
const ROUNDING = 16 * Number.EPSILON;

export class TangentPathGeometryError extends Error {
  constructor(code, message, pair = null) {
    super(message);
    this.name = 'TangentPathGeometryError';
    this.code = code;
    this.pair = pair;
  }
}

function sameCircle(a, b) {
  return (
    a.wrap === b.wrap &&
    a.radius === b.radius &&
    a.center[0] === b.center[0] &&
    a.center[1] === b.center[1]
  );
}

function visibleCircles(rows) {
  if (!rows.length)
    throw new TangentPathGeometryError('TANGENT_PATH_EMPTY', 'Tangent Path needs a circle.');
  const circles = [];
  for (const row of rows) {
    if (!Array.isArray(row.center) || row.center.length !== 2 || !row.center.every(Number.isFinite))
      throw new TangentPathGeometryError(
        'TANGENT_PATH_INVALID_CENTER',
        'Circle ' + row.id + ' needs a finite position.',
      );
    if (!Number.isFinite(row.radius) || row.radius <= 0)
      throw new TangentPathGeometryError(
        'TANGENT_PATH_INVALID_RADIUS',
        'Circle ' + row.id + ' needs a positive finite radius.',
      );
    if (!['cw', 'ccw'].includes(row.wrap))
      throw new TangentPathGeometryError(
        'TANGENT_PATH_INVALID_WRAP',
        'Circle ' + row.id + ' needs a wrap direction.',
      );
    if (!circles.length || !sameCircle(circles.at(-1), row)) circles.push(row);
  }
  if (circles.length > 1 && sameCircle(circles[0], circles.at(-1))) circles.pop();
  return circles;
}

const sign = (circle) => (circle.wrap === 'cw' ? 1 : -1);
const turn = ([x, y]) => [-y, x];
const scaled = ([x, y], scale) => [x * scale, y * scale];
const add = ([x, y], [u, v]) => [x + u, y + v];
const contact = (circle, radial) => add(circle.center, scaled(radial, circle.radius));

function directedJoin(a, b) {
  const dx = b.center[0] - a.center[0];
  const dy = b.center[1] - a.center[1];
  const distance = Math.hypot(dx, dy);
  const delta = sign(b) * b.radius - sign(a) * a.radius;
  const ratio = delta / distance;
  if (!Number.isFinite(distance) || !Number.isFinite(ratio) || Math.abs(ratio) > 1 + ROUNDING)
    throw new TangentPathGeometryError(
      'TANGENT_PATH_NO_TANGENT',
      'No common tangent between circles ' + a.id + ' and ' + b.id + '.',
      [a.id, b.id],
    );
  const across = Math.max(-1, Math.min(1, ratio));
  const along = Math.sqrt((1 - Math.abs(across)) * (1 + Math.abs(across)));
  const e = [dx / distance, dy / distance];
  const direction = add(scaled(e, along), scaled(turn(e), -across));
  const radialA = scaled(turn(direction), -sign(a));
  const radialB = scaled(turn(direction), -sign(b));
  const from = contact(a, radialA);
  const to = along === 0 ? from : contact(b, radialB);
  return {
    fromId: a.id,
    toId: b.id,
    from,
    to,
    direction,
    radialA,
    radialB,
    hasLine: from[0] !== to[0] || from[1] !== to[1],
  };
}

const encodedId = (id) => {
  const uuid =
    /^circle-([0-9a-f]{8})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{12})$/.exec(id);
  return uuid ? 'u' + uuid.slice(1).join('') : 'i' + id.length + '_' + id;
};

function addArc(segments, circle, start, end, from, identity, single = false) {
  const direction = sign(circle);
  const radians = Math.atan2(
    start[0] * end[1] - start[1] * end[0],
    start[0] * end[0] + start[1] * end[1],
  );
  if (!single && Math.abs(radians) <= ROUNDING) return;
  const sweep = single
    ? TAU * direction
    : radians * direction < 0
      ? radians + TAU * direction
      : radians;
  const count = Math.max(1, Math.ceil(Math.abs(sweep) / (Math.PI / 2) - ROUNDING));
  const step = sweep / count;
  const handle = (4 / 3) * Math.tan(Math.abs(step) / 4) * circle.radius * direction;
  const firstAngle = Math.atan2(start[1], start[0]);
  const radialAt = (index) => {
    if (index === 0) return start;
    if (index === count) return end;
    const angle = firstAngle + index * step;
    return [Math.cos(angle), Math.sin(angle)];
  };
  for (let index = 0; index < count; index++) {
    const radial = radialAt(index);
    segments.push({
      id: identity + ':' + count + ':' + index,
      position: index === 0 ? from : contact(circle, radial),
      out: scaled(turn(radial), handle),
      in: scaled(turn(radialAt(index + 1)), -handle),
    });
  }
}

export function buildTangentPath(rows, nodeId) {
  const circles = visibleCircles(rows);
  const joins = [];
  const segments = [];
  const contourId = nodeId + ':tangent';
  if (circles.length === 1) {
    const [circle] = circles;
    const radial = [1, 0];
    addArc(
      segments,
      circle,
      radial,
      radial,
      contact(circle, radial),
      'a:' + encodedId(circle.id),
      true,
    );
  } else {
    circles.forEach((circle, index) =>
      joins.push(directedJoin(circle, circles[(index + 1) % circles.length])),
    );
    circles.forEach((circle, index) => {
      const incoming = joins[(index + circles.length - 1) % circles.length];
      const outgoing = joins[index];
      const identity = [incoming.fromId, circle.id, outgoing.toId].map(encodedId).join(':');
      addArc(segments, circle, incoming.radialB, outgoing.radialA, incoming.to, 'a:' + identity);
      if (outgoing.hasLine)
        segments.push({ id: 'l:' + identity, position: outgoing.from, out: [0, 0], in: [0, 0] });
    });
  }
  if (!segments.length)
    throw new TangentPathGeometryError(
      'TANGENT_PATH_DEGENERATE',
      'The selected circles produce no contour.',
    );
  const points = segments.map((segment, index) => ({
    id: contourId + ':' + segment.id,
    position: segment.position,
    handleA: segments[(index + segments.length - 1) % segments.length].in,
    handleB: segment.out,
  }));
  if (
    points.some(
      ({ position, handleA, handleB }) =>
        ![position, handleA, handleB].every((v) => v.every(Number.isFinite)),
    )
  )
    throw new TangentPathGeometryError(
      'TANGENT_PATH_OUT_OF_RANGE',
      'Tangent Path values exceed the finite coordinate range.',
    );
  return { path: { contours: [{ id: contourId, closed: true, points }] }, guides: { joins } };
}
