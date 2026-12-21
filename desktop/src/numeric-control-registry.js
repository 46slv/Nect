// Single numeric-control engine: parse, format, scrub binding and Enter/Escape/blur
// commit all resolve through one descriptor registry. This module is pure with
// respect to main.js: runtime state arrives through the injected `ctx` callbacks,
// so no import cycle with the application entry is possible.
import { CHARACTER_STYLE_KEYS, isTransform, parameter } from './core.js';
import { displayLengthToDocumentUnits, documentUnitsToDisplayLength } from './artboard-units.js';
import { handlePolar, polarHandleValue } from './handle-polar.js';
import { withWrapExtent, wrapExtent } from './text-wrap.js';
import { nodeParameterSurface } from './parameter-surface.js';
import { hasDotControls } from './dither-controls.js';
import { MAX_MASK_FEATHER } from './appearance-mask.js';

export const NUMERIC_FINITE_ERROR = 'Expected a finite number';

export function parseNumericText(raw, { allowBlank = false, message = NUMERIC_FINITE_ERROR } = {}) {
  const text = raw === null || raw === undefined ? '' : String(raw);
  if (!text.trim()) return allowBlank ? { value: null, blank: true } : { error: message };
  const value = Number(text);
  return Number.isFinite(value) ? { value } : { error: message };
}

export function requireNumericText(raw, options) {
  const parsed = parseNumericText(raw, options);
  if (parsed.error) {
    const error = Error(parsed.error);
    error.numericParseError = true;
    throw error;
  }
  return parsed.value;
}

export function canonicalNumericDisplay(n, key, value, factor = 1) {
  if (value === null || value === undefined) return '';
  return String(
    Number(
      ['Radial Gradient Fill', 'Angular Gradient Fill'].includes(n.type) ||
        (n.type === 'Geometry Repeater' && key === 'rotation') ||
        (n.type === 'Rectangle' && key === 'cornerRadius')
        ? value
        : ((value * factor).toFixed?.(3) ?? value),
    ),
  );
}

export function formatNumericValue(value, input = null) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '';
  if (input?.dataset?.value !== undefined || input?.dataset?.base !== undefined)
    return String(Number(value.toFixed?.(3) ?? value));
  return String(Number(value));
}

export function restoreNumericInput(input, fallback = null) {
  if (!input) return;
  const value =
    fallback !== null && fallback !== undefined && Number.isFinite(fallback)
      ? String(fallback)
      : input.defaultValue;
  input.value = value;
  if (input.dataset?.numericExpression !== undefined) {
    input.type = 'number';
    input.inputMode = '';
    delete input.dataset.numericExpression;
  }
}

export function settleNumericControlDisplay(input, result, modelReader = null) {
  if (!input.matches?.('input[type="number"], input[data-numeric-expression]')) return;
  if (result === null) {
    input.value = input.defaultValue;
    return;
  }
  let display = null;
  const model = modelReader?.(input);
  if (model && typeof model.value === 'number' && Number.isFinite(model.value)) {
    display = model.base
      ? String(model.value * model.factor)
      : canonicalNumericDisplay(model.node, model.key, model.value, model.factor);
  }
  if (display === null && input.value.trim() && Number.isFinite(Number(input.value)))
    display = input.value;
  if (!display || !display.trim() || !Number.isFinite(Number(display))) {
    input.value = input.defaultValue;
    return;
  }
  input.value = display;
  input.defaultValue = display;
}

export function numericLimits(n, key) {
  const surface = nodeParameterSurface(n.type, key);
  if (surface)
    return [
      surface.value.hard.min ?? -Number.MAX_VALUE,
      surface.value.hard.max ?? Number.MAX_VALUE,
    ];
  if (n.type === 'Mask' && key === 'feather') return [0, MAX_MASK_FEATHER];
  if (n.type === 'Keyer' && ['tolerance', 'softness'].includes(key)) return [0, 1];
  if (n.params.tonePower && key === 'tonePower') return [0.1, 10];
  if (hasDotControls(n.type)) {
    if (key === 'dotSize') return [1, 1024];
    if (key === 'dotSides') return [3, 32];
    if (key === 'dotRotation') return [-360, 360];
    if (key === 'starInnerRatio') return [0.05, 0.95];
  }
  if (['Luminance Instances', 'Luminance to Points'].includes(n.type)) {
    if (['minScale', 'maxScale'].includes(key)) return [0, 100];
    if (['minRotation', 'maxRotation'].includes(key)) return [-360, 360];
  }
  if (
    [
      'Halftone',
      'Ordered Dither',
      'Line Screen',
      'Error Diffusion Dither',
      'Ordered Dither Image',
      'Error Diffusion Dither Image',
      'Luminance Instances',
      'Luminance to Points',
    ].includes(n.type) &&
    key === 'pitch'
  )
    return [1, 1024];
  if (
    [
      'Halftone',
      'Ordered Dither',
      'Line Screen',
      'Error Diffusion Dither',
      'Ordered Dither Image',
      'Error Diffusion Dither Image',
      'Luminance Instances',
      'Luminance to Points',
    ].includes(n.type) &&
    key === 'gridOrigin'
  )
    return [-100000, 100000];
  if (n.type === 'Angular Gradient Fill') {
    if (key === 'center') return [-100000, 100000];
    if (key === 'angle') return [-360, 360];
    if (key === 'position1' || key === 'position2') return [0, 1];
  }
  if (n.type === 'Radial Gradient Fill') {
    if (key === 'center') return [-100000, 100000];
    if (key === 'radius') return [0.0001, 100000];
  }
  if (n.type === 'Closed Path Offset') {
    if (key === 'miterLimit') return [1, 100];
    if (key === 'amount') return [-100000, 100000];
  }
  if (isTransform(n) && key === 'skew') return [-89.89, 89.89];
  if (n.type === 'Stroke') {
    if (key === 'width') return [0, 100000];
    if (key === 'miterLimit') return [1, 10000];
    if (key === 'dashOffset') return [-100000, 100000];
  }
  if (n.type === 'Expand Stroke' && ['startWidthMultiplier', 'endWidthMultiplier'].includes(key))
    return [0, 4];
  if (n.type === 'Dash Path' && key === 'dashLength') return [0.0001, 100000];
  if (n.type === 'Dash Path' && key === 'gapLength') return [0, 100000];
  if (n.type === 'Dash Path' && key === 'offset') return [-100000, 100000];
  if (n.type === 'Auto Handles' && key === 'strength') return [0, 1];
  if (n.type === 'Taper' && key === 'amount') return [-50, 50];
  if (n.type === 'Bend Points' && key === 'angle') return [-180, 180];
  if (n.type === 'Polar Transform' && ['width', 'height', 'radius'].includes(key))
    return [0.0001, 100000];
  if (n.type === 'Polar Transform' && key === 'angle') return [-360, 360];
  if (n.type === 'Twist Points' && key === 'angle') return [-360, 360];
  if (n.type === 'Wave Points' && key === 'amplitude') return [-100000, 100000];
  if (n.type === 'Wave Points' && key === 'wavelength') return [0.0001, 100000];
  if (n.type === 'Wave Points' && key === 'phase') return [-360, 360];
  if (n.type === 'Pucker & Bloat' && key === 'amount') return [-100, 100];
  if (n.type === 'Simplify Path' && key === 'tolerance') return [0, 100000];
  if (n.type === 'Smooth Path' && key === 'factor') return [0, 1];
  if (n.type === 'Smooth Path' && key === 'iterations') return [1, 50];
  if (n.type === 'Roughen' && key === 'amount') return [0, 100000];
  if (n.type === 'Roughen' && key === 'seed') return [0, 2147483647];
  if (n.type === 'Resample Path' && key === 'count') return [2, 1024];
  if (n.type === 'Resample Path' && key === 'spacing') return [0.0001, 100000];
  if (n.type === 'Subdivide Path' && key === 'segments') return [1, 32];
  if (n.type === 'Corner Round' && key === 'radius') return [0, 100000];
  if (n.type === 'Rectangle' && key === 'cornerRadius') return [0, 100000];
  if (n.type === 'Trim Path' && ['start', 'end'].includes(key)) return [0, 1];
  if (n.type === 'Set Path Start' && key === 'start') return [0, 1];
  if (n.type === 'Geometry Repeater') {
    if (key === 'count') return [n.operation === 'ae-2d' ? 0 : 1, 256];
    if (key === 'offset') return [-256, 256];
    if (key === 'scale') return [-1000, 1000];
    if (key === 'alternateScale') return [0.01, 1000];
    if (['startOpacity', 'endOpacity'].includes(key)) return [0, 100];
  }
  if (['Polygon', 'Star'].includes(n.type)) {
    if (['sides', 'points'].includes(key)) return [3, 256];
    if (key === 'radius' || key === 'outerRadius')
      return [n.type === 'Star' ? n.params.innerRadius.value : Number.MIN_VALUE, 100000];
    if (key === 'innerRadius') return [Number.MIN_VALUE, n.params.outerRadius.value];
  }
  return [-Number.MAX_VALUE, Number.MAX_VALUE];
}

export function numericAttributes(n, key) {
  if (n.type === 'Mask' && key === 'feather')
    return `min="0" max="${MAX_MASK_FEATHER}" data-scrub-step="0.25" title="Gaussian standard deviation in Mask input document units; later appearance transforms scale it"`;
  const surface = nodeParameterSurface(n.type, key),
    [min, max] = numericLimits(n, key),
    scrubStep =
      surface?.edit.step ??
      (['scale', 'scaleWidth'].includes(key) && isTransform(n)
        ? 1
        : key === 'scale' ||
            (n.type === 'Resample Path' && key === 'spacing') ||
            (n.type === 'Smooth Path' && key === 'factor') ||
            (n.type === 'Auto Handles' && key === 'strength') ||
            (n.type === 'Expand Stroke' &&
              ['startWidthMultiplier', 'endWidthMultiplier'].includes(key)) ||
            (n.type === 'Trim Path' && ['start', 'end'].includes(key)) ||
            (n.type === 'Set Path Start' && key === 'start')
          ? 0.01
          : 1);
  return `${min === -Number.MAX_VALUE ? '' : `min="${min}" max="${max}"`} data-scrub-step="${scrubStep}" title="Drag horizontally to adjust; click to type"`;
}

const documentRoot = (ctx) => ctx.documentRoot?.() || globalThis.document;
const dispatchNumericChange = (input) => {
  const EventCtor = input.ownerDocument?.defaultView?.Event || globalThis.Event;
  input.dispatchEvent(new EventCtor('change', { bubbles: true }));
};
const openDialog = (ctx) =>
  ctx.hasOpenDialog?.() ?? !!documentRoot(ctx)?.querySelector('dialog[open]');
const mixedNumericDisplay = (values) =>
  values.some((value) => value !== values[0]) ? '' : String(values[0]);

function numericControlTarget(ctx, input) {
  const d = input.dataset,
    payload = { layerId: ctx.current().id };
  let command;
  if (d.dimension) {
    command = 'set-document-settings';
    payload.key = d.dimension;
  } else if (d.guidePosition) {
    command = 'set-guide';
    Object.assign(payload, { guideId: d.guidePosition, key: 'position' });
  } else if (['gridSize', 'gridAngle'].includes(d.guideSetting)) {
    command = 'set-guide-setting';
    payload.key = d.guideSetting;
  } else if (d.gridOpacity !== undefined) {
    command = 'set-guide-setting';
    payload.key = 'gridOpacity';
  } else if (d.remap) {
    command = 'edit-remap';
    Object.assign(payload, {
      nodeId: d.node,
      action: 'set',
      pointId: d.remap,
      component: d.component,
      axis: Number(d.axis),
    });
  } else if (d.textPathStart) {
    command = 'set-text-settings';
    payload.nodeId = d.textPathStart;
  } else if (
    d.arrangementGap &&
    !ctx.current().nodes.find((n) => n.id === d.arrangementGap)?.characterArrangement
  )
    return { localNumeric: true };
  else if (d.layoutField || d.batchAxis !== undefined || d.alignSpacing !== undefined)
    return { localNumeric: true };
  return command
    ? { commandTarget: { kind: 'numeric-command', command, payload, initial: Number(input.value) } }
    : null;
}

