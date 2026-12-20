import { resolveArtworkMoveTarget } from './artwork-move-target.js';
import { gradientCoordinateKeys } from './artwork-gradient.js';

// Selection is editor state. The document keeps its independent layer graphs.
export function resolveArtworkMoveSelection(doc, layerIds, options = {}) {
  const ids = [...layerIds];
  if (!ids.length || ids.length > 100 || new Set(ids).size !== ids.length)
    return { supported: false, reason: 'Choose a nonempty set of unique artwork layers.' };
  const targets = [];
  for (const id of ids) {
    // This resolver is the Canvas/translate-artworks route. Alignment and
    // independent duplication continue to use their stricter resolvers.
    const resolved = resolveArtworkMoveTarget(doc, id, { allowBooleanTransform: true, ...options });
    if (!resolved.supported) {
      if (ids.length === 1) return resolved;
      const name = doc.layers.find((l) => l.id === id)?.name || id;
      return {
        supported: false,
        reason: `${name}: ${resolved.reason} No selected artwork moved.`,
      };
    }
    targets.push(resolved.target);
  }
  return {
    supported: true,
    target: targets.length === 1 ? targets[0] : { scope: 'artwork-selection', targets },
  };
}

// Plan every position in every layer before the first write, including overflow
// and late Curve topology failures. Values are always based on gesture origins.
export function translateArtworkTargets(doc, target, delta) {
  const targets = target.scope === 'artwork-selection' ? target.targets : [target];
  translateArtworkMoves(
    doc,
    targets?.map((target) => ({ target, delta })),
  );
}

// Also used by selection alignment, where each artwork has its own delta.
// All members still share the same preflight and single final write boundary.
export function translateArtworkMoves(doc, moves) {
  if (!moves?.length || new Set(moves.map((m) => m.target.layerId)).size !== moves.length)
    throw Error('Choose unique artwork move targets');
  const plan = [];
  for (const { target: t, delta } of moves) {
    if (
      !Array.isArray(delta) ||
      delta.length !== 2 ||
      !Number.isFinite(delta[0]) ||
      !Number.isFinite(delta[1])
    )
      throw Error('Artwork target or delta is unavailable');
    const l = doc.layers.find((l) => l.id === t.layerId),
      n = l?.nodes.find((n) => n.id === t.nodeId);
    if (!n) throw Error('Artwork target or delta is unavailable');
    const batch = t.kind === 'curve-point-positions';
    if (
      batch &&
      (!Array.isArray(n.points) ||
        n.points.length !== t.pointIds.length ||
        n.points.some((pt, i) => pt.id !== t.pointIds[i]))
    )
      throw Error('Artwork anchor topology changed');
    const inputs = batch ? n.points.map((pt) => pt.position) : [n.params[t.parameter]],
      values = batch ? t.positions : [t.value];
    if (!Array.isArray(values) || values.length !== inputs.length)
      throw Error('Artwork translation needs every finite starting position');
    for (let i = 0; i < inputs.length; i++) {
      const value = values[i];
      if (
        !inputs[i] ||
        !Array.isArray(value) ||
        value.length !== 2 ||
        !Number.isFinite(value[0]) ||
        !Number.isFinite(value[1])
      )
        throw Error('Artwork translation needs every finite starting position');
      const next = value.map((v, axis) => v + delta[axis]);
      if (!next.every(Number.isFinite))
        throw Error('Artwork translation must keep every position finite');
      plan.push({
        input: inputs[i],
        next,
        target: t,
        pointIndex: batch ? i : null,
        gradientKey: null,
      });
    }
    if (t.gradient !== undefined) {
      const descriptor = t.gradient;
      if (
        !descriptor ||
        typeof descriptor !== 'object' ||
        typeof descriptor.nodeId !== 'string' ||
        typeof descriptor.type !== 'string' ||
        !Array.isArray(descriptor.parameters)
      )
        throw Error('Artwork gradient target is unavailable');
      const gradient = l.nodes.find((node) => node.id === descriptor.nodeId);
      if (!gradient || gradient.type !== descriptor.type)
        throw Error('Artwork gradient target changed');
      const keys = gradientCoordinateKeys(gradient.type);
      if (
        descriptor.parameters.length !== keys.length ||
        descriptor.parameters.some((parameter, index) => parameter?.key !== keys[index])
      )
        throw Error('Artwork gradient target changed');
      for (const [index, key] of keys.entries()) {
        const value = descriptor.parameters[index].value,
          input = gradient.params?.[key];
        if (
          !input ||
          !Array.isArray(value) ||
          value.length !== 2 ||
          !Number.isFinite(value[0]) ||
          !Number.isFinite(value[1])
        )
          throw Error('Artwork gradient translation needs every finite starting position');
        const next = value.map((v, axis) => v + delta[axis]);
        if (!next.every(Number.isFinite))
          throw Error('Artwork translation must keep every position finite');
        plan.push({
          input,
          next,
          target: t,
          pointIndex: null,
          gradientKey: key,
          gradientNodeId: gradient.id,
        });
      }
    }
  }
  // JSON has no object aliases, but a programmatic caller can share a
  // descriptor or any of its parents with other artwork or metadata. If a
  // Boolean or gradient is selected, detach every edited node/parameter after
  // the whole preflight.
  if (moves.some(({ target }) => target.canvasOnly || target.gradient)) {
    for (const { target } of moves) {
      const layerIndex = doc.layers.findIndex((layer) => layer.id === target.layerId);
      const originalLayer = doc.layers[layerIndex];
      const nodeIndex = originalLayer.nodes.findIndex((node) => node.id === target.nodeId);
      const originalNode = originalLayer.nodes[nodeIndex];
      const copiedNode = { ...originalNode };
      if (target.kind === 'curve-point-positions')
        copiedNode.points = originalNode.points.map((point) => ({
          ...point,
          position: { ...point.position },
        }));
      else {
        copiedNode.params = { ...originalNode.params };
        copiedNode.params[target.parameter] = { ...originalNode.params[target.parameter] };
      }
      const copiedLayer = { ...originalLayer, nodes: [...originalLayer.nodes] };
      copiedLayer.nodes[nodeIndex] = copiedNode;
      let copiedGradient = null;
      if (target.gradient) {
        const gradientIndex = originalLayer.nodes.findIndex(
          (node) => node.id === target.gradient.nodeId,
        );
        const originalGradient = originalLayer.nodes[gradientIndex];
        copiedGradient = { ...originalGradient, params: { ...originalGradient.params } };
        for (const key of gradientCoordinateKeys(originalGradient.type))
          copiedGradient.params[key] = { ...originalGradient.params[key] };
        copiedLayer.nodes[gradientIndex] = copiedGradient;
      }
      doc.layers = [...doc.layers];
      doc.layers[layerIndex] = copiedLayer;
      for (const entry of plan.filter((entry) => entry.target === target)) {
        if (entry.gradientKey !== null) {
          const gradientIndex = copiedLayer.nodes.findIndex(
            (node) => node.id === entry.gradientNodeId,
          );
          entry.input = copiedLayer.nodes[gradientIndex].params[entry.gradientKey];
        } else
          entry.input =
            entry.pointIndex === null
              ? copiedNode.params[target.parameter]
              : copiedNode.points[entry.pointIndex].position;
      }
    }
  }
  for (const { input, next } of plan) input.value = next;
}
