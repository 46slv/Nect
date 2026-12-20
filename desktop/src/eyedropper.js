import { resolveArtworkQuickControls } from './artwork-quick-controls.js';
import { isPaintedGroup } from './composition-reference.js';
import { isColor } from './node-value-validation.js';

// Pure Eyedropper sampling and target resolution. Neither function writes,
// normalizes or allocates document state: callers apply the returned node/color
// through the existing `set-parameter` command so History keeps one step.

const unsupported = (code, reason, extra = {}) => ({ ok: false, code, reason, ...extra });

const MODE_REASON = 'Eyedropper mode must be fill or stroke.';

const paintColor = (paint, kind) => {
  if (!paint || typeof paint !== 'object')
    return unsupported(`invalid-${kind}`, `This ${kind} color cannot be sampled.`);
  const color = { hex: paint.hex, alpha: paint.alpha };
  if (!isColor(color))
    return unsupported(`invalid-${kind}`, `This ${kind} color cannot be sampled.`);
  return { ok: true, color };
};

/**
 * Extract the solid paint color from an evaluated artwork path.
 *
 * @param {object | null | undefined} evaluatedPath evaluated `result.path`
 * @param {{ mode?: 'fill' | 'stroke' }} options
 * @returns {{ ok: true, mode: 'fill' | 'stroke', hex: string, alpha: number, color: { hex: string, alpha: number } } | { ok: false, code: string, reason: string }}
 */
export function sampleArtworkPaint(evaluatedPath, { mode } = {}) {
  if (mode !== 'fill' && mode !== 'stroke') return unsupported('invalid-mode', MODE_REASON);
  if (!evaluatedPath || typeof evaluatedPath !== 'object')
    return unsupported('missing-artwork', 'No evaluated artwork is available to sample.');
  if (evaluatedPath.kind === 'image')
    return unsupported('unsupported-image', 'Image artwork cannot be sampled with the Eyedropper.');
  if (isPaintedGroup(evaluatedPath) || Array.isArray(evaluatedPath.children))
    return unsupported(
      'unsupported-group',
      'Composite groups cannot be sampled; click a single shape.',
    );

  if (mode === 'fill') {
    const fill = evaluatedPath.fill;
    if (!fill)
      return unsupported(
        'no-fill',
        'This artwork has no fill to pick. Shift-click to pick its stroke.',
      );
    if (fill.kind !== undefined && fill.kind !== 'solid') {
      const gradient = typeof fill.kind === 'string' && fill.kind.includes('gradient');
      return unsupported(
        gradient ? 'gradient-fill' : 'unsupported-fill',
        gradient
          ? 'Gradient fills cannot be picked; click a solid fill.'
          : 'Only solid fills can be picked with the Eyedropper.',
      );
    }
    const sampled = paintColor(fill, 'fill');
    if (!sampled.ok) return sampled;
    return { ok: true, mode, ...sampled.color, color: sampled.color };
  }

  const stroke = evaluatedPath.stroke;
  if (!stroke)
    return unsupported(
      'no-stroke',
      'This artwork has no stroke to pick. Click without Shift to pick its fill.',
    );
  if (stroke.kind !== undefined && stroke.kind !== 'solid')
    return unsupported(
      'unsupported-stroke',
      'Only solid strokes can be picked with the Eyedropper.',
    );
  const sampled = paintColor(stroke, 'stroke');
  if (!sampled.ok) return sampled;
  return { ok: true, mode, ...sampled.color, color: sampled.color };
}

/** Format the one-line status message for a successful Eyedropper pick. */
export function formatEyedropperPick(mode, { hex, alpha }) {
  const label = mode === 'fill' ? 'fill' : 'stroke';
  return alpha < 1
    ? `Picked ${label} ${hex} · ${Math.round(alpha * 100)}%`
    : `Picked ${label} ${hex}`;
}

/**
 * Resolve the editable Fill or Stroke color node of one selected artwork layer.
 *
 * The route is the same linear route Quick Properties owns
 * (`generator -> [Transform] -> {Fill and/or Stroke} -> Output`). Anything
 * outside that route, plus locked, bypassed, connected, expression-driven or
 * shared-color-bound target parameters, returns `{ ok: false, reason }` and is
 * never modified here.
 *
 * @param {object} layer selected artwork layer
 * @param {{ mode?: 'fill' | 'stroke' }} options
 * @returns {{ ok: true, mode: 'fill' | 'stroke', layerId: string, nodeId: string, nodeType: 'Fill' | 'Stroke', key: 'color', color: { hex: string, alpha: number } | null } | { ok: false, code: string, reason: string, focusNodeId?: string }}
 */
export function resolveEyedropperTarget(layer, { mode } = {}) {
  if (mode !== 'fill' && mode !== 'stroke') return unsupported('invalid-mode', MODE_REASON);
  const quick = resolveArtworkQuickControls(layer);
  if (!quick.supported) {
    return unsupported(
      quick.code,
      typeof quick.reason === 'string'
        ? quick.reason.replace(' in Quick Properties.', ' with the Eyedropper.')
        : 'This artwork route is not supported by the Eyedropper.',
      quick.focusNodeId ? { focusNodeId: quick.focusNodeId } : {},
    );
  }
  const descriptor = mode === 'fill' ? quick.fill : quick.stroke,
    label = mode === 'fill' ? 'Fill' : 'Stroke';
  if (mode === 'fill' && quick.gradient)
    return unsupported('gradient-fill', 'Gradient fills cannot be picked; click a solid fill.');
  if (!descriptor)
    return unsupported(
      mode === 'fill' ? 'no-fill' : 'no-stroke',
      mode === 'fill'
        ? 'This artwork has no Fill node to apply the picked color.'
        : 'This artwork has no Stroke node to apply the picked color.',
    );
  const node = layer.nodes.find((candidate) => candidate.id === descriptor.nodeId);
  if (!node || node.type !== label)
    return unsupported('missing-node', `The ${label} node is unavailable.`);
  if (node.locked === true)
    return unsupported('locked-node', `Unlock the ${label} node to apply a picked color.`, {
      focusNodeId: node.id,
    });
  if (node.bypassed === true)
    return unsupported(
      'bypassed-route',
      `Restore the bypassed ${label} node to apply a picked color.`,
      { focusNodeId: node.id },
    );
  const q = node.params?.color;
  if (!q || q.type !== 'Color')
    return unsupported('invalid-parameters', `The ${label} color parameter is unavailable.`, {
      focusNodeId: node.id,
    });
  if (q.locked === true)
    return unsupported('locked-parameter', `The ${label} color is locked.`, {
      focusNodeId: node.id,
    });
  if (q.colorSlotId !== undefined)
    return unsupported(
      'shared-color',
      `The ${label} color is bound to a shared Color. Edit the shared Color or unbind it before picking.`,
      { focusNodeId: node.id },
    );
  if (q.source)
    return unsupported(
      'driven-color',
      `The ${label} color is driven by a connection; disconnect it before picking.`,
      { focusNodeId: node.id },
    );
  if (q.expression)
    return unsupported(
      'driven-color',
      `The ${label} color is driven by an expression; clear it before picking.`,
      { focusNodeId: node.id },
    );
  return {
    ok: true,
    mode,
    layerId: layer.id,
    nodeId: node.id,
    nodeType: label,
    key: 'color',
    color:
      q.value && typeof q.value === 'object' ? { hex: q.value.hex, alpha: q.value.alpha } : null,
  };
}