function textNumericTarget(ctx, input) {
  const data = input.dataset;
  if (data.arrangementGap) {
    const n = ctx.current().nodes.find((n) => n.id === data.arrangementGap);
    return n?.characterArrangement ? { textKind: 'arrangement-gap', nodeId: n.id } : null;
  }
  if (data.textLeadingValue || data.textWrapWidth)
    return {
      textKind: data.textLeadingValue ? 'leading' : 'wrap',
      nodeId: data.textLeadingValue || data.textWrapWidth,
    };
  const context = ctx.characterContext();
  if (!context) return null;
  if (data.characterKerning !== undefined) {
    const pair = ctx.pairContext(context);
    return pair && ctx.matchesPairInput(input, context, pair)
      ? {
          textKind: 'kerning',
          nodeId: context.n.id,
          ids: pair.ids,
          pairKey: pair.key,
          targetText: context.n.text,
        }
      : null;
  }
  const textKind =
      data.characterAxis !== undefined
        ? 'offset'
        : data.characterTransform
          ? 'transform'
          : data.characterStyle && data.characterStyle !== 'font'
            ? 'style'
            : null,
    rows = textKind === 'style' ? context.typographySelected : context.selected;
  if (
    !textKind ||
    !rows.length ||
    (textKind === 'style' ? context.typographyReason : context.layout.reason)
  )
    return null;
  return {
    textKind,
    nodeId: context.n.id,
    ids: rows.map((g) => g.id),
    key: data.characterTransform || data.characterStyle,
    axis: Number(data.characterAxis || 0),
    factor: ['width', 'height'].includes(data.characterStyle) ? 100 : 1,
  };
}

function textNumericState(ctx, d) {
  const layer = ctx.displayLayer(),
    n = layer.nodes.find((n) => n.id === d.nodeId);
  if (n?.type !== 'Text' || (d.started && n.text !== d.sourceText)) return null;
  if (d.textKind === 'arrangement-gap')
    return n.characterArrangement ? { n, values: [n.characterArrangement.gap] } : null;
  if (d.textKind === 'leading')
    return n.leading?.mode === 'manual' ? { n, values: [n.leading.value] } : null;
  if (d.textKind === 'wrap') return n.textWrap ? { n, values: [wrapExtent(n.textWrap)] } : null;
  const context = ctx.characterContext(
    ctx.evaluate(layer, ctx.fonts(), ctx.displayDocument().imageAssets),
  );
  if (d.textKind === 'kerning') {
    const pair = ctx.pairContext(context);
    return context?.n.id === d.nodeId && n.text === d.targetText && pair?.key === d.pairKey
      ? { n, values: [pair.value], manual: pair.manual }
      : null;
  }
  if (
    context?.n.id !== d.nodeId ||
    (d.textKind === 'style' ? context.typographyReason : context.layout.reason) ||
    ctx.characterEdit().selected.size !== d.ids.length ||
    !d.ids.every((id) => ctx.characterEdit().selected.has(id))
  )
    return null;
  const selectedRows = d.textKind === 'style' ? context.typographySelected : context.selected,
    rows = d.ids.map((id) => selectedRows.find((g) => g.id === id));
  if (rows.some((g) => !g)) return null;
  return {
    n,
    values: rows.map((g) => (d.textKind === 'offset' ? g.offset[d.axis] : g[d.key] * d.factor)),
  };
}

function alignmentSpacingBinding(ctx, input) {
  if (input.dataset.alignSpacing === undefined) return null;
  const owner = ctx.session(),
    envelope = owner.state,
    compositionId = owner.activeCompositionId,
    layerId = ctx.current().id,
    epoch = ctx.sourceEpoch(),
    selectedIds = [...ctx.selection()],
    artworkIds = [...ctx.artworkSelection()],
    target = ctx.artworkTarget(),
    reference = ctx.alignmentPreferences().reference,
    units = [input.dataset.scrubStep, input.min, input.max];
  let originalInput,
    originalValue,
    originalStorage,
    lastInput,
    lastValue,
    started = false;
  const sameTarget = () =>
    owner === ctx.session() &&
    owner.activeCompositionId === compositionId &&
    owner.state.sessionId === envelope.sessionId &&
    owner.state.expectedRevision === envelope.expectedRevision &&
    ctx.current().id === layerId &&
    ctx.sourceEpoch() === epoch &&
    selectedIds.length === ctx.selection().size &&
    selectedIds.every((id) => ctx.selection().has(id)) &&
    artworkIds.length === ctx.artworkSelection().size &&
    artworkIds.every((id) => ctx.artworkSelection().has(id)) &&
    ctx.artworkTarget() === target &&
    ctx.alignmentPreferences().reference === reference &&
    input.isConnected &&
    input.matches('input[type="number"][data-align-spacing]') &&
    input.dataset.scrubStep === units[0] &&
    input.min === units[1] &&
    input.max === units[2] &&
    !input.disabled &&
    !input.readOnly &&
    !ctx.inputComposing(input) &&
    !ctx.penDraft() &&
    !ctx.nameEdit() &&
    !ctx.variableAction() &&
    !owner.hasTextComposition &&
    !owner.hasGesture &&
    !openDialog(ctx);
  const onInput = () => {
    const d = ctx.drag();
    if (d?.capture === input && d.behavior) ctx.cancelInteraction(false);
  };
  return {
    mode: 'staged',
    valid: () =>
      sameTarget() &&
      (!started || (input.value === lastInput && ctx.alignmentPreferences().spacing === lastValue)),
    read() {
      originalInput = input.value;
      originalValue = ctx.alignmentPreferences().spacing;
      if (
        input.validity.badInput ||
        (originalInput.trim() &&
          (!Number.isFinite(Number(originalInput)) || Number(originalInput) !== originalValue))
      )
        throw Error('Invalid spacing');
      try {
        originalStorage = ctx.storage()?.getItem(ctx.ALIGN_PREFERENCES_KEY);
      } catch {
        originalStorage = undefined;
      }
      lastInput = originalInput;
      lastValue = originalValue;
      started = true;
      return [originalValue ?? 0];
    },
    step: () => Number(units[0]),
    bounds: () => [-100000, 100000],
    begin() {
      input.addEventListener('input', onInput);
    },
    preview([value]) {
      input.value = String(value);
      ctx.editAlignmentSpacing(input);
      lastInput = input.value;
      lastValue = value;
    },
    commit() {
      input.removeEventListener('input', onInput);
    },
    cancel() {
      input.removeEventListener('input', onInput);
      if (ctx.alignmentPreferences().spacing !== lastValue) return;
      const live = documentRoot(ctx).querySelector('[data-align-spacing]');
      if (live && live.value !== lastInput) return;
      ctx.alignmentPreferences().spacing = originalValue;
      if (live) {
        live.value = originalInput;
        ctx.editAlignmentSpacing(live);
      }
      if (ctx.alignmentPreferences().reference !== reference) {
        ctx.saveAlignmentPreferences();
        return;
      }
      try {
        const storage = ctx.storage();
        if (!storage) return;
        if (originalStorage === null) storage.removeItem(ctx.ALIGN_PREFERENCES_KEY);
        else if (originalStorage !== undefined)
          storage.setItem(ctx.ALIGN_PREFERENCES_KEY, originalStorage);
      } catch {
        /* The existing preference owner handles unavailable storage. */
      }
    },
  };
}

function remapBatchNumericBinding(ctx, input) {
  const nodeId = input.dataset.node,
    axis = Number(input.dataset.batchAxis),
    batch = ctx.remapBatches().get(nodeId);
  if (input.dataset.batchAxis === undefined || !nodeId || ![0, 1].includes(axis) || !batch)
    return null;
  const owner = ctx.session(),
    envelope = owner.state,
    compositionId = owner.activeCompositionId,
    layerId = ctx.current().id,
    epoch = ctx.sourceEpoch(),
    selectedIds = [...batch.selected],
    step = input.dataset.scrubStep;
  let originalInput,
    originalValue,
    lastInput,
    lastValue,
    inputVersion,
    started = false;
  const sameTarget = () =>
    owner === ctx.session() &&
    owner.activeCompositionId === compositionId &&
    owner.state.sessionId === envelope.sessionId &&
    owner.state.expectedRevision === envelope.expectedRevision &&
    ctx.current().id === layerId &&
    ctx.sourceEpoch() === epoch &&
    ctx.current().nodes.some((n) => n.id === nodeId && n.type === 'Path Remap') &&
    ctx.remapBatches().get(nodeId) === batch &&
    batch.selected.size === selectedIds.length &&
    selectedIds.length > 0 &&
    selectedIds.every((id) => batch.selected.has(id)) &&
    input.isConnected &&
    input.matches('input[type="number"]') &&
    input.dataset.node === nodeId &&
    input.dataset.batchAxis === String(axis) &&
    input.dataset.scrubStep === step &&
    !input.disabled &&
    !input.readOnly;
  return {
    mode: 'staged',
    valid: () =>
      sameTarget() &&
      !ctx.inputComposing(input) &&
      !ctx.penDraft() &&
      !ctx.nameEdit() &&
      !ctx.variableAction() &&
      !owner.hasTextComposition &&
      !owner.hasGesture &&
      !openDialog(ctx) &&
      (!started ||
        (batch.delta[axis] === lastValue &&
          input.value === lastInput &&
          (ctx.remapBatchInputVersions().get(input) || 0) === inputVersion)),
    read() {
      originalInput = input.value;
      const value = Number(originalInput);
      if (!originalInput.trim() || !Number.isFinite(value))
        throw Error('Expected a finite batch delta');
      // Preserve a value typed before the drag, even when its native change has not fired yet.
      if (batch.delta[axis] !== value) {
        dispatchNumericChange(input);
        if (batch.delta[axis] !== value) throw Error('Batch delta change cancelled');
      }
      originalValue = lastValue = value;
      lastInput = originalInput;
      inputVersion = ctx.remapBatchInputVersions().get(input) || 0;
      started = true;
      return [value];
    },
    step: () => Number(step),
    bounds: () => [-Number.MAX_VALUE, Number.MAX_VALUE],
    begin() {},
    preview([value]) {
      input.value = String(value);
      batch.delta[axis] = value;
      lastInput = input.value;
      lastValue = value;
    },
    commit() {},
    cancel() {
      if (ctx.remapBatches().get(nodeId) !== batch || batch.delta[axis] !== lastValue) return;
      const newerInput =
        input.isConnected &&
        (input.value !== lastInput ||
          (ctx.remapBatchInputVersions().get(input) || 0) !== inputVersion);
      const typed = newerInput && input.value.trim() ? Number(input.value) : NaN;
      batch.delta[axis] = Number.isFinite(typed) && sameTarget() ? typed : originalValue;
      if (!newerInput)
        for (const peer of documentRoot(ctx).querySelectorAll('[data-batch-axis]'))
          if (
            peer.dataset.node === nodeId &&
            peer.dataset.batchAxis === String(axis) &&
            peer.value === lastInput
          )
            peer.value = originalInput;
    },
  };
}

function handlePolarNumericBinding(ctx, input) {
  const { handlePolar: component, node: nodeId, point: pointId, handle: key } = input.dataset;
  if (!['angle', 'length'].includes(component)) return null;
  const owner = ctx.session(),
    compositionId = owner.activeCompositionId,
    layerId = ctx.current().id,
    epoch = ctx.sourceEpoch(),
    selectedIds = [...ctx.selection()],
    pointIds = ctx.selectedPointIds(ctx.current().nodes.find((n) => n.id === nodeId)),
    step = input.dataset.scrubStep;
  let envelope = owner.state,
    gesture,
    originalInput,
    originalVector;
  const getParameter = () =>
    ctx
      .current()
      .nodes.find((n) => n.id === nodeId)
      ?.points?.find((p) => p.id === pointId)?.[key];
  const validTarget = () => {
    const n = ctx.current().nodes.find((item) => item.id === nodeId),
      q = getParameter(),
      livePointIds = n ? ctx.selectedPointIds(n) : [];
    return (
      owner === ctx.session() &&
      owner.activeCompositionId === compositionId &&
      ctx.current().id === layerId &&
      ctx.sourceEpoch() === epoch &&
      ctx.selected() === nodeId &&
      selectedIds.length === ctx.selection().size &&
      selectedIds.every((id) => ctx.selection().has(id)) &&
      pointIds.length === livePointIds.length &&
      pointIds.every((id) => livePointIds.includes(id)) &&
      input.isConnected &&
      input.matches('input[type="number"]') &&
      input.dataset.scrubStep === step &&
      !input.disabled &&
      !input.readOnly &&
      !ctx.current().locked &&
      !n?.locked &&
      !n?.bypassed &&
      ['Curve', 'Multi Path'].includes(n?.type) &&
      ['handleA', 'handleB'].includes(key) &&
      q &&
      !q.locked &&
      !q.source &&
      !q.expression &&
      input.dataset.node === nodeId &&
      input.dataset.point === pointId &&
      input.dataset.handle === key &&
      input.dataset.handlePolar === component &&
      !ctx.inputComposing(input) &&
      !ctx.penDraft() &&
      !ctx.nameEdit() &&
      !ctx.variableAction() &&
      !owner.hasTextComposition &&
      !openDialog(ctx) &&
      (!owner.hasGesture || !!gesture) &&
      (component !== 'angle' || handlePolar(q.value).length > 0)
    );
  };
  const sameRevision = () =>
    !envelope ||
    (owner.state.sessionId === envelope.sessionId &&
      owner.state.expectedRevision === envelope.expectedRevision);
  return {
    mode: 'live',
    valid: () => validTarget() && sameRevision(),
    canHandoff(source) {
      return (
        validTarget() &&
        sameRevision() &&
        !gesture &&
        source !== input &&
        source.isConnected &&
        !source.disabled &&
        !source.readOnly &&
        source.dataset.handlePolar &&
        source.dataset.node === nodeId &&
        ['handleA', 'handleB'].includes(source.dataset.handle) &&
        source.value !== source.defaultValue &&
        !ctx.inputComposing(input) &&
        !owner.hasTextComposition
      );
    },
    acceptHandoff() {
      if (validTarget() && !gesture) envelope = owner.state;
    },
    read() {
      originalInput = input.value;
      if (!originalInput.trim() || !Number.isFinite(Number(originalInput)))
        throw Error(NUMERIC_FINITE_ERROR);
      if (input.value !== input.defaultValue) {
        const expected = polarHandleValue(getParameter().value, component, Number(input.value));
        dispatchNumericChange(input);
        if (!expected.every((v, i) => getParameter()?.value[i] === v))
          throw Error('Number change cancelled');
      }
      envelope = owner.state;
      originalVector = [...getParameter().value];
      return [handlePolar(originalVector)[component]];
    },
    step: () => Number(input.dataset.scrubStep),
    bounds: () => [component === 'length' ? 0 : -Number.MAX_VALUE, Number.MAX_VALUE],
    begin() {
      gesture = owner.dispatch({
        ...owner.state,
        type: 'begin-gesture',
        payload: {
          target: { kind: 'curve-point', layerId, nodeId, pointId, key },
        },
      });
    },
    preview([value]) {
      const vector = polarHandleValue(originalVector, component, value);
      gesture = owner.dispatch({
        ...owner.state,
        type: 'update-gesture',
        payload: {
          ...gesture,
          update: { delta: vector.map((v, i) => v - originalVector[i]) },
        },
      });
      ctx.setDragPreview(owner.previewSnapshot(gesture.gestureId).document);
      input.value = String(value);
      ctx.updateCanvas();
    },
    commit() {
      owner.dispatch({ ...owner.state, type: 'commit-gesture', payload: gesture });
    },
    cancel() {
      if (gesture)
        owner.dispatch({
          ...owner.state,
          type: 'cancel-gesture',
          payload: { gestureId: gesture.gestureId },
        });
      if (validTarget() && sameRevision()) input.value = originalInput;
    },
  };
}

