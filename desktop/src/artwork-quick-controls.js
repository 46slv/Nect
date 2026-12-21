import { outputType, socketCompatible } from './core.js';
import { gradientCoordinateKeys, isGradientFill, finitePoint } from './artwork-gradient.js';

// Pure Inspector projection: resolve the one visible artwork route whose
// dimensions, Fill / Gradient and Stroke are safely editable through the
// existing field() controls. It never writes, normalizes, evaluates or
// allocates document state.

const GEOMETRY = Object.freeze({
  Rectangle: [
    { key: 'size', label: 'Width × height', axes: ['width', 'height'] },
    { key: 'cornerRadius', label: 'Corner radius' },
  ],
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

const GRADIENT_FIELDS = Object.freeze({
  'Linear Gradient Fill': [
    { key: 'startColor', label: 'Start color' },
    { key: 'endColor', label: 'End color' },
  ],
  'Radial Gradient Fill': [
    { key: 'startColor', label: 'Start color' },
    { key: 'endColor', label: 'End color' },
    { key: 'radius', label: 'Radius' },
  ],
  'Angular Gradient Fill': [
    { key: 'startColor', label: 'Start color' },
    { key: 'color1', label: 'Color 1' },
    { key: 'position1', label: 'Position 1' },
    { key: 'color2', label: 'Color 2' },
    { key: 'position2', label: 'Position 2' },
    { key: 'endColor', label: 'End color' },
    { key: 'angle', label: 'Angle' },
    { key: 'clockwise', label: 'Clockwise' },
  ],
});

const unsupported = (code, reason, focusNodeId) => ({
  supported: false,
  code,
  reason,
  ...(typeof focusNodeId === 'string' && focusNodeId ? { focusNodeId } : {}),
});

function unsupportedNode(node) {
  if (isGradientFill(node))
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

// Quick Properties keeps the gradient's artboard coordinates literal. A
// connected, expression-driven or locked coordinate would make moving the
// artwork unsafe, so hand the user to the exact graph node instead.
function gradientCoordinateProblem(node, key) {
  const q = node.params?.[key];
  if (!q || q.type !== 'Vector2' || !finitePoint(q.value))
    return unsupported(
      'invalid-parameters',
      `The ${node.type} ${key} coordinate must be a finite Vector2.`,
      node.id,
    );
  if (q.locked !== false)
    return unsupported(
      'locked-gradient',
      `The ${node.type} ${key} coordinate is locked. Unlock it in the graph to edit this artwork.`,
      node.id,
    );
  if (q.source !== undefined || q.sourcePort !== undefined)
    return unsupported(
      'driven-gradient',
      `The ${node.type} ${key} coordinate is connected to a source. Edit it in the graph.`,
      node.id,
    );
  if (q.expression !== '')
    return unsupported(
      'expression-gradient',
      `The ${node.type} ${key} coordinate has an expression. Edit it in the graph.`,
      node.id,
    );
  return null;
}

/**
 * Resolve Quick Properties for a single selected artwork layer.
 *
 * Supported routes are linear:
 *   generator -> [one Transform] -> {Fill and/or Stroke} -> Output
 *   generator -> [one Transform] -> [Fill] -> one Gradient Fill -> [Stroke] -> Output
 * where generator is Rectangle, Ellipse, Circle, Polygon, Star, Text, Curve or
 * Multi Path. Disconnected extra nodes do not affect this route. Locked,
 * hidden, guide or bypassed routes and repeater, mask, Boolean, multi-branch
 * or multi-paint stacks return a one-line reason and the node to focus
 * instead. Gradient coordinates that are connected, expression-driven or
 * locked are also handed to the graph. Individual driven/expression/locked
 * paint parameters stay on the route and are rendered read-only by the
 * existing field() safety contract.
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
  while (node && (node.type === 'Fill' || node.type === 'Stroke' || isGradientFill(node))) {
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
    if (node.type === 'Fill' && paints.some((paint) => paint.type === 'Fill'))
      return unsupported(
        paints.length >= 1 ? 'paint-stack' : 'unsupported-route',
        'Multiple Fill nodes are not supported in Quick Properties.',
        node.id,
      );
    if (node.type === 'Stroke' && paints.some((paint) => paint.type === 'Stroke'))
      return unsupported(
        paints.length >= 1 ? 'paint-stack' : 'unsupported-route',
        'Multiple Stroke nodes are not supported in Quick Properties.',
        node.id,
      );
    if (isGradientFill(node) && paints.some(isGradientFill))
      return unsupported(
        paints.length >= 1 ? 'paint-stack' : 'unsupported-route',
        'Multiple Gradient Fill nodes are not supported in Quick Properties.',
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

  const orderedPaints = [...paints].reverse();
  const gradient = orderedPaints.find(isGradientFill) || null;
  const pattern = orderedPaints
    .map((paint) => (isGradientFill(paint) ? 'Gradient' : paint.type))
    .join('>');
  if (gradient) {
    if (!['Gradient', 'Fill>Gradient', 'Gradient>Stroke', 'Fill>Gradient>Stroke'].includes(pattern))
      return unsupported(
        'gradient-route',
        'Quick Properties supports one Fill before one Gradient Fill and one Stroke after it.',
        gradient.id,
      );
  } else if (!['Fill', 'Stroke', 'Fill>Stroke', 'Stroke>Fill'].includes(pattern)) {
    return unsupported(
      'unsupported-route',
      'Connect a Fill or Stroke to the final Output.',
      orderedPaints[0]?.id || first.id,
    );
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
    for (const descriptor of descriptors) {
      if (target.params && Object.hasOwn(target.params, descriptor.key)) {
        if (!target.params[descriptor.key]) return null;
        continue;
      }
      // Legacy Rectangle documents omit cornerRadius until edited; the field
      // still displays the default 0 and the first edit authors the value.
      if (target.type === 'Rectangle' && descriptor.key === 'cornerRadius') continue;
      return null;
    }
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

  let gradientFields = [];
  if (gradient) {
    for (const key of gradientCoordinateKeys(gradient.type)) {
      const problem = gradientCoordinateProblem(gradient, key);
      if (problem) return problem;
    }
    gradientFields = fields(gradient, GRADIENT_FIELDS[gradient.type]);
    if (!gradientFields)
      return unsupported(
        'invalid-parameters',
        `The ${gradient.type} parameters are unavailable.`,
        gradient.id,
      );
  }

  const fill = gradient ? null : paints.find((paint) => paint.type === 'Fill') || null;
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
    gradient: gradient
      ? { nodeId: gradient.id, type: gradient.type, fields: gradientFields }
      : null,
    stroke: stroke ? { nodeId: stroke.id, fields: strokeFields, style: true } : null,
  };
}
