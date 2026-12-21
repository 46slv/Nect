import { transformExtensions, transformValues } from './transform-affine.js';
import { gradientCoordinateKeys, isGradientFill } from './artwork-gradient.js';
import {
  definitions,
  evaluate,
  hasExternalArtworkMoveConsumer,
  outputType,
  pathArea,
  pathBounds,
  socketCompatible,
} from './core.js';

const shapes = new Set(['Circle', 'Ellipse', 'Rectangle', 'Polygon', 'Star']);
// Movement-only budget: larger authored Curves remain intact and source-editable.
export const CURVE_ARTWORK_MOVE_POINT_LIMIT = 128;
const finitePoint = (value) =>
  Array.isArray(value) &&
  value.length === 2 &&
  Number.isFinite(value[0]) &&
  Number.isFinite(value[1]);
const unsupported = (code, reason) => ({ supported: false, code, reason });
function localPathArea(value) {
  const origin = value.contours.find((contour) => contour.points.length)?.points[0].position;
  if (!origin) return 0;
  return pathArea({
    ...value,
    contours: value.contours.map((contour) => ({
      ...contour,
      points: contour.points.map((point) => ({
        ...point,
        position: point.position.map((coordinate, axis) => coordinate - origin[axis]),
      })),
    })),
  });
}

/**
 * Resolve a final artwork layer, never the currently selected graph node.
 *
 * Deliberately bounded to generator -> paint route -> Output, optionally with
 * ONE existing Transform immediately before paint, direct Curve paint routes,
 * or Image -> Image Output. The paint route is exactly one solid Fill, one
 * Stroke, one of each in either order, or one single Linear / Radial / Angular
 * Gradient Fill with an optional preceding Fill and an optional following
 * Stroke. Canvas may opt into a dedicated Transform after Boolean A/B with two
 * direct shapes and no external route consumers. Curve moves are a batch of
 * authored anchor Positions; their relative handles and topology are never
 * rewritten. All non-path inputs in that capsule must be literal (except the
 * target coordinates and other unchanged literal-safe values), so no
 * reference/data branch can turn a translation into a simultaneous size,
 * pivot or paint edit. Disconnected nodes do not choose the target and are
 * never modified.
 *
 * For a gradient route the authored absolute-artboard coordinates (Linear
 * start/end, Radial center, Angular center) move by the same XY delta. Locked,
 * connected or expression-driven gradient coordinates, multiple gradients,
 * shared route consumers, bypassed nodes and other paint stacks are refused
 * explicitly.
 *
 * Hidden, guide and locked layers, bypassed route nodes, attached Text and
 * arbitrary geometry graphs are selection-only here. Parameter locks protect
 * the edited parameter; unchanged parameters may be locked.
 *
 * Success describes adding an ARTBOARD-SPACE XY delta to one Vector2 value,
 * every Position identified by a Curve's complete ordered point ID list, and
 * the gradient coordinates when present. Transform offset is applied AFTER
 * scale/rotation by core, including negative scale. No inverse matrix or
 * source-stage movement is involved. Zero scale / other empty outputs are
 * refused. This does not insert nodes, apply a delta, update selection or own
 * History. Callers must re-resolve before committing. Pass the same loaded
 * fonts/image assets used to render the final artwork.
 */