function layoutGridNumericBinding(ctx, input) {
  const key = input.dataset.layoutField;
  if (!['columns', 'rows', 'marginX', 'marginY', 'gutterX', 'gutterY'].includes(key)) return null;
  const owner = ctx.session(),
    envelope = owner.state,
    compositionId = owner.activeCompositionId,
    epoch = ctx.sourceEpoch(),
    layerId = ctx.current().id,
    bounds = [Number(input.min), Number(input.max)],
    step = input.dataset.scrubStep;
  let expectedDraft = ctx.layoutDraft(),
    priorDraft,
    originalInput;
  const sameOwner = () =>
    owner === ctx.session() &&
    owner.state.sessionId === envelope.sessionId &&
    owner.activeCompositionId === compositionId &&
    ctx.sourceEpoch() === epoch &&
    ctx.current().id === layerId;
  const sameContext = () =>
    sameOwner() &&
    ctx.layoutOpen() &&
    input.isConnected &&
    input.dataset.layoutField === key &&
    input.dataset.scrubStep === step &&
    Number(input.min) === bounds[0] &&
    Number(input.max) === bounds[1] &&
    !input.disabled &&
    !input.readOnly &&
    !ctx.inputComposing(input);
  return {
    mode: 'staged',
    valid: () =>
      sameContext() &&
      owner.state.expectedRevision === envelope.expectedRevision &&
      ctx.layoutDraft() === expectedDraft,
    read() {
      originalInput = input.value;
      const value = Number(originalInput);
      if (
        !originalInput.trim() ||
        !Number.isFinite(value) ||
        value < bounds[0] ||
        value > bounds[1] ||
        (['columns', 'rows'].includes(key) && !Number.isInteger(value))
      )
        throw Error('Enter a valid layout value before dragging');
      if (value !== ctx.layoutConfig()[key]) {
        ctx.setLayoutDraft({ ...ctx.layoutConfig(), [key]: value });
        expectedDraft = ctx.layoutDraft();
      }
      priorDraft = ctx.layoutDraft();
      return [value];
    },
    step: () => Number(step),
    bounds: () => bounds,
    normalizeValues(values, { baseline: [baseline], requestedDelta }) {
      if (requestedDelta === 0) return [baseline];
      if (requestedDelta <= bounds[0] - baseline) return [bounds[0]];
      if (requestedDelta >= bounds[1] - baseline) return [bounds[1]];
      return values;
    },
    begin() {},
    preview([value]) {
      ctx.setLayoutDraft({ ...ctx.layoutConfig(), [key]: value });
      expectedDraft = ctx.layoutDraft();
      input.value = String(value);
      ctx.updateCanvas();
    },
    commit() {},
    cancel() {
      if (sameOwner() && ctx.layoutDraft() === expectedDraft) {
        ctx.setLayoutDraft(priorDraft);
        expectedDraft = priorDraft;
        if (input.isConnected) input.value = originalInput;
        ctx.updateCanvas();
      }
    },
  };
}

function pngPpiDescriptor(ctx) {
  let lastValid = Number.isFinite(ctx.pngPpi()) ? ctx.pngPpi() : 300;
  const validPpi = (value) => {
    if (!Number.isFinite(value)) return false;
    try {
      ctx.pngDimensions(ctx.doc(), { mode: 'ppi', ppi: value });
      return true;
    } catch {
      return false;
    }
  };
  const remember = (value) => {
    if (validPpi(value)) lastValid = value;
  };
  const applyInput = (input) => {
    const raw = input.value;
    ctx.invalidatePngNumericScrub();
    input.value = raw;
    const parsed = parseNumericText(raw);
    if (parsed.error) {
      const previous = ctx.pngPpi();
      if (Number.isFinite(previous) && validPpi(previous)) lastValid = previous;
      ctx.setPngPpi(NaN);
      ctx.updatePngExportPreview();
      return;
    }
    ctx.clearExportPresetSelection('png');
    ctx.setPngPpi(parsed.value);
    remember(parsed.value);
    ctx.updatePngExportPreview();
  };
  const commitFromInput = (input) => {
    const raw = input.value;
    ctx.invalidatePngNumericScrub();
    const parsed = parseNumericText(raw);
    if (parsed.error) {
      const restore = Number.isFinite(lastValid) ? lastValid : 300;
      ctx.setPngPpi(restore);
      input.value = String(restore);
      ctx.updatePngExportPreview();
      ctx.notify('Expected a valid PNG PPI', true);
      return true;
    }
    input.value = raw;
    ctx.clearExportPresetSelection('png');
    ctx.setPngPpi(parsed.value);
    remember(parsed.value);
    ctx.updatePngExportPreview();
    return true;
  };
  const binding = (input) => {
    if (input.id !== 'png-ppi') return null;
    const owner = ctx.session(),
      envelope = owner.state,
      compositionId = owner.activeCompositionId,
      epoch = ctx.sourceEpoch(),
      settingsRevision = ctx.pngSettingsRevision(),
      step = input.dataset.scrubStep;
    let original, originalInput, originalPreset;
    const ownsSettings = () =>
      settingsRevision === ctx.pngSettingsRevision() && ctx.pngExportMode() === 'ppi';
    return {
      // Export settings are local UI state; no Session gesture or document Undo.
      mode: 'staged',
      valid: () =>
        ownsSettings() &&
        owner === ctx.session() &&
        owner.state.sessionId === envelope.sessionId &&
        owner.state.expectedRevision === envelope.expectedRevision &&
        owner.activeCompositionId === compositionId &&
        ctx.sourceEpoch() === epoch &&
        input === documentRoot(ctx).querySelector('#png-ppi') &&
        input.isConnected &&
        !input.disabled &&
        !input.readOnly &&
        input.dataset.scrubStep === step &&
        !ctx.inputComposing(input) &&
        !owner.hasGesture &&
        !owner.hasTextComposition &&
        !openDialog(ctx) &&
        !!input.closest('[data-output-settings]') &&
        !input.closest('details:not([open])'),
      read() {
        original = ctx.pngPpi();
        originalInput = input.value;
        originalPreset = ctx.selectedPngExportPreset();
        ctx.pngDimensions(ctx.doc(), { mode: 'ppi', ppi: original });
        if (!originalInput.trim() || Number(originalInput) !== original)
          throw Error('Expected a valid PNG PPI');
        return [original];
      },
      step: () => Number(step),
      // Positive PPI and document-dependent size limits remain raster.js's authority.
      bounds: () => [0, Number.MAX_VALUE],
      begin() {},
      preview([value]) {
        ctx.pngDimensions(ctx.doc(), { mode: 'ppi', ppi: value });
        remember(value);
        ctx.setPngPpi(value);
        ctx.clearExportPresetSelection('png');
        input.value = value === original ? originalInput : String(value);
        ctx.updatePngExportPreview();
      },
      commit() {
        ctx.bumpPngSettingsRevision();
      },
      cancel() {
        // A newer typed value, mode or preset owns its settings; never roll it back.
        if (!ownsSettings()) return;
        ctx.setPngPpi(original);
        if (validPpi(original)) lastValid = original;
        ctx.setSelectedPngExportPreset(originalPreset);
        const currentInput = documentRoot(ctx).querySelector('#png-ppi'),
          preset = documentRoot(ctx).querySelector('#png-export-preset');
        if (currentInput) currentInput.value = originalInput;
        if (preset) preset.value = originalPreset || '';
        ctx.updatePngExportPreview();
      },
    };
  };
  return { applyInput, commitFromInput, binding, parse: parseNumericText };
}

function textPathStartNumericBinding(ctx, input) {
  const nodeId = input.dataset.textPathStart;
  if (!nodeId) return null;
  const owner = ctx.session(),
    compositionId = owner.activeCompositionId,
    layerId = ctx.current().id,
    epoch = ctx.sourceEpoch(),
    selectedIds = [...ctx.selection()],
    originalNode = ctx.current().nodes.find((n) => n.id === nodeId);
  if (
    originalNode?.type !== 'Text' ||
    !originalNode.pathAttachment ||
    originalNode.osFont ||
    originalNode.variation ||
    ctx.doc().fontAssets?.[originalNode.font]?.kind === 'variable-glyf-v1'
  )
    return null;
  const sourceText = originalNode.text,
    font = originalNode.font,
    alignment = originalNode.alignment,
    { nodeId: pathId, contourId, startMode, reversed } = originalNode.pathAttachment,
    units = [input.dataset.scrubStep, input.min, input.max];
  let envelope = owner.state,
    gesture = null,
    originalInput,
    previewInput;
  const state = () => ctx.current().nodes.find((n) => n.id === nodeId);
  const valid = () => {
    const n = state(),
      path = n?.pathAttachment;
    return (
      owner === ctx.session() &&
      owner.activeCompositionId === compositionId &&
      ctx.current().id === layerId &&
      ctx.sourceEpoch() === epoch &&
      owner.state.sessionId === envelope.sessionId &&
      owner.state.expectedRevision === envelope.expectedRevision &&
      input.isConnected &&
      input.matches('input[type="number"]') &&
      input.dataset.textPathStart === nodeId &&
      input.dataset.scrubStep === units[0] &&
      input.min === units[1] &&
      input.max === units[2] &&
      !input.disabled &&
      !input.readOnly &&
      !ctx.current().locked &&
      !ctx.inputComposing(input) &&
      !ctx.penDraft() &&
      !ctx.nameEdit() &&
      !ctx.variableAction() &&
      !owner.hasTextComposition &&
      !openDialog(ctx) &&
      (!owner.hasGesture || !!gesture) &&
      ctx.selected() === nodeId &&
      selectedIds.length === ctx.selection().size &&
      selectedIds.every((id) => ctx.selection().has(id)) &&
      n?.type === 'Text' &&
      n.text === sourceText &&
      n.font === font &&
      n.alignment === alignment &&
      !n.osFont &&
      !n.variation &&
      ctx.doc().fontAssets?.[n.font]?.kind !== 'variable-glyf-v1' &&
      path?.nodeId === pathId &&
      path.contourId === contourId &&
      path.startMode === startMode &&
      path.reversed === reversed
    );
  };
  const onInput = () => {
    const d = ctx.drag();
    if (d?.capture !== input || !d.behavior) return;
    const typed = input.value;
    ctx.cancelInteraction(false);
    if (input.isConnected && input.dataset.textPathStart === nodeId) input.value = typed;
    ctx.updateCanvas(true);
  };
  return {
    mode: 'live',
    valid,
    read() {
      originalInput = input.value;
      if (input.value !== input.defaultValue) {
        const expected = Number(originalInput);
        if (!originalInput.trim() || !Number.isFinite(expected)) throw Error(NUMERIC_FINITE_ERROR);
        dispatchNumericChange(input);
        if (state()?.pathAttachment?.start !== expected) throw Error('Number change cancelled');
        ctx.settleNumericControl(input, true);
      }
      envelope = owner.state;
      return [state().pathAttachment.start];
    },
    step: () => Number(units[0]),
    bounds: () => [Number(units[1] || -Number.MAX_VALUE), Number(units[2] || Number.MAX_VALUE)],
    begin() {
      gesture = owner.dispatch({
        ...owner.state,
        type: 'begin-gesture',
        payload: {
          target: {
            kind: 'numeric-command',
            command: 'set-text-settings',
            payload: { layerId, nodeId },
            initial: state().pathAttachment.start,
          },
        },
      });
      input.addEventListener('input', onInput);
    },
    preview([value]) {
      gesture = owner.dispatch({
        ...owner.state,
        type: 'update-gesture',
        payload: { ...gesture, update: { value } },
      });
      ctx.setDragPreview(owner.previewSnapshot(gesture.gestureId).document);
      input.value = String(value);
      previewInput = input.value;
      ctx.updateCanvas();
    },
    commit() {
      input.removeEventListener('input', onInput);
      ctx.settleNumericControl(
        input,
        owner.dispatch({ ...owner.state, type: 'commit-gesture', payload: gesture }),
      );
    },
    cancel() {
      input.removeEventListener('input', onInput);
      if (gesture)
        owner.dispatch({
          ...owner.state,
          type: 'cancel-gesture',
          payload: { gestureId: gesture.gestureId },
        });
      if (
        input.isConnected &&
        input.dataset.textPathStart === nodeId &&
        input.value === previewInput
      )
        input.value = originalInput;
    },
  };
}

