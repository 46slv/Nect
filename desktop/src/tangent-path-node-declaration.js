import { TANGENT_PATH_TYPE, readTangentCircle } from './tangent-circles-protocol.js';
import { buildTangentPath } from './tangent-path-geometry.js';

export const tangentPathDeclaration = {
  typeId: TANGENT_PATH_TYPE,
  revision: 1,
  implementationId: 'builtin.tangent-path.v1',
  capabilities: [],
  resultType: 'Path',
  shape: { protocol: 'nect.tangent-circles', revision: 1 },
  parameters: [],
  outputs: [{ id: 'default', label: '', type: 'Path', legacyDefault: true }],
  catalog: {
    categoryId: 'create',
    labelJa: '接線パス',
    aliases: ['接線', 'タンジェント'],
    description: 'Closed path through ordered circle tangents',
    creationRoute: 'add',
  },
};

export function evaluateTangentPath(_operation, read, { nodeId, shape }) {
  return buildTangentPath(
    shape.circleIds.map((id) => readTangentCircle(id, read)),
    nodeId,
  ).path;
}