export function resolveArtworkMoveTarget(
  doc,
  layerId,
  { fonts = {}, imageAssets, allowBooleanTransform = false } = {},
) {
  if (!doc || !Array.isArray(doc.layers) || typeof layerId !== 'string')
    return unsupported('invalid-artwork', 'Choose an artwork layer by its stable ID.');
  const matches = doc.layers.filter((layer) => layer?.id === layerId);
  if (matches.length !== 1)
    return unsupported('missing-artwork', 'The artwork layer is missing or its ID is ambiguous.');
  const layer = matches[0];
  if (layer.locked !== false)
    return unsupported('locked-artwork', 'Unlock the artwork layer before moving it.');
  if (layer.visible !== true || layer.guide)
    return unsupported('hidden-artwork', 'Only visible, non-guide artwork can be moved.');
  if (!Array.isArray(layer.nodes) || layer.nodes.length > 2000)
    return unsupported('invalid-graph', 'The artwork graph is unavailable.');
  const byId = new Map();
  for (const n of layer.nodes) {
    if (!n || typeof n.id !== 'string' || byId.has(n.id))
      return unsupported('invalid-graph', 'Artwork node IDs must be present and unique.');
    byId.set(n.id, n);
  }
  const output = byId.get(layer.output);
  if (!output || !['Output', 'Image Output'].includes(output.type))
    return unsupported('missing-output', 'The final artwork Output is unavailable.');

  // Follow named, typed sockets only. This is not a first-input graph walk.
  function pathSource(n, type, key = 'path') {
    const q = n.params?.[key];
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
  }
  let last = pathSource(output, output.type === 'Output' ? 'PaintedPath' : 'Image');
  // The library's new-layer route deliberately retains a painted Join even
  // for one SVG. A neutral, single-input Join does not change its position space.
  if (last?.type === 'Join Geometry' && last.paintMode && !last.bypassed && !last.locked) {
    const inputs = Object.values(last.params);
    const sources = inputs.filter((q) => q.source);
    if (
      sources.length === 1 &&
      inputs.every(
        (q) =>
          q.type === 'PaintedPath' &&
          q.value === null &&
          !q.expression &&
          q.sourcePort === undefined,
      )
    ) {
      const svg = byId.get(sources[0].source);
      if (svg?.type === 'SVG') last = svg;
    }
  }
  if (!last)
    return unsupported('missing-source', 'Connect a supported source to the final Output.');

  let generator,
    transform,
    target,
    parameter,
    kind,
    route,
    paints = [],
    gradientNode = null,
    canvasOnly = false;
  if (
    output.type === 'Output' &&
    (['Composition Reference', 'SVG'].includes(last.type) ||
      (last.type === 'Transform' && last.paintMode))
  ) {
    transform = last.type === 'Transform' ? last : null;
    generator = transform ? pathSource(transform, 'PaintedPath') : last;
    if (!['Composition Reference', 'SVG'].includes(generator?.type))
      return unsupported('unsupported-graph', 'Select a Composition Reference or its Transform.');
    target = transform || generator;
    parameter = transform ? (transform.params.position ? 'position' : 'offset') : 'position';
    kind = transform ? 'terminal-transform-offset' : 'composition-position';
    route = transform ? [generator, transform, output] : [generator, output];
  } else if (output.type === 'Image Output') {
    if (last.type !== 'Image')
      return unsupported(
        'unsupported-graph',
        'Whole-artwork Move supports only a direct Image to Image Output route.',
      );
    generator = target = last;
    parameter = 'position';
    kind = 'image-position';
    route = [generator, output];
  } else {
    if (last.type !== 'Fill' && last.type !== 'Stroke' && !isGradientFill(last)) {
      if (
        ['Halftone', 'Ordered Dither', 'Line Screen', 'Error Diffusion Dither'].includes(last.type)
      )
        return unsupported(
          'unsupported-graph',
          `Whole-artwork Move doesn't support ${last.type} output. Select the ${last.type} node in the graph to edit its settings.`,
        );
      return unsupported(
        'unsupported-graph',
        'Whole-artwork Move supports one solid Fill and one Stroke, or one Gradient Fill, before Output. Select a graph node to edit its settings.',
      );
    }
    // The paint capsule is one solid Fill and/or Stroke in either order, or
    // one literal Gradient Fill optionally preceded by Fill and followed by
    // Stroke. Follow each named PaintedPath socket upstream.
    const downstream = [];
    let cursor = last;
    while (
      cursor &&
      (cursor.type === 'Fill' || cursor.type === 'Stroke' || isGradientFill(cursor))
    ) {
      if (downstream.length >= 4)
        return unsupported(
          'unsupported-graph',
          'Whole-artwork Move supports one solid Fill and one Stroke, or one Gradient Fill, before Output. Select a graph node to edit its settings.',
        );
      downstream.push(cursor);
      const upstream = pathSource(cursor, 'PaintedPath');
      if (!upstream)
        return unsupported(
          'missing-source',
          `The ${cursor.type} needs a supported geometry source.`,
        );
      cursor = upstream;
    }
    const ordered = downstream.reverse();
    const pattern = ordered
      .map((paint) => (isGradientFill(paint) ? 'Gradient' : paint.type))
      .join('>');
    const gradientCount = ordered.filter(isGradientFill).length;
    if (gradientCount > 1)
      return unsupported(
        'gradient-route',
        'Whole-artwork Move supports only one Gradient Fill per artwork route. Select the Gradient Fill node in the graph to edit its settings.',
      );
    if (gradientCount === 1) {
      if (
        !['Gradient', 'Fill>Gradient', 'Gradient>Stroke', 'Fill>Gradient>Stroke'].includes(pattern)
      )
        return unsupported(
          'gradient-route',
          'Gradient artwork movement supports generator -> (optional Transform) -> (optional Fill) -> one Gradient Fill -> (optional Stroke) -> Output.',
        );
      gradientNode = ordered.find(isGradientFill);
      paints = ordered;
    } else {
      if (!['Fill', 'Stroke', 'Fill>Stroke', 'Stroke>Fill'].includes(pattern))
        return unsupported(
          'unsupported-graph',
          'Whole-artwork Move supports one solid Fill and one Stroke before Output. Select a graph node to edit its settings.',
        );
      paints = ordered;
    }
    generator = cursor;
    if (generator.type === 'Transform') {
      transform = generator;
      generator = pathSource(transform, 'Path');
    }
    if (allowBooleanTransform && transform && generator?.type === 'Boolean') {
      if (gradientNode)
        return unsupported(
          'gradient-route',
          'Gradient Fill is not supported on Boolean artwork movement. Select the Gradient Fill node in the graph to edit it.',
        );
      const a = pathSource(generator, 'Path', 'a'),
        b = pathSource(generator, 'Path', 'b');
      if (!a || !b || a.id === b.id || !shapes.has(a.type) || !shapes.has(b.type))
        return unsupported(
          'unsupported-graph',
          'Boolean artwork movement needs two distinct direct shape inputs.',
        );
      target = transform;
      parameter = transform.params.position ? 'position' : 'offset';
      kind = 'terminal-transform-offset';
      route = [a, b, generator, transform, ...paints, output];
      canvasOnly = true;
    } else {
      if (
        !generator ||
        (!shapes.has(generator.type) &&
          generator.type !== 'Text' &&
          !['Curve', 'Multi Path'].includes(generator.type)) ||
        (generator.type === 'Curve' && transform)
      )
        return unsupported(
          'unsupported-graph',
          'Whole-artwork Move supports direct Curve, shape or unattached Text artwork; shapes and Text may use one terminal Transform.',
        );
      if (generator.type === 'Text' && generator.pathAttachment != null)
        return unsupported('attached-text', 'Detach Type on Path before using this artwork move.');
      target = transform || generator;
      parameter = transform
        ? transform.params.position
          ? 'position'
          : 'offset'
        : generator.type === 'Text'
          ? 'position'
          : 'center';
      kind = transform
        ? 'terminal-transform-offset'
        : generator.type === 'Text'
          ? 'text-position'
          : ['Curve', 'Multi Path'].includes(generator.type)
            ? 'curve-point-positions'
            : 'shape-center';
      route = transform
        ? [generator, transform, ...paints, output]
        : [generator, ...paints, output];
    }
  }

  for (const n of route) {
    if (n.locked === true)
      return unsupported('locked-node', 'A node in the artwork route is locked.');
    if (n.bypassed !== undefined && typeof n.bypassed !== 'boolean')
      return unsupported('invalid-bypass', 'The artwork has an invalid bypass state.');
    if (n.bypassed)
      return unsupported(
        'bypassed-route',
        'Restore bypassed artwork nodes before moving the artwork.',
      );
  }
  const batch = kind === 'curve-point-positions';
  if (batch) {
    if (!Array.isArray(target.points) || target.points.length < 2 || target.points.length > 10000)
      return unsupported('invalid-points', 'Curve movement needs 2–10000 authored anchors.');
    if (target.type === 'Curve' && target.points.length > CURVE_ARTWORK_MOVE_POINT_LIMIT)
      return unsupported(
        'curve-move-limit',
        `Whole-artwork Curve movement supports up to ${CURVE_ARTWORK_MOVE_POINT_LIMIT} anchors. Select the graph Curve for point/handle edits or Move node stage; Save/export retains every anchor.`,
      );
    const ids = new Set(byId.keys());
    for (const pt of target.points) {
      if (
        !pt ||
        typeof pt.id !== 'string' ||
        !/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,180}$/.test(pt.id) ||
        ids.has(pt.id)
      )
        return unsupported('invalid-points', 'Curve anchor IDs must be present and unique.');
      ids.add(pt.id);
      if (!['corner', 'smooth', 'symmetric'].includes(pt.handleType))
        return unsupported('invalid-points', 'The Curve has an invalid handle mode.');
      for (const key of ['handleA', 'handleB']) {
        const input = pt[key];
        if (
          !input ||
          input.type !== 'Vector2' ||
          !finitePoint(input.value) ||
          typeof input.locked !== 'boolean' ||
          typeof input.expression !== 'string'
        )
          return unsupported(
            'invalid-points',
            'Curve handles must be valid relative Vector2 inputs.',
          );
        if (input.source !== undefined || input.sourcePort !== undefined)
          return unsupported(
            'side-dependency',
            'Connected Curve handles are outside this safe move capsule.',
          );
      }
    }
  }
  const positions = batch ? target.points.map((pt) => pt.position) : [target.params?.[parameter]];
  for (const q of positions) {
    if (!q || q.type !== 'Vector2' || !finitePoint(q.value))
      return unsupported('invalid-position', 'Every artwork position must be a finite Vector2.');
    if (q.locked !== false)
      return unsupported('locked-position', 'An artwork move parameter is locked.');
    if (q.source !== undefined || q.sourcePort !== undefined)
      return unsupported('driven-position', 'An artwork move parameter is connected to a source.');
    if (q.expression !== '')
      return unsupported('expression-position', 'An artwork move parameter has an expression.');
  }

  if (gradientNode) {
    for (const key of gradientCoordinateKeys(gradientNode.type)) {
      const q = gradientNode.params?.[key];
      if (!q || q.type !== 'Vector2' || !finitePoint(q.value))
        return unsupported(
          'invalid-position',
          `The ${gradientNode.type} ${key} coordinate must be a finite Vector2.`,
        );
      if (q.locked !== false)
        return unsupported(
          'locked-position',
          `The ${gradientNode.type} ${key} coordinate is locked. Unlock it before moving the artwork.`,
        );
      if (q.source !== undefined || q.sourcePort !== undefined)
        return unsupported(
          'driven-position',
          `The ${gradientNode.type} ${key} coordinate is connected to a source. Disconnect it before moving the artwork.`,
        );
      if (q.expression !== '')
        return unsupported(
          'expression-position',
          `The ${gradientNode.type} ${key} coordinate has an expression. Clear it before moving the artwork.`,
        );
    }
  }

  // This exact slice deliberately refuses ALL output-affecting non-path
  // connections, including Reference -> Separate/Math -> a size/pivot/paint
  // input. Do not assume a reference is harmless because it is off the main
  // path. Disconnected references cannot affect this final Output.
  for (const n of route) {
    if (
      n.type === 'Multi Path' &&
      n.points.some((pt) =>
        ['position', 'handleA', 'handleB'].some(
          (key) => pt[key].source !== undefined || pt[key].sourcePort !== undefined,
        ),
      )
    )
      return unsupported(
        'side-dependency',
        'Connected Multi Path points are outside this safe move capsule.',
      );
    const expected =
      n.type === 'Transform'
        ? {
            ...definitions[n.type],
            ...Object.fromEntries(
              Object.entries(transformExtensions).filter(([key]) => Object.hasOwn(n.params, key)),
            ),
          }
        : definitions[n.type];
    if (
      !n.params ||
      Object.keys(n.params).some((key) => !Object.hasOwn(expected, key)) ||
      Object.keys(expected).some(
        (key) => !n.params[key] && !(n.type === 'Rectangle' && key === 'cornerRadius'),
      )
    )
      return unsupported('invalid-parameters', 'The artwork capsule has unexpected parameters.');
    for (const [key, input] of Object.entries(n.params)) {
      if (
        !input ||
        input.type !==
          (n.paintMode && expected[key].type === 'Path' ? 'PaintedPath' : expected[key].type) ||
        typeof input.locked !== 'boolean'
      )
        return unsupported(
          'invalid-parameters',
          'The artwork capsule has invalid parameter types.',
        );
      if (key === 'path' || (canvasOnly && n.type === 'Boolean' && ['a', 'b'].includes(key)))
        continue;
      if (input.source !== undefined || input.sourcePort !== undefined)
        return unsupported(
          'side-dependency',
          'Output-affecting non-path connections or references are outside this safe move capsule.',
        );
      if (typeof input.expression !== 'string')
        return unsupported('invalid-parameters', 'The artwork capsule has an invalid expression.');
      if (canvasOnly && input.expression)
        return unsupported(
          'side-dependency',
          'Boolean artwork movement requires literal route inputs.',
        );
    }
  }

  if (canvasOnly) {
    const [a, b, boolean, moving, ...tail] = route,
      out = tail.at(-1),
      paints = tail.slice(0, -1),
      allowed = [
        { source: a.id, nodeId: boolean.id, key: 'a' },
        { source: b.id, nodeId: boolean.id, key: 'b' },
        { source: boolean.id, nodeId: moving.id, key: 'path' },
        ...paints.map((paint, index) => ({
          source: index === 0 ? moving.id : paints[index - 1].id,
          nodeId: paint.id,
          key: 'path',
        })),
        { source: paints.at(-1).id, nodeId: out.id, key: 'path' },
      ];
    if (
      hasExternalArtworkMoveConsumer(
        doc,
        layerId,
        route.map((n) => n.id),
        allowed,
      )
    )
      return unsupported('shared-route', 'The Boolean artwork route has other consumers.');
  }

  if (gradientNode) {
    // A gradient artwork is movable only when its complete linear route has no
    // branch or second consumer, in this layer or any bound Composition.
    const allowed = route.slice(1).map((consumer, index) => ({
      source: route[index].id,
      nodeId: consumer.id,
      key: 'path',
    }));
    if (
      hasExternalArtworkMoveConsumer(
        doc,
        layerId,
        route.map((n) => n.id),
        allowed,
      )
    )
      return unsupported(
        'shared-route',
        `The ${gradientNode.type} artwork route is used elsewhere. Disconnect other consumers before moving it.`,
      );
  }

  // Core evaluation diagnoses unavailable fonts/assets, invalid dimensions,
  // invalid expressions and stored bypass/type errors. Work on an isolated
  // clone so neither document state nor its evaluation cache is touched.
  let value, bounds;
  try {
    if (canvasOnly) {
      const { scale, scaleWidth } = transformValues(
        transform,
        (key) => transform.params[key].value,
      );
      if (scale === 0 || scaleWidth === 0)
        return unsupported('empty-output', 'The final artwork has no nonzero area.');
    }
    const result = evaluate(
      structuredClone(layer),
      fonts,
      imageAssets ?? doc.imageAssets ?? {},
      doc,
    );
    if (result.error) return unsupported('unavailable-output', result.error);
    value = result.path;
    if (!value || (value.kind !== 'image' && !value.contours?.some((c) => c.points.length)))
      return unsupported('empty-output', 'The final artwork has no movable geometry.');
    bounds = pathBounds(value);
    if (!bounds.flat().every(Number.isFinite))
      return unsupported('invalid-output', 'The final artwork bounds are not finite.');
    if (bounds.some(([min, , max]) => max <= min))
      return unsupported('empty-output', 'The final artwork has no nonzero area.');
    if (canvasOnly && !(localPathArea(value) > 0))
      return unsupported('empty-output', 'The final artwork has no nonzero area.');
    const visibleFill = value.fill && (value.fill.kind ? true : value.fill.alpha > 0),
      visibleStroke = value.stroke && value.stroke.alpha > 0 && value.stroke.width > 0;
    if (!['image', 'painted-group'].includes(value.kind) && !visibleFill && !visibleStroke)
      return unsupported('empty-output', 'The final artwork has no visible Fill or Stroke.');
  } catch (error) {
    return unsupported('unavailable-output', error.message || 'The final artwork is unavailable.');
  }

  return {
    supported: true,
    bounds,
    target: {
      scope: 'artwork',
      kind,
      layerId,
      outputNodeId: output.id,
      nodeId: target.id,
      ...(batch
        ? {
            pointIds: target.points.map((pt) => pt.id),
            positions: positions.map((q) => [...q.value]),
            ...(target.type === 'Curve' ? { closed: structuredClone(target.params.closed) } : {}),
          }
        : {
            parameter,
            parameterType: 'Vector2',
            parameterPath: ['params', parameter, 'value'],
            value: [...positions[0].value],
          }),
      coordinateSpace: 'artboard',
      ...(gradientNode
        ? {
            gradient: {
              nodeId: gradientNode.id,
              type: gradientNode.type,
              parameters: gradientCoordinateKeys(gradientNode.type).map((key) => ({
                key,
                value: [...gradientNode.params[key].value],
              })),
            },
          }
        : {}),
      ...(canvasOnly ? { canvasOnly: true } : {}),
      route: route.map((n) => ({ nodeId: n.id, type: n.type })),
    },
  };
}