function nodeTextNumericBinding(ctx, input, textKind) {
  const attribute = textKind === 'leading' ? 'textLeadingValue' : 'textWrapWidth',
    nodeId = input.dataset[attribute];
  if (!nodeId) return null;
  const owner = ctx.session(),
    compositionId = owner.activeCompositionId,
    layerId = ctx.current().id,
    epoch = ctx.sourceEpoch(),
    originalNode = ctx.current().nodes.find((n) => n.id === nodeId);
  if (
    originalNode?.type !== 'Text' ||
    (textKind === 'leading' ? originalNode.leading?.mode !== 'manual' : !originalNode.textWrap) ||
    originalNode.variation ||
    ctx.doc().fontAssets?.[originalNode.font]?.kind === 'variable-glyf-v1'
  )
    return null;
  const sourceText = originalNode.text,
    font = originalNode.font,
    writingMode = originalNode.writingMode,
    wrapAxis =
      originalNode.textWrap &&
      (Object.hasOwn(originalNode.textWrap, 'height') ? 'height' : 'width'),
    wrapPolicy = originalNode.textWrap?.policy,
    units = [input.dataset.scrubStep, input.min, input.max];
  let envelope = owner.state,
    gesture = null,
    originalInput,
    previewInput;
  const onInput = () => {
    const d = ctx.drag();
    if (d?.capture !== input || !d.behavior) return;
    const typed = input.value;
    ctx.cancelInteraction(false);
    if (input.isConnected && input.dataset[attribute] === nodeId) input.value = typed;
    ctx.updateCanvas(true);
  };
  const state = () => textNumericState(ctx, { textKind, nodeId, started: true, sourceText });
  const valid = () => {
    const n = ctx.current().nodes.find((entry) => entry.id === nodeId);
    return (
      owner === ctx.session() &&
      owner.activeCompositionId === compositionId &&
      ctx.current().id === layerId &&
      ctx.sourceEpoch() === epoch &&
      owner.state.sessionId === envelope.sessionId &&
      owner.state.expectedRevision === envelope.expectedRevision &&
      input.isConnected &&
      input.matches('input[type="number"]') &&
      input.dataset[attribute] === nodeId &&
      input.dataset.scrubStep === units[0] &&
      input.min === units[1] &&
      input.max === units[2] &&
      !input.disabled &&
      !input.readOnly &&
      !ctx.current().locked &&
      !ctx.inputComposing(input) &&
      !ctx.penDraft() &&
      !ctx.nameEdit() &&
      !ctx.variableAction() &&
      !owner.hasTextComposition &&
      !openDialog(ctx) &&
      (!owner.hasGesture || !!gesture) &&
      ctx.selected() === nodeId &&
      n?.font === font &&
      (textKind !== 'wrap' ||
        (n?.writingMode === writingMode &&
          (Object.hasOwn(n?.textWrap || {}, 'height') ? 'height' : 'width') === wrapAxis &&
          n?.textWrap?.policy === wrapPolicy)) &&
      !n?.variation &&
      ctx.doc().fontAssets?.[n?.font]?.kind !== 'variable-glyf-v1' &&
      !!state()
    );
  };
  return {
    mode: 'live',
    valid,
    read() {
      originalInput = input.value;
      if (input.value !== input.defaultValue) {
        const expected = Number(originalInput);
        if (!originalInput.trim() || !Number.isFinite(expected)) throw Error(NUMERIC_FINITE_ERROR);
        dispatchNumericChange(input);
        const committed = state();
        if (!committed || committed.values[0] !== expected) throw Error('Number change cancelled');
        ctx.settleNumericControl(input, true);
      }
      envelope = owner.state;
      const baseline = state();
      if (!baseline) throw Error('Number change cancelled');
      return baseline.values;
    },
    step: () => Number(units[0]),
    bounds: () => [Number(units[1]), Number(units[2])],
    begin() {
      gesture = owner.dispatch({
        ...owner.state,
        type: 'begin-gesture',
        payload: { target: { kind: 'text-values', layerId, nodeId, textKind } },
      });
      input.addEventListener('input', onInput);
    },
    preview(values) {
      gesture = owner.dispatch({
        ...owner.state,
        type: 'update-gesture',
        payload: { ...gesture, update: { values } },
      });
      ctx.setDragPreview(owner.previewSnapshot(gesture.gestureId).document);
      input.value = mixedNumericDisplay(values);
      previewInput = input.value;
      ctx.updateCanvas();
    },
    commit() {
      input.removeEventListener('input', onInput);
      ctx.settleNumericControl(
        input,
        owner.dispatch({ ...owner.state, type: 'commit-gesture', payload: gesture }),
      );
    },
    cancel() {
      input.removeEventListener('input', onInput);
      if (gesture)
        owner.dispatch({
          ...owner.state,
          type: 'cancel-gesture',
          payload: { gestureId: gesture.gestureId },
        });
      if (input.isConnected && input.dataset[attribute] === nodeId && input.value === previewInput)
        input.value = originalInput;
    },
  };
}

function pairKerningNumericBinding(ctx, input) {
  if (input.dataset.characterKerning === undefined) return null;
  const target = textNumericTarget(ctx, input);
  if (!target || target.textKind !== 'kerning') return null;
  const owner = ctx.session(),
    compositionId = owner.activeCompositionId,
    layerId = ctx.current().id,
    epoch = ctx.sourceEpoch(),
    nodeId = target.nodeId,
    sourceText = target.targetText,
    route = ctx.characterEdit()?.route,
    ids = [...target.ids],
    key = target.pairKey,
    originalNode = ctx.current().nodes.find((n) => n.id === nodeId),
    context = ctx.characterContext(),
    pair = ctx.pairContext(context),
    units = [input.dataset.scrubStep, input.min, input.max];
  if (
    originalNode?.osFont ||
    originalNode?.variation ||
    ctx.doc().fontAssets?.[originalNode?.font]?.kind === 'variable-glyf-v1' ||
    pair?.rows.some((row) => ctx.doc().fontAssets?.[row.font]?.kind === 'variable-glyf-v1')
  )
    return null;
  let envelope = owner.state,
    gesture = null,
    originalInput,
    originalManual,
    originalValue,
    previewInput;
  const sameControl = () =>
    input.isConnected &&
    input.dataset.kerningNode === nodeId &&
    input.dataset.characterKerning === key &&
    input.dataset.kerningText === JSON.stringify(sourceText);
  const state = () => textNumericState(ctx, { ...target, started: true, sourceText });
  const valid = () =>
    owner === ctx.session() &&
    owner.activeCompositionId === compositionId &&
    ctx.current().id === layerId &&
    ctx.sourceEpoch() === epoch &&
    owner.state.sessionId === envelope.sessionId &&
    owner.state.expectedRevision === envelope.expectedRevision &&
    sameControl() &&
    input.matches('input[type="number"]') &&
    !input.disabled &&
    !input.readOnly &&
    input.dataset.scrubStep === units[0] &&
    input.min === units[1] &&
    input.max === units[2] &&
    !ctx.current().locked &&
    !ctx.inputComposing(input) &&
    !ctx.penDraft() &&
    !ctx.nameEdit() &&
    !ctx.variableAction() &&
    !owner.hasTextComposition &&
    !openDialog(ctx) &&
    (!owner.hasGesture || !!gesture) &&
    ctx.selected() === nodeId &&
    ctx.characterEdit()?.node === nodeId &&
    ctx.characterEdit()?.layer === layerId &&
    ctx.characterEdit().route === route &&
    !ctx.current().nodes.find((n) => n.id === nodeId)?.osFont &&
    !ctx.current().nodes.find((n) => n.id === nodeId)?.variation &&
    ctx.doc().fontAssets?.[ctx.current().nodes.find((n) => n.id === nodeId)?.font]?.kind !==
      'variable-glyf-v1' &&
    ctx.characterEdit().selected.size === ids.length &&
    ids.every((id) => ctx.characterEdit().selected.has(id)) &&
    !!state();
  const onInput = () => {
    const d = ctx.drag();
    if (d?.capture !== input || !d.behavior) return;
    const typed = input.value;
    ctx.cancelInteraction(false);
    if (sameControl()) input.value = typed;
    ctx.updateCanvas(true);
  };
  return {
    mode: 'live',
    valid,
    read() {
      originalInput = input.value;
      if (input.value !== input.defaultValue) {
        const expected = Number(originalInput);
        if (!originalInput.trim() || !Number.isFinite(expected)) throw Error(NUMERIC_FINITE_ERROR);
        dispatchNumericChange(input);
        const committed = state();
        if (!committed?.manual || committed.values[0] !== expected)
          throw Error('Number change cancelled');
        ctx.settleNumericControl(input, true);
      }
      envelope = owner.state;
      const baseline = state();
      if (!baseline) throw Error('Number change cancelled');
      originalManual = baseline.manual;
      originalValue = baseline.values[0];
      return baseline.values;
    },
    step: () => Number(units[0]),
    bounds: () => [Number(units[1]), Number(units[2])],
    begin() {
      gesture = owner.dispatch({
        ...owner.state,
        type: 'begin-gesture',
        payload: {
          target: { kind: 'text-values', layerId, nodeId, textKind: 'kerning', ids, pairKey: key },
        },
      });
      input.addEventListener('input', onInput);
    },
    preview(values) {
      gesture = owner.dispatch({
        ...owner.state,
        type: 'update-gesture',
        payload: { ...gesture, update: { values } },
      });
      ctx.setDragPreview(owner.previewSnapshot(gesture.gestureId).document);
      input.value = !originalManual && values[0] === originalValue ? '' : String(values[0]);
      previewInput = input.value;
      ctx.updateCanvas();
    },
    commit() {
      input.removeEventListener('input', onInput);
      ctx.settleNumericControl(
        input,
        owner.dispatch({ ...owner.state, type: 'commit-gesture', payload: gesture }),
      );
    },
    cancel() {
      input.removeEventListener('input', onInput);
      if (gesture)
        owner.dispatch({
          ...owner.state,
          type: 'cancel-gesture',
          payload: { gestureId: gesture.gestureId },
        });
      if (sameControl() && input.value === previewInput) input.value = originalInput;
    },
  };
}

