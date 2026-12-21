// Read-only inspector field markup: primitive/boolean fields, point panels, remap and arrangement fields.
// numeric schema helpers are imported directly; app state is injected through ctx and main.js is never imported.
import {
  numericLimits,
  numericAttributes,
  canonicalNumericDisplay,
} from './numeric-control-registry.js';
import { resolveFonts } from './fonts.js';
import {
  parameter,
  activeParameters,
  isTransform,
  booleanPendingInputKey,
  remapFingerprintMatches,
  outputPorts,
  outputType,
  socketCompatibleFor,
  booleanInputKeys,
} from './core.js';
import { anchorDistributions } from './point-distribution.js';
import { anchorAlignments, pointAlignmentContext } from './point-alignment.js';
import { handlePolar } from './handle-polar.js';
import { selectedPointBounds, selectedPointArtboardBounds } from './selected-point-bounds.js';
import { remapOutputValue, inspectRemapOutput } from './remap-point-output.js';
import { formatParameterResult } from './parameter-result-format.js';
import { workspaceIcon } from './ui-icons.js';
import { starParameterLabel } from './parameter-display-label.js';
import { hasDotControls } from './dither-controls.js';
import { tangentParameterLabel } from './tangent-path-ui.js';
import {
  projectParameterPresentation,
  GEOMETRY_REPEATER_ROTATION_SURFACE,
} from './parameter-surface.js';
export function createInspectorFields(ctx) {
  const {
    esc,
    current,
    selectedPointIds,
    POINT_PANEL_PAGE_SIZE,
    activeFonts,
    evaluate,
    displayLayer,
    displayDocument,
    sharedColors,
    pointPanelSource,
    scopedPointPanel,
    pointScopeIdentity,
    samePointScope,
  } = ctx;

  function booleanInputNote(n) {
    return n.type === 'Boolean'
      ? '<p class="font-note"><span aria-hidden="true">\u2139</span> Closed paths only. Subtract removes inputs after A from A; Difference is symmetric difference.</p>'
      : '';
  }
  function editorParameters(n) {
    if (n.type === 'Tangent Path') return [];
    if (!isTransform(n)) {
      const entries = activeParameters(n);
      if (n.type === 'Rectangle' && !Object.hasOwn(n.params, 'cornerRadius'))
        entries.push(['cornerRadius', parameter(n, 'cornerRadius')]);
      if (n.type === 'Boolean' && !n.booleanInputOrder && (n.params.b.source || n.params.b.locked))
        entries.push([booleanPendingInputKey, { type: 'Path', value: null, locked: false }]);
      if (n.type === 'Star') {
        const priority = ['points', 'outerRadius', 'innerRadius', 'center', 'rotation'];
        entries.sort(
          (a, b) =>
            (priority.indexOf(a[0]) < 0 ? 99 : priority.indexOf(a[0])) -
            (priority.indexOf(b[0]) < 0 ? 99 : priority.indexOf(b[0])),
        );
      }
      return entries;
    }
    const keys = [
      n.type === 'Transform' ? 'path' : 'vector',
      'anchor',
      'position',
      'uniformScale',
      'scale',
      'scaleWidth',
      'skew',
      'skewAxis',
      'rotation',
      'offset',
    ];
    return keys.map((key) => [key, parameter(n, key)]);
  }
  function transformUniformScale(n) {
    try {
      return ctx.renderEvaluation?.parameterValue(n.id, 'uniformScale') ?? true;
    } catch {
      return true;
    }
  }
  function booleanField(n, key, q, name, locked) {
    const driven = !!(q.expression || q.source),
      input = driven ? 'data-base' : 'data-value',
      caption = esc(driven ? `${n.name} ${name} base` : name),
      disabled = locked ? 'disabled' : '';
    const control =
      n.type === 'Tangent Path'
        ? `<select ${input} data-tangent-wrap aria-label="${caption}" ${disabled}><option value="cw" ${q.value ? 'selected' : ''}>CW ↻</option><option value="ccw" ${q.value ? '' : 'selected'}>CCW ↺</option></select>`
        : n.type === 'Mask' && key === 'luminance'
          ? `<select ${input} data-mask-luminance aria-label="${driven ? 'Image mask mode base' : 'Image mask mode'}" ${disabled}><option value="alpha" ${q.value ? '' : 'selected'}>Alpha</option><option value="luminance" ${q.value ? 'selected' : ''}>Luminance (sRGB)</option></select>`
          : `<input aria-label="${caption}" ${input} type="checkbox" ${q.value ? 'checked' : ''} ${disabled}>`;
    if (!driven) return control;
    let result,
      issue = '';
    try {
      result = ctx.renderEvaluation.parameterValue(n.id, key);
    } catch (error) {
      result = 'Cannot evaluate';
      issue = ` title="${esc(error.message)}" aria-description="${esc(error.message)}"`;
    }
    return `<div class="authored-control"><div class="base-inputs"><label class="base-component">Base${control}</label></div><output class="parameter-result" aria-label="${esc(name)} result"${issue}>${q.source ? 'Connected result' : 'Result'} · ${esc(String(result))}</output>${q.expression ? `<details class="parameter-expression"><summary>${q.source ? 'Expression paused by connection' : 'Expression'}</summary><input class="expression" aria-label="${esc(name)} expression" data-expression value="${esc(q.expression)}" ${disabled}></details>` : ''}</div>`;
  }
  function field(n, key, q, inspector = false, overrides = {}) {
    let source = current().nodes.find((x) => x.id === q.source),
      locked =
        q.locked ||
        (n.type === 'Geometry Repeater' && key === 'rotation' && current().locked) ||
        (n.type === 'Text' && key === 'letterSpacing' && maintainedAxis(n) !== null) ||
        !!q.source ||
        (isTransform(n) && key === 'scaleWidth' && transformUniformScale(n));
    const factor = isTransform(n) && ['scale', 'scaleWidth'].includes(key) ? 100 : 1;
    let name =
      n.type === 'Tangent Path'
        ? (tangentParameterLabel(key) ?? key)
        : n.type === 'Join Geometry'
          ? !q.source && !q.locked && key === n.joinInputOrder.at(-1)
            ? 'Add path'
            : `Path ${n.joinInputOrder.indexOf(key) + 1}`
          : [
                'Halftone',
                'Ordered Dither',
                'Line Screen',
                'Error Diffusion Dither',
                'Ordered Dither Image',
                'Error Diffusion Dither Image',
                'Luminance Instances',
                'Luminance to Points',
              ].includes(n.type)
            ? {
                path: n.params.path.type === 'Image' ? 'Image' : 'Source fill',
                motif: 'Motif',
                minScale: 'Scale at white',
                maxScale: 'Scale at black',
                minRotation: 'Angle at white (°)',
                maxRotation: 'Angle at black (°)',
                pitch:
                  n.type === 'Luminance to Points'
                    ? 'Point spacing (px; smaller = denser)'
                    : hasDotControls(n.type)
                      ? 'Dot spacing (px; smaller = denser)'
                      : 'Cell pitch (px)',
                dotSize: n.type === 'Halftone' ? 'Maximum dot size (px)' : 'Dot size (px)',
                dotSides: 'Polygon sides / star points',
                dotRotation: 'Dot rotation (degrees)',
                starInnerRatio: 'Star inner radius ratio',
                invert: 'Invert luminance',
                tonePower: 'Tone power · darkness response',
                gridOrigin: 'Grid origin · cell (0, 0) top-left',
              }[key] || key
            : n.type === 'Instance on Points'
              ? { path: 'Source', points: 'Points', alignTangent: 'Align Tangent' }[key] || key
              : isTransform(n)
                ? {
                    anchor: 'Anchor Point',
                    position: 'Position',
                    uniformScale: 'Uniform Scale',
                    scale: 'Scale Height (%)',
                    scaleWidth: 'Scale Width (%)',
                    skew: 'Skew',
                    skewAxis: 'Skew Axis',
                    rotation: 'Rotation',
                    offset: 'Legacy Offset',
                  }[key] || key
                : n.type === 'Expand Stroke'
                  ? {
                      startWidthMultiplier: 'Start width multiplier',
                      endWidthMultiplier: 'End width multiplier',
                    }[key] || key
                  : n.type === 'Dash Path'
                    ? {
                        dashLength: 'Dash Length (px)',
                        gapLength: 'Gap Length (px)',
                        offset: 'Pattern Offset (px)',
                      }[key] || key
                    : n.type === 'Simplify Path' && key === 'tolerance'
                      ? 'Tolerance (px)'
                      : n.type === 'Smooth Path'
                        ? {
                            factor: 'Factor',
                            iterations: 'Iterations',
                            keepEndpoints: 'Keep Endpoints',
                          }[key] || key
                        : n.type === 'Trim Path'
                          ? { start: 'Start (0–1)', end: 'End (0–1)' }[key] || key
                          : n.type === 'Set Path Start' && key === 'start'
                            ? 'Start (0–1)'
                            : n.type === 'Set Closure' && key === 'closed'
                              ? 'Closed'
                              : n.type === 'Roughen'
                                ? {
                                    amount: 'Amount (px per axis)',
                                    seed: 'Seed',
                                    keepEndpoints: 'Keep Endpoints',
                                  }[key] || key
                                : n.type === 'Resample Path' && key === 'count'
                                  ? 'Points per Contour'
                                  : n.type === 'Resample Path' && key === 'spacing'
                                    ? 'Maximum spacing (px)'
                                    : n.type === 'Wave Points'
                                      ? {
                                          amplitude: 'Amplitude (px)',
                                          wavelength: 'Wavelength (px)',
                                          phase: 'Phase (°)',
                                          keepEndpoints: 'Keep Endpoints',
                                        }[key] || key
                                      : n.type === 'Taper' && key === 'amount'
                                        ? 'Amount (%)'
                                        : n.type === 'Bend Points' && key === 'angle'
                                          ? 'Angle (°)'
                                          : n.type === 'Twist Points' && key === 'angle'
                                            ? 'Angle (°)'
                                            : n.type === 'Pucker & Bloat'
                                              ? {
                                                  amount: 'Amount (%)',
                                                  autoCenter: 'Automatic Center',
                                                  center: 'Center',
                                                }[key] || key
                                              : n.type === 'Subdivide Path' && key === 'segments'
                                                ? 'Segments per Edge'
                                                : n.type === 'Mirror'
                                                  ? {
                                                      center: 'Axis Center',
                                                      angle: 'Axis Angle (°)',
                                                      keepOriginal: 'Keep Original',
                                                    }[key] || key
                                                  : key === 'center' &&
                                                      [
                                                        'Circle',
                                                        'Ellipse',
                                                        'Rectangle',
                                                        'Polygon',
                                                        'Star',
                                                      ].includes(n.type)
                                                    ? 'Position'
                                                    : n.type === 'Rectangle' &&
                                                        key === 'cornerRadius'
                                                      ? 'Corner radius'
                                                      : key.includes('.')
                                                        ? key.split('.').at(-1)
                                                        : key;
    if (n.type === 'Star') name = starParameterLabel(n.type, key);
    if (n.type === 'Keyer')
      name =
        { path: 'Image', keyColor: 'Key color', tolerance: 'Range', softness: 'Softness' }[key] ||
        key;
    if (n.type === 'Mask')
      name =
        {
          path: 'Appearance',
          mask: 'Shape / image',
          luminance: 'Image mode',
          invert: 'Invert',
          feather: 'Feather σ (document units)',
        }[key] || key;
    if (n.type === 'Geometry Repeater' && n.operation === 'ae-2d')
      name =
        {
          count: 'Copies',
          offset: 'Offset',
          anchor: 'Anchor',
          position: 'Position',
          scale: 'Scale (%)',
          alternateScale: 'Alternate Scale (%)',
          alternateFill: 'Alternate Fill',
          alternateColor: 'Alternate Color',
          alternateStroke: 'Alternate Stroke',
          alternateStrokeColor: 'Alternate Stroke Color',
          rotation: 'Rotation (degrees)',
          startOpacity: 'Start Opacity (%)',
          endOpacity: 'End Opacity (%)',
          copiesAbove: 'Copies Above',
        }[key] || key;
    if (n.type === 'Boolean') {
      const index = booleanInputKeys(n).indexOf(key);
      name =
        key === booleanPendingInputKey ||
        (!q.source && !q.locked && key !== 'b' && key === booleanInputKeys(n).at(-1))
          ? 'Add input'
          : index >= 0 && index < 26
            ? String.fromCharCode(65 + index)
            : `Input ${index + 1}`;
    }
    if (overrides.name) name = overrides.name;
    const axisName = (i) =>
      q.type === 'Vector2' ? ` ${overrides.axisLabels?.[i] ?? (i ? 'Y' : 'X')}` : '';
    const angleDial = inspector && n.type === 'Geometry Repeater' && key === 'rotation';
    let control;
    const connectLabel =
      n.type === 'Mask' && key === 'mask'
        ? 'Connect shape or image…'
        : n.type === 'Convert to Path' && key === 'path'
          ? 'Connect Path or PaintedPath…'
          : `Connect ${q.type}…`;
    let displayed = q.value;
    if (q.colorSlotId !== undefined) {
      try {
        displayed = ctx.renderEvaluation.parameterValue(n.id, key);
      } catch {}
    }
    if (
      isTransform(n) &&
      !n.params[key] &&
      ['position', 'scaleWidth'].includes(key) &&
      ctx.renderEvaluation
    ) {
      try {
        displayed = ctx.renderEvaluation.parameterValue(n.id, key);
      } catch {
        // An inherited virtual value is unavailable until its own driver resolves.
        // Do not show its authored fallback as though it were evaluated.
        displayed = q.type === 'Vector2' ? [null, null] : null;
        locked = true;
      }
    }
    if (source && ctx.renderEvaluation) {
      try {
        displayed = ctx.renderEvaluation.run(source.id, q.sourcePort);
      } catch {}
    }
    if (['Path', 'PaintedPath', 'Image'].includes(q.type))
      control = `${inspector ? '' : `<details class="field-source-picker"><summary>${source ? esc(source.name) : 'Choose source'}</summary>`}<button class="mini" data-search-source aria-label="Search ${esc(n.name + ' ' + name)} sources" ${q.locked || current().locked ? 'disabled' : ''}>Search…</button><select data-path-source aria-label="${esc(n.name + ' ' + name)}"><option value="">${connectLabel}</option>${current()
        .nodes.filter((x) => socketCompatibleFor(x, n, key) && x.id !== n.id)
        .map(
          (x) =>
            `<option value="${x.id}" ${q.source === x.id ? 'selected' : ''}>${esc(x.name)} · ${x.id.slice(-4)}</option>`,
        )
        .join('')}</select>${inspector ? '' : '</details>'}`;
    else if (q.type === 'Color') {
      const driven = !!(q.expression || q.source),
        color = (driven ? q.value : displayed) || { hex: current().fill, alpha: 1 },
        disabled = current().locked || q.locked || q.colorSlotId !== undefined,
        base = driven ? ' data-color-base' : '';
      const inputs = `<button type="button" class="node-color-swatch" data-hsl-picker-open${base} aria-haspopup="dialog" aria-label="Edit ${esc(n.name + ' ' + name + (driven ? ' base' : ''))} color (HSL)" style="background:${esc(color.hex)}" ${disabled ? 'disabled' : ''}></button>${n.type === 'Keyer' && key === 'keyColor' ? '' : `<input type="number" ${driven ? '' : 'data-scrub-step="0.01"'} data-color="alpha"${base} aria-label="${esc(n.name + ' ' + name + (driven ? ' base' : ''))} alpha" title="Alpha" min="0" max="1" step="0.01" value="${color.alpha}" ${disabled ? 'disabled' : ''}>`}`;
      if (driven) {
        let result,
          resultError = '';
        try {
          const effective = ctx.renderEvaluation.parameterValue(n.id, key);
          result = `${effective.hex}  alpha ${effective.alpha}`;
        } catch (error) {
          result = 'Cannot evaluate';
          resultError = error?.message || '';
        }
        const diagnostic = resultError
          ? ` title="${esc(resultError)}" aria-description="${esc(resultError)}"`
          : '';
        control = `<div class="authored-control"><div class="base-inputs"><div class="base-component" role="group" aria-label="${esc(n.name + ' ' + name)} base"><span>Base</span>${inputs}</div></div><output class="parameter-result" aria-label="${esc(name)} result"${diagnostic}>${q.source ? 'Connected result' : 'Result'} ${esc(result)}</output>${q.expression ? `<details class="parameter-expression"><summary>${q.source ? 'Expression paused by connection' : 'Expression'}</summary><input class="expression" aria-label="${esc(name)} expression" data-expression value="${esc(q.expression)}" ${disabled ? 'disabled' : ''}></details>` : ''}</div>`;
      } else control = inputs;
      control += sharedColors.bindingControl(n, key, q, current().id);
      if (n.type === 'Keyer' && key === 'keyColor')
        control += `<button class="mini" data-keyer-pick="${n.id}" ${disabled ? 'disabled' : ''}>${driven ? 'Pick base from input' : 'Pick from input'}</button>`;
    } else if (q.type === 'Boolean') {
      const maskModeUnavailable =
        n.type === 'Mask' &&
        key === 'luminance' &&
        !current().nodes.some((x) => x.id === n.params.mask.source && outputType(x) === 'Image');
      control = booleanField(n, key, q, name, q.locked || current().locked || maskModeUnavailable);
    } else if (['Scalar', 'Vector2'].includes(q.type) && (q.expression || q.source)) {
      const baseLocked =
        current().locked ||
        q.locked ||
        (n.type === 'Text' && key === 'letterSpacing' && maintainedAxis(n) !== null) ||
        (isTransform(n) && key === 'scaleWidth' && transformUniformScale(n));
      const baseInputs = (q.type === 'Vector2' ? q.value : [q.value])
        .map(
          (v, i) =>
            `<label class="base-component">${q.type === 'Vector2' ? (i ? 'Base Y' : 'Base X') : 'Base'}<input type="number" step="any" ${numericAttributes(n, key)} data-value-factor="${factor}" aria-label="${esc(n.name + ' ' + name + ' base' + axisName(i))}" data-base data-axis="${i}" value="${v * factor}" ${baseLocked ? 'disabled' : ''}></label>`,
        )
        .join('');
      let result,
        resultError = '';
      try {
        const effective = ctx.renderEvaluation.parameterValue(n.id, key);
        result = (q.type === 'Vector2' ? effective : [effective])
          .map((v) => formatParameterResult(v * factor))
          .join(', ');
      } catch (error) {
        result = '— Cannot evaluate';
        resultError = error?.message || '';
      }
      const diagnostic = resultError
        ? ` title="${esc(resultError)}" aria-description="${esc(resultError)}"`
        : '';
      control = `<div class="authored-control"><div class="base-inputs">${baseInputs}${angleDial ? repeaterAngleControl(n, q) : ''}</div><output class="parameter-result" aria-label="${esc(name)} result"${diagnostic}>${q.source ? 'Connected result' : 'Result'} · ${esc(result)}</output>${q.source ? '<small class="base-hint">Base saved · connection takes priority.</small>' : ''}${q.expression ? `<details class="parameter-expression"><summary>${q.source ? 'Expression paused by connection' : 'Expression'}</summary><input class="expression" aria-label="${esc(name)} expression" data-expression value="${esc(q.expression)}" ${baseLocked ? 'disabled' : ''}><small class="base-hint">${q.type === 'Vector2' ? 'X; Y · value = each component’s base' : 'value = base'}${factor !== 1 ? ' · expression units: ×, display: %' : ''}</small></details>` : ''}</div>`;
    } else
      control = (q.type === 'Vector2' ? displayed : [displayed])
        .map(
          (v, i) =>
            `<input type="number" step="${n.type === 'Subdivide Path' && key === 'segments' ? '1' : 'any'}" ${numericAttributes(n, key)} data-value-factor="${factor}" aria-label="${esc(n.name + ' ' + name + axisName(i))}" data-value data-axis="${i}" value="${v === null ? '' : canonicalNumericDisplay(n, key, v, factor)}" ${locked ? 'disabled' : ''}>`,
        )
        .join('');
    if (angleDial && !q.source && !q.expression) control += repeaterAngleControl(n, q);
    return `<div class="field ${q.source ? 'connected' : ''}" data-node="${n.id}" data-key="${esc(key)}" data-type="${q.type}"><label>${esc(name)}${n.type === 'Stroke' && key === 'width' ? ' (px)' : ''}</label><div class="field-tools">${!['Path', 'PaintedPath', 'Image'].includes(q.type) ? `<button class="mini" data-connect-menu title="Connect ${esc(name)} input" aria-label="Connect ${esc(n.name + ' ' + name)} input">↗</button>` : ''}<button class="lock" data-lock title="${q.locked ? 'Unlock' : 'Lock'} ${esc(name)}">${q.locked ? '🔒' : '○'}</button>${['Scalar', 'Vector2', 'Color', 'Boolean'].includes(q.type) ? `<button class="mini" data-fx aria-label="Expression and parameter references: ${esc(n.name + ' ' + name)}" title="Expression and parameter references: Vector2 uses X; Y">${workspaceIcon('expression')}</button>` : ''}</div><div class="field-controls" title="${q.source ? esc('Saved fallback: ' + JSON.stringify(q.value)) : ''}">${q.source ? `<button class="socket input" title="Drag to empty space to disconnect; right-click to disconnect" aria-label="Disconnect ${esc(name)}"></button>` : !inspector ? `<button class="socket available-input" data-connect-menu aria-label="${esc(n.name + ' ' + name)} input" title="Connect ${esc(name)} input"></button>` : ''}${control}</div>${source && !['Path', 'PaintedPath', 'Image'].includes(q.type) ? `<span class="source-name">← ${esc(source.name + (q.sourcePort ? ' ' + (outputPorts(source).find((p) => p.id === q.sourcePort)?.label || q.sourcePort) : ''))} · connected value</span>` : ''}</div>`;
  }
  function pointBoundsSummary(n) {
    const ids = selectedPointIds(n),
      local = selectedPointBounds(n, ids, current().locked),
      artboard = selectedPointArtboardBounds(ctx.history.doc, current().id, n.id, ids, {
        fonts: resolveFonts(ctx.history.doc, activeFonts()),
      });
    return `<div data-point-bounds-summary="${n.id}">${pointBoundsRow(n, local)}${pointBoundsRow(n, artboard, true)}</div>`;
  }
  function pointBoundsRow(n, bounds, artboard = false) {
    const attribute = artboard ? 'point-artboard-bound' : 'point-bound',
      label = artboard ? 'Selected Artboard anchor' : 'Selected anchor';
    return `<section class="point-bounds" data-${artboard ? 'point-artboard-bounds' : 'point-bounds'}="${n.id}" data-state="${bounds.state}" aria-label="Selected point ${artboard ? 'Artboard ' : ''}bounds"><p class="point-panel-summary">${artboard ? 'Artboard · document units (px)' : `${bounds.count} ${bounds.count === 1 ? 'anchor' : 'anchors'} · Node-local · document units`}</p>${
      bounds.state === 'ready'
        ? `<dl>${[
            ['minX', 'Min X'],
            ['maxX', 'Max X'],
            ['width', 'Width'],
            ['minY', 'Min Y'],
            ['maxY', 'Max Y'],
            ['height', 'Height'],
          ]
            .map(
              ([key, name]) =>
                `<div><dt>${name}</dt><dd><output data-${attribute}="${key}" title="${bounds.values[key]}" aria-label="${label} ${name}">${Number(bounds.values[key].toPrecision(6))}</output></dd></div>`,
            )
            .join('')}</dl>`
        : `<p class="point-panel-summary" data-${artboard ? 'point-artboard-bounds-status' : 'point-bounds-status'}>${esc(bounds.reason)}</p>`
    }</section>`;
  }
  function pointDeltaMatches(nodeId, ids) {
    if (
      !ctx.pointDeltaDraft ||
      ctx.pointDeltaDraft.nodeId !== nodeId ||
      ctx.pointDeltaDraft.layerId !== current().id ||
      ctx.pointDeltaDraft.pointIds.length !== ids.length
    )
      return false;
    const captured = new Set(ctx.pointDeltaDraft.pointIds);
    return ids.every((id) => captured.has(id));
  }
  function pointAlignmentFields(n) {
    const ids = selectedPointIds(n);
    if (!ids.length) return '';
    let context,
      scope,
      reason = '';
    try {
      if (
        ctx.selected !== n.id ||
        ctx.selection.size !== 1 ||
        !ctx.selection.has(n.id) ||
        ctx.artworkTarget
      )
        throw Error('Select one source path');
      scope = pointScopeIdentity(pointPanelSource(n), {});
      context = pointAlignmentContext(ctx.history.doc, current().id, n.id, ids, {
        fonts: resolveFonts(ctx.history.doc, activeFonts()),
      });
    } catch (error) {
      reason = error.message;
    }
    let record = ctx.pointAlignmentActions.get(n.id);
    const envelope = ctx.session.state;
    if (reason) ctx.pointAlignmentActions.delete(n.id);
    else if (
      !record ||
      record.envelope.sessionId !== envelope.sessionId ||
      record.envelope.expectedRevision !== envelope.expectedRevision ||
      record.layerId !== current().id ||
      record.compositionId !== ctx.session.activeCompositionId ||
      record.epoch !== ctx.sourceEpoch ||
      record.sourceKey !== context.sourceKey ||
      !samePointScope(record.scope, scope) ||
      JSON.stringify(record.pointIds) !== JSON.stringify(ids)
    ) {
      record = {
        envelope,
        layerId: current().id,
        nodeId: n.id,
        compositionId: ctx.session.activeCompositionId,
        epoch: ctx.sourceEpoch,
        scope,
        sourceKey: context.sourceKey,
        pointIds: ids,
        token: String(++ctx.pointScopeSerial),
      };
      ctx.pointAlignmentActions.set(n.id, record);
    }
    return `<div class="batch-edit" data-point-align-panel="${n.id}" role="group" aria-label="Align anchors in artboard coordinates"><p>Align anchors · Artboard</p><div class="point-panel-pages">${anchorAlignments.map(([action, label]) => `<button class="mini" data-point-align="${action}" data-point-align-node="${n.id}" data-point-align-token="${record?.token || ''}" ${reason ? 'disabled' : ''} title="${esc(reason || label + ' · Artboard coordinates')}" aria-label="Align anchors ${label}">${label}</button>`).join('')}</div>${reason ? `<output data-point-align-status>${esc(reason)}</output>` : ''}</div>`;
  }
  function pointSpacingFields(n) {
    const ids = selectedPointIds(n);
    if (!ids.length) return '';
    const record = ctx.pointAlignmentActions.get(n.id),
      reason =
        ids.length < 3
          ? 'Select at least 3 anchors'
          : record
            ? ''
            : 'Select editable, unlocked anchors';
    return `<div class="batch-edit" data-point-distribute-panel="${n.id}" role="group" aria-label="Evenly space anchors in artboard coordinates"><p>Even spacing · Artboard</p><div class="point-panel-pages">${anchorDistributions.map(([action, label]) => `<button class="mini" data-point-distribute="${action}" data-point-align-node="${n.id}" data-point-align-token="${record?.token || ''}" ${reason ? 'disabled' : ''} title="${esc(reason || label + ' · Fixed endpoints')}" aria-label="Evenly space anchors ${label.toLowerCase()}">${label}</button>`).join('')}</div></div>`;
  }
  function pointIntervalFields(n) {
    const ids = selectedPointIds(n);
    if (!ids.length) return '';
    const record = ctx.pointAlignmentActions.get(n.id),
      value =
        ctx.pointSpacingDraft?.token === record?.token && ctx.pointSpacingDraft?.nodeId === n.id
          ? ctx.pointSpacingDraft.value
          : '10';
    return `<div class="batch-edit" data-point-spacing-panel="${n.id}" role="group" aria-label="Set anchor spacing in artboard coordinates"><p>Set spacing · Artboard</p><label>Interval · document units<input type="number" min="0" step="any" data-point-spacing="${n.id}" data-point-spacing-token="${record?.token || ''}" value="${esc(value)}" ${record ? '' : 'disabled'} aria-label="Anchor spacing in document units"></label><p class="point-panel-summary">Min fixed · max moves</p><div class="point-panel-pages">${anchorDistributions.map(([axis, label]) => `<button class="mini" data-point-set-spacing="${axis}" data-point-align-node="${n.id}" data-point-align-token="${record?.token || ''}" ${record ? '' : 'disabled'} title="${label} spacing in artboard document units; minimum fixed, maximum moves">Set ${axis.toUpperCase()} spacing</button>`).join('')}</div></div>`;
  }
  function ownedPointDeltaFields(n) {
    const ids = selectedPointIds(n);
    if (!['Curve', 'Multi Path'].includes(n.type) || !ids.length) return '';
    if (ctx.pointDeltaDraft && !pointDeltaMatches(n.id, ids)) ctx.pointDeltaDraft = null;
    const points = new Map(n.points.map((p) => [p.id, p]));
    const disabled =
      current().locked ||
      n.locked ||
      n.bypassed ||
      ids.some((id) => {
        const q = points.get(id)?.position;
        return !q || q.locked || q.source || q.expression;
      });
    const values = ctx.pointDeltaDraft?.nodeId === n.id ? ctx.pointDeltaDraft.values : ['0', '0'];
    return `<div class="batch-edit" data-point-delta-panel="${n.id}" role="group" aria-label="Move selected points"><p>${ids.length} selected points · Node-local · document units</p><div class="field-controls">${values.map((value, axis) => `<label>Δ${axis ? 'Y' : 'X'}<input type="number" step="any" data-point-delta-axis="${axis}" data-node="${n.id}" aria-label="Selected points delta ${axis ? 'Y' : 'X'}" title="Node-local document units; Enter to apply both axes; Escape to cancel" value="${esc(value)}" ${disabled ? 'disabled' : ''}></label>`).join('')}</div><button class="mini" data-apply-point-delta="${n.id}" ${disabled ? 'disabled' : ''}>Move points</button><button class="mini" data-cancel-point-delta="${n.id}">Cancel</button></div>`;
  }
  function remapBatch(id) {
    if (!ctx.remapBatches.has(id)) ctx.remapBatches.set(id, { selected: new Set(), delta: [0, 0] });
    return ctx.remapBatches.get(id);
  }
  function pointScopeControls(n, source, view) {
    let scope;
    try {
      scope = pointScopeIdentity(source, view);
    } catch {
      ctx.pointScopeActions.delete(n.id);
      return '<p class="point-panel-summary">Point selection unavailable</p>';
    }
    const envelope = ctx.session.state;
    let record = ctx.pointScopeActions.get(n.id);
    if (
      !record ||
      record.layerId !== current().id ||
      record.envelope.sessionId !== envelope.sessionId ||
      record.envelope.expectedRevision !== envelope.expectedRevision ||
      !samePointScope(record, scope)
    ) {
      record = { ...scope, layerId: current().id, envelope, token: String(++ctx.pointScopeSerial) };
      ctx.pointScopeActions.set(n.id, record);
    }
    return `<div role="group" aria-label="Point selection in ${scope.name}"><p class="point-panel-summary">${scope.name} · ${scope.ids.length} anchors</p><div class="point-panel-pages">${[
      ['all', 'Select all'],
      ['invert', 'Invert'],
    ]
      .map(
        ([action, label]) =>
          `<button class="mini" data-point-scope-action="${action}" data-point-scope-node="${n.id}" data-point-scope-token="${record.token}" aria-label="${label} in ${scope.name}: ${scope.ids.length} anchors" ${scope.ids.length ? '' : 'disabled'}>${label} (${scope.ids.length})</button>`,
      )
      .join('')}</div></div>`;
  }
  function pointRowClass(n, id) {
    return `${selectedPointIds(n).includes(id) ? 'point-selected' : ''} ${ctx.pointFocus?.nodeId === n.id && ctx.pointFocus.pointId === id ? 'point-active' : ''}`;
  }
  function pointPanel(n, entries, renderRows, source = pointPanelSource(n)) {
    const selectedIds = new Set(selectedPointIds(n));
    const scoped = scopedPointPanel(
      entries,
      source,
      ctx.pointPanelViews.get(n.id) || { all: false, page: 0 },
    );
    const view = scoped.view,
      chosen = scoped.entries.filter(({ pt }) => selectedIds.has(pt.id));
    const chosenTotal = entries.filter(({ pt }) => selectedIds.has(pt.id)).length;
    const candidates = view.all ? scoped.entries : chosen;
    const pages = Math.max(1, Math.ceil(candidates.length / POINT_PANEL_PAGE_SIZE));
    const page = Math.min(view.page, pages - 1);
    ctx.pointPanelViews.set(n.id, { ...view, page });
    const rows = candidates.slice(page * POINT_PANEL_PAGE_SIZE, (page + 1) * POINT_PANEL_PAGE_SIZE);
    const scopeControls = source.contours.length
      ? `<div role="group" aria-label="Point list scope">${source.units.length ? `<div class="field"><label>List unit</label><select data-point-panel-unit="${n.id}" aria-label="Point list unit"><option value="">All units</option>${source.units.map((u, i) => `<option value="${esc(u.id)}" ${view.unitId === u.id ? 'selected' : ''}>Unit ${i + 1} · ${u.contours.length} contours · ${esc(u.id)}</option>`).join('')}</select></div>` : ''}<div class="field"><label>List contour</label><select data-point-panel-contour="${n.id}" aria-label="Point list contour"><option value="">All contours</option>${scoped.contours.map((c) => `<option value="${esc(c.id)}" ${view.contourId === c.id ? 'selected' : ''}>Contour ${c.index + 1} · ${c.closed ? 'closed' : 'open'} · ${c.points.length} points · ${esc(c.id)}</option>`).join('')}</select></div></div>`
      : '';
    const browseLabel = view.contourId
      ? 'Browse contour points'
      : view.unitId
        ? 'Browse unit points'
        : 'Browse all points';
    return `<div class="point-panel" data-point-panel="${n.id}"><p class="point-panel-summary">${view.unitId || view.contourId ? `${scoped.entries.length} / ` : ''}${entries.length} points · ${chosenTotal} Canvas selected${chosen.length !== chosenTotal ? ` · ${chosen.length} selected in list` : ''}</p>${pointBoundsSummary(n)}${pointAlignmentFields(n)}${pointSpacingFields(n)}${pointIntervalFields(n)}${ownedPointDeltaFields(n)}${scopeControls}${pointScopeControls(n, source, view)}${!chosenTotal && !view.all ? '<p class="point-panel-hint">Select points on the Canvas to edit their values. Shift-click adds or removes points.</p>' : ''}<button class="mini" data-point-panel-mode="${n.id}">${view.all ? 'Show selected points' : browseLabel}</button>${candidates.length > POINT_PANEL_PAGE_SIZE ? `<div class="point-panel-pages"><button class="mini" data-point-panel-page="${n.id}" data-page="${page - 1}" ${page === 0 ? 'disabled' : ''}>Previous</button><span>Page ${page + 1} / ${pages}</span><button class="mini" data-point-panel-page="${n.id}" data-page="${page + 1}" ${page === pages - 1 ? 'disabled' : ''}>Next</button></div>` : ''}<div class="point-panel-rows">${renderRows(rows)}</div></div>`;
  }
  function ownedHandlePolarFields(n, pt, key, index) {
    const q = pt[key];
    let value = q.value,
      unavailable = false;
    try {
      value = ctx.renderEvaluation?.parameterValue(n.id, `${pt.id}.${key}`) ?? value;
    } catch {
      unavailable = true;
    }
    let polar;
    try {
      polar = handlePolar(value);
    } catch {
      polar = { angle: 0, length: 0 };
      unavailable = true;
    }
    const locked =
      current().locked ||
      n.locked ||
      n.bypassed ||
      q.locked ||
      q.source ||
      q.expression ||
      unavailable;
    const name = key === 'handleA' ? 'Incoming' : 'Outgoing';
    return `<div class="field handle-polar"><label>${name}</label><div class="field-controls">${['angle', 'length'].map((component) => `<label>${component === 'angle' ? 'Angle°' : 'Length'}<input type="number" step="any" ${component === 'length' ? 'min="0"' : ''} data-handle-polar="${component}" data-node="${n.id}" data-point="${pt.id}" data-handle="${key}" aria-label="Point ${index + 1} ${name} ${component}" title="${component === 'angle' ? 'Degrees clockwise from +X; zero-length angle is 0 and unavailable' : 'Document units; growing a zero handle starts along +X'}" value="${Number(polar[component].toFixed(3))}" ${locked || (component === 'angle' && !polar.length) ? 'disabled' : ''}></label>`).join('')}</div></div>`;
  }
  function ownedPointFields(n) {
    if (!['Curve', 'Multi Path'].includes(n.type)) return '';
    return pointPanel(
      n,
      n.points.map((pt, index) => ({ pt, index })),
      (rows) =>
        rows
          .map(
            ({ pt, index: i }) =>
              `<details data-point-row="${pt.id}" class="${pointRowClass(n, pt.id)}" data-detail="${pt.id}" open><summary><button class="mini" data-select-panel-point="${pt.id}" data-node="${n.id}" aria-pressed="${selectedPointIds(n).includes(pt.id)}">Point ${i + 1}</button> <button class="mini" data-delete-point="${pt.id}" data-node="${n.id}" title="Delete point">×</button></summary>${['position', 'handleA', 'handleB'].map((k) => field(n, `${pt.id}.${k}`, pt[k]) + (k === 'position' ? '' : ownedHandlePolarFields(n, pt, k, i))).join('')}<select data-handle-type="${pt.id}" data-node="${n.id}" aria-label="Point ${i + 1} handle type">${['corner', 'smooth', 'symmetric'].map((t) => `<option ${pt.handleType === t ? 'selected' : ''}>${t}</option>`).join('')}</select></details>`,
          )
          .join(''),
    );
  }
  function remapOutputFields(n, pointId, contourIndex, pointIndex, snapshot) {
    if (!snapshot) return '';
    return [
      ['position', 'Position', ['x', 'y']],
      ['handleA', 'Incoming', ['angle', 'length']],
      ['handleB', 'Outgoing', ['angle', 'length']],
    ]
      .map(
        ([key, label, components]) =>
          `<div class="field handle-polar"><label>${label}</label><div class="field-controls">${components
            .map((component) => {
              const value = remapOutputValue(snapshot, key, component),
                zeroAngle = component === 'angle' && !handlePolar(snapshot.output[key]).length,
                disabled = !snapshot.editable[key] || zeroAngle,
                caption =
                  component === 'angle'
                    ? 'Angle°'
                    : component === 'length'
                      ? 'Length'
                      : component.toUpperCase();
              return `<label>${caption}<input type="number" step="any" ${component === 'length' ? 'min="0"' : ''} data-remap-output="${key}" data-remap-output-component="${component}" data-node="${esc(n.id)}" data-point="${esc(pointId)}" aria-label="Contour ${contourIndex + 1} point ${pointIndex + 1} ${label} ${caption}" title="${zeroAngle ? 'Set a non-zero length first' : disabled ? 'Point is locked, driven, suspended or unavailable' : 'Remap output before downstream nodes; drag to adjust'}" value="${Number(value.toFixed(3))}" ${disabled ? 'disabled' : ''}></label>`;
            })
            .join('')}</div></div>`,
      )
      .join('');
  }
  function remapFields(n, result, panelOnly = false) {
    let input;
    try {
      if (n.params.path.source) input = result.run(n.params.path.source, n.params.path.sourcePort);
    } catch {}
    if (!input) return '<p class="muted">Connect a path to edit its vertices.</p>';
    const batch = remapBatch(n.id);
    const entries = input.contours.flatMap((c, ci) => c.points.map((pt, pi) => ({ pt, ci, pi })));
    const panel = pointPanel(
      n,
      entries,
      (rows) => {
        if (!rows.length) return '';
        let outputs = new Map();
        try {
          outputs = inspectRemapOutput(
            ctx.history.doc,
            current().id,
            n.id,
            ctx.fonts,
            result,
            rows.map(({ pt }) => pt.id),
          );
        } catch {}
        return rows
          .map(
            ({ pt, ci, pi }) =>
              `<details data-point-row="${pt.id}" class="${pointRowClass(n, pt.id)}" data-detail="remap-${pt.id}" open><summary><input type="checkbox" data-batch-point="${pt.id}" data-node="${n.id}" aria-label="Select contour ${ci + 1} point ${pi + 1} for batch edit" ${batch.selected.has(pt.id) ? 'checked' : ''}> <button class="mini" data-select-panel-point="${pt.id}" data-node="${n.id}" aria-pressed="${selectedPointIds(n).includes(pt.id)}">Contour ${ci + 1} · Point ${pi + 1}</button></summary>${remapOutputFields(n, pt.id, ci, pi, outputs.get(pt.id))}${[
                'position',
                'handleA',
                'handleB',
              ]
                .map((k) => {
                  let edit = n.edits.find((e) => e.pointId === pt.id);
                  if (edit?.params) return field(n, `remap.${pt.id}.${k}`, edit.params[k]);
                  return `<div class="field"><label>Δ ${k}</label>${[0, 1].map((axis) => `<input aria-label="Remap ${pi + 1} ${k} ${axis ? 'Y' : 'X'}" type="number" step="any" data-remap="${pt.id}" data-component="${k}" data-axis="${axis}" data-node="${n.id}" value="${edit?.[k]?.[axis] || 0}">`).join('')}</div>`;
                })
                .join(
                  '',
                )}${n.edits.some((e) => e.pointId === pt.id && e.params) ? '' : `<button class="mini" data-enable-remap="${pt.id}" data-node="${n.id}">Enable typed point controls</button>`}${n.edits.some((e) => e.pointId === pt.id && input.unstable && !remapFingerprintMatches(input, e.fingerprint)) ? `<button class="mini danger" data-rebind-remap="${pt.id}" data-node="${n.id}">Rebind retained edit to this point</button>` : ''}</details>`,
          )
          .join('');
      },
      pointPanelSource(n, input),
    );
    if (panelOnly) return panel;
    return (
      panel +
      `<div class="batch-edit"><p>${batch.selected.size} batch checked · Δ position</p>${batch.selected.size ? `<div class="field-controls">${batch.delta.map((v, axis) => `<input type="number" step="any" data-batch-axis="${axis}" data-node="${n.id}" aria-label="Batch delta ${axis ? 'Y' : 'X'}" value="${v}">`).join('')}</div><button class="mini" data-apply-batch="${n.id}">Move selected points</button><button class="mini" data-clear-batch="${n.id}">Clear batch selection</button>` : '<p class="point-panel-hint">Check points in the list for batch Δ editing.</p>'}</div><button class="mini" data-clear-edits="${n.id}">Clear vertex edits</button>`
    );
  }
  function arrangementLayout(n) {
    try {
      return (
        ctx.renderEvaluation || evaluate(displayLayer(), ctx.fonts, displayDocument().imageAssets)
      ).textLayout(n.id);
    } catch (error) {
      return { arrangementEligibility: { eligible: false, reason: error.message } };
    }
  }
  function maintainedAxis(n) {
    return n?.characterArrangement && arrangementLayout(n)?.arrangementStatus?.active
      ? n.characterArrangement.axis === 'y'
        ? 1
        : 0
      : null;
  }
  function unitPointIds(n, unit) {
    return n.contours.filter((c) => unit.contours.includes(c.id)).flatMap((c) => c.points);
  }
  function repeaterAngleControl(n, q) {
    const base = q.source || q.expression ? ' base' : '',
      disabled = current().locked || q.locked,
      angle = projectParameterPresentation(GEOMETRY_REPEATER_ROTATION_SURFACE, 'angle-dial', {
        authored: q.value,
      }),
      edit = GEOMETRY_REPEATER_ROTATION_SURFACE.edit;
    return `<button type="button" class="repeater-angle-dial" data-repeater-angle role="slider" aria-label="${esc(n.name + ' Rotation' + base + ' dial')}" aria-valuemin="${-Number.MAX_VALUE}" aria-valuemax="${Number.MAX_VALUE}" aria-valuenow="${q.value}" aria-valuetext="${q.value} degrees${base}; indicator ${angle} degrees" aria-disabled="${!!disabled}" title="0° right; clockwise positive. Arrow keys ${edit.step}°; Shift ${edit.coarseStep}°; Alt ${edit.fineStep}°." ${disabled ? 'disabled' : ''}><span class="angle-dial-face" aria-hidden="true"><span data-angle-indicator style="transform:rotate(${angle}deg)"></span></span></button>`;
  }

  return {
    booleanInputNote,
    editorParameters,
    transformUniformScale,
    booleanField,
    field,
    pointBoundsSummary,
    pointBoundsRow,
    pointDeltaMatches,
    pointAlignmentFields,
    pointSpacingFields,
    pointIntervalFields,
    ownedPointDeltaFields,
    remapBatch,
    pointScopeControls,
    pointRowClass,
    pointPanel,
    ownedHandlePolarFields,
    ownedPointFields,
    remapOutputFields,
    remapFields,
    arrangementLayout,
    maintainedAxis,
    unitPointIds,
    repeaterAngleControl,
  };
}
