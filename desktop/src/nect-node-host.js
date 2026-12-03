import { joinSlotsProtocol } from './join-slots-protocol.js';
import { tangentCirclesProtocol } from './tangent-circles-protocol.js';
import { booleanSlotsProtocol } from './boolean-slots-protocol.js';
import { transformModeProtocol } from './transform-mode-protocol.js';
import { isColor, isVector2 } from './node-value-validation.js';

// Trusted host adapters: declaration structure is separate from authored Document validation.
const scalar = Object.freeze({
  validateDefault: (value) => typeof value === 'number' && Number.isFinite(value),
  validateOutput: () => true,
});
export const nectNodeHost = Object.freeze({
  shapeProtocols: new Map([
    ['nect.join-slots', joinSlotsProtocol],
    ['nect.boolean-slots', booleanSlotsProtocol],
    ['nect.tangent-circles', tangentCirclesProtocol],
    ['nect.transform-mode', transformModeProtocol],
  ]),
  types: new Map([
    ['Scalar', scalar],
    [
      'Boolean',
      Object.freeze({
        validateDefault: (value) => typeof value === 'boolean',
        validateOutput: () => true,
      }),
    ],
    ['Color', Object.freeze({ validateDefault: isColor, validateOutput: () => true })],
    [
      'Image',
      Object.freeze({ validateDefault: (value) => value === null, validateOutput: () => true }),
    ],
    [
      'PaintedPath',
      Object.freeze({ validateDefault: (value) => value === null, validateOutput: () => true }),
    ],
    [
      'Path',
      Object.freeze({ validateDefault: (value) => value === null, validateOutput: () => true }),
    ],
    ['Vector2', Object.freeze({ validateDefault: isVector2, validateOutput: () => true })],
  ]),
  validateOutputs: (outputs) =>
    outputs.every(
      (output) =>
        typeof output.label === 'string' &&
        (output.legacyDefault === undefined || output.legacyDefault === true),
    ) && outputs.filter((output) => output.legacyDefault === true).length <= 1,
});
export function nectOutputPort(output) {
  return output.legacyDefault ? undefined : output.id;
}