function textSelectionNumericBinding(ctx, input) {
  const data = input.dataset,
    style = data.characterStyle,
    transform = data.characterTransform,
    axis = data.characterAxis;
  if (
    !(
      ['size', 'width', 'height', 'tracking', 'baselineShift'].includes(style) ||
      ['rotation', 'scale'].includes(transform) ||
      ['0', '1'].includes(axis)
    )
  )
    return null;
  const target = textNumericTarget(ctx, input);
  if (!target || !['offset', 'transform', 'style'].includes(target.textKind)) return null;
  const owner = ctx.session(),
    compositionId = owner.activeCompositionId,
    layerId = ctx.current().id,
    epoch = ctx.sourceEpoch(),
    sourceText = ctx.current().nodes.find((n) => n.id === target.nodeId)?.text,
    route = ctx.characterEdit()?.route,
    ids = [...target.ids],
    factor = target.factor,
    units = { step: input.dataset.scrubStep, min: input.min, max: input.max };
  let envelope = owner.state,
    gesture = null,
    originalInput;
  const state = () => textNumericState(ctx, { ...target, started: true, sourceText });
  const sameTarget = () => {
    if (
      owner !== ctx.session() ||
      owner.activeCompositionId !== compositionId ||
      ctx.current().id !== layerId ||
      ctx.sourceEpoch() !== epoch ||
      owner.state.sessionId !== envelope.sessionId ||
      owner.state.expectedRevision !== envelope.expectedRevision ||
      !input.isConnected ||
      input.disabled ||
      input.readOnly ||
      ctx.current().locked ||
      ctx.inputComposing(input) ||
      ctx.penDraft() ||
      ctx.nameEdit() ||
      ctx.variableAction() ||
      owner.hasTextComposition ||
      openDialog(ctx) ||
      (owner.hasGesture && !gesture) ||
      input.dataset.characterStyle !== style ||
      input.dataset.characterTransform !== transform ||
      input.dataset.characterAxis !== axis ||
      input.dataset.scrubStep !== units.step ||
      input.min !== units.min ||
      input.max !== units.max ||
      ctx.selected() !== target.nodeId ||
      ctx.characterEdit()?.node !== target.nodeId ||
      ctx.characterEdit()?.layer !== layerId ||
      ctx.characterEdit().route !== route ||
      ctx.characterEdit().selected.size !== ids.length ||
      !ids.every((id) => ctx.characterEdit().selected.has(id))
    )
      return false;
    return !!state() && ctx.characterEdit().route === route;
  };
  return {
    mode: 'live',
    valid: sameTarget,
    read() {
      originalInput = input.value;
      if (input.value !== input.defaultValue) {
        const expected = Number(originalInput);
        if (!originalInput.trim() || !Number.isFinite(expected)) throw Error(NUMERIC_FINITE_ERROR);
        dispatchNumericChange(input);
        const committed = state();
        // Both sides are displayed units: width/height percentages, not saved multipliers.
        if (
          !committed ||
          !committed.values.every(
            (value) => Math.abs(value - expected) <= 1e-12 * Math.max(1, Math.abs(expected)),
          )
        )
          throw Error('Number change cancelled');
        ctx.settleNumericControl(input, true);
      }
      envelope = owner.state;
      const baseline = state();
      if (!baseline) throw Error('Number change cancelled');
      return baseline.values;
    },
    step: () => Number(units.step),
    bounds: () => [Number(units.min), Number(units.max)],
    begin() {
      gesture = owner.dispatch({
        ...owner.state,
        type: 'begin-gesture',
        payload: {
          target: {
            kind: 'text-values',
            layerId,
            nodeId: target.nodeId,
            textKind: target.textKind,
            ids,
            key: target.key,
            axis: target.axis,
          },
        },
      });
    },
    preview(values) {
      gesture = owner.dispatch({
        ...owner.state,
        type: 'update-gesture',
        payload: { ...gesture, update: { values: values.map((value) => value / factor) } },
      });
      ctx.setDragPreview(owner.previewSnapshot(gesture.gestureId).document);
      input.value = mixedNumericDisplay(values);
      ctx.updateCanvas();
    },
    commit() {
      ctx.settleNumericControl(
        input,
        owner.dispatch({ ...owner.state, type: 'commit-gesture', payload: gesture }),
      );
    },
    cancel() {
      if (gesture)
        owner.dispatch({
          ...owner.state,
          type: 'cancel-gesture',
          payload: { gestureId: gesture.gestureId },
        });
      if (sameTarget()) input.value = originalInput;
    },
  };
}

function numericCommandBinding(ctx, input) {
  const data = input.dataset,
    dimension = data.dimension,
    guideId = data.guidePosition,
    setting = data.guideSetting,
    opacity = data.gridOpacity !== undefined,
    opacityAttribute = data.gridOpacity,
    opacityUnits = opacity ? [input.dataset.scrubStep, input.min, input.max] : null;
  if (!dimension && !guideId && !opacity && !['gridSize', 'gridAngle'].includes(setting))
    return null;
  const target = numericControlTarget(ctx, input).commandTarget,
    owner = ctx.session(),
    compositionId = owner.activeCompositionId,
    layerId = ctx.current().id,
    epoch = ctx.sourceEpoch(),
    unit = dimension ? data.dimensionUnit || 'px' : null,
    guideAxis = guideId
      ? ctx.guideSettings(ctx.doc()).guides.find((g) => g.id === guideId)?.axis
      : null;
  let envelope = opacity ? owner.state : null,
    gesture = null,
    originalInput,
    originalCanonical,
    originalDisplay;
  const canonical = () =>
    dimension
      ? ctx.doc()[dimension]
      : guideId
        ? ctx.guideSettings(ctx.doc()).guides.find((g) => g.id === guideId)?.position
        : ctx.guideSettings(ctx.doc())[opacity ? 'gridOpacity' : setting];
  const sameTarget = () => {
    if (
      input.dataset.dimension !== dimension ||
      input.dataset.guidePosition !== guideId ||
      input.dataset.guideSetting !== setting ||
      input.dataset.gridOpacity !== opacityAttribute ||
      (opacity &&
        (!input.matches('input[type="number"]') ||
          input.dataset.scrubStep !== opacityUnits[0] ||
          input.min !== opacityUnits[1] ||
          input.max !== opacityUnits[2]))
    )
      return false;
    if (
      owner !== ctx.session() ||
      owner.activeCompositionId !== compositionId ||
      ctx.current().id !== layerId ||
      ctx.sourceEpoch() !== epoch ||
      !input.isConnected ||
      input.disabled ||
      input.readOnly ||
      ctx.current().locked ||
      ctx.inputComposing(input) ||
      ctx.penDraft() ||
      ctx.nameEdit() ||
      ctx.variableAction() ||
      owner.hasTextComposition ||
      openDialog(ctx) ||
      (owner.hasGesture && !gesture)
    )
      return false;
    if (dimension && (ctx.artboardUnit() !== unit || input.dataset.dimensionUnit !== unit))
      return false;
    if (guideId) {
      const settings = ctx.guideSettings(ctx.doc()),
        guide = settings.guides.find((g) => g.id === guideId);
      if (!guide || guide.axis !== guideAxis || settings.locked || guide.locked) return false;
    }
    return Number.isFinite(canonical());
  };
  const sameRevision = () =>
    !envelope ||
    (owner.state.sessionId === envelope.sessionId &&
      owner.state.expectedRevision === envelope.expectedRevision);
  return {
    mode: 'live',
    valid: () => sameTarget() && sameRevision(),
    ...(opacity
      ? {
          normalizeValues(values, { baseline: [baseline], bounds: [min, max], requestedDelta }) {
            if (requestedDelta === 0) return [baseline];
            if (requestedDelta <= min - baseline) return [min];
            if (requestedDelta >= max - baseline) return [max];
            return values;
          },
        }
      : {}),
    read() {
      originalInput = input.value;
      if (!originalInput.trim() || !Number.isFinite(Number(originalInput)))
        throw Error(NUMERIC_FINITE_ERROR);
      if (input.value !== input.defaultValue) {
        const expected = dimension
          ? displayLengthToDocumentUnits(input.value, unit)
          : Number(input.value) / (opacity ? 100 : 1);
        dispatchNumericChange(input);
        if (canonical() !== expected) throw Error('Number change cancelled');
      }
      envelope = owner.state;
      originalCanonical = canonical();
      originalDisplay = dimension
        ? documentUnitsToDisplayLength(originalCanonical, unit)
        : originalCanonical * (opacity ? 100 : 1);
      return [originalDisplay];
    },
    step: () => Number(input.dataset.scrubStep),
    bounds: () => [Number(input.min || -Number.MAX_VALUE), Number(input.max || Number.MAX_VALUE)],
    begin() {
      gesture = owner.dispatch({
        ...owner.state,
        type: 'begin-gesture',
        payload: {
          target: { ...target, initial: originalCanonical },
        },
      });
    },
    preview([value]) {
      // Preserve the exact canonical snapshot; display formatting never supplies the baseline.
      const next = dimension
        ? originalCanonical + displayLengthToDocumentUnits(value - originalDisplay, unit)
        : opacity
          ? value === originalDisplay
            ? originalCanonical
            : value / 100
          : value;
      gesture = owner.dispatch({
        ...owner.state,
        type: 'update-gesture',
        payload: { ...gesture, update: { value: next } },
      });
      ctx.setDragPreview(owner.previewSnapshot(gesture.gestureId).document);
      ctx.setDragCommandTarget(target);
      if (opacity) ctx.previewGridOpacity(next, String(value));
      input.value = String(value);
      if (dimension) ctx.fitCanvas();
      ctx.updateCanvas();
    },
    commit() {
      if (opacity) ctx.setGridOpacityDraft(null);
      ctx.settleNumericControl(
        input,
        owner.dispatch({ ...owner.state, type: 'commit-gesture', payload: gesture }),
      );
    },
    cancel() {
      if (gesture)
        owner.dispatch({
          ...owner.state,
          type: 'cancel-gesture',
          payload: { gestureId: gesture.gestureId },
        });
      if (opacity) ctx.cancelGridOpacity();
      if (sameTarget() && sameRevision()) input.value = originalInput;
    },
  };
}

function pointSpacingNumericBinding(ctx, input) {
  const nodeId = input.dataset.pointSpacing,
    token = input.dataset.pointSpacingToken;
  if (!nodeId || !token) return null;
  const record = ctx.pointAlignmentActions().get(nodeId),
    owner = ctx.session(),
    step = input.dataset.scrubStep;
  if (!record || record.token !== token) return null;
  let originalInput,
    priorDraft,
    stagedRecord,
    started = false;
  const valid = (allowComposition = false) => {
    const n = ctx.selectedNode(),
      state = owner.state;
    return (
      owner === ctx.session() &&
      owner.activeCompositionId === record.compositionId &&
      ctx.current().id === record.layerId &&
      ctx.sourceEpoch() === record.epoch &&
      state.sessionId === record.envelope.sessionId &&
      state.expectedRevision === record.envelope.expectedRevision &&
      ctx.pointAlignmentActions().get(nodeId) === record &&
      input.isConnected &&
      input.matches('input[type="number"]') &&
      input.dataset.pointSpacing === nodeId &&
      input.dataset.pointSpacingToken === token &&
      input.dataset.scrubStep === step &&
      (!started || ctx.pointSpacingDraft() === stagedRecord) &&
      !input.disabled &&
      !input.readOnly &&
      !ctx.current().locked &&
      n?.id === nodeId &&
      ctx.selected() === nodeId &&
      ctx.selection().size === 1 &&
      ctx.selection().has(nodeId) &&
      !ctx.artworkTarget() &&
      (allowComposition || !ctx.inputComposing(input)) &&
      !ctx.penDraft() &&
      !ctx.nameEdit() &&
      !ctx.variableAction() &&
      !owner.hasTextComposition &&
      !owner.hasGesture &&
      !openDialog(ctx) &&
      JSON.stringify(record.pointIds) === JSON.stringify(ctx.selectedPointIds(n)) &&
      ctx.samePointScope(record.scope, ctx.pointScopeIdentity(ctx.pointPanelSource(n), {}))
    );
  };
  return {
    mode: 'staged',
    valid,
    read() {
      originalInput = input.value;
      const value = Number(originalInput);
      if (!originalInput.trim() || !Number.isFinite(value) || value < 0)
        throw Error('Expected a nonnegative finite spacing');
      priorDraft = ctx.pointSpacingDraft();
      stagedRecord = priorDraft;
      started = true;
      return [value];
    },
    step: () => Number(step),
    bounds: () => [0, Number.MAX_VALUE],
    begin() {},
    preview([value]) {
      input.value = String(value);
      ctx.stagePointSpacing(input);
      stagedRecord = ctx.pointSpacingDraft();
    },
    commit() {},
    cancel() {
      if (ctx.pointSpacingDraft() !== stagedRecord) return;
      const restore = valid(true);
      ctx.setPointSpacingDraft(restore ? priorDraft : null);
      if (restore)
        for (const peer of documentRoot(ctx).querySelectorAll('[data-point-spacing]'))
          if (peer.dataset.pointSpacing === nodeId && peer.dataset.pointSpacingToken === token)
            peer.value = originalInput;
    },
  };
}

