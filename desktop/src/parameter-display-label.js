const STAR_PARAMETER_LABELS = Object.freeze({
  points: 'Points',
  outerRadius: 'Outer radius',
  innerRadius: 'Inner radius',
  center: 'Center',
  rotation: 'Rotation',
});

export function starParameterLabel(type, key) {
  return type === 'Star' && Object.hasOwn(STAR_PARAMETER_LABELS, key)
    ? STAR_PARAMETER_LABELS[key]
    : key;
}
