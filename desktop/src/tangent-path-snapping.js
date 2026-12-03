const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function peers(moved, others) {
  return others.filter(
    (row) =>
      row.id !== moved.id &&
      row.center.every(Number.isFinite) &&
      Number.isFinite(row.radius) &&
      row.radius > 0,
  );
}

function closest(rows, tolerance, score) {
  let best;
  let distance = Infinity;
  for (const row of rows) {
    const value = score(row);
    if (
      value <= tolerance &&
      (value < distance || (value === distance && (!best || row.id < best.id)))
    ) {
      best = row;
      distance = value;
    }
  }
  return best;
}

export function snapTangentCircleCenter(proposed, moved, others, tolerance) {
  const rows = peers(moved, others);
  const full = closest(rows, tolerance, (row) => distance(proposed, row.center));
  if (full) {
    const to = [...full.center];
    return { center: to, guide: { kind: 'center', from: proposed, to, targetId: full.id } };
  }

  const matches = [];
  for (const axis of [0, 1]) {
    const match = closest(rows, tolerance, (row) => Math.abs(proposed[axis] - row.center[axis]));
    if (match) {
      matches.push({
        axis: axis === 0 ? 'x' : 'y',
        coordinate: match.center[axis],
        targetId: match.id,
      });
    }
  }
  const center = [...proposed];
  for (const match of matches) center[match.axis === 'x' ? 0 : 1] = match.coordinate;
  if (distance(center, proposed) > 0)
    return { center, guide: { kind: 'axes', matches, from: proposed, to: center } };

  const external = closest(rows, tolerance, (row) => {
    const d = distance(proposed, row.center);
    if (d === 0) return Infinity;
    const factor = (row.radius + moved.radius) / d;
    const to = row.center.map((value, axis) => value + (proposed[axis] - value) * factor);
    if (matches.some(({ axis, coordinate }) => to[axis === 'x' ? 0 : 1] !== coordinate))
      return Infinity;
    return Math.abs(d - row.radius - moved.radius);
  });
  if (external) {
    const factor = (external.radius + moved.radius) / distance(proposed, external.center);
    const to = external.center.map((value, axis) => value + (proposed[axis] - value) * factor);
    return { center: to, guide: { kind: 'external', from: proposed, to, targetId: external.id } };
  }
  return {
    center,
    guide: matches.length ? { kind: 'axes', matches, from: proposed, to: center } : null,
  };
}

export function snapTangentCircleRadius(proposed, moved, others, tolerance) {
  const rows = peers(moved, others);
  const equal = closest(rows, tolerance, (row) => Math.abs(proposed - row.radius));
  if (equal)
    return {
      radius: equal.radius,
      guide: { kind: 'radius', center: moved.center, radius: equal.radius, targetId: equal.id },
    };

  const externalRadius = (row) => distance(moved.center, row.center) - row.radius;
  const external = closest(rows, tolerance, (row) => {
    const radius = externalRadius(row);
    return radius > 0 ? Math.abs(proposed - radius) : Infinity;
  });
  if (external) {
    const radius = externalRadius(external);
    return {
      radius,
      guide: { kind: 'external-radius', center: moved.center, radius, targetId: external.id },
    };
  }
  return { radius: proposed, guide: null };
}