function pointOrScalarNumericBinding(ctx, input, pointDelta = false) {
  const field = input.closest('.field[data-node]'),
    nodeId = pointDelta ? input.dataset.node : field?.dataset.node,
    n = ctx.current().nodes.find((node) => node.id === nodeId),
    axis = Number(input.dataset.pointDeltaAxis),
    key = field?.dataset.key;
  if (
    pointDelta
      ? !['Curve', 'Multi Path'].includes(n?.type) || ![0, 1].includes(axis)
      : n?.type !== 'Circle' || key !== 'radius' || !input.matches('[data-value]')
  )
    return null;
  const owner = ctx.session(),
    compositionId = owner.activeCompositionId,
    layerId = ctx.current().id,
    epoch = ctx.sourceEpoch(),
    selectedIds = [...ctx.selection()],
    pointIds = pointDelta ? ctx.selectedPointIds(n) : null;
  if (pointDelta && !pointIds.length) return null;
  let envelope = null,
    gesture = null,
    originalInput,
    priorDraft,
    priorValues,
    stagedRecord;
  const sameTarget = () => {
    const live = ctx.current().nodes.find((node) => node.id === nodeId);
    if (
      owner !== ctx.session() ||
      compositionId !== ctx.session().activeCompositionId ||
      layerId !== ctx.current().id ||
      epoch !== ctx.sourceEpoch() ||
      ctx.selected() !== nodeId ||
      ctx.inputComposing(input) ||
      ctx.penDraft() ||
      ctx.nameEdit() ||
      openDialog(ctx) ||
      ctx.variableAction() ||
      owner.hasTextComposition ||
      (owner.hasGesture && !gesture) ||
      selectedIds.length !== ctx.selection().size ||
      !selectedIds.every((id) => ctx.selection().has(id)) ||
      !ctx.selection().has(nodeId) ||
      !input.isConnected ||
      !input.matches('input[type="number"]') ||
      input.disabled ||
      input.readOnly ||
      ctx.current().locked ||
      !live ||
      live.locked ||
      live.bypassed
    )
      return false;
    if (pointDelta) {
      const ids = ctx.selectedPointIds(live),
        points = new Map(live.points.map((p) => [p.id, p]));
      return (
        ids.length === pointIds.length &&
        ids.every((id) => pointIds.includes(id)) &&
        ids.every((id) => {
          const q = points.get(id)?.position;
          return q && !q.locked && !q.source && !q.expression;
        })
      );
    }
    const q = live.params[key];
    return q?.type === 'Scalar' && !q.locked && !q.source && !q.expression;
  };
  const sameRevision = (state = envelope) =>
    !state ||
    (state.sessionId === owner.state.sessionId &&
      state.expectedRevision === owner.state.expectedRevision);
  return {
    mode: pointDelta ? 'staged' : 'live',
    valid: () =>
      sameTarget() &&
      sameRevision() &&
      (!pointDelta ||
        !ctx.pointDeltaDraft() ||
        (ctx.pointDeltaMatches(nodeId, pointIds) && sameRevision(ctx.pointDeltaDraft().envelope))),
    read() {
      originalInput = input.value;
      if (!input.value.trim() || !Number.isFinite(Number(input.value)))
        throw Error(NUMERIC_FINITE_ERROR);
      if (!pointDelta && input.value !== input.defaultValue) {
        const expected = Number(input.value);
        dispatchNumericChange(input);
        if (ctx.current().nodes.find((node) => node.id === nodeId)?.params[key].value !== expected)
          throw Error('Number change cancelled');
      }
      envelope = owner.state;
      if (pointDelta) {
        priorDraft = ctx.pointDeltaDraft() ? structuredClone(ctx.pointDeltaDraft()) : null;
        priorValues = priorDraft ? [...priorDraft.values] : ['0', '0'];
        priorValues[axis] = originalInput;
        stagedRecord = ctx.pointDeltaDraft();
        return [Number(input.value)];
      }
      return [ctx.current().nodes.find((node) => node.id === nodeId).params[key].value];
    },
    step: () => Number(input.dataset.scrubStep),
    bounds: () =>
      pointDelta
        ? [-Number.MAX_VALUE, Number.MAX_VALUE]
        : numericLimits(
            ctx.current().nodes.find((node) => node.id === nodeId),
            key,
          ),
    begin() {
      if (!pointDelta) {
        gesture = owner.dispatch({
          ...owner.state,
          type: 'begin-gesture',
          payload: { target: { kind: 'parameter', layerId, nodeId, key } },
        });
      }
    },
    preview([value]) {
      if (pointDelta) {
        input.value = String(value);
        ctx.stagePointDelta(input);
        stagedRecord = ctx.pointDeltaDraft();
      } else {
        gesture = owner.dispatch({
          ...owner.state,
          type: 'update-gesture',
          payload: { ...gesture, update: { value } },
        });
        ctx.setDragPreview(owner.previewSnapshot(gesture.gestureId).document);
        input.value = String(value);
        ctx.updateCanvas();
      }
    },
    commit() {
      if (!pointDelta) owner.dispatch({ ...owner.state, type: 'commit-gesture', payload: gesture });
    },
    cancel() {
      if (pointDelta) {
        if (ctx.pointDeltaDraft() !== stagedRecord) return;
        if (sameTarget() && sameRevision()) {
          ctx.setPointDeltaDraft(priorDraft);
          for (const peer of documentRoot(ctx).querySelectorAll('[data-point-delta-axis]'))
            if (peer.dataset.node === nodeId)
              peer.value = priorValues[Number(peer.dataset.pointDeltaAxis)];
        } else ctx.cancelPointDelta();
      } else {
        if (gesture)
          owner.dispatch({
            ...owner.state,
            type: 'cancel-gesture',
            payload: { gestureId: gesture.gestureId },
          });
        if (sameTarget() && sameRevision()) input.value = originalInput;
      }
    },
  };
}

function arrangementGapNumericBinding(ctx, input) {
  const nodeId = input.dataset.arrangementGap;
  if (!nodeId) return null;
  const originalNode = ctx.current().nodes.find((n) => n.id === nodeId);
  if (originalNode?.type !== 'Text' || !originalNode.characterArrangement) return null;
  const owner = ctx.session(),
    compositionId = owner.activeCompositionId,
    layerId = ctx.current().id,
    epoch = ctx.sourceEpoch(),
    target = { textKind: 'arrangement-gap', nodeId };
  let envelope = owner.state,
    gesture = null,
    originalInput,
    previewInput,
    sourceText,
    started = false;
  const state = () => textNumericState(ctx, { ...target, started, sourceText });
  const valid = () => {
    const n = ctx.current().nodes.find((entry) => entry.id === nodeId);
    return (
      owner === ctx.session() &&
      owner.activeCompositionId === compositionId &&
      ctx.current().id === layerId &&
      ctx.sourceEpoch() === epoch &&
      owner.state.sessionId === envelope.sessionId &&
      owner.state.expectedRevision === envelope.expectedRevision &&
      input.isConnected &&
      input.matches('input[type="number"]') &&
      input.dataset.arrangementGap === nodeId &&
      !input.disabled &&
      !input.readOnly &&
      !ctx.current().locked &&
      !ctx.inputComposing(input) &&
      !ctx.penDraft() &&
      !ctx.nameEdit() &&
      !ctx.variableAction() &&
      !owner.hasTextComposition &&
      !openDialog(ctx) &&
      (!owner.hasGesture || !!gesture) &&
      n?.type === 'Text' &&
      (!started || n.text === sourceText) &&
      !!state()
    );
  };
  const onInput = () => {
    const d = ctx.drag();
    if (d?.capture !== input || !d.behavior) return;
    const typed = input.value;
    ctx.cancelInteraction(false);
    if (input.isConnected && input.dataset.arrangementGap === nodeId) input.value = typed;
    ctx.updateCanvas(true);
  };
  return {
    mode: 'live',
    valid,
    read() {
      originalInput = input.value;
      const parsed = parseNumericText(originalInput);
      if (parsed.error) {
        restoreNumericInput(input);
        const error = Error(parsed.error);
        error.numericParseError = true;
        throw error;
      }
      if (input.value !== input.defaultValue) {
        const expected = parsed.value;
        dispatchNumericChange(input);
        const committed = state();
        if (
          !committed ||
          !committed.values.every(
            (value) => Math.abs(value - expected) <= 1e-12 * Math.max(1, Math.abs(expected)),
          )
        ) {
          const error = Error('Number change cancelled');
          error.silent = true;
          throw error;
        }
        originalInput = input.value;
      }
      envelope = owner.state;
      const baseline = state();
      if (!baseline) {
        const error = Error('Number change cancelled');
        error.silent = true;
        throw error;
      }
      sourceText = baseline.n.text;
      started = true;
      return baseline.values;
    },
    step: () => Number(input.dataset.scrubStep),
    bounds: () => [Number(input.min), Number(input.max)],
    begin() {
      gesture = owner.dispatch({
        ...owner.state,
        type: 'begin-gesture',
        payload: { target: { kind: 'text-values', layerId, nodeId, textKind: 'arrangement-gap' } },
      });
      input.addEventListener('input', onInput);
    },
    preview(values) {
      gesture = owner.dispatch({
        ...owner.state,
        type: 'update-gesture',
        payload: { ...gesture, update: { values } },
      });
      ctx.setDragPreview(owner.previewSnapshot(gesture.gestureId).document);
      input.value = mixedNumericDisplay(values);
      previewInput = input.value;
      ctx.updateCanvas();
    },
    commit() {
      input.removeEventListener('input', onInput);
      ctx.settleNumericControl(
        input,
        owner.dispatch({ ...owner.state, type: 'commit-gesture', payload: gesture }),
      );
    },
    cancel() {
      input.removeEventListener('input', onInput);
      if (gesture)
        owner.dispatch({
          ...owner.state,
          type: 'cancel-gesture',
          payload: { gestureId: gesture.gestureId },
        });
      if (
        input.isConnected &&
        input.dataset.arrangementGap === nodeId &&
        input.value === previewInput
      )
        input.value = originalInput;
    },
  };
}

function parameterFieldContext(ctx, input) {
  if (!input.matches?.('input[type="number"]')) return null;
  const field = input.closest?.('.field[data-node]');
  if (!field) return null;
  const n = ctx.current().nodes.find((node) => node.id === field.dataset.node),
    key = field.dataset.key,
    q = n && parameter(n, key);
  if (!n || !q) return null;
  const alpha = input.dataset.color === 'alpha';
  if (!['Scalar', 'Vector2'].includes(q.type) && !(alpha && q.type === 'Color')) return null;
  if (!(input.dataset.value !== undefined || input.dataset.base !== undefined || alpha))
    return null;
  const axis = Number(input.dataset.axis || 0);
  if (q.type === 'Vector2' && ![0, 1].includes(axis)) return null;
  const authoredBase = input.dataset.base !== undefined || input.dataset.colorBase !== undefined;
  return {
    field,
    n,
    key,
    q,
    alpha,
    axis,
    authoredBase,
    factor: Number(input.dataset.valueFactor || 1) || 1,
  };
}

