import { outputType, socketCompatible } from './core.js';

// Pure Inspector projection: resolve the one visible artwork route whose
// dimensions, Fill and Stroke are safely editable through the existing field()
// controls. It never writes, normalizes, evaluates or allocates document state.

const GEOMETRY = Object.freeze({
  Rectangle: [{ key: 'size', label: 'Width × height', axes: ['width', 'height'] }],
  Ellipse: [{ key: 'size', label: 'Width × height', axes: ['width', 'height'] }],
  Circle: [{ key: 'radius', label: 'Radius' }],
  Polygon: [
    { key: 'radius', label: 'Radius' },
    { key: 'sides', label: 'Sides' },
  ],
  Star: [
    { key: 'points', label: 'Points' },
    { key: 'outerRadius', label: 'Outer radius' },
    { key: 'innerRadius', label: 'Inner radius' },
  ],
  Text: [
    { key: 'size', label: 'Size' },
    { key: 'letterSpacing', label: 'Letter spacing' },
    { key: 'lineSpacing', label: 'Line spacing' },
  ],
  Curve: [],
  'Multi Path': [],
});

const TRANSFORM_FIELDS = Object.freeze([
  { key: 'rotation', label: 'Rotation' },
  { key: 'scale', label: 'Scale (%)' },
]);

const GRADIENTS = new Set([
  'Linear Gradient Fill',
  'Radial Gradient Fill',
  'Angular Gradient Fill',
]);

const unsupported = (code, reason, focusNodeId) => ({
  supported: false,
  code,
  reason,
  ...(typeof focusNodeId === 'string' && focusNodeId ? { focusNodeId } : {}),
});

function unsupportedNode(node) {
  if (GRADIENTS.has(node.type))
    return unsupported(
      'gradient-fill',
      'Gradient Fill is not supported in Quick Properties.',
      node.id,
    );
  if (node.type === 'Geometry Repeater')
    return unsupported(
      'repeater',
      'Geometry Repeater is not supported in Quick Properties.',
      node.id,
    );
  if (node.type === 'Mask')
    return unsupported('mask', 'Mask is not supported in Quick Properties.', node.id);
  if (node.type === 'Join Geometry')
    return unsupported('join', 'Join Geometry is not supported in Quick Properties.', node.id);
  if (node.type === 'Boolean')
    return unsupported('boolean', 'Boolean is not supported in Quick Properties.', node.id);
  return unsupported(
    'unsupported-route',
    `${node.type} is not supported in Quick Properties.`,
    node.id,
  );
}

const field = (nodeId, descriptor) => ({
  nodeId,
  key: descriptor.key,
  label: descriptor.label,
  ...(descriptor.axes ? { axisLabels: [...descriptor.axes] } : {}),
});

/**
 * Resolve Quick Properties for a single selected artwork layer.
 *
 * Supported routes are linear:
 *   generator -> [one Transform] -> {Fill and/or Stroke} -> Output
 * where generator is Rectangle, Ellipse, Circle, Polygon, Star, Text, Curve or
 * Multi Path. Disconnected extra nodes do not affect this route. Locked,
 * hidden, guide or bypassed routes and gradient, repeater, mask, Boolean,
 * multi-branch or multi-paint stacks return a one-line reason and the node to
 * focus instead. Individual driven/expression/locked parameters stay on the
 * route and are rendered read-only by the existing field() safety contract.
 */
