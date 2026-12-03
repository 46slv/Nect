export const TANGENT_PATH_TYPE = 'Tangent Path';
export const TANGENT_CIRCLE_LIMIT = 128;
export const TANGENT_CIRCLE_TYPES = Object.freeze({
  center: 'Vector2',
  radius: 'Scalar',
  clockwise: 'Boolean',
});
const circleFields = Object.keys(TANGENT_CIRCLE_TYPES);
const circleId = /^[A-Za-z0-9][A-Za-z0-9_-]{0,90}$/;

export const tangentCircleKey = (id, field) => 'circle_' + id + '_' + field;

export function parseTangentParamKey(key) {
  const parts = /^circle_([A-Za-z0-9][A-Za-z0-9_-]{0,90})_(center|radius|clockwise)$/.exec(key);
  return parts ? { id: parts[1], field: parts[2] } : null;
}

export function validTangentCircleIds(ids) {
  return (
    Array.isArray(ids) &&
    ids.length > 0 &&
    ids.length <= TANGENT_CIRCLE_LIMIT &&
    new Set(ids).size === ids.length &&
    ids.every((id) => typeof id === 'string' && circleId.test(id))
  );
}

export function tangentCircleParameters(id, values = {}) {
  const { center = [350, 250], radius = 120, clockwise = true } = values;
  const valuesByField = { center, radius, clockwise };
  return Object.fromEntries(
    circleFields.map((field) => [
      tangentCircleKey(id, field),
      {
        type: TANGENT_CIRCLE_TYPES[field],
        value: valuesByField[field],
        expression: '',
        locked: false,
      },
    ]),
  );
}

function snapshot(node) {
  const ids = node.tangentCircleIds;
  if (!validTangentCircleIds(ids)) throw Error('Invalid Tangent Path circle order');
  return Object.freeze({
    nodeId: node.id,
    circleIds: Object.freeze([...ids]),
    slots: Object.freeze(
      ids.flatMap((id) =>
        circleFields.map((field) => Object.freeze({ id: tangentCircleKey(id, field) })),
      ),
    ),
  });
}

export function readTangentCircle(id, read) {
  return {
    id,
    center: read(tangentCircleKey(id, 'center')),
    radius: read(tangentCircleKey(id, 'radius')),
    wrap: read(tangentCircleKey(id, 'clockwise')) ? 'cw' : 'ccw',
  };
}

export const tangentCirclesProtocol = Object.freeze({
  validateDeclaration: (shape) =>
    shape &&
    Object.keys(shape).length === 2 &&
    shape.protocol === 'nect.tangent-circles' &&
    shape.revision === 1,
  snapshot,
  resolve: (shape, outputs) => ({
    resultType: 'Path',
    outputs,
    active: shape.slots.map(({ id }) => id),
  }),
  initialFields: () => ({
    tangentCircleIds: ['initial'],
    params: tangentCircleParameters('initial'),
  }),
  staticOutputs: true,
  staticOutputType: 'Path',
});