function parameterNumericBinding(ctx, input) {
  const info = parameterFieldContext(ctx, input);
  if (!info) return null;
  if (input.disabled || input.readOnly) return null;
  if (ctx.current().locked || info.q.locked) return null;
  if (!info.authoredBase && (info.q.source || info.q.expression)) return null;
  if (info.alpha) {
    if (!info.q.value || !Number.isFinite(info.q.value.alpha)) return null;
  } else if (info.q.type === 'Vector2') {
    if (!Number.isFinite(info.q.value?.[info.axis])) return null;
  } else if (!Number.isFinite(info.q.value)) return null;
  const owner = ctx.session(),
    compositionId = owner.activeCompositionId,
    layerId = ctx.current().id,
    epoch = ctx.sourceEpoch(),
    nodeId = info.n.id,
    key = info.key,
    alpha = info.alpha,
    axis = info.axis,
    factor = info.factor,
    authoredBase = info.authoredBase;
  let envelope = owner.state,
    gesture = null,
    originalInput,
    previewInput,
    originalValue;
  const live = () => {
    const n = ctx.current().nodes.find((node) => node.id === nodeId);
    return { n, q: n && parameter(n, key) };
  };
  const modelValue = () => {
    const { n, q } = live();
    if (!n || !q) return NaN;
    if (alpha) return q.value?.alpha;
    if (q.type === 'Vector2') return q.value?.[axis];
    if (isTransform(n) && !n.params[key] && ['position', 'scaleWidth'].includes(key)) {
      const evaluated = ctx.evaluatedParameter(n.id, key);
      return q.type === 'Vector2' ? evaluated?.[axis] : evaluated;
    }
    return q.value;
  };
  const displayBounds = () => {
    if (alpha) return [0, 1];
    const { n } = live();
    if (!n) return [-Number.MAX_VALUE, Number.MAX_VALUE];
    let [min, max] = numericLimits(n, key);
    if (factor !== 1) {
      min = min <= -Number.MAX_VALUE / factor ? -Number.MAX_VALUE : min * factor;
      max = max >= Number.MAX_VALUE / factor ? Number.MAX_VALUE : max * factor;
    }
    return [min, max];
  };
  const valid = () => {
    const { n, q } = live();
    return (
      owner === ctx.session() &&
      owner.activeCompositionId === compositionId &&
      ctx.current().id === layerId &&
      ctx.sourceEpoch() === epoch &&
      owner.state.sessionId === envelope.sessionId &&
      owner.state.expectedRevision === envelope.expectedRevision &&
      input.isConnected &&
      input.matches('input[type="number"]') &&
      !input.disabled &&
      !input.readOnly &&
      !ctx.current().locked &&
      !ctx.inputComposing(input) &&
      !ctx.penDraft() &&
      !ctx.nameEdit() &&
      !ctx.variableAction() &&
      !owner.hasTextComposition &&
      !openDialog(ctx) &&
      (!owner.hasGesture || !!gesture) &&
      !!n &&
      !!q &&
      !q.locked &&
      (authoredBase || (!q.source && !q.expression)) &&
      (alpha
        ? !!q.value && Number.isFinite(q.value.alpha)
        : q.type === 'Vector2'
          ? Number.isFinite(q.value?.[axis])
          : Number.isFinite(q.value))
    );
  };
  return {
    mode: 'live',
    valid,
    // Repeater rotation preserves full authored precision instead of the kernel's
    // decimal-subtraction normalization; it still clamps to its numeric bounds.
    ...(info.n.type === 'Geometry Repeater' && key === 'rotation'
      ? {
          normalizeValues(values, { baseline: [baseline], bounds: [min, max], requestedDelta }) {
            return [Math.max(min, Math.min(max, baseline + requestedDelta))];
          },
        }
      : {}),
    read() {
      originalInput = input.value;
      const parsed = parseNumericText(originalInput);
      if (parsed.error) {
        restoreNumericInput(input);
        const error = Error(parsed.error);
        error.numericParseError = true;
        throw error;
      }
      if (input.value !== input.defaultValue) {
        const expected = parsed.value / factor;
        dispatchNumericChange(input);
        const actual = modelValue();
        if (!Number.isFinite(actual) || actual !== expected) {
          restoreNumericInput(input);
          const error = Error('Number change cancelled');
          error.silent = true;
          throw error;
        }
        originalInput = input.value;
      }
      envelope = owner.state;
      originalValue = modelValue();
      if (!Number.isFinite(originalValue)) {
        const error = Error(NUMERIC_FINITE_ERROR);
        error.numericParseError = true;
        throw error;
      }
      return [originalValue * factor];
    },
    step: () => Number(input.dataset.scrubStep),
    bounds: displayBounds,
    begin() {
      const { n, q } = live();
      gesture = owner.dispatch({
        ...owner.state,
        type: 'begin-gesture',
        payload: {
          target: {
            kind: 'parameter',
            layerId,
            nodeId,
            key,
            transformControl: isTransform(n),
            authoredBase,
            ...(q.type === 'Vector2' ? { axis } : {}),
            ...(alpha ? { alpha: true } : {}),
          },
        },
      });
      input.addEventListener('input', onInput);
    },
    preview([value]) {
      const raw = value / factor;
      gesture = owner.dispatch({
        ...owner.state,
        type: 'update-gesture',
        payload: { ...gesture, update: { value: raw } },
      });
      ctx.setDragPreview(owner.previewSnapshot(gesture.gestureId).document);
      input.value = String(value);
      previewInput = input.value;
      ctx.updateCanvas();
    },
    commit() {
      input.removeEventListener('input', onInput);
      ctx.settleNumericControl(
        input,
        owner.dispatch({ ...owner.state, type: 'commit-gesture', payload: gesture }),
      );
    },
    cancel() {
      input.removeEventListener('input', onInput);
      if (gesture)
        owner.dispatch({
          ...owner.state,
          type: 'cancel-gesture',
          payload: { gestureId: gesture.gestureId },
        });
      if (input.isConnected && input.value === previewInput) input.value = originalInput;
    },
  };
  function onInput() {
    const d = ctx.drag();
    if (d?.capture !== input || !d.behavior) return;
    const typed = input.value;
    ctx.cancelInteraction(false);
    if (input.isConnected) input.value = typed;
    ctx.updateCanvas(true);
  }
}

function commitCharacterStyle(ctx, input) {
  const data = input.dataset,
    property = data.characterStyle;
  if (!['size', 'width', 'height', 'tracking', 'baselineShift'].includes(property)) return false;
  const context = ctx.characterContext();
  if (
    !context?.typographySelected.length ||
    context.typographyReason ||
    !CHARACTER_STYLE_KEYS.includes(property)
  )
    return true;
  const raw = input.value;
  if (!raw.trim()) {
    ctx.notify('Enter a value or choose Inherit', true);
    ctx.settleNumericControl(input, null);
    ctx.scheduleRender();
    return true;
  }
  const value = Number(raw) / (['width', 'height'].includes(property) ? 100 : 1);
  if (!Number.isFinite(value)) {
    ctx.notify(NUMERIC_FINITE_ERROR, true);
    ctx.settleNumericControl(input, null);
    ctx.scheduleRender();
    return true;
  }
  const result = ctx.commandChange(
    'set-character-style',
    {
      nodeId: ctx.selectedNode().id,
      characterIds: [...ctx.characterEdit().selected],
      patch: { [property]: value },
    },
    'Selected typography updated',
    true,
  );
  ctx.settleNumericControl(input, result);
  return true;
}

function commitCharacterTransform(ctx, input) {
  const context = ctx.characterContext(),
    property = input.dataset.characterTransform,
    raw = input.value,
    value = Number(raw);
  if (
    !['rotation', 'scale'].includes(property) ||
    !raw.trim() ||
    !Number.isFinite(value) ||
    (property === 'rotation' ? Math.abs(value) > 36000 : value < 0.01 || value > 100)
  ) {
    ctx.notify('Character rotation: -36000 to 36000 degrees; uniform scale: 0.01 to 100', true);
    ctx.settleNumericControl(input, null);
    ctx.scheduleRender();
    return true;
  }
  if (context?.selected.length && !context.layout.reason)
    ctx.commandChange(
      'set-character-transforms',
      {
        nodeId: context.n.id,
        characterIds: context.selected.map((g) => g.id),
        patch: { [property]: value },
      },
      'Character shapes updated',
      true,
    );
  return true;
}

function commitCharacterAxis(ctx, input) {
  const context = ctx.characterContext(),
    raw = input.value,
    value = Number(raw),
    axis = Number(input.dataset.characterAxis);
  if (!raw.trim() || !Number.isFinite(value) || Math.abs(value) > 100000) {
    ctx.notify('Character offset must be between -100000 and 100000 px', true);
    ctx.settleNumericControl(input, null);
    ctx.scheduleRender();
    return true;
  }
  if (context?.selected.length)
    ctx.commandChange(
      'set-character-offsets',
      {
        nodeId: context.n.id,
        changes: Object.fromEntries(
          context.selected.map((g) => [g.id, g.offset.map((v, i) => (i === axis ? value : v))]),
        ),
      },
      'Character positions updated',
      true,
    );
  return true;
}

function commitCharacterKerning(ctx, input) {
  const context = ctx.characterContext(),
    pair = ctx.pairContext(context);
  if (!ctx.matchesPairInput(input, context, pair)) return true;
  const committed = ctx.selectedNode()?.characterPositions?.kerningPairs?.[pair.key];
  if (!input.value.trim()) {
    ctx.notify('Enter a value or choose Inherit pair', true);
    input.value = committed === undefined ? '' : String(committed);
    if (!input.value) ctx.settleNumericControl(input, null);
    ctx.scheduleRender();
    return true;
  }
  const value = Number(input.value);
  if (!Number.isFinite(value)) {
    ctx.notify(NUMERIC_FINITE_ERROR, true);
    input.value = committed === undefined ? '' : String(committed);
    ctx.scheduleRender();
    return true;
  }
  ctx.commandChange(
    'set-character-kerning',
    { nodeId: context.n.id, changes: { [pair.key]: value } },
    'Pair kerning updated',
    true,
  );
  // A committed or rejected edit is no longer a draft. In particular, do not
  // let focus restoration carry a rejected path-overflow value into the render.
  const live = ctx.selectedNode()?.characterPositions?.kerningPairs?.[pair.key];
  input.value = live === undefined ? '' : String(live);
  return true;
}

function commitArrangementGap(ctx, input) {
  const nodeId = input.dataset.arrangementGap,
    n = ctx.current().nodes.find((entry) => entry.id === nodeId);
  if (!n?.characterArrangement) return true;
  const raw = input.value;
  if (!raw.trim() || !Number.isFinite(Number(raw))) {
    ctx.settleNumericControl(input, null);
    input.value = String(n.characterArrangement?.gap ?? 10);
    ctx.notify(NUMERIC_FINITE_ERROR, true);
    return true;
  }
  if (!ctx.flushArrangementText(n.id, input.closest('.text-controls'))) return true;
  ctx.commandChange(
    'set-character-arrangement',
    { nodeId: n.id, gap: Number(raw), updateGap: true },
    'Maintained ink gap updated',
  );
  return true;
}

function commitBatchAxis(ctx, input) {
  const raw = input.value,
    parsed = parseNumericText(raw),
    nodeId = input.dataset.node,
    axis = Number(input.dataset.batchAxis);
  if (parsed.error) {
    ctx.notify('Expected a finite batch delta', true);
    const batch = ctx.remapBatch(nodeId);
    input.value = String(batch.delta[axis] ?? 0);
    return true;
  }
  ctx.remapBatch(nodeId).delta[axis] = parsed.value;
  return true;
}

function commitLayoutField(ctx, input) {
  const key = input.dataset.layoutField;
  if (!['columns', 'rows', 'marginX', 'marginY', 'gutterX', 'gutterY'].includes(key)) return false;
  const parsed = parseNumericText(input.value);
  if (parsed.error) {
    ctx.notify(NUMERIC_FINITE_ERROR, true);
    const config = ctx.layoutConfig();
    input.value = Number.isFinite(config[key]) ? String(config[key]) : '';
    return true;
  }
  ctx.setLayoutDraft({ ...ctx.layoutConfig(), [key]: parsed.value });
  if (ctx.pointerActive()) ctx.scheduleRender();
  else ctx.render();
  return true;
}

function commitTextPathStart(ctx, input) {
  const nodeId = input.dataset.textPathStart;
  if (!nodeId) return false;
  try {
    const n = ctx.current().nodes.find((entry) => entry.id === nodeId && entry.type === 'Text');
    if (!n) throw Error('Select a Text node');
    const attachment = n.pathAttachment ? { ...n.pathAttachment } : null;
    if (!attachment) throw Error('Select a path contour first');
    if (!input.value.trim()) throw Error('Enter a finite start anchor');
    attachment.start = Number(input.value);
    ctx.commandChange(
      'set-text-settings',
      { nodeId: n.id, settings: { pathAttachment: attachment } },
      undefined,
      true,
    );
  } catch (error) {
    ctx.notify(error.message, true);
    ctx.scheduleRender();
  }
  return true;
}

function commitTextWrapWidth(ctx, input) {
  const nodeId = input.dataset.textWrapWidth;
  if (!nodeId) return false;
  try {
    const n = ctx.current().nodes.find((entry) => entry.id === nodeId && entry.type === 'Text');
    if (!n) throw Error('Select a Text node');
    if (!input.value.trim()) throw Error('Enter a finite wrap width');
    const wrap = withWrapExtent(n.textWrap, Number(input.value));
    ctx.commandChange(
      'set-text-settings',
      { nodeId: n.id, settings: { textWrap: wrap } },
      undefined,
      true,
    );
  } catch (error) {
    ctx.notify(error.message, true);
    ctx.scheduleRender();
  }
  return true;
}

function commitTextLeadingValue(ctx, input) {
  const nodeId = input.dataset.textLeadingValue;
  if (!nodeId) return false;
  try {
    const n = ctx.current().nodes.find((entry) => entry.id === nodeId && entry.type === 'Text');
    if (!n) throw Error('Select a Text node');
    if (n.leading?.mode !== 'manual' || !input.value.trim())
      throw Error('Enter a manual leading distance');
    const leading = { mode: 'manual', value: Number(input.value) };
    ctx.commandChange(
      'set-text-settings',
      { nodeId: n.id, settings: { leading } },
      undefined,
      true,
    );
  } catch (error) {
    ctx.notify(error.message, true);
    ctx.scheduleRender();
  }
  return true;
}