export function resolveArtworkQuickControls(layer) {
  if (!layer || typeof layer !== 'object' || typeof layer.id !== 'string')
    return unsupported('invalid-layer', 'Select a single artwork layer.');
  if (layer.locked !== false)
    return unsupported('locked-artwork', 'Unlock the artwork layer to edit its properties.');
  if (layer.visible !== true || layer.guide)
    return unsupported('hidden-artwork', 'Only visible, non-guide artwork can be edited.');
  if (!Array.isArray(layer.nodes) || layer.nodes.length > 2000 || typeof layer.output !== 'string')
    return unsupported('invalid-graph', 'The artwork graph is unavailable.');
  const byId = new Map();
  for (const node of layer.nodes) {
    if (!node || typeof node.id !== 'string' || byId.has(node.id))
      return unsupported('invalid-graph', 'Artwork node IDs must be present and unique.');
    byId.set(node.id, node);
  }
  const output = byId.get(layer.output);
  if (!output) return unsupported('missing-output', 'The artwork Output is unavailable.');
  if (output.type === 'Image Output')
    return unsupported('image-output', 'Image artwork is not editable here.', output.id);
  if (output.type !== 'Output')
    return unsupported('missing-output', 'The artwork Output is unavailable.', output.id);
  if (output.locked === true)
    return unsupported('locked-node', 'Unlock the Output node to edit this artwork.', output.id);
  if (output.bypassed === true)
    return unsupported('bypassed-route', 'Restore the bypassed Output node first.', output.id);

  const pathSource = (node, key, type) => {
    const q = node.params?.[key];
    if (
      !q ||
      q.type !== type ||
      q.value !== null ||
      typeof q.source !== 'string' ||
      q.sourcePort !== undefined ||
      q.expression !== ''
    )
      return null;
    const source = byId.get(q.source);
    return source && socketCompatible(outputType(source), type) ? source : null;
  };

  const first = pathSource(output, 'path', 'PaintedPath');
  if (!first)
    return unsupported(
      'missing-source',
      'Connect a Fill or Stroke to the final Output.',
      output.id,
    );

  const paints = [];
  let node = first;
  while (node && (node.type === 'Fill' || node.type === 'Stroke')) {
    if (node.locked === true)
      return unsupported(
        'locked-node',
        `Unlock the ${node.type} node to edit this artwork.`,
        node.id,
      );
    if (node.bypassed === true)
      return unsupported(
        'bypassed-route',
        `Restore the bypassed ${node.type} node to edit this artwork.`,
        node.id,
      );
    if (paints.some((paint) => paint.type === node.type))
      return unsupported(
        paints.length >= 1 ? 'paint-stack' : 'unsupported-route',
        `Multiple ${node.type} nodes are not supported in Quick Properties.`,
        node.id,
      );
    paints.push(node);
    const upstream = pathSource(node, 'path', 'PaintedPath');
    if (!upstream)
      return unsupported(
        'missing-source',
        `Connect the ${node.type} to a supported shape or path.`,
        node.id,
      );
    node = upstream;
  }

  if (!paints.length) {
    const geometry = node;
    if (!Object.hasOwn(GEOMETRY, geometry.type)) return unsupportedNode(geometry);
    return unsupported('missing-paint', 'Connect a Fill or Stroke before Output.', geometry.id);
  }

  let transform = null;
  if (node.type === 'Transform') {
    if (node.paintMode === true)
      return unsupported(
        'unsupported-route',
        'Transform after paint is not supported in Quick Properties.',
        node.id,
      );
    if (node.locked === true)
      return unsupported('locked-node', 'Unlock the Transform node to edit this artwork.', node.id);
    if (node.bypassed === true)
      return unsupported(
        'bypassed-route',
        'Restore the bypassed Transform node to edit this artwork.',
        node.id,
      );
    transform = node;
    const q = transform.params?.path;
    if (
      !q ||
      q.type !== 'Path' ||
      q.value !== null ||
      typeof q.source !== 'string' ||
      q.sourcePort !== undefined ||
      q.expression !== ''
    )
      return unsupported(
        'missing-source',
        'Connect the Transform to a supported shape or path.',
        transform.id,
      );
    const upstream = byId.get(q.source);
    if (!upstream)
      return unsupported('missing-source', 'The Transform source is unavailable.', transform.id);
    if (!socketCompatible(outputType(upstream), 'Path')) return unsupportedNode(upstream);
    node = upstream;
  }

  const generator = node;
  if (!Object.hasOwn(GEOMETRY, generator.type)) return unsupportedNode(generator);
  if (generator.locked === true)
    return unsupported(
      'locked-node',
      `Unlock the ${generator.type} node to edit this artwork.`,
      generator.id,
    );
  if (generator.bypassed === true)
    return unsupported(
      'bypassed-route',
      `Restore the bypassed ${generator.type} node to edit this artwork.`,
      generator.id,
    );

  const fields = (target, descriptors) => {
    for (const descriptor of descriptors)
      if (
        !target.params ||
        !Object.hasOwn(target.params, descriptor.key) ||
        !target.params[descriptor.key]
      )
        return null;
    return descriptors.map((descriptor) => field(target.id, descriptor));
  };
  const geometry = fields(generator, GEOMETRY[generator.type]);
  if (!geometry)
    return unsupported(
      'invalid-parameters',
      `The ${generator.type} parameters are unavailable.`,
      generator.id,
    );
  let transformFields = [];
  if (transform) {
    const present = TRANSFORM_FIELDS.filter((descriptor) =>
      Object.hasOwn(transform.params || {}, descriptor.key),
    );
    transformFields = fields(transform, present);
    if (!transformFields)
      return unsupported(
        'invalid-parameters',
        'The Transform parameters are unavailable.',
        transform.id,
      );
  }

  const fill = paints.find((paint) => paint.type === 'Fill') || null;
  const stroke = paints.find((paint) => paint.type === 'Stroke') || null;
  const paintFields = (paint, descriptors) => {
    if (!paint) return null;
    const resolved = fields(paint, descriptors);
    if (!resolved)
      return unsupported(
        'invalid-parameters',
        `The ${paint.type} parameters are unavailable.`,
        paint.id,
      );
    return resolved;
  };
  const fillFields = paintFields(fill, [{ key: 'color', label: 'Color' }]);
  if (fillFields && !Array.isArray(fillFields)) return fillFields;
  const strokeFields = paintFields(stroke, [
    { key: 'color', label: 'Color' },
    { key: 'width', label: 'Width' },
  ]);
  if (strokeFields && !Array.isArray(strokeFields)) return strokeFields;

  const orderedPaints = [...paints].reverse();
  return {
    supported: true,
    layerId: layer.id,
    route: [generator, ...(transform ? [transform] : []), ...orderedPaints, output].map(
      (entry) => ({ nodeId: entry.id, type: entry.type }),
    ),
    generator: { nodeId: generator.id, type: generator.type },
    geometry,
    transform: transform ? { nodeId: transform.id, fields: transformFields } : null,
    fill: fill ? { nodeId: fill.id, fields: fillFields } : null,
    stroke: stroke ? { nodeId: stroke.id, fields: strokeFields, style: true } : null,
  };
}
