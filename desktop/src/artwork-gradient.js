// Shared contract for moving one literal Linear / Radial / Angular Gradient
// Fill together with its artwork. Gradient coordinates live in absolute
// artboard space, so a whole-artwork translation must add the same XY delta.
export const GRADIENT_FILL_TYPES = Object.freeze([
  'Linear Gradient Fill',
  'Radial Gradient Fill',
  'Angular Gradient Fill',
]);

export const GRADIENT_FILL_TYPE_SET = new Set(GRADIENT_FILL_TYPES);

export const isGradientFill = (node) => GRADIENT_FILL_TYPE_SET.has(node?.type);

// Only these authored Vector2 controls describe where the gradient sits.
// Radius, angle, direction and colors stay untouched by translation.
export const gradientCoordinateKeys = (type) =>
  type === 'Linear Gradient Fill' ? ['start', 'end'] : ['center'];

export const finitePoint = (value) =>
  Array.isArray(value) &&
  value.length === 2 &&
  Number.isFinite(value[0]) &&
  Number.isFinite(value[1]);