function commitGuideOrDimension(ctx, input) {
  const d = input.dataset;
  if (d.dimension) {
    try {
      // An untouched formatted display is not a new canonical dimension edit.
      if (input.value === input.defaultValue) return true;
      const result = ctx.commandChange(
        'set-document-settings',
        {
          key: d.dimension,
          value: displayLengthToDocumentUnits(input.value, d.dimensionUnit || 'px'),
        },
        undefined,
        true,
      );
      ctx.settleNumericControl(input, result);
    } catch (error) {
      ctx.notify(error.message, true);
      ctx.scheduleRender();
    }
    return true;
  }
  if (d.gridOpacity !== undefined) {
    const value = input.value.trim() ? Number(input.value) / 100 : NaN;
    ctx.setGridOpacityDraft(null);
    // An unchanged percent display must not round-trip the exact saved fraction.
    if (input.value !== input.defaultValue && value !== ctx.guideSettings(ctx.doc()).gridOpacity)
      ctx.editGuides(
        'set-guide-setting',
        { key: 'gridOpacity', value },
        !!ctx.drag()?.behavior && ctx.drag().capture === input,
      );
    return true;
  }
  if (d.guideSetting && ['gridSize', 'gridAngle'].includes(d.guideSetting)) {
    const deferRender = !!ctx.drag()?.behavior && ctx.drag().capture === input;
    ctx.editGuides(
      'set-guide-setting',
      {
        key: d.guideSetting,
        value: input.value.trim() ? Number(input.value) : NaN,
      },
      deferRender,
    );
    return true;
  }
  if (d.guidePosition) {
    const deferRender = !!ctx.drag()?.behavior && ctx.drag().capture === input;
    ctx.editGuides(
      'set-guide',
      {
        guideId: d.guidePosition,
        key: 'position',
        value: input.value.trim() ? Number(input.value) : NaN,
      },
      deferRender,
    );
    return true;
  }
  return false;
}

function commitVariableAxis(ctx, input) {
  if (input.dataset.variableAxis === undefined) return false;
  const n = ctx.current().nodes.find((entry) => entry.id === input.dataset.variableNode);
  if (!n?.variation) {
    ctx.notify('Enter a finite axis value', true);
    return true;
  }
  const raw = input.value,
    parsed = parseNumericText(raw, { message: 'Enter a finite axis value' });
  if (parsed.error) {
    ctx.notify(parsed.error, true);
    ctx.settleNumericControl(input, null);
    ctx.scheduleRender();
    return true;
  }
  void ctx.preparedChange(
    'set-variable-font',
    {
      nodeId: n.id,
      fontId: n.font,
      axes: { ...n.variation.axes, [input.dataset.variableAxis]: parsed.value },
    },
    'Variable axis updated',
  );
  return true;
}

export function createNumericControlRegistry(ctx) {
  const png = pngPpiDescriptor(ctx);
  let registry;
  const descriptors = [
    {
      name: 'alignmentSpacing',
      mode: 'staged',
      match: (input) => input.dataset?.alignSpacing !== undefined,
      createBinding: (input) => alignmentSpacingBinding(ctx, input),
      commitFromInput: (input) => {
        if (input.dataset?.alignSpacing === undefined || input.type !== 'number') return false;
        ctx.editAlignmentSpacing(input, true);
        return true;
      },
    },
    {
      name: 'remapOutput',
      mode: 'live',
      match: (input) => input.dataset?.remapOutput !== undefined,
      createBinding: (input) => ctx.remapOutputBinding(input),
    },
    {
      name: 'remapIndividual',
      mode: 'live',
      match: (input) => input.dataset?.remap !== undefined,
      createBinding: (input) => ctx.remapIndividualBinding(input),
    },
    {
      name: 'remapBatch',
      mode: 'staged',
      match: (input) => input.dataset?.batchAxis !== undefined,
      createBinding: (input) => remapBatchNumericBinding(ctx, input),
      commitFromInput: (input) => {
        if (input.dataset?.batchAxis === undefined || input.type !== 'number') return false;
        return commitBatchAxis(ctx, input);
      },
    },
    {
      name: 'handlePolar',
      mode: 'live',
      match: (input) => ['angle', 'length'].includes(input.dataset?.handlePolar),
      createBinding: (input) => handlePolarNumericBinding(ctx, input),
    },
    {
      name: 'pngPpi',
      mode: 'staged',
      match: (input) => input.id === 'png-ppi',
      createBinding: (input) => png.binding(input),
      commitFromInput: (input) => {
        if (input.id !== 'png-ppi') return false;
        return png.commitFromInput(input);
      },
      inputHandler: (input) => {
        if (input.id !== 'png-ppi') return false;
        png.applyInput(input);
        return true;
      },
    },
    {
      name: 'textPathStart',
      mode: 'live',
      match: (input) => input.dataset?.textPathStart !== undefined,
      createBinding: (input) => textPathStartNumericBinding(ctx, input),
      commitFromInput: (input) => {
        if (input.dataset?.textPathStart === undefined || input.type !== 'number') return false;
        return commitTextPathStart(ctx, input);
      },
    },
    {
      name: 'manualLeading',
      mode: 'live',
      match: (input) => input.dataset?.textLeadingValue !== undefined,
      createBinding: (input) => nodeTextNumericBinding(ctx, input, 'leading'),
      commitFromInput: (input) => {
        if (input.dataset?.textLeadingValue === undefined || input.type !== 'number') return false;
        return commitTextLeadingValue(ctx, input);
      },
    },
    {
      name: 'textWrap',
      mode: 'live',
      match: (input) => input.dataset?.textWrapWidth !== undefined,
      createBinding: (input) => nodeTextNumericBinding(ctx, input, 'wrap'),
      commitFromInput: (input) => {
        if (input.dataset?.textWrapWidth === undefined || input.type !== 'number') return false;
        return commitTextWrapWidth(ctx, input);
      },
    },
    {
      name: 'pairKerning',
      mode: 'live',
      match: (input) => input.dataset?.characterKerning !== undefined,
      createBinding: (input) => pairKerningNumericBinding(ctx, input),
      commitFromInput: (input) => {
        if (input.dataset?.characterKerning === undefined || input.type !== 'number') return false;
        return commitCharacterKerning(ctx, input);
      },
    },
    {
      name: 'textSelection',
      mode: 'live',
      match: (input) => {
        const d = input.dataset || {};
        return (
          ['size', 'width', 'height', 'tracking', 'baselineShift'].includes(d.characterStyle) ||
          ['rotation', 'scale'].includes(d.characterTransform) ||
          ['0', '1'].includes(d.characterAxis)
        );
      },
      createBinding: (input) => textSelectionNumericBinding(ctx, input),
      commitFromInput: (input) => {
        if (input.type !== 'number') return false;
        const d = input.dataset || {};
        if (d.characterTransform !== undefined) return commitCharacterTransform(ctx, input);
        if (d.characterAxis !== undefined) return commitCharacterAxis(ctx, input);
        if (d.characterStyle !== undefined) return commitCharacterStyle(ctx, input);
        return false;
      },
    },
    {
      name: 'layoutGrid',
      mode: 'staged',
      match: (input) =>
        ['columns', 'rows', 'marginX', 'marginY', 'gutterX', 'gutterY'].includes(
          input.dataset?.layoutField,
        ),
      createBinding: (input) => layoutGridNumericBinding(ctx, input),
      commitFromInput: (input) => {
        if (input.dataset?.layoutField === undefined || input.type !== 'number') return false;
        return commitLayoutField(ctx, input);
      },
    },
    {
      name: 'numericCommand',
      mode: 'live',
      match: (input) =>
        !!(
          input.dataset?.dimension ||
          input.dataset?.guidePosition ||
          input.dataset?.gridOpacity !== undefined ||
          ['gridSize', 'gridAngle'].includes(input.dataset?.guideSetting)
        ),
      createBinding: (input) => numericCommandBinding(ctx, input),
      commitFromInput: (input) => {
        if (input.type !== 'number') return false;
        return commitGuideOrDimension(ctx, input);
      },
    },
    {
      name: 'pointSpacing',
      mode: 'staged',
      match: (input) => input.dataset?.pointSpacing !== undefined,
      createBinding: (input) => pointSpacingNumericBinding(ctx, input),
      commitFromInput: (input) => {
        if (input.dataset?.pointSpacing === undefined) return false;
        if (!input.dataset.pointSpacingToken) return false;
        ctx.stagePointSpacing(input);
        return true;
      },
    },
    {
      name: 'pointDelta',
      mode: 'staged',
      match: (input) => input.dataset?.pointDeltaAxis !== undefined,
      createBinding: (input) => pointOrScalarNumericBinding(ctx, input, true),
      commitFromInput: (input) => {
        if (input.dataset?.pointDeltaAxis === undefined) return false;
        ctx.stagePointDelta(input);
        return true;
      },
    },
    {
      name: 'pointOrScalar',
      mode: 'live',
      match: (input) => {
        if (!input.matches?.('[data-value]')) return false;
        const field = input.closest?.('.field[data-node]');
        return (
          field &&
          ctx.current().nodes.find((node) => node.id === field.dataset.node)?.type === 'Circle' &&
          field.dataset.key === 'radius'
        );
      },
      createBinding: (input) => pointOrScalarNumericBinding(ctx, input, false),
    },
    {
      name: 'arrangementGap',
      mode: 'live',
      match: (input) => input.dataset?.arrangementGap !== undefined,
      createBinding: (input) => arrangementGapNumericBinding(ctx, input),
      commitFromInput: (input) => {
        if (input.dataset?.arrangementGap === undefined || input.type !== 'number') return false;
        return commitArrangementGap(ctx, input);
      },
    },
    {
      name: 'parameter',
      mode: 'live',
      match: (input) => {
        const d = input.dataset || {};
        if (!(d.value !== undefined || d.base !== undefined || d.color === 'alpha')) return false;
        return !!parameterFieldContext(ctx, input);
      },
      createBinding: (input) => parameterNumericBinding(ctx, input),
    },
    {
      name: 'variableAxis',
      mode: 'live',
      match: (input) => input.dataset?.variableAxis !== undefined,
      createBinding: () => null,
      commitFromInput: (input) => {
        if (input.dataset?.variableAxis === undefined) return false;
        return commitVariableAxis(ctx, input);
      },
      parse: (input) => parseNumericText(input.value, { message: 'Enter a finite axis value' }),
    },
  ];
  const byName = new Map(descriptors.map((descriptor) => [descriptor.name, descriptor]));
  const parse = (input, options) => parseNumericText(input?.value, options);
  const format = (value, input = null) => formatNumericValue(value, input);
  for (const descriptor of descriptors) {
    descriptor.parse ||= (input, options) => parseNumericText(input?.value, options);
    descriptor.format ||= (value, input = null) => formatNumericValue(value, input);
    descriptor.enterCommit ||= (input) => {
      dispatchNumericChange(input);
      return true;
    };
    descriptor.escapeRestore ||= (input) => {
      restoreNumericInput(input);
      ctx.onNumericEscape?.(input);
      return true;
    };
    descriptor.binding = (input) => descriptor.createBinding?.(input) ?? null;
    for (const method of ['valid', 'read', 'begin', 'preview', 'commit', 'cancel']) {
      descriptor[method] = (input, ...args) => {
        const binding = descriptor.binding(input);
        if (!binding || typeof binding[method] !== 'function') return undefined;
        return binding[method](...args);
      };
    }
  }
  const enterCommit = (input) => {
    const descriptor = registry.resolve(input);
    if (descriptor?.enterCommit) return descriptor.enterCommit(input);
    dispatchNumericChange(input);
    return true;
  };
  const escapeRestore = (input) => {
    const descriptor = registry.resolve(input);
    if (descriptor?.escapeRestore) return descriptor.escapeRestore(input);
    restoreNumericInput(input);
    ctx.onNumericEscape?.(input);
    return true;
  };
  registry = {
    descriptors,
    resolve(input) {
      if (!input?.dataset) return null;
      for (const descriptor of descriptors) {
        if (descriptor.match?.(input)) return descriptor;
      }
      return null;
    },
    resolveForCommit(input) {
      if (!input?.dataset) return null;
      for (const descriptor of descriptors) {
        if (!descriptor.commitFromInput) continue;
        if (!descriptor.match?.(input)) continue;
        return descriptor;
      }
      return null;
    },
    binding(input) {
      if (!input?.dataset) return null;
      for (const descriptor of descriptors) {
        if (!descriptor.match?.(input)) continue;
        const binding = descriptor.createBinding?.(input);
        if (binding) {
          binding.mode ||= descriptor.mode;
          return binding;
        }
      }
      return null;
    },
    bindingNamed(name, input) {
      const descriptor = byName.get(name);
      if (!descriptor || !input || !descriptor.match?.(input)) return null;
      const binding = descriptor.createBinding?.(input);
      if (binding) binding.mode ||= descriptor.mode;
      return binding;
    },
    resolveNamed(name, input) {
      const descriptor = byName.get(name);
      if (!descriptor || !input) return null;
      return descriptor.match?.(input) ? descriptor : null;
    },
    parse,
    format,
    enterCommit,
    escapeRestore,
    inputHandler(input) {
      if (!input) return false;
      for (const descriptor of descriptors) {
        if (descriptor.inputHandler?.(input)) return true;
      }
      return false;
    },
    commitFromInput(input, event) {
      const descriptor = registry.resolveForCommit(input);
      if (!descriptor) return false;
      return descriptor.commitFromInput(input, event);
    },
    settle: (input, result, modelReader) => settleNumericControlDisplay(input, result, modelReader),
    canonicalNumericDisplay,
  };
  return registry;
}
