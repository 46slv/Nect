import { ARTWORK_GRAPH_COLUMN, ARTWORK_GRAPH_ORIGIN, ARTWORK_TYPES } from './artwork-creation.js';
import { resolveArtworkMoveTarget } from './artwork-move-target.js';
import {
  hasExternalArtworkMoveConsumer,
  outputType,
  parameter,
  socketCompatibleFor,
} from './core.js';

// Entry identity is independent of both the visible name and the node type.
export const TRANSFORM_EFFECT_ID = 'builtin.transform.v1';
export const REPEATER_EFFECT_ID = 'builtin.geometry-repeater.v1';
export const ARTWORK_EFFECTS = Object.freeze({
  [TRANSFORM_EFFECT_ID]: 'Transform',
  [REPEATER_EFFECT_ID]: 'Geometry Repeater',
});

const unsupported = (code, reason) => ({ supported: false, code, reason });

export function planTransformEffect(doc, layerId, options = {}) {
  return planArtworkEffect(doc, layerId, TRANSFORM_EFFECT_ID, options);
}

// The caller rechecks its Session/project envelope and this exact edge before committing.
export function planArtworkEffect(doc, layerId, effectId, options = {}) {
  if (!Object.hasOwn(ARTWORK_EFFECTS, effectId))
    return unsupported('unknown-effect', 'Unknown effect');
  const move = resolveArtworkMoveTarget(doc, layerId, options);
  if (!move.supported) return move;
  const route = move.target.route,
    layer = doc.layers.find((item) => item.id === layerId);
  if (
    !layer ||
    route.length !== 3 ||
    !ARTWORK_TYPES.includes(route[0].type) ||
    route[1].type !== 'Fill' ||
    route[2].type !== 'Output' ||
    move.target.nodeId !== route[0].nodeId ||
    move.target.outputNodeId !== layer.output
  )
    return unsupported('unsupported-route', 'Select a simple filled artwork.');
  if (layer.nodes.length >= 2000)
    return unsupported('node-limit', 'This artwork already has the maximum number of nodes.');

  const byId = new Map(layer.nodes.map((item) => [item.id, item])),
    source = byId.get(route[0].nodeId),
    fill = byId.get(route[1].nodeId),
    output = byId.get(route[2].nodeId),
    fillPath = parameter(fill, 'path'),
    outputPath = parameter(output, 'path');
  if (
    !source ||
    !fillPath ||
    !outputPath ||
    fillPath.locked !== false ||
    fillPath.type !== 'PaintedPath' ||
    outputPath.type !== 'PaintedPath' ||
    fillPath.source !== source.id ||
    outputPath.source !== fill.id ||
    fillPath.sourcePort !== undefined ||
    outputPath.sourcePort !== undefined ||
    outputType(source) !== 'Path' ||
    !socketCompatibleFor(source, fill, 'path') ||
    !socketCompatibleFor(fill, output, 'path')
  )
    return unsupported('unavailable-edge', 'The artwork path connection cannot be changed.');

  const allowed = [
    { source: source.id, nodeId: fill.id, key: 'path' },
    { source: fill.id, nodeId: output.id, key: 'path' },
  ];
  if (
    hasExternalArtworkMoveConsumer(
      doc,
      layerId,
      route.map((item) => item.nodeId),
      allowed,
    )
  )
    return unsupported('shared-route', 'The artwork path is used elsewhere.');

  return {
    supported: true,
    target: {
      effectId,
      layerId,
      outputNodeId: output.id,
      consumerNodeId: fill.id,
      inputKey: 'path',
      producerNodeId: source.id,
      producerPort: null,
    },
  };
}

// Reserve a whole graph column rather than estimating card heights. Text and
// other expanded cards can be taller than their unmeasured model representation.
export function placeArtworkEffect(layer, target) {
  const source = layer.nodes.find((item) => item.id === target.producerNodeId);
  if (!source) throw Error('The artwork path source is unavailable');
  const width = 264,
    gap = 24,
    boxes = layer.nodes
      .map((item) => ({ x: item.position[0], width: item.width ?? width }))
      .sort((a, b) => a.x - b.x);
  if (target.effectId === REPEATER_EFFECT_ID) {
    const consumer = layer.nodes.find((item) => item.id === target.consumerNodeId),
      output = layer.nodes.find((item) => item.id === target.outputNodeId),
      [startX, startY] = ARTWORK_GRAPH_ORIGIN;
    // Only expand the original creation layout. Existing manual placement and
    // node sizing on any other layout remain part of the authored document.
    const stock =
      layer.nodes.length === 3 &&
      [source, consumer, output].every(
        (item, index) =>
          (item.width ?? width) === width &&
          item.position[0] === startX + index * ARTWORK_GRAPH_COLUMN &&
          item.position[1] === startY,
      );
    if (stock) {
      consumer.position = [consumer.position[0] + ARTWORK_GRAPH_COLUMN, startY];
      output.position = [output.position[0] + ARTWORK_GRAPH_COLUMN, startY];
      return [startX + ARTWORK_GRAPH_COLUMN, startY];
    }
    const between = source.position[0] + (source.width ?? width) + gap;
    if (
      between + width + gap <= consumer.position[0] &&
      boxes.every((box) => between + width + gap <= box.x || between >= box.x + box.width + gap)
    )
      return [between, source.position[1]];
  }
  let x = 40;
  for (const box of boxes) {
    if (x + width + gap <= box.x) break;
    if (x >= box.x + box.width + gap) continue;
    x = box.x + box.width + gap;
  }
  if (!Number.isFinite(x)) throw Error('No graph position is available for this effect');
  return [x, Math.max(40, source.position[1])];
}

export function sameTransformEffectTarget(a, b) {
  return a?.effectId === TRANSFORM_EFFECT_ID && sameArtworkEffectTarget(a, b);
}

export function sameArtworkEffectTarget(a, b) {
  const keys = [
    'effectId',
    'layerId',
    'outputNodeId',
    'consumerNodeId',
    'inputKey',
    'producerNodeId',
    'producerPort',
  ];
  return (
    !!a &&
    !!b &&
    keys.every((key) => Object.hasOwn(a, key) && Object.hasOwn(b, key) && a[key] === b[key]) &&
    Object.hasOwn(ARTWORK_EFFECTS, a.effectId) &&
    a.inputKey === 'path' &&
    a.producerPort === null
  );
}
