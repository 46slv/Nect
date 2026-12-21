// Read-only canvas overlay rendering: guides, grid, layout grid, selection, handle and measure overlays.
// State and callbacks are injected through ctx; this module never imports main.js.
import {
  guideSettings,
  resolveGridBasis,
  resolveGridOrigin,
  gridLineLayout,
  layoutGridLines,
  gridAnchors,
  objectResizeHandles,
  transformHandleGeometry,
  outputType,
  pointControlTargets,
  pathBounds,
  pathData,
  characterOccurrences,
  textEditGeometry,
  renderElement,
} from './core.js';
import { projectParameterPresentation, GRID_OPACITY_SURFACE } from './parameter-surface.js';
import { directionGuidePath } from './direction-snapping.js';
import { characterGapGuidePath } from './character-snapping.js';
import { textWrapResizeContext } from './text-wrap-resize.js';
import { resolveGradientHandles } from './gradient-handles.js';
import { resolveRectangleCorners } from './rectangle-corners.js';
import { isGradientFill } from './artwork-gradient.js';
import { tangentCanvasOverlay } from './tangent-path-ui.js';
export function createCanvasOverlays(ctx) {
  const {
    app,
    canvasScale,
    esc,
    current,
    displayLayer,
    displayDocument,
    layoutConfig,
    gridOpacitySliderPresentation,
    gridOpacityNumericPresentation,
    characterContext,
    evaluate,
    selectedTangentCircle,
    directPointContext,
    unitPointIds,
    nodeDisplayName,
    nodeTypeLabel,
    layerShown,
    selectedPointIds,
  } = ctx;
  // Presentation caches owned by the read-only grid overlay renderer.
  let gridDisplayCache = null;
  let gridViewState = null;
  const cornerRadiusText = (value) => String(Number(Number(value).toFixed(2)));

  function gridOverlay() {
    const doc =
      ctx.drag?.type === 'numeric' && ctx.drag.commandTarget?.payload?.key === 'gridAngle'
        ? displayDocument()
        : ctx.history.doc;
    const a = guideSettings(doc);
    if (!a.gridVisible) return '';
    if (resolveGridBasis(doc, a).angle !== 0) {
      const layout = angledGridDisplay(doc, a);
      return `<g data-grid-overlay data-grid-angle="${layout.basis.angle}" data-grid-stride="${layout.stride}" opacity="${ctx.gridOpacityDraft ?? a.gridOpacity}" pointer-events="none">${layout.markup}</g>`;
    }
    const [x, y] = resolveGridOrigin(ctx.history.doc, a);
    return `<defs><pattern id="editing-grid" patternTransform="translate(${x} ${y})" width="${a.gridSize}" height="${a.gridSize}" patternUnits="userSpaceOnUse"><path d="M ${a.gridSize} 0 H 0 V ${a.gridSize}" class="editing-grid-line"/></pattern></defs><rect data-grid-overlay width="${ctx.history.doc.width}" height="${ctx.history.doc.height}" opacity="${ctx.gridOpacityDraft ?? a.gridOpacity}" fill="url(#editing-grid)" pointer-events="none"/>`;
  }
  function gridPanel() {
    if (!ctx.gridOpen) return '';
    const a = guideSettings(ctx.history.doc),
      sliderValue = projectParameterPresentation(GRID_OPACITY_SURFACE, 'slider', {
        authored: a.gridOpacity,
      }),
      numericValue = projectParameterPresentation(GRID_OPACITY_SURFACE, 'numeric', {
        authored: a.gridOpacity,
      });
    return `<section class="guides-panel" aria-label="Grid"><div class="guide-toggles">${[
      ['gridVisible', 'Show grid'],
      ['snapGrid', 'Snap grid'],
    ]
      .map(
        ([key, label]) =>
          `<label><input type="checkbox" data-guide-setting="${key}" ${a[key] ? 'checked' : ''}>${label}</label>`,
      )
      .join(
        '',
      )}</div><label>Grid spacing <input type="number" step="any" min="1" max="10000" data-guide-setting="gridSize" aria-label="Grid spacing" value="${a.gridSize}"></label><div><label>Origin <select data-guide-setting="gridAnchor" aria-label="Grid origin">${gridAnchors.map((anchor) => `<option value="${anchor}" ${a.gridAnchor === anchor ? 'selected' : ''}>${anchor[0].toUpperCase() + anchor.slice(1).replaceAll('-', ' ')}</option>`).join('')}</select></label></div><div><label>Angle ° <input type="number" min="-360" max="360" step="any" data-scrub-step="1" data-guide-setting="gridAngle" aria-label="Grid angle" value="${a.gridAngle}"></label></div><small data-grid-density ${resolveGridBasis(ctx.history.doc, a).angle === 0 || angledGridDisplay(ctx.history.doc, a).stride === 1 ? 'hidden' : ''}>${resolveGridBasis(ctx.history.doc, a).angle !== 0 && angledGridDisplay(ctx.history.doc, a).stride > 1 ? `Display every ${angledGridDisplay(ctx.history.doc, a).stride} lines` : ''}</small><label>Grid opacity <input type="range" min="${gridOpacitySliderPresentation.min}" max="${gridOpacitySliderPresentation.max}" step="${gridOpacitySliderPresentation.step}" data-grid-opacity aria-label="Grid opacity" value="${sliderValue}"><input type="number" min="${gridOpacityNumericPresentation.min}" max="${gridOpacityNumericPresentation.max}" step="${gridOpacityNumericPresentation.step}" data-grid-opacity aria-label="Grid opacity percent" value="${numericValue}">%</label><p>Grid snapping works even when hidden or transparent. Alt bypasses snapping.</p></section>`;
  }
  function layoutPanel() {
    const a = guideSettings(ctx.history.doc),
      config = layoutConfig();
    let error = '',
      lines = [];
    try {
      lines = layoutGridLines(ctx.history.doc, config);
    } catch (e) {
      error = e.message;
    }
    const locked = a.locked || a.guides.some((g) => g.origin === 'layout' && g.locked);
    return `<div class="layout-grid-panel"><strong>Layout grid</strong><div class="layout-grid-fields">${[
      ['columns', 'Columns'],
      ['rows', 'Rows'],
      ['marginX', 'Margin X'],
      ['marginY', 'Margin Y'],
      ['gutterX', 'Gutter X'],
      ['gutterY', 'Gutter Y'],
    ]
      .map(
        ([key, label]) =>
          `<label>${label}<input type="number" data-layout-field="${key}" aria-label="Layout ${label}" min="${['columns', 'rows'].includes(key) ? 1 : 0}" max="${['columns', 'rows'].includes(key) ? 40 : 100000}" step="${['columns', 'rows'].includes(key) ? 1 : 'any'}" value="${Number.isFinite(config[key]) ? config[key] : ''}"></label>`,
      )
      .join(
        '',
      )}</div><label><input type="checkbox" data-layout-preview ${ctx.layoutPreview ? 'checked' : ''}>Preview layout</label><p class="layout-grid-summary ${error ? 'warning' : ''}">${esc(error || `${lines.length} guides · artboard-based · margins on both sides`)}</p><div class="guide-add"><button data-layout-apply ${error || locked ? 'disabled' : ''}>${a.layoutGrid ? 'Update layout' : 'Create layout'}</button><button data-layout-cancel>Cancel</button><button data-layout-remove ${!a.layoutGrid || locked ? 'disabled' : ''}>Remove layout</button></div><p>Updates replace only layout guides. Manual guides stay. Unlock layout guides before updating.</p></div>`;
  }
  function guidesPanel() {
    if (!ctx.guidesOpen) return '';
    const a = guideSettings(ctx.history.doc);
    return `<section class="guides-panel" aria-label="Guides and snapping"><div class="guide-toggles">${[
      ['visible', 'Show guides'],
      ['locked', 'Lock all guides'],
      ['snapGuides', 'Snap guides'],
      ['snapArtboard', 'Snap artboard'],
      ['snapArtwork', 'Snap artwork'],
    ]
      .map(
        ([key, label]) =>
          `<label><input type="checkbox" data-guide-setting="${key}" ${a[key] ? 'checked' : ''}>${label}</label>`,
      )
      .join(
        '',
      )}</div><div class="guide-add"><button data-add-guide="y" ${a.locked ? 'disabled' : ''}>+ Horizontal</button><button data-add-guide="x" ${a.locked ? 'disabled' : ''}>+ Vertical</button></div><div class="guide-list">${a.guides.map((g, i) => `<div class="guide-row ${ctx.selectedGuide === g.id ? 'selected' : ''}"><button data-select-guide="${g.id}" aria-label="Select guide ${i + 1}" aria-pressed="${ctx.selectedGuide === g.id}">${g.origin === 'layout' ? '▦ ' : ''}${g.axis === 'x' ? 'V · X' : 'H · Y'}</button><input type="number" step="any" min="-100000" max="100000" data-guide-position="${g.id}" aria-label="Guide ${i + 1} position" value="${g.position}" ${a.locked || g.locked ? 'disabled' : ''}><button data-lock-guide="${g.id}" aria-label="${g.locked ? 'Unlock' : 'Lock'} guide ${i + 1}" aria-pressed="${g.locked}" ${a.locked ? 'disabled' : ''}>${g.locked ? '🔒' : '○'}</button><button data-delete-guide="${g.id}" aria-label="Delete guide ${i + 1}" ${a.locked || g.locked ? 'disabled' : ''}>×</button></div>`).join('')}</div><p>Drag a guide to move it. Hidden guides do not snap; locked guides still snap. Snap artwork aligns to other visible layers’ geometry edges and centers (without stroke), including locked layers. The editing layer is excluded. Alt bypasses snapping.</p></section>`;
  }
  function angledGridDisplay(doc, settings) {
    const view =
      gridViewState?.sessionId === ctx.session.id &&
      gridViewState.width === doc.width &&
      gridViewState.height === doc.height &&
      gridViewState.zoom === ctx.zoom &&
      gridViewState.pan.every((v, i) => v === ctx.pan[i])
        ? gridViewState.bounds
        : [0, 0, doc.width, doc.height];
    const key = JSON.stringify([
      doc.width,
      doc.height,
      settings.gridSize,
      settings.gridAnchor,
      settings.gridAngle,
      view,
    ]);
    if (gridDisplayCache?.key === key) return gridDisplayCache;
    const layout = gridLineLayout(doc, settings, view);
    const markup = layout.lines
      .map(
        (line) =>
          `<path class="editing-grid-line" data-grid-axis="${line.axis}" data-grid-index="${line.index}" d="M ${line.segment[0].join(' ')} L ${line.segment[1].join(' ')}"/>`,
      )
      .join('');
    return (gridDisplayCache = { key, ...layout, markup });
  }
  function updateAngledGridView(stage, svg) {
    const doc = ctx.history.doc,
      settings = guideSettings(doc);
    if (!settings.gridVisible || resolveGridBasis(doc, settings).angle === 0) return;
    // Called only by the existing view-update owner, never by pointermove snapping.
    const rect = stage.getBoundingClientRect(),
      inverse = svg.getScreenCTM()?.inverse();
    if (!rect.width || !rect.height || !inverse) return;
    const corners = [
      [rect.left, rect.top],
      [rect.right, rect.top],
      [rect.right, rect.bottom],
      [rect.left, rect.bottom],
    ].map(([x, y]) => new DOMPoint(x, y).matrixTransform(inverse));
    const bounds = [
      Math.min(...corners.map((p) => p.x)),
      Math.min(...corners.map((p) => p.y)),
      Math.max(...corners.map((p) => p.x)),
      Math.max(...corners.map((p) => p.y)),
    ];
    if (!bounds.every(Number.isFinite)) return;
    gridViewState = {
      sessionId: ctx.session.id,
      width: doc.width,
      height: doc.height,
      zoom: ctx.zoom,
      pan: [...ctx.pan],
      bounds,
    };
    const layout = angledGridDisplay(doc, settings),
      overlay = svg.querySelector('[data-grid-overlay][data-grid-angle]');
    if (overlay && overlay.innerHTML !== layout.markup) overlay.innerHTML = layout.markup;
    overlay?.setAttribute('data-grid-stride', layout.stride);
    const density = app.querySelector('[data-grid-density]');
    if (density) {
      density.hidden = layout.stride === 1;
      density.textContent = layout.stride > 1 ? `Display every ${layout.stride} lines` : '';
    }
  }
  function layoutOverlay() {
    if (!ctx.layoutPreview || !ctx.layoutOpen) return '';
    try {
      return layoutGridLines(ctx.history.doc, layoutConfig())
        .map((g) => guideLine(g.axis, g.position, 'class="layout-preview"'))
        .join('');
    } catch {
      return '';
    }
  }
  function guideLine(axis, position, attributes) {
    return `<line ${axis === 'x' ? `x1="${position}" x2="${position}" y1="0" y2="${ctx.history.doc.height}"` : `y1="${position}" y2="${position}" x1="0" x2="${ctx.history.doc.width}"`} ${attributes}/>`;
  }
  function guidesOverlay() {
    const a = guideSettings(displayDocument());
    return (
      (a.visible
        ? a.guides
            .map(
              (g) =>
                guideLine(
                  g.axis,
                  g.position,
                  `class="editing-guide ${ctx.selectedGuide === g.id ? 'selected' : ''} ${a.locked || g.locked ? 'locked' : ''}" data-guide="${g.id}" data-axis="${g.axis}"`,
                ) +
                guideLine(
                  g.axis,
                  g.position,
                  `class="guide-hit ${a.locked || g.locked ? 'locked' : ''}" data-guide="${g.id}" data-axis="${g.axis}"`,
                ),
            )
            .join('')
        : '') +
      layoutOverlay() +
      ctx.snapMatches
        .map((m) =>
          m.kind === 'direction'
            ? `<path class="snap-match" data-snap-kind="direction" d="${directionGuidePath(m)}" fill="none"/>`
            : m.kind === 'character-gap'
              ? `<path class="snap-match" data-snap-kind="character-gap" d="${characterGapGuidePath(m, canvasScale())}" fill="none"/>`
              : m.gridLine
                ? m.line
                  ? `<path class="snap-match" data-snap-kind="grid" d="M ${m.line[0].join(' ')} L ${m.line[1].join(' ')}" fill="none"/>`
                  : ''
                : guideLine(
                    m.axis ? 'y' : 'x',
                    m.position,
                    `class="snap-match" data-snap-kind="${m.kind}"`,
                  ),
        )
        .join('')
    );
  }
  function characterOverlay(result) {
    const context = characterContext(result);
    if (!context || current().locked) return '';
    return context.editable
      .map(
        (o, instance) =>
          `<g class="character-occurrence" data-character-route="${esc(o.route)}" transform="matrix(${o.matrix.join(' ')})">${context.layout.characters
            .map((g) => {
              const [x1, y1, x2, y2] = g.bounds,
                chosen = ctx.characterEdit.selected.has(g.id),
                hovered = ctx.characterEdit.hover === `${o.route}:${g.id}`;
              return `<rect class="character-hit ${chosen ? 'selected' : ''} ${hovered ? 'hovered' : ''} ${g.whitespace ? 'whitespace' : ''}" data-character="${g.id}" data-character-instance-index="${instance}" x="${x1}" y="${y1}" width="${Math.max(0.01, x2 - x1)}" height="${Math.max(0.01, y2 - y1)}"/><path class="character-outline ${chosen ? 'selected' : ''}" d="${esc(g.path)}"/>${chosen ? `<path class="character-base" data-character-pivot="${g.id}" d="M${g.pivot[0] + g.offset[0] + (g.arrangementOffset?.[0] || 0) - 3} ${g.pivot[1] + g.offset[1] + (g.arrangementOffset?.[1] || 0)}h6 M${g.pivot[0] + g.offset[0] + (g.arrangementOffset?.[0] || 0)} ${g.pivot[1] + g.offset[1] + (g.arrangementOffset?.[1] || 0) - 3}v6"/>` : ''}`;
            })
            .join('')}</g>`,
      )
      .join('');
  }
  function wrapResizeContext(result = ctx.renderEvaluation) {
    if (
      ctx.tool !== 'select' ||
      ctx.penDraft ||
      ctx.characterEdit ||
      ctx.canvasTextEdit ||
      ctx.nameEdit ||
      ctx.layoutDraft ||
      ctx.gridOpacityDraft
    )
      return null;
    const layer = displayLayer(),
      whole = ctx.artworkTarget === layer.id && ctx.artworkSelection.size === 1;
    const source =
      !ctx.artworkTarget && ctx.selection.size === 1 && ctx.selection.has(ctx.selected)
        ? ctx.selected
        : null;
    if (!whole && !source) return null;
    const context = textWrapResizeContext(layer, result, ctx.fonts, source);
    return context.supported ? context : null;
  }
  function textWrapResizeOverlay(result) {
    const context = wrapResizeContext(result);
    if (!context) return '';
    return `<g class="text-wrap-resize-overlay"><polygon class="guide" pointer-events="none" points="${context.corners.map((p) => p.join(',')).join(' ')}"/><g class="object-resize-control" data-text-wrap-resize="${esc(context.nodeId)}" data-wrap-layer="${esc(context.layerId)}" aria-label="Resize Text wrap width" style="cursor:${context.cursor}" transform="translate(${context.handle.join(' ')})"><title>Wrap width</title><g transform="scale(${1 / canvasScale()})"><rect x="-6" y="-6" width="12" height="12"/></g></g></g>`;
  }
  function objectResizeContext(n, result) {
    if (!n || n.pathAttachment || ctx.selection.size !== 1 || !ctx.selection.has(n.id)) return [];
    try {
      return objectResizeHandles(n.type, result.objectResizeState(n.id), canvasScale());
    } catch {
      return [];
    }
  }
  function objectResizeOverlay(n, result) {
    const handles = objectResizeContext(n, result);
    if (!handles.length) return '';
    return `<g class="object-resize-overlay" aria-label="Selected ${esc(nodeTypeLabel(n.type))} output before downstream nodes">${handles
      .map((h, index) => {
        const q = n.params[h.key],
          readonly = current().locked || q.locked || q.source || q.expression;
        return `<g class="object-resize-control ${readonly ? 'readonly' : ''}" data-object-resize="${index}" data-object-node="${n.id}" style="cursor:${readonly ? 'not-allowed' : h.axis ? 'ns-resize' : 'ew-resize'}" transform="translate(${h.point.join(' ')})"><title>${esc(h.label)} · selected ${esc(nodeTypeLabel(n.type))} output before downstream nodes${readonly ? ' · Locked or driven by an input' : ' · Drag to resize; position stays fixed'}</title><g transform="scale(${1 / canvasScale()})"><rect x="-6" y="-6" width="12" height="12"/><text x="12" y="4">${esc(h.label)} · selected ${esc(nodeTypeLabel(n.type))}</text></g></g>`;
      })
      .join('')}</g>`;
  }
  function transformContext(n, result) {
    if (
      n?.bypassed ||
      n?.type !== 'Transform' ||
      ctx.selection.size !== 1 ||
      !ctx.selection.has(n.id)
    )
      return null;
    const state = result.transformState(n.id);
    if (!state.input?.contours.some((c) => c.points.length)) return null;
    return {
      state,
      geometry: transformHandleGeometry(state, pathBounds(state.input), canvasScale()),
    };
  }
  function transformOverlay(n, result) {
    let context;
    try {
      context = transformContext(n, result);
    } catch {
      return '';
    }
    if (!context) return '';
    const { geometry: g } = context;
    const size = 1 / canvasScale();
    const anchorReadonly =
      current().locked ||
      ['anchor', 'position'].some((key) => {
        const q = n.params[key];
        return q && (q.locked || q.source || q.expression);
      });
    return `<g class="transform-overlay" data-transform-stage="${n.id}" aria-label="Selected Transform output before downstream nodes"><line x1="${g.pivot[0]}" y1="${g.pivot[1]}" x2="${g.rotation[0]}" y2="${g.rotation[1]}"/><g class="transform-control ${anchorReadonly ? 'readonly' : ''}" data-transform-handle="anchor" data-transform-node="${n.id}" aria-label="Reposition anchor" transform="translate(${g.pivot.join(' ')})"><title>${anchorReadonly ? 'Anchor or Position is locked or driven' : 'Drag Anchor without moving artwork'}</title><g transform="scale(${size})"><circle r="10" fill="transparent"/><text x="12" y="16">Anchor</text><path class="transform-pivot" d="M-7 0H7 M0-7V7"/><circle class="transform-pivot" r="3"/><text x="10" y="-12">Selected Transform output</text></g></g>${[
      'scale',
      'rotation',
    ]
      .map((key) => {
        const q = n.params[key],
          readonly =
            current().locked ||
            q.locked ||
            q.source ||
            q.expression ||
            (key === 'scale' && !context.state.uniformScale);
        return `<g class="transform-control ${readonly ? 'readonly' : ''}" data-transform-handle="${key}" data-transform-node="${n.id}" transform="translate(${g[key].join(' ')})" aria-label="${esc(nodeDisplayName(n))} ${key}${readonly ? ' (read-only)' : ''}"><title>${key === 'scale' ? 'Uniform scale · drag along pivot ray' : 'Rotation · Shift snaps to 15°'}${readonly ? ' · Locked or driven by an input' : ''}</title><g class="transform-marker-size" transform="scale(${size})">${key === 'scale' ? '<rect x="-6" y="-6" width="12" height="12"/>' : '<circle r="7"/>'}<text x="11" y="4">${key === 'scale' ? 'Scale' : 'Rotate'}</text></g></g>`;
      })
      .join('')}</g>`;
  }
  function gradientHandleContext(layer = displayLayer()) {
    if (ctx.penDraft || ctx.characterEdit || ctx.canvasTextEdit) return null;
    if (!['select', 'direct'].includes(ctx.tool)) return null;
    if (!layer || !layerShown(layer)) return null;
    const artworkSelected =
      ctx.artworkTarget === layer.id &&
      ctx.artworkSelection.size === 1 &&
      ctx.artworkSelection.has(layer.id);
    const selectedNodeId =
      !ctx.artworkTarget && ctx.selection.size === 1 && ctx.selection.has(ctx.selected)
        ? ctx.selected
        : null;
    if (!artworkSelected && !selectedNodeId) return null;
    const resolved = resolveGradientHandles(layer, {
      selectedNodeId,
      artworkTarget: artworkSelected ? layer.id : null,
      zoom: canvasScale(),
    });
    return resolved.supported ? resolved : null;
  }
  function gradientOverlay() {
    const resolved = gradientHandleContext();
    if (!resolved) return '';
    const scale = canvasScale(),
      guideDy = resolved.guides[0] ? resolved.guides[0].to[1] - resolved.guides[0].from[1] : 0,
      guides = resolved.guides
        .map(
          (guide) =>
            `<g class="gradient-guide" pointer-events="none"><line class="gradient-guide-halo" x1="${guide.from[0]}" y1="${guide.from[1]}" x2="${guide.to[0]}" y2="${guide.to[1]}"/><line class="gradient-guide-line" x1="${guide.from[0]}" y1="${guide.from[1]}" x2="${guide.to[0]}" y2="${guide.to[1]}"/></g>`,
        )
        .join(''),
      handles = resolved.handles
        .map((handle) => {
          const [x, y] = handle.position,
            hint = ['start', 'end', 'angle'].includes(handle.kind)
              ? 'Drag to adjust; Shift snaps 15°; Alt bypasses snap'
              : handle.kind === 'radius'
                ? 'Drag to adjust radius; Alt bypasses snap'
                : 'Drag to reposition; Alt bypasses snap',
            // Keep the Center label off its guide line: below it unless the guide
            // descends, in which case above it.
            labelY = handle.kind === 'center' ? (guideDy > 1e-6 ? -11 : 17) : 4;
          return `<g class="gradient-handle ${esc(handle.kind)}${handle.editable ? '' : ' readonly'}" data-gradient-handle="${esc(handle.kind)}" data-gradient-node="${esc(resolved.nodeId)}" data-gradient-layer="${esc(resolved.layerId)}" data-gradient-editable="${handle.editable}" aria-label="${esc(`${handle.label} gradient handle${handle.editable ? '' : ' (read-only)'}`)}" transform="translate(${x} ${y})"><title>${esc(handle.editable ? `${handle.label} · ${resolved.type} · ${hint}` : `${handle.label} · ${resolved.type} · Read-only: ${handle.reason}`)}</title><g transform="scale(${1 / scale})"><circle class="gradient-handle-hit" r="14"/><circle class="gradient-handle-ring" r="7.5"/><circle class="gradient-handle-dot" r="3.2"/><text x="13" y="${labelY}">${esc(handle.label)}</text></g></g>`;
        })
        .join('');
    return `<g class="gradient-handles" data-gradient-overlay data-gradient-source="${esc(resolved.source)}" data-gradient-node="${esc(resolved.nodeId)}" data-gradient-layer="${esc(resolved.layerId)}" data-gradient-type="${esc(resolved.type)}">${guides}${handles}</g>`;
  }
  function syncGradientParameterControls(nodeId, key, value, nodeType) {
    const parts = Array.isArray(value) ? value : [value],
      fullPrecision = ['Radial Gradient Fill', 'Angular Gradient Fill'].includes(nodeType);
    for (const row of app.querySelectorAll('.field[data-node][data-key]')) {
      if (row.dataset.node !== nodeId || row.dataset.key !== key) continue;
      for (const input of row.querySelectorAll('input[data-value][data-axis]')) {
        const axis = Number(input.dataset.axis),
          next = parts[axis];
        if (!Number.isInteger(axis) || axis < 0 || axis >= parts.length || !Number.isFinite(next))
          continue;
        input.value = fullPrecision ? String(next) : next.toFixed(3);
      }
    }
  }
  function syncCornerRadiusControls(nodeId, value) {
    if (!Number.isFinite(value)) return;
    const text = String(Number(value.toFixed(2)));
    for (const row of app.querySelectorAll('.field[data-node][data-key="cornerRadius"]')) {
      if (row.dataset.node !== nodeId) continue;
      for (const input of row.querySelectorAll('input[data-value][data-axis]')) {
        if (input.dataset.axis === '0') input.value = text;
      }
    }
  }
  function cornerHandleContext(layer = displayLayer(), result = null) {
    if (ctx.penDraft || ctx.characterEdit || ctx.canvasTextEdit) return null;
    if (!['select', 'direct'].includes(ctx.tool)) return null;
    if (!layer || !layerShown(layer)) return null;
    const artworkSelected =
      ctx.artworkTarget === layer.id &&
      ctx.artworkSelection.size === 1 &&
      ctx.artworkSelection.has(layer.id);
    const selectedNodeId =
      !ctx.artworkTarget && ctx.selection.size === 1 && ctx.selection.has(ctx.selected)
        ? ctx.selected
        : null;
    if (!artworkSelected && !selectedNodeId) return null;
    const readCornerRadius =
      result && typeof result.parameterValue === 'function'
        ? (nodeId) => {
            try {
              return result.parameterValue(nodeId, 'cornerRadius');
            } catch {
              return undefined;
            }
          }
        : null;
    const resolved = resolveRectangleCorners(layer, {
      selectedNodeId,
      artworkTarget: artworkSelected ? layer.id : null,
      zoom: canvasScale(),
      readCornerRadius,
    });
    if (!resolved.supported && resolved.code === 'not-rectangle') return null;
    return resolved;
  }
  function cornerStatusPill(text, x, y, scale, state, guard = '', detail = '') {
    const lines = detail ? [text, detail] : [text],
      width = Math.max(96, Math.ceil(Math.max(...lines.map((line) => line.length)) * 6.2 + 20)),
      height = lines.length === 1 ? 18 : 34;
    return `<g class="corner-status ${state}" data-corner-status="${esc(state)}"${guard ? ` data-corner-guard="${esc(guard)}"` : ''} pointer-events="none" transform="translate(${x} ${y})"><g transform="scale(${1 / scale})"><rect x="0" y="${-height}" width="${width}" height="${height}" rx="${height / 2}"/>${lines.map((line, index) => `<text x="9" y="${-height + 12 + index * 13}">${esc(line)}</text>`).join('')}</g></g>`;
  }
  function cornerOverlay(result = null) {
    const resolved = cornerHandleContext(displayLayer(), result);
    if (!resolved) return '';
    const scale = canvasScale();
    if (!resolved.supported) {
      if (
        resolved.code !== 'transform-route' ||
        !resolved.rectangle ||
        !resolved.center ||
        !resolved.size
      )
        return '';
      const x0 = resolved.center[0] - resolved.size[0] / 2,
        y0 = resolved.center[1] - resolved.size[1] / 2,
        pillX = Math.max(4 / scale, x0),
        pillY = y0 - 18 / scale < 2 ? y0 + 26 / scale : y0 - 8 / scale;
      return `<g class="corner-controls readonly" data-corner-node="${esc(resolved.nodeId)}" data-corner-layer="${esc(resolved.layerId)}" data-corner-editable="false" aria-label="Rectangle corner handles unavailable">${cornerStatusPill('Live corners unavailable · Transform downstream', pillX, pillY, scale, 'readonly', 'transform-route')}</g>`;
    }
    const center = resolved.center,
      size = resolved.size,
      x0 = center[0] - size[0] / 2,
      y0 = center[1] - size[1] / 2,
      effective = cornerRadiusText(resolved.effectiveRadius);
    if (!resolved.handles.length && resolved.editable) return '';
    const rotations = {
        'top-left': 0,
        'top-right': 90,
        'bottom-right': 180,
        'bottom-left': 270,
      },
      handles = resolved.handles
        .map((handle) => {
          const [x, y] = handle.position,
            readonly = !handle.editable,
            hint = readonly
              ? `Corner radius · Read-only: ${handle.reason}`
              : 'Corner radius · Drag inward to round; Esc cancels',
            label =
              handle.id === 'top-left'
                ? `<text class="corner-handle-label" x="13" y="4">Radius ${esc(effective)}</text>`
                : '';
          return `<g class="corner-handle ${esc(handle.id)}${readonly ? ' readonly' : ''}" data-corner-handle="${esc(handle.id)}" data-corner-node="${esc(resolved.nodeId)}" data-corner-layer="${esc(resolved.layerId)}" data-corner-editable="${handle.editable}" aria-label="${esc(`${handle.label}${readonly ? ' (read-only)' : ''}`)}" transform="translate(${x} ${y})"><title>${esc(hint)}</title><g transform="scale(${1 / scale})"><circle class="corner-handle-hit" r="14"/><circle class="corner-handle-ring" r="7"/><path class="corner-handle-glyph" d="M-3 -3 V0 M-3 -3 H0" transform="rotate(${rotations[handle.id] || 0})"/>${label}</g></g>`;
        })
        .join('');
    let pillX = Math.max(4 / scale, x0),
      pillHeight = resolved.editable ? 18 : 34,
      pillTop = y0 - (pillHeight + 8) / scale;
    if (pillTop < 2 / scale) pillTop = y0 + 8 / scale;
    let pillY = pillTop + pillHeight / scale,
      status = '';
    if (!resolved.editable) {
      const clamped =
        resolved.cornerRadius > resolved.maxRadius
          ? ` · clamped to ${cornerRadiusText(resolved.maxRadius)}`
          : '';
      status = cornerStatusPill(
        `Corner radius ${cornerRadiusText(resolved.cornerRadius)}${clamped}`,
        pillX,
        pillY,
        scale,
        'readonly',
        '',
        `Read-only · ${resolved.reason}`,
      );
    } else if (ctx.drag?.type === 'corner-handle' && ctx.drag.nodeId === resolved.nodeId) {
      status = cornerStatusPill(
        `Corner radius ${cornerRadiusText(resolved.cornerRadius)} / ${cornerRadiusText(resolved.maxRadius)}`,
        pillX,
        pillY,
        scale,
        'editable',
      );
    }
    return `<g class="corner-controls${resolved.editable ? '' : ' readonly'}" data-corner-overlay data-corner-source="${esc(resolved.source)}" data-corner-node="${esc(resolved.nodeId)}" data-corner-layer="${esc(resolved.layerId)}" data-corner-editable="${resolved.editable}" data-corner-reason="${esc(resolved.reason || '')}" data-corner-radius="${resolved.cornerRadius}" data-corner-max="${resolved.maxRadius}" aria-label="Rectangle corner handles">${status}${handles}</g>`;
  }
  function canvasOverlay(n, result) {
    if (ctx.canvasTextEdit) return canvasTextOverlay(result);
    if (ctx.characterEdit) return characterOverlay(result);
    const gradient = gradientOverlay();
    if (ctx.artworkTarget) {
      return (
        [...ctx.artworkSelection]
          .map((id) => {
            const l = ctx.history.doc.layers.find((l) => l.id === id);
            if (!l || !layerShown(l)) return '';
            const r =
              id === ctx.activeLayer ? result : evaluate(l, ctx.fonts, ctx.history.doc.imageAssets);
            if (
              !r.path ||
              (r.path.kind !== 'image' && !r.path.contours.some((c) => c.points.length))
            )
              return '';
            const b = pathBounds(r.path);
            return `<rect class="guide artwork-selection" data-artwork-selection="${esc(id)}" x="${b[0][0]}" y="${b[1][0]}" width="${b[0][2] - b[0][0]}" height="${b[1][2] - b[1][0]}" stroke-dasharray="5 4"/>`;
          })
          .join('') +
        gradient +
        cornerOverlay(result) +
        textWrapResizeOverlay(result)
      );
    }
    if (!n || !layerShown(current()) || n.bypassed) return '';
    if (isGradientFill(n)) return gradient;
    if (n.type === 'Tangent Path') {
      if (ctx.tool === 'pen') return '';
      const doc = displayDocument();
      return tangentCanvasOverlay(n, result, {
        selectedId: selectedTangentCircle(n),
        scale: canvasScale(),
        locked: current().locked,
        width: doc.width,
        height: doc.height,
        snap: ctx.drag?.type === 'tangent-circle' ? ctx.drag.snapGuide : null,
        esc,
      });
    }
    let path;
    try {
      const direct = directPointContext(n);
      if (direct && !direct.supported) return '';
      path = direct?.path || result.run(n.id);
    } catch {
      return '';
    }
    const controller = positionController(n);
    if (controller) {
      const { key, kind, label } = controller,
        q = n.params[key],
        readonly = current().locked || q.locked || q.source || q.expression;
      return `<g class="position-marker ${kind}-marker ${readonly ? 'readonly' : ''}" data-position-handle="${n.id}" data-${kind}-handle="${n.id}" transform="translate(${path[0]} ${path[1]})" aria-label="${esc(nodeDisplayName(n))} ${label} handle${readonly ? ' (read-only)' : ''}"><title>${esc(nodeDisplayName(n))} · ${label}${readonly ? ' · Locked or driven by an input' : ' · Drag to move; Alt bypasses snap'}</title><g class="position-marker-size ${kind}-marker-size">${kind === 'vector' ? '<polygon points="0,-12 12,0 0,12 -12,0"/><text x="16" y="-12">Vector XY</text>' : '<circle r="11"/>'}<path d="M-8 0H8 M0-8V8"/></g></g>`;
    }
    if (path?.kind === 'image')
      return (
        `<rect class="guide" x="${path.position[0]}" y="${path.position[1]}" width="${path.size[0]}" height="${path.size[1]}" stroke-dasharray="5 4"/>` +
        nodeStageMoveMarker(n, path)
      );
    if (
      ['Composition Reference', 'SVG'].includes(n.type) ||
      (n.type === 'Transform' && n.paintMode)
    )
      return (
        `<path class="guide" d="${esc(pathData(path))}" stroke-dasharray="5 4"/>` +
        nodeStageMoveMarker(n, path) +
        (n.type === 'Transform' ? transformOverlay(n, result) : '')
      );
    if (outputType(n) !== 'Path') return '';
    let out =
      ctx.tool === 'direct'
        ? `<path class="guide" d="${esc(pathData(path))}" stroke-dasharray="5 4"/>`
        : `<path class="node-stage-hit" data-node-stage-move="${n.id}" data-node-stage-layer="${current().id}" d="${esc(pathData(path))}"/><path class="guide" d="${esc(pathData(path))}" stroke-dasharray="5 4"/>` +
          nodeStageMoveMarker(n, path);
    const insertionPreview =
      ctx.drag?.type === 'path-insert'
        ? !ctx.drag.cancelled && ctx.drag.payload.nodeId === n.id
          ? ctx.drag
          : null
        : ctx.tool === 'pen' &&
            !ctx.penDraft &&
            ctx.penSegmentHover?.nodeId === n.id &&
            ctx.penSegmentHover.revision === ctx.session.state.expectedRevision
          ? ctx.penSegmentHover
          : null;
    if (insertionPreview) {
      const [x, y] = insertionPreview.position,
        r = 5 / canvasScale();
      out += `<g pointer-events="none" class="guide"><circle cx="${x}" cy="${y}" r="${r}"/><path d="M${x - r} ${y}H${x + r} M${x} ${y - r}V${y + r}"/></g>`;
    }
    if (['Curve', 'Multi Path', 'Path Remap'].includes(n.type)) {
      const scale = canvasScale(),
        focused = [
          ...selectedPointIds(n),
          ...[ctx.pointFocus, ctx.pointHover]
            .filter((t) => t?.nodeId === n.id)
            .map((t) => t.pointId),
        ];
      for (const target of pointControlTargets(path, scale, focused)) {
        const [x, y] = target.position,
          key = target.key,
          selectedPoint =
            selectedPointIds(n).includes(target.pointId) ||
            (ctx.pointFocus?.nodeId === n.id && ctx.pointFocus?.pointId === target.pointId);
        const attrs = `data-point="${target.pointId}"${key === 'position' ? '' : ` data-handle="${key}"`}`;
        if (key !== 'position') {
          const p = path.contours.flatMap((c) => c.points).find((p) => p.id === target.pointId);
          out += `<line class="guide" x1="${p.position[0]}" y1="${p.position[1]}" x2="${x}" y2="${y}"/>`;
        }
        out += `<circle class="point-hit" ${attrs} cx="${x}" cy="${y}" r="${target.radius / scale}"/><circle class="${key === 'position' ? 'vertex' : 'handle'} point-marker ${selectedPoint ? 'active' : ''}" ${attrs} cx="${x}" cy="${y}" r="${(key === 'position' ? 3 : 2.5) / scale}"><title>${key === 'position' ? 'Point' : key} · ${target.pointId}</title></circle>`;
      }
    }
    if (n.type === 'Multi Path') {
      const selectedIds = selectedPointIds(n);
      for (const [index, unit] of n.units.entries()) {
        if (!unitPointIds(n, unit).every((id) => selectedIds.includes(id))) continue;
        const contours = path.contours.filter((c) => unit.contours.includes(c.id));
        const bounds = pathBounds({ ...path, contours }),
          x = bounds[0][1],
          y = bounds[1][0] - 12 / canvasScale();
        if (![x, y].every(Number.isFinite)) continue;
        out += `<g class="node-stage-move" data-path-unit-move="${unit.id}" transform="translate(${x} ${y}) scale(${1 / canvasScale()})" aria-label="Move Path ${index + 1}"><title>Drag Path ${index + 1}, including its holes</title><rect x="-8" y="-8" width="16" height="16" rx="3"/><path d="M-5 0H5 M0-5V5"/></g>`;
      }
    }
    if (n.type === 'Transform') out += transformOverlay(n, result);
    out += objectResizeOverlay(n, result);
    out += cornerOverlay(result);
    out += textWrapResizeOverlay(result);
    return out;
  }
  function nodeStageMoveMarker(n, path) {
    if (ctx.penDraft || (path.kind !== 'image' && !path.contours?.some((c) => c.points.length)))
      return '';
    if (
      ![
        'Circle',
        'Ellipse',
        'Rectangle',
        'Polygon',
        'Star',
        'Text',
        'Curve',
        'Multi Path',
        'Transform',
        'Image',
        'Composition Reference',
        'SVG',
      ].includes(n.type)
    )
      return '';
    const b = pathBounds(path),
      x = b[0][1],
      y = b[1][0] - 24 / canvasScale();
    if (![x, y].every(Number.isFinite)) return '';
    return `<g class="node-stage-move" data-node-stage-move="${n.id}" data-node-stage-layer="${current().id}" transform="translate(${x} ${y}) scale(${1 / canvasScale()})" aria-label="Move selected node before downstream nodes"><title>Move selected node before downstream nodes</title><rect x="-10" y="-10" width="20" height="20" rx="3"/><path d="M-6 0H6 M0-6V6"/><text x="14" y="4">Move node stage</text></g>`;
  }
  function canvasTextContext(result = ctx.renderEvaluation) {
    // Geometry must read the displayed draft; current() deliberately owns committed authoring targets.
    if (!ctx.canvasTextEdit || !result?.path || displayLayer().id !== ctx.canvasTextEdit.layerId)
      return null;
    const n = displayLayer().nodes.find((n) => n.id === ctx.canvasTextEdit.nodeId);
    if (!n) return null;
    const occurrence =
      characterOccurrences(result.path).find((o) => o.route === ctx.canvasTextEdit.route) ||
      ctx.canvasTextEdit.occurrence;
    const defaults = {
      ...result.textDefaults(n.id),
      position: result.objectResizeState(n.id).position,
    };
    return {
      n,
      defaults,
      geometry: textEditGeometry(n, result.textLayout(n.id), occurrence, ctx.fonts, defaults),
    };
  }
  function canvasTextOverlay(result) {
    const context = canvasTextContext(result),
      input = app.querySelector('.canvas-text-editor');
    if (!context || !input) return '';
    const { selectionStart: start, selectionEnd: end } = input;
    const caretIndex = input.selectionDirection === 'backward' ? start : end;
    const caret =
      context.geometry.carets.filter((c) => c.index <= caretIndex).at(-1) ||
      context.geometry.carets[0];
    const selectedRanges = context.geometry.selections.filter(
      (g) => g.end > start && g.start < end,
    );
    return `<g class="canvas-text-selection" aria-hidden="true">${selectedRanges.map((g) => `<polygon points="${g.points.map((p) => p.join(',')).join(' ')}"/>`).join('')}${caret ? `<path class="canvas-text-caret" data-caret-index="${caret.index}" d="M${caret.points[0].join(' ')}L${caret.points[1].join(' ')}"/>` : ''}</g>`;
  }
  function canvasSelectionHintMarkup(n, l, move) {
    if (ctx.tool === 'eyedropper')
      return '<div class="canvas-selection-hint"><span>Eyedropper</span><span aria-hidden="true">·</span><span>Click fill · Shift-click stroke</span></div>';
    if (ctx.tool !== 'pen' && ctx.artworkTarget) {
      const target =
        ctx.artworkSelection.size > 1 ? `${ctx.artworkSelection.size} selected` : esc(l.name);
      const operation =
        move && !move.supported && move.reason
          ? `<details class="canvas-move-details"><summary aria-label="Move artwork availability">Move artwork</summary><p>${esc(move.reason)}</p></details>`
          : '<span>Move artwork</span>';
      return `<div class="canvas-selection-hint"><span class="canvas-hint-target" title="${target}">Artwork · ${target}</span><span aria-hidden="true">·</span>${operation}</div>`;
    }
    return `<div class="canvas-selection-hint">${ctx.tool === 'pen' ? 'Pen' : n ? `Node · ${esc(nodeDisplayName(n))}${n.type === 'Transform' ? ' · Selected Transform output' : ''}${ctx.selection.size > 1 ? ` + ${ctx.selection.size - 1} generators` : ``} · ${esc(l.name)}${l.locked ? ' · Locked' : ''}` : 'Select artwork'}</div>`;
  }
  function layerShape(l, path) {
    return renderElement(
      path,
      { ...l, name: l.id },
      ctx.history.doc.imageAssets,
      `class="shape ${l.guide ? 'guide-layer-shape' : ''}"`,
      `nect-gradient-${ctx.history.doc.layers.indexOf(l)}`,
    );
  }
  function positionController(n) {
    if (n?.type === 'Null') return { key: 'position', kind: 'null', label: 'Position' };
    if (n?.type === 'Vector' && n.canvasPositionHandle === true)
      return { key: 'value', kind: 'vector', label: 'Value as canvas position' };
    return null;
  }
  function measureStageElement() {
    return document.querySelector('.canvas-stage');
  }
  function ensureMeasureOverlay() {
    const stage = measureStageElement();
    if (!stage) return null;
    let overlay = stage.querySelector('[data-measure-overlay]');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'measure-overlay';
      overlay.setAttribute('data-measure-overlay', 'true');
      overlay.setAttribute('aria-hidden', 'true');
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'measure-guides');
      svg.setAttribute('aria-hidden', 'true');
      const chips = document.createElement('div');
      chips.setAttribute('class', 'measure-chips');
      overlay.append(svg, chips);
      stage.appendChild(overlay);
    }
    return overlay;
  }
  function measureScreenGeometry() {
    const stage = measureStageElement(),
      svg = document.querySelector('.artboard');
    if (!stage || !svg) return null;
    const ctm = svg.getScreenCTM?.();
    const rect = stage.getBoundingClientRect?.() || { left: 0, top: 0, width: 0, height: 0 };
    return {
      ctm: ctm || { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 },
      stageRect: {
        left: rect.left || 0,
        top: rect.top || 0,
        width: rect.width || 0,
        height: rect.height || 0,
      },
      toStage(x, y, matrix) {
        const m = matrix || this.ctm;
        return [
          x * m.a + y * m.c + m.e - this.stageRect.left,
          x * m.b + y * m.d + m.f - this.stageRect.top,
        ];
      },
    };
  }
  function positionMeasureChip(chip, left, top, stageRect) {
    const width = chip.offsetWidth || Math.max(48, chip.textContent.length * 6.4 + 16),
      height = chip.offsetHeight || 22,
      maxLeft = stageRect.width > 0 ? Math.max(4, stageRect.width - width - 4) : null,
      maxTop = stageRect.height > 0 ? Math.max(4, stageRect.height - height - 4) : null;
    if (maxLeft !== null) left = Math.min(Math.max(4, left), maxLeft);
    if (maxTop !== null) top = Math.min(Math.max(4, top), maxTop);
    chip.style.left = `${Math.round(left)}px`;
    chip.style.top = `${Math.round(top)}px`;
  }
  function paintMeasureOverlay() {
    const stage = measureStageElement();
    if (!stage) return;
    const dragModel = ctx.measureDragModel,
      hoverModel = ctx.measureHoverModel,
      existing = stage.querySelector('[data-measure-overlay]');
    if (!dragModel && !hoverModel) {
      existing?.remove();
      return;
    }
    const overlay = ensureMeasureOverlay();
    if (!overlay) return;
    const geometry = measureScreenGeometry();
    if (!geometry) return;
    const svg = overlay.querySelector('.measure-guides'),
      chips = overlay.querySelector('.measure-chips');
    svg.replaceChildren();
    chips.replaceChildren();
    if (dragModel) {
      overlay.setAttribute('data-measure-mode', 'drag');
      const chip = document.createElement('div');
      chip.setAttribute('class', 'measure-chip measure-chip-drag');
      chip.setAttribute('data-measure-chip', 'drag');
      chip.textContent = dragModel.text;
      chips.appendChild(chip);
      const pointerX = dragModel.clientX - geometry.stageRect.left,
        pointerY = dragModel.clientY - geometry.stageRect.top,
        chipWidth = chip.offsetWidth || Math.max(48, chip.textContent.length * 6.4 + 16),
        chipHeight = chip.offsetHeight || 24;
      let left = pointerX + 16,
        top = pointerY + 18;
      if (geometry.stageRect.width > 0 && left + chipWidth > geometry.stageRect.width - 4)
        left = pointerX - chipWidth - 16;
      if (geometry.stageRect.height > 0 && top + chipHeight > geometry.stageRect.height - 4)
        top = pointerY - chipHeight - 16;
      positionMeasureChip(chip, left, top, geometry.stageRect);
      return;
    }
    overlay.setAttribute('data-measure-mode', hoverModel.kind);
    const svgNS = 'http://www.w3.org/2000/svg';
    for (const outline of hoverModel.outlines || []) {
      const a = geometry.toStage(outline.rect.x, outline.rect.y),
        b = geometry.toStage(
          outline.rect.x + outline.rect.width,
          outline.rect.y + outline.rect.height,
        );
      const rect = document.createElementNS(svgNS, 'rect');
      rect.setAttribute('class', `measure-outline measure-outline-${outline.role}`);
      rect.setAttribute('data-measure-outline', outline.role);
      rect.setAttribute('x', String(Math.min(a[0], b[0])));
      rect.setAttribute('y', String(Math.min(a[1], b[1])));
      rect.setAttribute('width', String(Math.abs(b[0] - a[0])));
      rect.setAttribute('height', String(Math.abs(b[1] - a[1])));
      rect.setAttribute('pointer-events', 'none');
      svg.appendChild(rect);
    }
    for (const guide of hoverModel.guides || []) {
      const a = geometry.toStage(guide.from[0], guide.from[1]),
        b = geometry.toStage(guide.to[0], guide.to[1]);
      const group = document.createElementNS(svgNS, 'g');
      group.setAttribute('class', 'measure-guide');
      group.setAttribute('data-measure-guide', guide.id);
      for (const cls of ['measure-guide-halo', 'measure-guide-line']) {
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('class', cls);
        line.setAttribute('x1', String(a[0]));
        line.setAttribute('y1', String(a[1]));
        line.setAttribute('x2', String(b[0]));
        line.setAttribute('y2', String(b[1]));
        line.setAttribute('vector-effect', 'non-scaling-stroke');
        line.setAttribute('pointer-events', 'none');
        group.appendChild(line);
      }
      svg.appendChild(group);
    }
    for (const chipModel of hoverModel.chips || []) {
      const chip = document.createElement('div');
      chip.setAttribute('class', 'measure-chip');
      chip.setAttribute('data-measure-chip', chipModel.id);
      chip.textContent = chipModel.text;
      chips.appendChild(chip);
      const anchor = geometry.toStage(chipModel.x, chipModel.y),
        width = chip.offsetWidth || Math.max(48, chipModel.text.length * 6.4 + 16),
        height = chip.offsetHeight || 22;
      let left = anchor[0] - width / 2,
        top;
      if (chipModel.placement === 'above') top = anchor[1] - height - 8;
      else if (chipModel.placement === 'below') top = anchor[1] + 8;
      else top = anchor[1] - height / 2;
      positionMeasureChip(chip, left, top, geometry.stageRect);
    }
  }

  return {
    gridOverlay,
    gridPanel,
    layoutPanel,
    guidesPanel,
    angledGridDisplay,
    updateAngledGridView,
    layoutOverlay,
    guideLine,
    guidesOverlay,
    characterOverlay,
    wrapResizeContext,
    textWrapResizeOverlay,
    objectResizeContext,
    objectResizeOverlay,
    transformContext,
    transformOverlay,
    gradientHandleContext,
    gradientOverlay,
    syncGradientParameterControls,
    syncCornerRadiusControls,
    cornerHandleContext,
    cornerStatusPill,
    cornerOverlay,
    canvasOverlay,
    nodeStageMoveMarker,
    canvasTextContext,
    canvasTextOverlay,
    canvasSelectionHintMarkup,
    layerShape,
    positionController,
    measureStageElement,
    ensureMeasureOverlay,
    measureScreenGeometry,
    positionMeasureChip,
    paintMeasureOverlay,
  };
}
