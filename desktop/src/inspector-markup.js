// Read-only inspector and node markup: node controls, nodeHTML, inspectorMarkup, quick properties and panel rows.
// Depends one-way on inspector-fields.js; app state is injected through ctx and main.js is never imported.
import { createInspectorFields } from './inspector-fields.js';
import {
  outputType,
  outputPorts,
  isTransform,
  booleanPendingInputKey,
  bypassContract,
  activeParameters,
  textPathTargets,
  vectorReferenceTargets,
  referenceTarget,
  operationOptions,
  characterPairFromIds,
  parameter,
  hasEmptyOutput,
  characterIdsInRange,
  createCharacterPositions,
  characterOccurrences,
  inverseCharacterDelta,
} from './core.js';
import { desktop } from './storage.js';
import { wrapExtent } from './text-wrap.js';
import {
  fontChoiceControls,
  fontImportControls,
  textOutlineActions,
} from './font-choice-inspector.js';
import { hasDotControls } from './dither-controls.js';
import { repeaterControls } from './repeater.js';
import { textFeatureReason, standardLigatureSupport } from './opentype-features.js';
import { sameFontFace, FONT_FILE_IMPORT_REQUIRED } from './font-choice-ui.js';
import { osFontAvailability } from './os-font-catalog.js';
import { STROKE_MARKERS, STROKE_MARKER_LABELS } from './stroke-markers.js';
import { resolveArtworkQuickControls } from './artwork-quick-controls.js';
import { matchingNamedInstance } from './variable-font/named-instances.js';
import { artworkAlignments } from './artwork-alignment.js';
import { artworkDistributions } from './artwork-distribution.js';
import { artworkGapDistributions } from './artwork-gap-distribution.js';
import { directGeometryUses } from './source-navigation.js';
export function createInspectorMarkup(ctx) {
  const {
    esc,
    current,
    nodeDisplayName,
    nodeTypeLabel,
    privateFontChoice,
    selectedPointIds,
    tangentCircleControls,
    deletionBusy,
    displayLayer,
    alignmentTargets,
    alignmentBusy,
    sourceRoot,
    sameSourceRoot,
    selectedNode,
  } = ctx;
  const fields = createInspectorFields(ctx);
  const {
    booleanInputNote,
    editorParameters,
    booleanField,
    field,
    pointBoundsSummary,
    pointBoundsRow,
    pointDeltaMatches,
    pointAlignmentFields,
    pointSpacingFields,
    pointIntervalFields,
    ownedPointDeltaFields,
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
    remapBatch,
    transformUniformScale,
  } = fields;

  function bypassControl(n, compact = false) {
    const contract = bypassContract(n, current()),
      label = n.bypassed ? 'Restore effect' : 'Bypass effect';
    return `<button class="mini node-bypass ${n.bypassed ? 'active' : ''}" data-bypass="${n.id}" aria-label="${label}: ${esc(nodeDisplayName(n))}" aria-pressed="${!!n.bypassed}" title="${esc(contract.reason)}" ${current().locked || !contract.supported ? 'disabled' : ''}>${compact ? (n.bypassed ? 'Bypassed' : 'Bypass') : label}</button>`;
  }
  function nodeHeader(n) {
    return `<div class="node-head"><button class="node-collapse" data-collapse="${n.id}" aria-expanded="${!n.collapsed}" aria-label="Toggle ${esc(nodeDisplayName(n))} node details" title="${n.collapsed ? 'Expand' : 'Collapse'} node">${n.collapsed ? '▸' : '▾'}</button>${ctx.nameEdit?.nodeId === n.id && ctx.nameEdit.layerId === current().id ? nameInput('node', n.id) : `<strong data-rename-node="${n.id}" tabindex="0" role="button" aria-label="Rename ${esc(nodeDisplayName(n))}" title="Double-click or F2 to rename; right-click for node actions">${esc(nodeDisplayName(n))}</strong>`}<span class="type-tag">${outputType(n) || 'Scalar X/Y'}</span>${outputPorts(
      n,
    )
      .map(
        (port) =>
          `<span class="output-port">${port.label}<button class="socket output" data-source="${n.id}" ${port.id ? `data-source-port="${port.id}"` : ''} aria-label="${esc(n.name + (port.label ? ' ' + port.label : ''))} output" title="${port.type} output${port.id === 'position' ? ': evaluated Text Position, before downstream Transform' : ': drag to a compatible field'}"></button></span>`,
      )
      .join('')}</div>`;
  }
  function compactFields(n) {
    return activeParameters(n)
      .map(([key, q]) => {
        const label =
          n.type === 'Instance on Points'
            ? { path: 'Source', points: 'Points', alignTangent: 'Align Tangent' }[key] || key
            : key;
        return `<div class="field compact-field ${q.source ? 'connected' : ''}" data-node="${n.id}" data-key="${esc(key)}" data-type="${q.type}"><button class="socket ${q.source ? 'input' : 'available-input'}" ${q.source ? '' : 'data-connect-menu'} aria-label="${esc(n.name + ' ' + label)} input" title="${esc(label)} · ${q.type}${q.source ? ' · connected; drag or right-click to disconnect' : ' · connect input'}"></button></div>`;
      })
      .join('');
  }
  function nameInput(kind, id) {
    return `<input class="inline-name" data-rename-name="${id}" aria-label="${kind === 'node' ? 'Node' : kind === 'folder' ? 'Folder' : 'Layer'} name" value="${esc(ctx.nameEdit.value)}" maxlength="100000" spellcheck="false">`;
  }
  function textPathControls(n) {
    const attachment = n.pathAttachment,
      targets = textPathTargets(
        current(),
        n.id,
        ctx.fonts,
        ctx.history.doc.imageAssets,
        ctx.history.doc,
      ),
      value = attachment ? JSON.stringify([attachment.nodeId, attachment.contourId]) : '',
      missing =
        attachment &&
        !targets.some(
          (t) => t.nodeId === attachment.nodeId && t.contourId === attachment.contourId,
        ),
      disabled = current().locked ? 'disabled' : '';
    return `<section class="text-path-controls" aria-label="Type on Path"><h4>Type on Path</h4><label>Explicit path · contour<select data-text-path="${n.id}" aria-label="Type on Path contour" ${disabled}><option value="">Detached (ordinary text)</option>${missing ? `<option value="${esc(value)}" selected disabled>Unavailable: ${esc(attachment.contourId)}</option>` : ''}${targets.map((t) => `<option value="${esc(JSON.stringify([t.nodeId, t.contourId]))}" ${value === JSON.stringify([t.nodeId, t.contourId]) ? 'selected' : ''}>${esc(t.name)} · ${esc(t.contourId)} · ${t.closed ? 'closed' : 'open'}</option>`).join('')}</select></label>${attachment ? `<label>Start unit<select data-text-path-mode="${n.id}" aria-label="Type on Path start unit" ${disabled}>${['distance', 'normalized'].map((mode) => `<option value="${mode}" ${mode === attachment.startMode ? 'selected' : ''}>${mode === 'distance' ? 'Distance px' : 'Normalized (0–1)'}</option>`).join('')}</select></label><label>Start anchor<input type="number" step="any" data-text-path-start="${n.id}" aria-label="Type on Path start" value="${attachment.start}" ${disabled}></label><label class="text-path-reverse"><input type="checkbox" data-text-path-reversed="${n.id}" aria-label="Type on Path reverse" ${attachment.reversed ? 'checked' : ''} ${disabled}>Reverse traversal</label><p class="font-note">Alignment below anchors the full advance span at this start. Position and flat reference controls are retained for detach. Typography reflows advances; character rotation/scale and local XY are applied before tangent projection. Canvas character dragging is unavailable while attached.</p>` : ''}<p class="font-note">One horizontal line on one stable contour. Closed paths wrap once; overflow rejects the edit. Generated/unstable contours and suspended Path Remap edits are unavailable. Detach restores original flat Position, references and character adjustments.</p></section>`;
  }
  function arrangementControls(n) {
    const layout = arrangementLayout(n),
      status = layout?.arrangementStatus,
      eligibility = layout?.arrangementEligibility,
      reason = current().locked ? 'Composition is locked' : eligibility?.reason,
      disabled = current().locked || !eligibility?.eligible;
    return `<section class="character-arrangement" aria-label="Maintain equal ink gaps"><h4>Maintain equal ink gaps</h4><label>Gap · Text-local px<input type="number" min="0" max="100000" step="any" data-scrub-step="1" data-arrangement-gap="${n.id}" aria-label="Maintained ink gap" value="${n.characterArrangement?.gap ?? 10}" ${current().locked ? 'disabled' : ''}></label><button data-arrangement-apply="${n.id}" ${disabled ? 'disabled' : ''}>${n.characterArrangement ? 'Reapply to current text' : 'Apply'}</button>${n.characterArrangement ? `<button data-arrangement-clear="${n.id}" ${current().locked ? 'disabled' : ''}>Disable maintained gaps</button>` : ''}<output data-arrangement-status role="status">${esc(status?.suspended ? 'Suspended: ' + status.reason : status?.active ? 'Active · equal ink gaps' : reason || 'Off · Apply to the whole line or column')}</output><p class="font-note">Text-local ink gaps; downstream effects may change visible spacing. Font and size remain editable. Maintained ink gaps control spacing; disable to edit tracking, kerning or axial positions. Disable restores authored positions and may move letters.</p></section>`;
  }
  function openTypeControls(n) {
    const reason = textFeatureReason(n, ctx.fonts[n.font]),
      supported = !reason && standardLigatureSupport(ctx.fonts[n.font]),
      value = n.fontFeatures === undefined ? '' : n.fontFeatures.liga ? 'on' : 'off';
    return `<div class="field"><label>Standard ligatures (liga)</label><select data-text-ligatures="${n.id}" aria-label="Standard ligatures (liga)" ${current().locked || reason ? 'disabled' : ''}><option value="" ${value === '' ? 'selected' : ''}>Legacy layout</option><option value="off" ${value === 'off' ? 'selected' : ''}>Off</option><option value="on" ${value === 'on' ? 'selected' : ''} ${supported ? '' : 'disabled'}>On</option></select></div><p class="font-note" data-text-feature-status>${esc(reason || (supported ? 'Latin standard ligatures only. Joined glyphs use Graph Text editing; character and Canvas caret editing require ligatures Off. Other OpenType tags are unsupported.' : 'This font has no supported Latin liga lookup. Other OpenType tags are unsupported.'))}</p>`;
  }
  function variableControls(n) {
    const metadata = ctx.fonts[n.font]?.nectVariable,
      axes = metadata?.axes,
      selectedInstance = metadata ? matchingNamedInstance(metadata, n.variation?.axes) : -1,
      instances = metadata?.namedInstances || [];
    const presets = instances.length
      ? `<div class="field"><label>Named instance</label><select data-variable-instance="${n.id}" aria-label="Variable named instance"><option value="" ${selectedInstance < 0 ? 'selected' : ''} disabled>Custom axes</option>${instances.map((instance, index) => `<option value="${index}" ${selectedInstance === index ? 'selected' : ''}>${esc(instance.name)}</option>`).join('')}</select></div>`
      : '';
    return `${
      axes
        ? `<p class="font-note">Experimental variable font: whole, single-line horizontal Latin text only. No wrap, path, vertical, character overrides or maintained arrangement. Axis changes are prepared before commit; Escape cancels pending work.</p>${presets}${Object.entries(
            axes,
          )
            .map(
              ([tag, range]) =>
                `<div class="field"><label>${esc(tag)} (${range.min}–${range.max}; default ${range.default})</label><input type="number" step="any" min="${range.min}" max="${range.max}" value="${n.variation?.axes[tag] ?? range.default}" data-variable-axis="${esc(tag)}" data-variable-node="${n.id}" aria-label="Variable axis ${esc(tag)}"></div>`,
            )
            .join('')}`
        : ''
    }`;
  }
  function desktopAxisControls(n) {
    const axes = n.osFont.axes || [];
    if (!axes.length)
      return n.osFont.version === 2
        ? `<button class="mini" data-load-os-axes="${n.id}">Check variable axes</button>`
        : '';
    const field = (a) =>
      `<label>${esc(a.name)} (${esc(a.tag)})<input type="number" step="any" min="${a.min}" max="${a.max}" value="${a.value}" data-os-axis="${esc(a.tag)}" data-os-node="${n.id}" aria-label="Windows Text axis ${esc(a.tag)}"></label>`;
    return `<fieldset><legend>Variable axes${axes.some((a) => a.value !== a.baseValue) ? ' · Custom' : ''}</legend>${axes
      .filter((a) => !a.hidden)
      .map(field)
      .join('')}${
      axes.some((a) => a.hidden)
        ? `<details><summary>More axes</summary>${axes
            .filter((a) => a.hidden)
            .map(field)
            .join('')}</details>`
        : ''
    }<button class="mini" data-reset-os-axes="${n.id}">Reset to font defaults</button></fieldset>`;
  }
  function desktopTypographyControls(n) {
    if (![2, 3, 4, 5].includes(n.osFont?.version)) return '';
    const disabled = !desktop || current().locked || n.locked || ctx.osTextDrafts.has(n.id);
    return `<fieldset class="native-text-typography" ${disabled ? 'disabled' : ''}><legend>Typography</legend>${[
      ['size', 'Size', n.params.size.value],
      ['tracking', 'Tracking', n.params.letterSpacing.value],
      ['lineSpacing', 'Line spacing', n.params.lineSpacing.value],
    ]
      .map(
        ([key, label, value]) =>
          `<label><span>${label}</span><input type="number" step="any" value="${value}" data-os-setting="${key}" data-os-node="${n.id}" aria-label="Windows Text ${label}"></label>`,
      )
      .join(
        '',
      )}<label class="native-text-toggle"><input type="checkbox" data-os-setting="kerning" data-os-node="${n.id}" ${n.kerning !== false ? 'checked' : ''}><span>Kerning</span></label><label class="native-text-toggle"><input type="checkbox" data-os-setting="ligatures" data-os-node="${n.id}" ${n.osFont.outline.ligatures ? 'checked' : ''}><span>Standard ligatures</span></label><label><span>Alignment</span><select data-os-setting="alignment" data-os-node="${n.id}">${['start', 'center', 'end'].map((a) => `<option ${n.alignment === a ? 'selected' : ''}>${a}</option>`).join('')}</select></label><label><span>Writing mode</span><select data-os-setting="writingMode" data-os-node="${n.id}">${[
      ['horizontal-tb', 'Horizontal'],
      ['vertical-rl', 'Vertical'],
    ]
      .map(
        ([value, label]) =>
          `<option value="${value}" ${n.writingMode === value ? 'selected' : ''}>${label}</option>`,
      )
      .join(
        '',
      )}</select></label>${desktopAxisControls(n)}<label><span>Line composition</span><select data-os-wrap="${n.id}" aria-label="Windows Text wrap mode">${wrapModeOptions(n)}</select></label>${n.textWrap ? `<label><span>Wrap ${n.writingMode === 'vertical-rl' ? 'height' : 'width'} px</span><input type="number" step="any" min="0.01" max="100000" data-os-wrap-width="${n.id}" aria-label="Windows Text wrap ${n.writingMode === 'vertical-rl' ? 'height' : 'width'}" value="${wrapExtent(n.textWrap)}"></label>` : ''}<p class="font-note">Long unbreakable groups may overflow.</p>${n.osFont.outline.wrapOverflow ? '<p role="status">Wrap overflow · all artwork retained</p>' : ''}</fieldset>`;
  }
  function textControls(n) {
    if (n.type !== 'Text') return '';
    if (n.osFont) {
      const draft = ctx.osTextDrafts.get(n.id),
        availability = n.osFont.source
          ? privateFontChoice(n.osFont.source) &&
            sameFontFace(privateFontChoice(n.osFont.source).face, n.osFont.face)
            ? 'Font file attached for this session'
            : 'Font file missing; reattach the same file to edit text or font settings. Saved appearance is retained.'
          : osFontAvailability(n.osFont, {
              ...ctx.osFontCatalog,
              desktop,
              pending: ctx.osFontCatalogPending,
            });
      return `<div class="text-controls"><div class="field"><label>Text</label><textarea rows="3" data-os-text="${n.id}" aria-label="Text content" ${current().locked || n.locked ? 'disabled' : ''}>${esc(draft?.value ?? n.text)}</textarea></div><button class="mini" data-apply-os-text="${n.id}" ${draft?.pending ? 'disabled' : ''}>Apply text</button><button class="mini" data-cancel-os-text="${n.id}">Cancel text edit</button>${fontChoiceControls(n, { assets: ctx.history.doc.fontAssets, locked: current().locked, status: availability, desktop })}${desktopTypographyControls(n)}${fontImportControls(n, { locked: current().locked, desktop })}${textOutlineActions(n, { locked: current().locked })}</div>`;
    }
    return `<div class="text-controls"><div class="field"><label>Text</label><textarea rows="3" data-text="${n.id}" aria-label="Text content">${esc(n.text)}</textarea></div><button class="mini" data-style-text-range="${n.id}" ${current().locked ? 'disabled' : ''}>Style selected text</button><button class="mini" data-kern-text-cursor="${n.id}" ${maintainedAxis(n) !== null || current().locked ? 'disabled' : ''}>Kerning at cursor</button><p class="font-note">Highlight text above, then Style selected text. Or use Character position to select on the canvas. Font and size below are defaults; selected-character overrides stay in place.</p>${fontChoiceControls(n, { assets: ctx.history.doc.fontAssets, locked: current().locked, desktop })}${variableControls(n)}${openTypeControls(n)}${fontImportControls(n, { locked: current().locked, desktop })}${textOutlineActions(n, { locked: current().locked })}${arrangementControls(n)}${textPathControls(n)}${wrapControls(n)}${leadingControls(n)}<div class="field"><label>Writing</label><select data-writing-mode="${n.id}" aria-label="Writing direction"><option value="horizontal-tb" ${n.writingMode !== 'vertical-rl' ? 'selected' : ''}>Horizontal →</option><option value="vertical-rl" ${n.writingMode === 'vertical-rl' ? 'selected' : ''}>Vertical ↓ / columns ←</option></select></div><div class="field"><label>Position reference ${n.writingMode === 'vertical-rl' ? 'Y' : 'X'}</label><select data-text-alignment="${n.id}" aria-label="Text alignment">${['start', 'center', 'end'].map((v, i) => `<option value="${v}" ${(n.alignment || 'start') === v ? 'selected' : ''}>${(n.writingMode === 'vertical-rl' ? ['Top', 'Center', 'Bottom'] : ['Left', 'Center', 'Right'])[i]}</option>`).join('')}</select></div><div class="field"><label>Reference bounds</label><select data-reference-bounds="${n.id}" aria-label="Text reference bounds">${['visible', 'advance'].map((v) => `<option value="${v}" ${(n.referenceBounds || 'advance') === v ? 'selected' : ''}>${v === 'visible' ? 'Visible outline' : 'Advance (legacy)'}</option>`).join('')}</select></div><div class="field"><label>Position reference ${n.writingMode === 'vertical-rl' ? 'X' : 'Y'}</label><select data-cross-alignment="${n.id}" aria-label="Text cross-axis reference">${['origin', 'start', 'center', 'end'].map((v, i) => `<option value="${v}" ${(n.crossAlignment || 'origin') === v ? 'selected' : ''}>${(n.writingMode === 'vertical-rl' ? ['First column center', 'Left', 'Center', 'Right'] : ['First baseline', 'Top', 'Center', 'Bottom'])[i]}</option>`).join('')}</select></div><div class="field"><label>Automatic font kerning (horizontal)</label><input type="checkbox" data-text-kerning="${n.id}" aria-label="Text kerning" ${maintainedAxis(n) !== null ? 'disabled' : ''} ${n.kerning !== false ? 'checked' : ''}></div><p class="font-note">Position reference holds each line/column’s chosen visible edge, or legacy advance including spaces. Cross-axis edges use the whole visible block. letterSpacing: inherited tracking in px. lineSpacing: auto-leading factor; ignored by manual leading. Enter starts a hard line or column. Wrap width adds derived horizontal lines without changing the source text. Changing a reference keeps Position fixed and moves the outline; font and size changes keep the chosen reference fixed.</p><p class="font-note">Position OUT is the evaluated Vector2 at this reference, before downstream Transform. Connect it to another Position, or Separate X/Y and Combine to keep one axis independent. Add Vector Math for an offset. Move or snap the source Text; connected followers do not edit it.</p></div>`;
  }
  function multiPathControls(n) {
    if (n.type !== 'Multi Path') return '';
    return `<section aria-label="Contained path units"><h4>Path units</h4><p class="font-note">Select a unit, then drag its move marker or a selected anchor to move its outline and holes together. Shift selects additional units. Arrow buttons move one unit by 1 px. Edit individual anchors normally; Alt-click creates Bézier handles and Alt-drag pulls them out. Use Subdivide Path to add points.</p>${n.units
      .map(
        (unit, i) =>
          `<div><button class="mini" data-path-unit="${unit.id}" data-node="${n.id}" aria-pressed="${unitPointIds(n, unit).every((id) => selectedPointIds(n).includes(id))}">Path ${i + 1}</button>${[
            ['←', -1, 0],
            ['→', 1, 0],
            ['↑', 0, -1],
            ['↓', 0, 1],
          ]
            .map(
              ([label, x, y]) =>
                `<button class="mini" data-move-path-unit="${unit.id}" data-node="${n.id}" data-delta="${x},${y}" aria-label="Move Path ${i + 1} ${label} 1 px" ${current().locked ? 'disabled' : ''}>${label}</button>`,
            )
            .join('')}</div>`,
      )
      .join('')}</section>`;
  }
  function positionReferenceControls(n) {
    if (!['Circle', 'Ellipse', 'Rectangle', 'Polygon', 'Star', 'Image'].includes(n.type)) return '';
    const options = [
      ['origin', n.type === 'Image' ? 'Origin (top left)' : 'Origin (construction center)'],
    ];
    for (const y of ['top', 'middle', 'bottom'])
      for (const x of ['left', 'center', 'right']) options.push([`${x}-${y}`, `${y} / ${x}`]);
    return `<div class="field"><label>Position reference</label><select data-position-reference="${n.id}" aria-label="Object Position reference">${options.map(([value, label]) => `<option value="${value}" ${(n.positionReference || 'origin') === value ? 'selected' : ''}>${label}</option>`).join('')}</select></div><p class="font-note">Bounds exclude stroke. Position stays fixed when the reference or size changes.${n.type === 'Image' ? ' Image bounds include transparent pixels.' : ''}</p>`;
  }
  function referenceControls(n, result, compact = false) {
    if (n.type === 'SVG') {
      const source = ctx.history.doc.layers.find(
        (l) => l.id === n.compositionReference?.compositionId,
      );
      const consumers = source
        ? ctx.history.doc.layers
            .flatMap((l) => l.nodes)
            .filter((item) => item.compositionReference?.compositionId === source.id).length
        : 0;
      return `<div class="field"><label>SVG source</label><span>${esc(n.svgAsset.relativePath)}</span></div><div class="field"><label>License</label><span>${esc(n.svgAsset.license || 'Unspecified')}</span></div>${consumers > 1 ? `<p class="font-note">Source edits affect ${consumers} nodes</p>` : ''}${source ? `<button class="mini" data-composition-jump="${esc(source.id)}">Open source</button>` : '<span>Missing SVG source</span>'}`;
    }
    if (n.type === 'Composition Reference') {
      const targetId = n.compositionReference?.compositionId || '',
        source = ctx.history.doc.layers.find((l) => l.id === targetId);
      return `<div class="field"><label>Source Composition</label><select data-composition-target="${n.id}" aria-label="Source Composition" ${current().locked ? 'disabled' : ''}><option value="">Choose Composition…</option>${targetId && !source ? `<option value="${esc(targetId)}" selected disabled>Missing: ${esc(targetId)}</option>` : ''}${ctx.history.doc.layers
        .filter((l) => l.id !== current().id)
        .map(
          (l) =>
            `<option value="${esc(l.id)}" ${l.id === targetId ? 'selected' : ''}>${esc(l.name)}</option>`,
        )
        .join(
          '',
        )}</select></div>${source ? `<button class="mini" data-composition-jump="${esc(source.id)}">Open source</button>` : ''}`;
    }
    if (n.type !== 'Reference') return '';
    const targets = vectorReferenceTargets(current(), n.id),
      value = n.reference ? JSON.stringify([n.reference.nodeId, n.reference.portId]) : '',
      target = targets.find(
        (t) => t.nodeId === n.reference?.nodeId && t.portId === n.reference?.portId,
      );
    let diagnostic = '',
      displayed = '';
    try {
      referenceTarget(current(), n);
      displayed = result
        .run(n.id)
        .map((v) => Number(v.toFixed(3)))
        .join(', ');
    } catch (e) {
      diagnostic = e.message;
    }
    const label = target
      ? `${target.name} · ${target.label}`
      : n.reference
        ? `${n.reference.nodeId} · ${n.reference.portId}`
        : 'No target selected';
    const status = `<p class="font-note reference-source ${diagnostic ? 'reference-error' : ''}" role="status" data-reference-status="${n.id}" title="${esc(n.reference ? n.reference.nodeId + ' / ' + n.reference.portId : '')}">← ${esc(label)}<br>${diagnostic ? esc(diagnostic) : `<output data-reference-value="${n.id}">[${esc(displayed)}] · Vector2</output>`}</p>`;
    const jump = target
      ? `<button class="mini" data-reference-jump="${n.id}" title="Select and reveal the source node">Jump to source</button>`
      : '';
    if (compact) return status + jump;
    return `<div class="field"><label>Vector2 source · same layer</label><button class="mini" data-search-source ${current().locked ? 'disabled' : ''} aria-label="Search reference nodes">Search…</button><select data-reference-target="${n.id}" aria-label="Reference source and output" ${current().locked ? 'disabled' : ''}><option value="" ${!n.reference ? 'selected' : ''}>Choose Vector2 output…</option>${n.reference && !target ? `<option value="${esc(value)}" selected disabled>Missing: ${esc(label)}</option>` : ''}${targets.map((t) => `<option value="${esc(JSON.stringify([t.nodeId, t.portId]))}" ${t === target ? 'selected' : ''}>${esc(t.name + ' · ' + t.label + ' · ' + t.nodeId)}</option>`).join('')}</select></div>${status}${jump}<p class="font-note">Read-only value reference by stable node and output IDs. Rename keeps the link; deleting the source leaves an explicit missing target. Text Position is before downstream Transform. Vector values keep their source meaning; no world-coordinate conversion.</p>`;
  }
  function smoothControls(n) {
    return n.type === 'Smooth Path'
      ? '<p class="font-note">Move points toward their connected neighbors without adding points. Factor 0–1; Iterations 1–50. Keep Endpoints pins open-path ends. Each iteration uses the previous positions simultaneously. Relative Bézier handles stay unchanged; this can shrink or collapse shapes and is not curve fitting. Use Resample Path first for a finer polyline.</p>'
      : '';
  }
  function instancePointsControls(n) {
    return n.type === 'Instance on Points'
      ? '<p class="font-note">Place the source path bounds center on every authored anchor in Points. Luminance to Points supplies per-point size and rotation; these override Align Tangent. Connect any custom Curve, Star, Polygon or other Path as Source. Align Tangent turns the source so its local +X follows the target tangent: outgoing handle B, reverse incoming handle A, then neighboring anchor chords. Curves are not arc-length-sampled; use Resample Path first when even spacing or denser target anchors are wanted. Target groups and curve interiors are ignored. Copies are materialized geometry with bounded output.</p>'
      : '';
  }
  function luminanceControls(n) {
    if (n.type === 'Luminance to Points')
      return '<p class="font-note">Sample Source fill or an embedded PNG into disconnected points with per-point scale and rotation. Connect this Path to Instance on Points: Points, and connect any Curve, Star, Polygon or other Path to its Source. Add Fill afterward. Spacing sets grid-center distance in px independently of motif size. Scale/angle interpolate linearly from white to black after linear-light luminance, alpha over white, Invert and Tone power. Zero scale omits a point. Centers are selected inside the source mask/rectangle, including holes; complete motifs are not clipped to cells or the source, and may overlap. Fill opacity is applied afterward; overlapping groups retain independent alpha. Up to 256 active points, 4096 sampled cells and existing geometry/work limits; reduce density or motif complexity if exceeded. Point attributes are derived, saved through node parameters, and consumed by Instance on Points; other Path operations may discard them. Bypass is unavailable because source paint and point output differ.</p>';
    if (n.type === 'Luminance Instances')
      return '<p class="font-note">Place a Path motif at grid centers inside the source mask or image rectangle. Remapped darkness linearly maps white/black scale and angle endpoints; Invert swaps darkness. Pivot is the whole motif bounds center. Zero scale omits a copy. Partial cells whose center is outside are omitted; whole motifs remain unclipped, preserving cubic handles and groups. Output is an unpainted Path: add Fill or Stroke. Bypass passes the motif unchanged. Up to 256 copies/groups and 100000 points; the shared 4096 sampled-cell cap remains. Filled vector sources must be closed and ungrouped; supported PNG images sample nearest texels in linear light over white. Tone power (0.1–10, default 1) raises darkness to that power after luminance/alpha and Invert: below 1 makes heavier marks, above 1 makes lighter marks. The source paint/image stays unchanged.</p>';

    if (n.type === 'Halftone')
      return '<p class="font-note">Dot shape: Legacy calibrated preserves existing cell-clipped circle-area screening and uses spacing for size. Choose Square, Circle, Polygon or Star for independent maximum size and rotation (polygon sides / star points 3–32; star inner radius ratio 0.05–0.95). Size is square side, circle diameter, or polygon/star outer diameter in px at full darkness; each dimension scales by square root of darkness. Dot spacing is center-to-center px: below maximum size allows overlap, clipped only to the source boundary. Overlaps make opaque black silhouettes with no alpha stacking or smoothing. Cells outside source bounds are not sampled. Limits: 4096 cells, 100000 generated vertices and existing mask work/output budgets; reduce density or shape detail if exceeded. Convert a solid or two-stop gradient fill, or an embedded Image, into black dots. Grid origin sets the top-left document-coordinate corner of cell (0, 0); move it to shift the texture phase without moving the source. Document Y increases downward. Vector luminance uses sRGB stop interpolation; image samples use nearest texels. Both convert to linear light and composite alpha over white. Partial image edge cells clamp to the nearest image texel, and generated marks are clipped to the placed image rectangle (transparent pixels do not define a contour). In Legacy calibrated mode, dot polygon area tracks darkness and each dot is clipped to its cell. Custom shapes are clipped only to the closed source mask. Curves are flattened at about 0.1 document unit. Image processing is limited to supported RGB/RGBA PNGs up to 4 megapixels and the 4096-cell grid cap. Output is not print-calibrated. Vector inputs must be ungrouped and closed; stroke-only inputs are unsupported. Tone power (0.1–10, default 1) raises darkness to that power after luminance/alpha and Invert: below 1 makes heavier marks, above 1 makes lighter marks. The source paint/image stays unchanged.</p>';
    if (n.type === 'Ordered Dither')
      return '<p class="font-note">Convert a solid or two-stop gradient fill, or an embedded Image, to black dots using a fixed Bayer 8×8 threshold pattern. Grid origin sets the top-left document-coordinate corner of cell (0, 0); move it to shift the texture phase without moving the source. Document Y increases downward. Vector gradients interpolate in sRGB; image samples use nearest texels. Both convert to linear light and composite alpha over white. Partial image edge cells clamp to the nearest image texel, and marks clip to the placed image rectangle (transparent pixels do not define a contour). Image processing is limited to supported RGB/RGBA PNGs up to 4 megapixels and the 4096-cell grid cap. Dots are clipped to the closed source mask.  Dot shape selects Square, Circle, Polygon or Star (3–32 sides / points, rotation ±360°, star inner radius ratio 0.05–0.95). Dot size is the square side or circle diameter in document px, independent of Dot spacing (center-to-center px; smaller is denser). Size above spacing overlaps neighboring dots; only the source boundary clips dots. Changing spacing changes the sampling grid, without resizing dots. Circle polygons stay within 0.1 px of the circle. Polygon and Star size is the outer circumcircle diameter. Overlaps are opaque black silhouettes, without alpha stacking or smoothing. Limits: 4096 sampled cells, 100000 generated vertices and existing mask work/output budgets; reduce density or shape detail if exceeded. This is ordered thresholding, not error diffusion; output is not print-calibrated. Vector inputs must be ungrouped and closed; stroke-only inputs are unsupported. Tone power (0.1–10, default 1) raises darkness to that power after luminance/alpha and Invert: below 1 makes heavier marks, above 1 makes lighter marks. The source paint/image stays unchanged.</p>';
    if (n.type === 'Error Diffusion Dither')
      return '<p class="font-note">Floyd–Steinberg error diffusion of a solid or two-stop gradient fill, or an embedded Image, into black dots. Scan left-to-right, top-to-bottom; darkness ≥ 0.5 is black. Residual error goes right 7/16, down-left 3/16, down 5/16, down-right 1/16. Missing neighbors discard error without renormalizing. Dot shape selects Square or Circle. Dot size is the square side or circle diameter in document px, independent of Dot spacing (center-to-center px; smaller is denser). Size above spacing overlaps neighboring dots; only the source boundary clips dots. Changing spacing changes the sampling grid, without resizing dots. Circle polygons stay within 0.1 px of the circle. All bounds cells participate before clipping, including cells outside a vector mask or inside holes. Grid origin sets the top-left corner of cell (0, 0); document Y increases downward. sRGB samples convert to linear light and composite alpha over white. Images use nearest texels, edge clamping and rectangle clipping; supported RGB/RGBA PNGs up to 4 megapixels only. The 4096-cell and existing geometry/work caps apply. Vector inputs must be filled, ungrouped and closed. Output is not print-calibrated. Tone power (0.1–10, default 1) raises darkness to that power after luminance/alpha and Invert: below 1 makes heavier marks, above 1 makes lighter marks. The source paint/image stays unchanged.</p>';
    if (n.type === 'Line Screen')
      return '<p class="font-note">Map sampled darkness from a solid or two-stop gradient fill, or an embedded Image, to centered black stripes on the grid set by Grid origin, the top-left document-coordinate corner of cell (0, 0). Move it to shift texture phase without moving the source; document Y increases downward. Horizontal makes full-cell-width strips; Vertical swaps them. Each strip is a cell-sampled rectangle with thickness darkness × cell pitch, so neighboring cells form stepped variable-width lines. White is empty and black fills the cell. Image samples use nearest texels after sRGB-to-linear conversion and alpha compositing over white; partial image edge cells clamp to the closest texel, then marks clip to the placed rectangle. Only supported RGB/RGBA PNGs up to 4 megapixels are processed; the 4096-cell cap remains. Vector marks clip to the closed source mask. This is not continuous engraving or print-calibrated screening. Vector inputs must be ungrouped and closed; stroke-only inputs are unsupported. Tone power (0.1–10, default 1) raises darkness to that power after luminance/alpha and Invert: below 1 makes heavier marks, above 1 makes lighter marks. The source paint/image stays unchanged.</p>';
    return '';
  }
  function roughenControls(n) {
    return n.type === 'Roughen'
      ? '<p class="font-note">Static seeded point displacement. Amount bounds each X/Y displacement in document px; the same seed and source point IDs repeat the same pattern. Keep Endpoints pins open-path ends. Relative Bézier handles stay unchanged. Use Resample Path before Roughen for finer density; this does not add points or repair self-intersections.</p>'
      : '';
  }
  function resampleControls(n) {
    return n.type === 'Resample Path'
      ? '<p class="font-note">Approximate each contour with equally spaced arc-length samples joined by straight segments. Count is per contour (2–1024; closed paths need 3). Spacing uses a maximum arc-length gap (0.0001–100000 px): segments are rounded up to a whole number per contour, so spacing is approximate and each resulting gap is no larger than requested. Open endpoints stay fixed; closed paths do not duplicate the seam point. Curves become polylines; corners and small features can change. This is not topology-preserving simplification. Edit upstream geometry or either control at any time.</p>'
      : '';
  }
  function cornerRoundControls(n) {
    return n.type === 'Corner Round'
      ? '<p class="font-note">Round sharp corners before Fill / Stroke, including Text. Straight-only paths retain circular cubic approximations. Regular curved junctions use tangent-continuous (G1) cubic blends: Radius is a nominal strength in document px, not a true circular fillet radius. Retained curves are exact subcurves; smooth font joins and open endpoints stay fixed. Shared short segments limit trims. Cusps, ambiguous collisions and precision-budget cases stay unchanged with warnings. Zero radius preserves the input. Conservative local support only; no Boolean cleanup, self-intersection repair or full font/shaping guarantee.</p>'
      : '';
  }
  function dashControls(n) {
    return n.type === 'Dash Path'
      ? '<p class="font-note">Generate actual dash geometry by arc length before Stroke. Positive offset advances the pattern; negative values wrap by the period. Gap zero keeps the full source. Cubic segments are retained; seam-crossing closed-path dashes are joined. Dash length must be positive: for visual dots use the Stroke Dotted preset. Expansion of curved dashes needs Resample Path before Stroke.</p>'
      : '';
  }
  function autoHandlesControls(n) {
    return n.type === 'Auto Handles'
      ? '<p class="font-note">Preserve anchors and generate symmetric tangent handles, bounded by one third of the shorter adjacent chord times Strength. Open endpoints use one-sided handles. Strength 0 makes straight edges; bypass restores original handles. Acute turns may still overshoot or self-intersect. Edit upstream Text for direct character editing.</p>'
      : '';
  }
  function taperControls(n) {
    return n.type === 'Taper'
      ? '<p class="font-note">Scale across the chosen axis using whole-input anchor and control-point bounds. Positive Amount grows the perpendicular dimension toward the maximum-axis end; negative reverses it. Amount is limited to ±50%, keeping control-point scale factors 0.5–1.5. This maps cubic controls, not exact curve interiors; Resample Path first for finer deformation. Edit upstream Text for direct character editing.</p>'
      : '';
  }
  function bendControls(n) {
    return n.type === 'Bend Points'
      ? '<p class="font-note">Bend the whole path into a circular strip around the shared control-bounds midpoint. Angle is −180° to 180°; positive bows toward the positive cross-axis direction and negative bows oppositely. Anchors and absolute Bézier controls are mapped separately, so curve interiors are approximate; Resample Path first for finer deformation. Folds are rejected. Edit upstream Text for direct character editing.</p>'
      : '';
  }
  function polarControls(n) {
    return n.type === 'Polar Transform'
      ? '<p class="font-note">Vector/path conversion: X relative to Origin spans one turn over Width; Y spans Radius over Height. Center is the output center. Positive angles turn clockwise, default −90° starts at the top. Inverse unwraps to rectangular coordinates; seam-crossing controls/segments are rejected, not silently stretched. Negative radii are unsupported. Anchors and Bézier controls are mapped independently: Resample Path first for finer curve approximation. This is not a bitmap/pixel filter. Paint stays in artboard coordinates.</p>'
      : '';
  }
  function twistControls(n) {
    return n.type === 'Twist Points'
      ? '<p class="font-note">Twist around the midpoint of shared anchor and absolute-control bounds. Angle is −360° to 360°; positive rotates clockwise in screen coordinates. Influence eases from full at center to zero at the bounds radius, so corners at R stay unchanged. Anchors and absolute Bézier controls are mapped separately, so curve interiors are approximate; Resample Path first for finer detail. Edit upstream Text for direct character editing.</p>'
      : '';
  }
  function waveControls(n) {
    return n.type === 'Wave Points'
      ? '<p class="font-note">Static sine displacement of existing anchors: vertical shifts Y from X; horizontal shifts X from Y. Wavelength and amplitude use document px. Resample Path first for finer wave detail; no points are added and relative Bézier handles stay unchanged. This is not an exact continuous warp of curve interiors. Put Transform after Wave to move the result without changing its phase.</p>'
      : '';
  }
  function puckerBloatControls(n) {
    return n.type === 'Pucker & Bloat'
      ? '<p class="font-note">Positive Amount bloats: anchors move inward while absolute Bézier controls move outward. Negative puckers in the opposite direction. Automatic Center uses all input anchor bounds, not exact curve extrema or separate group centers. Turn it off to set Center manually. Zero preserves geometry. Large values can fold or collapse shapes; this is not a promise of Illustrator numeric parity.</p>'
      : '';
  }
  function simplifyControls(n) {
    return n.type === 'Simplify Path'
      ? '<p class="font-note">Reduce redundant straight-edge points with a document-pixel tolerance. Open endpoints stay fixed; closed rings retain at least three vertices and their winding, falling back to the original ring if needed. Curves require Resample Path first. Zero tolerance preserves input. Small features and intersections may change; this is approximation, not topology repair.</p>'
      : '';
  }
  function blendExpansionControls(n) {
    return n.type === 'Blend'
      ? `<p class="font-note">Three-source Steps: A to B to C, intermediates per span (0–126), B once, 2s+3 shapes. C is inactive in other modes. Distance: maximum spacing in document px. Identical translated contours only; use Steps for scaling or morphing. Spine Steps: one open path, fixed orientation. Spine tangent Steps: rotate page +X to the directed tangent (including endpoints); sampled corners diagnose. Spine Distance: maximum arc interval in document px along one open path; fixed orientation, measured between placement pivots. Morphing is supported. Smooth Color: automatically spaces by color and opacity changes only. Equal colors keep just the endpoints; use Steps for intermediate shapes. Spine is inactive in Steps, Distance and Smooth Color.</p><button class="mini" data-expand-blend="${n.id}" ${current().locked || n.locked || n.bypassed ? 'disabled' : ''}>Expand to editable paths</button>`
      : '';
  }
  function expandStrokeControls(n) {
    return n.type === 'Expand Stroke'
      ? '<p class="font-note">Convert an upstream solid Stroke into editable outline geometry for Boolean operations. Width / cap / join come from that Stroke node; Start / End width multipliers (0–4) linearly scale width by normalized centerline arc length on open contours. Values of 1 keep constant width; unequal values reject closed contours. Fill and paint color are not carried into the result. Add Fill after expansion. Cubic centerlines are flattened to polylines at 0.1 px tolerance when the bounds permit; endpoint caps follow the first / last tangent as represented by that flattening. Limits: 32 contours, 256 authored points, 256 flattened vertices, 4096 subdivision nodes and depth 24. This bounds centerline flattening, not total outline error. Nonzero dash patterns are unsupported. This type conversion cannot be bypassed as a same-type effect.</p>'
      : '';
  }
  function convertToPathControls(n) {
    return n.type === 'Convert to Path'
      ? '<p class="font-note">Accepts Path or painted vector geometry, including Halftone, Ordered Dither and Line Screen output. Keeps contours, groups, handles and editing provenance while dropping fill and stroke. Direct Image input is not supported. PaintedPath conversion changes the output type, so bypass is unavailable for that input.</p>'
      : '';
  }
  function trimControls(n) {
    return n.type === 'Trim Path'
      ? '<p class="font-note">Trim each contour by arc-length fractions: Start and End range from 0 (contour start) to 1 (contour end). Cubic Bézier segments are retained exactly between the selected positions. A full 0–1 range preserves closed contours; partial selections are open and follow the contour seam without wrapping. Start must not exceed End. Edit the upstream source Text for direct character editing.</p>'
      : '';
  }
  function setPathStartControls(n) {
    return n.type === 'Set Path Start'
      ? '<p class="font-note">Move the seam of each closed contour by an arc-length fraction from 0 to 1 while preserving forward winding and the exact Bézier shape. Open contours pass through unchanged; 0 and 1 keep the original seam. Interior positions split one curve without duplicating a vertex. Edit upstream Text for direct character editing.</p>'
      : '';
  }
  function setClosureControls(n) {
    return n.type === 'Set Closure'
      ? '<p class="font-note">Sets actual closure on every contour. Fill can close an open path visually without changing its geometry. No endpoints are welded.</p>'
      : '';
  }
  function reversePathControls(n) {
    return n.type === 'Reverse Path'
      ? '<p class="font-note">Reverse contour direction without changing the exact Bézier shape: anchors reverse, handles swap, and each closed contour keeps its first anchor seam. This changes start/end-sensitive results such as Trim Path and Dash Path. Edit upstream Text for direct character editing.</p>'
      : '';
  }
  function subdivideControls(n) {
    return n.type === 'Subdivide Path'
      ? '<p class="font-note">Split every existing edge into this many equal-parameter Bézier portions (1–32); this is not equal arc-length Resample. Exact cubic shape and endpoint tangents are retained. Open endpoints remain fixed; closed seams are not duplicated. Nect counts segments per edge, whereas Blender’s Subdivide Curve exposes Cuts. Straight edges with zero handles stay polyline-friendly. Edit upstream Text for direct character editing.</p>'
      : '';
  }
  function mirrorControls(n) {
    return n.type === 'Mirror'
      ? '<p class="font-note">Mirror geometry before Fill / Stroke. Left-right reflects across the vertical line through center; up-down across the horizontal line. Angle is the axis direction, clockwise from horizontal (degrees). Enable keepOriginal for a live symmetric copy. Edit the upstream source to update both sides. Overlaps remain separate; use Boolean Union when a merged outline is needed.</p>'
      : '';
  }
  function offsetControls(n) {
    return n.type === 'Closed Path Offset'
      ? '<p class="font-note">Closed nonzero regions. Explicit contour groups offset independently and overlapping groups remain separate; ungrouped geometry, including Compound Text, stays one global region collection. Positive expands; negative insets (empty erosion is valid). Distance is artboard px after upstream Transform. Place before Fill / Stroke. Curves become polygons (0.1 px flatten/arc tolerances, 0.0001 px grid); these are component tolerances, not a final offset error bound. Shared interactive caps across all groups: 32 contours / 256 authored points, 256 flattened input / 512 output vertices, 4096 subdivision nodes, 300000 topology checks and 4096 estimated join vertices; 8 nonzero Offset nodes. Exhausted budgets reject remaining groups. Unsupported or over-budget edits roll back.</p>'
      : '';
  }
  function gradientControls(n) {
    if (n.type === 'Angular Gradient Fill')
      return '<p class="font-note">Four editable color stops around Center in artboard px. Position1/2 are fractions with 0 &lt; Position1 &lt; Position2 &lt; 1. Angle uses degrees: 0 right, positive clockwise; Clockwise reverses traversal. Start/End colors meet at the seam; match them for a seamless loop. Premultiplied encoded-sRGB interpolation. Shared SVG/PNG/viewer rendering uses 720 vector sectors (0.5° approximation), not native SVG conic gradients. Fill only; solid Stroke survives. Save JSON for editable stops. SVG pattern reimport and luminance modifiers are not supported yet.</p>';
    if (n.type === 'Radial Gradient Fill')
      return '<p class="font-note">Two colors in absolute artboard coordinates (px). Concentric circular ramp with radius from 0.0001 to 100000 px; center coordinates ±100000 px. No focal offsets or elliptical transform. Geometry / Transform / Repeater go before paint; repeated copies share one ramp. Each stop keeps its alpha. Save JSON to preserve the full procedural graph. Import SVG reopens our exported two-stop gradients as editable paths and paint nodes.</p>';
    return n.type === 'Linear Gradient Fill'
      ? '<p class="font-note">Two colors in absolute artboard coordinates (px). Start and end must differ. Geometry / Transform / Repeater go before paint; repeated copies share one ramp. Each stop keeps its alpha. Save JSON to preserve the full procedural graph. Import SVG reopens our exported two-stop gradients as editable paths and paint nodes.</p>'
      : '';
  }
  function strokeControls(n) {
    if (n.type !== 'Stroke') return '';
    const dash = n.strokeDash || [];
    const preset = !dash.some((v) => v !== 0)
      ? 'solid'
      : dash.length === 2 && dash[0] === 12 && dash[1] === 6 && (n.strokeCap || 'butt') === 'butt'
        ? 'dashed'
        : dash.length === 2 && dash[0] === 0 && dash[1] === 8 && n.strokeCap === 'round'
          ? 'dotted'
          : 'custom';
    const markerSelect = (key, label, aria) =>
      `<div class="field stroke-marker-field"><label>${label}</label><select data-stroke-marker-${key}="${n.id}" aria-label="${aria}">${STROKE_MARKERS.map((value) => `<option value="${value}" ${(n[key === 'start' ? 'markerStart' : 'markerEnd'] || 'none') === value ? 'selected' : ''}>${STROKE_MARKER_LABELS[value]}</option>`).join('')}</select></div>`;
    return `<div class="field"><label>Stroke style</label><select data-stroke-preset="${n.id}" aria-label="Stroke style preset">${[
      ['solid', 'Solid'],
      ['dashed', 'Dashed'],
      ['dotted', 'Dotted'],
      ['custom', 'Custom'],
    ]
      .map(
        ([value, label]) =>
          `<option value="${value}" ${preset === value ? 'selected' : ''} ${value === 'custom' ? 'disabled' : ''}>${label}</option>`,
      )
      .join(
        '',
      )}</select></div><div class="field"><label>Line cap</label><select data-stroke-cap="${n.id}" aria-label="Stroke line cap">${['butt', 'round', 'square'].map((v) => `<option value="${v}" ${(n.strokeCap || 'butt') === v ? 'selected' : ''}>${v}</option>`).join('')}</select></div><div class="field"><label>Line join</label><select data-stroke-join="${n.id}" aria-label="Stroke line join">${['miter', 'round', 'bevel'].map((v) => `<option value="${v}" ${(n.strokeJoin || 'miter') === v ? 'selected' : ''}>${v}</option>`).join('')}</select></div><div class="field"><label>Dash / gap (px)</label><input data-stroke-dash="${n.id}" aria-label="Stroke dash pattern" value="${esc((n.strokeDash || []).join(' '))}" placeholder="Solid, or e.g. 12 6"></div>${markerSelect('start', 'Start marker', 'Stroke start marker')}${markerSelect('end', 'End marker', 'Stroke end marker')}<p class="font-note">Odd patterns repeat twice. Empty/none or all zero is solid. Miter limit is a ratio; dashOffset is px.</p>`;
  }
  function operationControls(n) {
    const options = operationOptions[n.type];
    if (!options) return '';
    return `<div class="field"><label>${hasDotControls(n.type) ? 'Dot shape' : n.type === 'Closed Path Offset' ? 'Join' : 'Operation'}</label><select data-operation="${n.id}" aria-label="${esc(nodeDisplayName(n))} ${hasDotControls(n.type) ? 'dot shape' : 'operation'}">${options.map((op) => `<option value="${op}" ${n.operation === op ? 'selected' : ''}>${n.type === 'Halftone' && op === 'subtract' ? 'Legacy calibrated' : op[0].toUpperCase() + op.slice(1)}</option>`).join('')}</select></div>`;
  }
  function nodeActions(n) {
    return `<details class="node-actions-menu"><summary aria-label="Actions for ${esc(nodeDisplayName(n))}">Actions</summary><div class="node-actions">${bypassControl(n, true)}${['Path', 'PaintedPath', 'Image'].includes(outputType(n)) && !['Output', 'Image Output'].includes(n.type) ? `<button class="mini" data-preview="${n.id}">Use as output</button>` : ''}<button class="mini" data-duplicate="${n.id}">Duplicate</button>${!['Output', 'Image Output'].includes(n.type) ? `<button class="mini danger" data-delete="${n.id}">Delete</button>` : ''}</div></details>`;
  }
  function expandedNodeBody(n, result) {
    if (n.type === 'Tangent Path')
      return `<div class="node-body">${tangentCircleControls(n, result)}${nodeActions(n)}</div>`;
    return `<div class="node-body">${operationControls(n)}${strokeControls(n)}${gradientControls(n)}${offsetControls(n)}${mirrorControls(n)}${cornerRoundControls(n)}${trimControls(n)}${setPathStartControls(n)}${setClosureControls(n)}${reversePathControls(n)}${subdivideControls(n)}${blendExpansionControls(n)}${expandStrokeControls(n)}${convertToPathControls(n)}${simplifyControls(n)}${puckerBloatControls(n)}${waveControls(n)}${taperControls(n)}${autoHandlesControls(n)}${bendControls(n)}${twistControls(n)}${polarControls(n)}${dashControls(n)}${resampleControls(n)}${roughenControls(n)}${smoothControls(n)}${radialControls(n)}${positionReferenceControls(n)}${transformControls(n)}${positionControllerControls(n)}${referenceControls(n, result)}${booleanInputNote(n)}${instancePointsControls(n)}${luminanceControls(n)}${n.type === 'Join Geometry' ? `${n.joinInputOrder.length >= 1024 ? '<p class="font-note">Input socket limit reached (1,024). Disconnect an unlocked additional input to free a socket.</p>' : ''}<p class="font-note">Connect paths; the last input adds a spare automatically (up to 1,024 sockets; 256 geometry groups). Bundle inputs without cutting or welding. Shared transforms and paint apply to all; overlapping transparent groups remain independently painted. Use Boolean Union to merge silhouettes.</p>` : ''}${repeaterControls(n)}${textControls(n)}${multiPathControls(n)}${editorParameters(
      n,
    )
      .filter(
        ([k]) =>
          isTransform(n) ||
          Object.hasOwn(n.params, k) ||
          (n.type === 'Mask' && ['feather', 'luminance'].includes(k)) ||
          (n.type === 'Rectangle' && k === 'cornerRadius') ||
          (n.type === 'Boolean' && k === booleanPendingInputKey),
      )
      .map(([k, q]) => field(n, k, q))
      .join(
        '',
      )}${ownedPointFields(n)}${['Curve', 'Path Remap'].includes(n.type) ? '<p class="font-note">Alt-click an anchor to create Bézier handles; Alt-drag pulls out symmetric handles. Shift-click selects multiple anchors.</p>' : ''}${n.type === 'Curve' ? `<button class="mini" data-add-point="${n.id}">+ Point</button>` : ''}${n.type === 'Path Remap' ? remapFields(n, result) : ''}${nodeActions(n)}</div>`;
  }
  function nodeHTML(n, result) {
    const body = n.collapsed
      ? `<div class="node-body compact-body">${compactFields(n)}${referenceControls(n, result, true)}</div><div hidden>${nodeActions(n)}</div>`
      : expandedNodeBody(n, result);
    return `<section class="node ${n.bypassed ? 'bypassed' : ''} ${ctx.selection.has(n.id) ? 'selected' : ''} ${n.collapsed ? 'collapsed' : ''}" data-id="${n.id}" style="left:${n.position[0]}px;top:${n.position[1]}px;width:${n.width || 264}px">${ctx.renderNodeGroups.has(n.id) ? `<div class="node-group-label" data-node-group-id="${ctx.renderNodeGroups.get(n.id).id}" title="${esc(ctx.renderNodeGroups.get(n.id).name)}">Group · ${esc(ctx.renderNodeGroups.get(n.id).name)}</div>` : ''}${nodeHeader(n)}${body}<div class="node-resize" title="Drag to resize node" aria-hidden="true"></div></section>`;
  }
  function transformControls(n) {
    if (n.type !== 'Transform') return '';
    const disabled =
      current().locked ||
      n.bypassed ||
      ['anchor', 'position'].some((key) => {
        const q = n.params[key];
        return q && (q.locked || q.source || q.expression);
      });
    return `<section aria-label="Reposition anchor"><h4>Reposition anchor</h4><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:3px">${['Top left', 'Top center', 'Top right', 'Middle left', 'Center', 'Middle right', 'Bottom left', 'Bottom center', 'Bottom right'].map((label, index) => `<button class="mini" data-anchor-preset="${index}" data-anchor-node="${n.id}" ${disabled ? 'disabled' : ''}>${label}</button>`).join('')}</div><p class="font-note">Keep artwork in place while moving its rotation/scale pivot. Presets use input path bounds. Drag the canvas Anchor marker for a custom pivot. Controls show selected Transform output before downstream nodes. Anchor and Position must be unlocked and undriven. Collapsed scales support presets only.</p></section>`;
  }
  function positionControllerControls(n) {
    if (n.type === 'Vector')
      return `<div class="field"><label>Canvas position handle <input type="checkbox" data-vector-position-handle="${n.id}" aria-label="Canvas position handle" ${n.canvasPositionHandle === true ? 'checked' : ''} ${current().locked ? 'disabled' : ''}></label></div><p class="font-note">Optional: interpret Value XY as an artwork position for canvas editing. Off by default for direction, size or offset vectors. When on, select this node and drag its diamond; Alt bypasses snapping. The handle changes Value directly, before downstream Transform, and never exports. Output stays Vector2. Connected, expression-driven or locked Value is read-only on canvas.</p>`;
    return n.type === 'Null'
      ? '<p class="font-note">Position-only controller. Select this node and drag its crosshair; Alt bypasses snapping. Only the selected Null is shown, and the marker never exports. Connect Position OUT to Text, shape Position, or Vector Math. Coordinates are before downstream Transform. Connected, expression-driven or locked Position is read-only on canvas.</p>'
      : '';
  }
  function radialControls(n) {
    return ['Polygon', 'Star'].includes(n.type)
      ? '<p class="font-note">Closed straight-edge path. Count: 3–256. Radii: >0 to 100000 px; inner ≤ outer. Rotation: clockwise degrees from the top vertex. Count changes suspend existing vertex edits.</p>'
      : '';
  }
  function wrapModeOptions(n) {
    const mode = n.textWrap ? (n.textWrap.policy ? 'basic' : 'width') : 'off';
    return [
      ['off', 'Off · explicit newlines'],
      ['basic', 'Japanese basic'],
      ...(n.writingMode === 'vertical-rl' ? [] : [['width', 'Legacy horizontal wrap']]),
    ]
      .map(
        ([value, label]) =>
          `<option value="${value}" ${mode === value ? 'selected' : ''}>${label}</option>`,
      )
      .join('');
  }
  function wrapControls(n) {
    const disabled = current().locked ? 'disabled' : '',
      extent = n.writingMode === 'vertical-rl' ? 'height' : 'width';
    return `<section class="text-wrap-controls" aria-label="Text wrap"><label>Line composition<select data-text-wrap="${n.id}" aria-label="Text wrap mode" ${disabled}>${wrapModeOptions(n)}</select></label>${n.textWrap ? `<label>Wrap ${extent} px<input type="number" step="any" min="0.01" max="100000" data-scrub-step="1" title="Drag horizontally to adjust; click to type" data-text-wrap-width="${n.id}" aria-label="Text wrap ${extent}" value="${wrapExtent(n.textWrap)}" ${disabled}></label>` : ''}<p class="font-note">Long unbreakable groups may overflow.</p></section>`;
  }
  function leadingControls(n) {
    const mode = n.leading?.mode || 'legacy';
    return `<div class="text-leading-controls"><label>Line / column leading<select data-text-leading="${n.id}" aria-label="Text leading mode" ${current().locked ? 'disabled' : ''}>${[
      ['legacy', 'Legacy spacing'],
      ['auto', 'Auto · font metrics'],
      ['manual', 'Manual · exact px'],
    ]
      .map(
        ([value, label]) =>
          `<option value="${value}" ${mode === value ? 'selected' : ''}>${label}</option>`,
      )
      .join(
        '',
      )}</select></label>${mode === 'manual' ? `<label>Baseline / column distance px<input type="number" step="any" min="0.01" max="100000" data-scrub-step="1" title="Drag horizontally to adjust; click to type" data-text-leading-value="${n.id}" aria-label="Text manual leading" value="${n.leading.value}" ${current().locked ? 'disabled' : ''}></label>` : ''}<p class="font-note">Auto uses adjacent font metrics and lineSpacing. Manual sets the exact baseline or column distance and can overlap. This is not paragraph spacing.</p></div>`;
  }
  function initialManualLeading(n) {
    let distance;
    try {
      distance = ctx.renderEvaluation.textLayout(n.id)?.lineOffsets?.[1];
    } catch {
      // Missing font coverage must not prevent editing layout defaults.
    }
    if (!Number.isFinite(distance)) {
      const defaults = ctx.renderEvaluation.textDefaults(n.id);
      distance = defaults.size * defaults.lineSpacing;
    }
    return Math.min(100000, Math.max(0.01, distance));
  }
  function pairContext(context = characterContext()) {
    if (!context || context.typographyReason || context.layout.reason) return null;
    const rows = context.typographySelected;
    try {
      const ids = rows.map((g) => g.id),
        key = characterPairFromIds(context.n.text, context.n.characterPositions, ids),
        evaluated = context.layout.pairKerning?.[key];
      if (!evaluated) return null;
      const line = (index) =>
        context.layout.lines?.findIndex((l) => index >= l.sourceStart && index < l.sourceEnd);
      return {
        ...evaluated,
        key,
        ids,
        rows,
        dormant: line(rows[0].sourceIndex) !== line(rows[1].sourceIndex),
      };
    } catch {
      return null;
    }
  }
  function matchesPairInput(input, context, pair) {
    return (
      pair &&
      context.n.id === input.dataset.kerningNode &&
      JSON.stringify(context.n.text) === input.dataset.kerningText &&
      pair.key === input.dataset.characterKerning
    );
  }
  function pairKerningControls(context) {
    const pair = pairContext(context),
      disabled = current().locked || !pair || maintainedAxis(context.n) !== null;
    const shown = pair
      ? pair.rows.map((g) => (g.whitespace ? '[space]' : esc(g.text))).join(' | ')
      : 'Select exactly two adjacent characters';
    return `<section class="pair-kerning" aria-label="Pair kerning"><h4>Pair kerning</h4><p>${shown}${pair ? ` · source ${pair.rows.map((g) => g.sourceIndex + 1).join(', ')} · ${pair.manual ? 'Manual' : 'Inherited'}` : ''}</p><label>Pair kerning (1/1000 em)<input type="number" min="-100000" max="100000" step="any" data-scrub-step="1" title="Drag horizontally to adjust; click to type" data-character-kerning="${pair?.key || ''}" data-kerning-node="${esc(context.n.id)}" data-kerning-text="${esc(JSON.stringify(context.n.text))}" aria-label="Pair kerning (1/1000 em)" placeholder="${pair && !pair.manual ? `Inherited (${pair.value})` : ''}" value="${pair?.manual ? pair.value : ''}" ${disabled ? 'disabled' : ''}></label><button data-character-kerning-inherit ${disabled || !pair?.manual ? 'disabled' : ''}>Inherit pair</button>${pair?.dormant ? '<p class="font-note">At a wrap break; applies when these characters share a line.</p>' : ''}<p class="font-note">${pair ? `${Number(pair.value.toFixed(5))} units / ${Number(pair.pixels.toFixed(5))} px. ` : ''}Manual values replace this pair’s font kerning; 0 explicitly removes it. Tracking remains additive. The left character’s font size and inline scale determine the em distance. Use Kerning at cursor above or select exactly two adjacent characters.</p></section>`;
  }
  function typographyControls(context) {
    const disabled =
      current().locked || !context.typographySelected.length || !!context.typographyReason;
    const values = context.typographySelected.map((g) => g.font);
    const mixed = values.some((v) => v !== values[0]);
    const fontValue = mixed ? '__mixed' : values[0];
    return `<section class="character-typography" aria-label="Selected character typography"><h4>Selected typography</h4>
    <label>Font<select data-character-style="font" aria-label="Selected character font" ${disabled || ctx.fontRequest ? 'disabled' : ''}>
    <option value="__mixed" disabled ${mixed ? 'selected' : ''}>Mixed</option><option value="">Inherit default font</option>
    <option value="default" ${fontValue === 'default' ? 'selected' : ''}>DejaVu Sans (Latin)</option>
    ${Object.entries(ctx.history.doc.fontAssets || {})
      .map(
        ([id, asset]) =>
          `<option value="${esc(id)}" ${fontValue === id ? 'selected' : ''}>${esc(asset.name)}</option>`,
      )
      .join('')}
    ${desktop && ctx.systemFonts.length ? `<optgroup label="Installed Windows fonts">${ctx.systemFonts.map(([id, name, reason]) => `<option value="${esc(id)}" disabled>${esc(name)} — ${esc(reason || FONT_FILE_IMPORT_REQUIRED)}</option>`).join('')}</optgroup>` : ''}</select></label>
    <details class="text-font-advanced text-character-font-advanced text-inspector-details"><summary>Advanced font import</summary><button class="mini" data-load-character-font="${context.n.id}" ${disabled || ctx.fontRequest ? 'disabled' : ''}>Import font for selection…</button><p class="font-note" role="note">Imported font bytes stay local and are included in saved JSON. Use a file licensed for editable embedding; file flags do not guarantee permission.</p></details>
    <div class="typography-fields">${[
      ['size', 'Font size px', 0.01, 100000, 1],
      ['width', 'Horizontal width %', 1, 1000, 100],
      ['height', 'Vertical scale %', 1, 1000, 100],
      ['tracking', 'Tracking px', -100000, 100000, 1],
      ['baselineShift', 'Baseline shift px', -100000, 100000, 1],
    ]
      .map(([key, label, min, max, factor]) => {
        const vals = context.typographySelected.map((g) => g[key] * factor),
          isMixed = vals.some((v) => v !== vals[0]);
        return `<div class="typography-field"><label>${label}<input type="number" step="any" min="${min}" max="${max}" data-scrub-step="1" title="Drag horizontally to adjust; click to type" data-character-style="${key}" aria-label="Selected character ${key}" placeholder="${isMixed ? 'Mixed' : ''}" value="${isMixed ? '' : (vals[0] ?? '')}" ${disabled || (key === 'tracking' && maintainedAxis(context.n) !== null) ? 'disabled' : ''}></label><button data-character-style-inherit="${key}" ${(key === 'tracking' && maintainedAxis(context.n) !== null) || disabled ? 'disabled' : ''} title="Remove selected ${label} overrides" aria-label="Inherit selected ${key}">Inherit</button></div>`;
      })
      .join(
        '',
      )}</div><button data-character-style-reset ${disabled ? 'disabled' : ''}>Reset selected typography</button>
    <p class="font-note">Width and vertical scale affect screen X and Y independently; the inline scale also reflows advances. Tracking adds px after each selected character except the last in its line; it does not replace pair kerning. Positive baseline shift moves up in horizontal text or right in vertical text, before rotation/shape scale/XY. Auto leading follows the adjusted metrics.</p></section>`;
  }
  function characterFields(context, floating = false) {
    const disabled = current().locked || !context.selected.length || !!context.layout.reason;
    return `<div class="character-values">${['X', 'Y']
      .map((axis, i) => {
        const values = context.selected.map((g) => g.offset[i]),
          mixed = values.some((v) => v !== values[0]);
        return `<label>Δ${axis}<input type="number" step="any" min="-100000" max="100000" data-scrub-step="1" title="Drag horizontally to adjust; click to type" data-character-axis="${i}" aria-label="${floating ? 'Floating ' : ''}Character delta ${axis}" placeholder="${mixed ? 'Mixed' : '0'}" value="${mixed ? '' : (values[0] ?? 0)}" ${disabled || maintainedAxis(context.n) === i ? 'disabled' : ''}></label>`;
      })
      .join(
        '',
      )}<button data-character-reset="selected" ${maintainedAxis(context.n) !== null || disabled ? 'disabled' : ''} title="Reset selected XY offsets only">Reset XY</button></div><div class="character-values character-shape-values">${[
      ['rotation', 'Rotate °', -36000, 36000, 0],
      ['scale', 'Scale ×', 0.01, 100, 1],
    ]
      .map(([key, label, min, max, fallback]) => {
        const values = context.selected.map((g) => g[key]),
          mixed = values.some((v) => v !== values[0]);
        return `<label>${label}<input type="number" step="${key === 'scale' ? '0.01' : '1'}" min="${min}" max="${max}" data-scrub-step="${key === 'scale' ? 0.01 : 1}" title="Drag horizontally to adjust; click to type" data-character-transform="${key}" aria-label="${floating ? 'Floating ' : ''}Character ${key}" placeholder="${mixed ? 'Mixed' : fallback}" value="${mixed ? '' : (values[0] ?? fallback)}" ${disabled ? 'disabled' : ''}></label>`;
      })
      .join(
        '',
      )}<button data-character-shape-reset ${disabled ? 'disabled' : ''} title="Reset selected rotation and scale only">Reset shape</button></div>`;
  }
  function characterContext(result = ctx.renderEvaluation) {
    const layer = displayLayer(),
      n = ctx.artworkTarget ? undefined : layer.nodes.find((node) => node.id === ctx.selected);
    if (
      !ctx.characterEdit ||
      n?.id !== ctx.characterEdit.node ||
      current().id !== ctx.characterEdit.layer ||
      n.type !== 'Text'
    )
      return null;
    let typographyCharacters = [],
      typographyReason = null;
    try {
      const ids = new Set(characterIdsInRange(n.text, n.characterPositions, 0, n.text.length));
      const fresh = createCharacterPositions(n.text),
        record = n.characterPositions?.basis === fresh.basis ? n.characterPositions : fresh;
      const defaults = result.textDefaults(n.id);
      typographyCharacters = record.units
        .map((unit, sourceIndex) => ({
          id: unit.id,
          text: unit.text,
          sourceIndex,
          whitespace: /^\s$/.test(unit.text),
          ...defaults,
          ...(record.styles?.[unit.id] || {}),
        }))
        .filter((unit) => ids.has(unit.id));
      ctx.characterEdit.selected = new Set(
        [...ctx.characterEdit.selected].filter((id) => ids.has(id)),
      );
    } catch (error) {
      typographyReason = error.message;
    }
    const typographySelected = typographyCharacters.filter((unit) =>
      ctx.characterEdit.selected.has(unit.id),
    );
    try {
      const layout = result.textLayout(n.id),
        occurrences = characterOccurrences(result.path)
          .filter((o) => o.source === n.id)
          .map((o) => {
            let reason = o.reason;
            try {
              inverseCharacterDelta(o.matrix, [0, 0]);
            } catch (e) {
              reason ||= e.message;
            }
            return { ...o, reason };
          });
      const editable = occurrences.filter((o) => !o.reason);
      if (!ctx.characterEdit.route && editable.length === 1)
        ctx.characterEdit.route = editable[0].route;
      if (ctx.characterEdit.route && !editable.some((o) => o.route === ctx.characterEdit.route))
        ctx.characterEdit.route = null;
      return {
        n,
        typographyCharacters,
        typographySelected,
        typographyReason,
        layout,
        occurrences,
        editable,
        occurrence: editable.find((o) => o.route === ctx.characterEdit.route),
        selected: layout.characters.filter((g) => ctx.characterEdit.selected.has(g.id)),
      };
    } catch (e) {
      return {
        n,
        typographyCharacters,
        typographySelected,
        typographyReason,
        layout: { characters: [], reason: e.message },
        occurrences: [],
        editable: [],
        selected: [],
      };
    }
  }
  function characterFloating() {
    const context = characterContext();
    if (!context?.selected.length || !context.occurrence) return '';
    return `<div class="character-floating" aria-label="Quick character position">${characterFields(context, true)}</div>`;
  }
  function characterControls(n) {
    if (n.type !== 'Text') return '';
    const context = characterContext();
    return `<section class="character-panel" aria-label="Character position"><div class="character-actions"><button data-character-mode="${n.id}" aria-pressed="${!!context}" ${current().locked ? 'disabled' : ''}>${context ? 'Finish character position' : 'Character position'}</button><button data-edit-text="${n.id}">Edit text</button></div>${
      context
        ? `<p>${maintainedAxis(n) !== null ? 'Maintained gaps: select characters normally. Only cross-axis numeric edits or cross-axis Shift-drag can move them; disable maintained gaps for axial movement.' : 'Click a character, then drag. Shift-click selects several; Shift-drag locks horizontal or vertical. Arrows move 1 px; Shift moves 10 px.'}</p>${context.layout.reason ? `<p class="warning">${esc(context.layout.reason)}. Undo, restore the prior text, or reset all adjustments.</p>` : ''}${!context.editable.length ? `<p class="warning">${esc(context.occurrences[0]?.reason || 'This Text does not reach the visible Output.')} Local numeric editing remains available when character mapping is valid.</p>` : ''}${context.occurrences.length > 1 ? `<p>Editing shared Text: affects ${context.occurrences.length} displayed instances.</p>` : ''}${
            context.editable.length > 1
              ? `<label>Displayed instance<select data-character-instance aria-label="Character displayed instance"><option value="">Choose an instance</option>${context.editable
                  .map(
                    (o, i) =>
                      `<option value="${esc(o.route)}" ${o.route === ctx.characterEdit.route ? 'selected' : ''}>Instance ${i + 1} · ${esc(
                        o.route
                          .split('/')
                          .slice(1)
                          .map(
                            (part) =>
                              current().nodes.find((n) => part.startsWith(n.id))?.name || part,
                          )
                          .join(' → ') || 'Text',
                      )}</option>`,
                  )
                  .join('')}</select></label>`
              : ''
          }<label>Characters <select multiple size="${Math.min(6, Math.max(2, context.typographyCharacters.length))}" data-character-selection aria-label="Select characters">${context.typographyCharacters.map((g) => `<option value="${g.id}" ${ctx.characterEdit.selected.has(g.id) ? 'selected' : ''}>${g.sourceIndex + 1} · ${g.whitespace ? '[space]' : esc(g.text)}</option>`).join('')}</select></label><p>${context.typographySelected.length} selected${context.typographySelected.some((g) => g.whitespace) ? ' · Moving a space changes its visual position only. Use letterSpacing/kerning for spacing.' : ''}</p>${typographyControls(context)}${pairKerningControls(context)}${characterFields(context)}<button data-character-reset="all" ${current().locked ? 'disabled' : ''}>Reset all adjustments and maintained gaps</button><p class="font-note">Local X points right; Y points down. Rotation (clockwise) and uniform scale use each normal-layout advance-cell center, then XY is added, before downstream Transform. Selected characters receive the same absolute value around their own pivots. These shape controls preserve font size and advance. Position and Position OUT stay fixed.</p>`
        : ''
    }</section>`;
  }
  function artworkQuickField(layer, descriptor) {
    const node = layer.nodes.find((candidate) => candidate.id === descriptor.nodeId),
      q = node && parameter(node, descriptor.key);
    if (!q) return '';
    return field(node, descriptor.key, q, true, {
      name: descriptor.label,
      axisLabels: descriptor.axisLabels,
    });
  }
  function sameArtworkBlockCause(moveReason, quickReason) {
    if (typeof moveReason !== 'string' || typeof quickReason !== 'string') return false;
    const cause = (reason) => reason.split('. ')[0].trim();
    return cause(moveReason) !== '' && cause(moveReason) === cause(quickReason);
  }
  function artworkQuickControlsMarkup(layer, move) {
    if (
      ctx.activeLayer !== layer.id ||
      ctx.artworkTarget !== layer.id ||
      ctx.artworkSelection.size !== 1
    )
      return '';
    const quick = resolveArtworkQuickControls(layer);
    if (!quick.supported) {
      const duplicateReason =
          !!move && !move.supported && sameArtworkBlockCause(move.reason, quick.reason),
        action = quick.focusNodeId
          ? `<button type="button" class="mini" data-select-artwork-node="${esc(quick.focusNodeId)}" data-quick-layer="${esc(layer.id)}" title="${esc(quick.reason)}">Select node in graph</button>`
          : '';
      return `<section class="artwork-quick-properties" data-quick-controls="unsupported" data-quick-layer="${esc(layer.id)}" aria-label="Quick properties"><p class="artwork-quick-reason"${duplicateReason ? ' hidden' : ''}>${esc(quick.reason)}</p>${action}</section>`;
    }
    const geometry = [...quick.geometry, ...(quick.transform?.fields || [])],
      sections = [];
    if (geometry.length)
      sections.push(
        `<section class="artwork-quick-section" data-quick-section="geometry"><h4>Geometry</h4>${geometry.map((descriptor) => artworkQuickField(layer, descriptor)).join('')}</section>`,
      );
    if (quick.fill)
      sections.push(
        `<section class="artwork-quick-section" data-quick-section="fill"><h4>Fill</h4>${quick.fill.fields.map((descriptor) => artworkQuickField(layer, descriptor)).join('')}</section>`,
      );
    if (quick.gradient)
      sections.push(
        `<section class="artwork-quick-section" data-quick-section="gradient" data-quick-gradient-type="${esc(quick.gradient.type)}"><h4>Gradient</h4>${quick.gradient.fields.map((descriptor) => artworkQuickField(layer, descriptor)).join('')}</section>`,
      );
    if (quick.stroke) {
      const stroke = layer.nodes.find((candidate) => candidate.id === quick.stroke.nodeId);
      sections.push(
        `<section class="artwork-quick-section" data-quick-section="stroke"><h4>Stroke</h4>${quick.stroke.fields.map((descriptor) => artworkQuickField(layer, descriptor)).join('')}${stroke ? strokeControls(stroke) : ''}</section>`,
      );
    }
    return `<section class="artwork-quick-properties" data-quick-controls="supported" data-quick-layer="${esc(layer.id)}" aria-label="Quick properties">${sections.join('')}</section>`;
  }
  function inspectorMarkup(n, l, result, results, move, duplication) {
    // Duplicate in place delegates to artwork-move eligibility for single
    // artwork. Show that shared reason once instead of repeating it twice.
    const sharedEligibility =
      !!move &&
      !!duplication &&
      !move.supported &&
      !duplication.supported &&
      duplication.reason === `Duplicate in place uses artwork-move eligibility. ${move.reason}`;
    return `${n ? `<h3 class="inspector-node-title">${esc(nodeDisplayName(n))}</h3><p class="inspector-node-type">Node · ${esc(nodeTypeLabel(n.type))} · ${outputType(n) || 'Scalar X/Y'}</p>` : ''}${sourceNavigationPanel()}${ctx.penDraft ? '<p role="status">Draft curve. Finish to edit its graph and properties; Cancel path discards it.</p><div inert>' : ''}${
      n
        ? `${bypassControl(n)}${n.type === 'Tangent Path' ? tangentCircleControls(n, result, true) : ''}${['Rectangle', 'Ellipse', 'Circle', 'Polygon', 'Star', 'Text'].includes(n.type) ? `<p class="font-note">Dimension handles edit selected ${esc(nodeTypeLabel(n.type))} output before downstream nodes. Position and its reference stay fixed.${n.type === 'Text' ? ' Font size changes glyph size, not a layout box width.' : ''}${n.type === 'Rectangle' ? ' Corner handles set the uniform Corner radius (clamped to half the shorter side); use Corner Round for path-based rounding.' : ''}</p>` : ''}${operationControls(n)}${strokeControls(n)}${gradientControls(n)}${offsetControls(n)}${mirrorControls(n)}${cornerRoundControls(n)}${trimControls(n)}${setPathStartControls(n)}${setClosureControls(n)}${reversePathControls(n)}${subdivideControls(n)}${blendExpansionControls(n)}${expandStrokeControls(n)}${convertToPathControls(n)}${simplifyControls(n)}${puckerBloatControls(n)}${waveControls(n)}${taperControls(n)}${autoHandlesControls(n)}${bendControls(n)}${twistControls(n)}${polarControls(n)}${dashControls(n)}${resampleControls(n)}${roughenControls(n)}${smoothControls(n)}${radialControls(n)}${positionReferenceControls(n)}${transformControls(n)}${positionControllerControls(n)}${referenceControls(n, result)}${booleanInputNote(n)}${instancePointsControls(n)}${luminanceControls(n)}${n.type === 'Join Geometry' ? `${n.joinInputOrder.length >= 1024 ? '<p class="font-note">Input socket limit reached (1,024). Disconnect an unlocked additional input to free a socket.</p>' : ''}<p class="font-note">Connect paths; the last input adds a spare automatically (up to 1,024 sockets; 256 geometry groups). Bundle inputs without cutting or welding. Shared transforms and paint apply to all; overlapping transparent groups remain independently painted. Use Boolean Union to merge silhouettes.</p>` : ''}${repeaterControls(n)}${characterControls(n)}${textControls(n)}${multiPathControls(n)}${['Curve', 'Multi Path'].includes(n.type) ? ownedPointFields(n) : n.type === 'Path Remap' ? remapFields(n, result, true) : ''}${editorParameters(
            n,
          )
            .filter(
              ([k, q]) =>
                (isTransform(n) ||
                  Object.hasOwn(n.params, k) ||
                  (n.type === 'Mask' && ['feather', 'luminance'].includes(k)) ||
                  (n.type === 'Rectangle' && k === 'cornerRadius') ||
                  (n.type === 'Boolean' && k === booleanPendingInputKey)) &&
                !['Path', 'PaintedPath', 'Image'].includes(q.type),
            )
            .map(([k, q]) => field(n, k, q, true))
            .join('')}`
        : ctx.artworkTarget
          ? `<h3>Artwork · ${ctx.artworkSelection.size > 1 ? `${ctx.artworkSelection.size} selected` : esc(l.name)}</h3><button data-duplicate-artwork="${esc(l.id)}" ${!duplication.supported || deletionBusy() ? 'disabled' : ''} title="${esc(duplication.supported ? 'Create independent copies immediately above each source at the same coordinates (one Undo)' : duplication.reason)}">Duplicate in place</button><p class="artwork-duplicate-status"${sharedEligibility ? ' hidden' : ''}>${esc(duplication.supported ? '' : duplication.reason)}</p>${ctx.artworkSelection.size > 1 ? `<p class="artwork-active">Active layer ${esc(l.name)}</p>` : ''}<p class="artwork-move-status">${esc(move.supported ? 'Drag artwork to move' : move.reason)}</p>${artworkQuickControlsMarkup(l, move)}`
          : hasEmptyOutput(l)
            ? '<h3>Empty composition</h3>'
            : '<p>Select artwork or a graph node.</p>'
    }<hr style="border:0;border-top:1px solid #d8dde2"><div class="field"><label>Layer name</label><input class="string" data-layer-name value="${esc(l.name)}" aria-label="Layer name"></div>${results
      .filter(([, r]) => r.error || r.warnings.length)
      .map(
        ([x, r]) =>
          `<p class="warning">${esc(x.name)}: ${esc(r.error || r.warnings.join(' '))}</p>`,
      )
      .join('')}${ctx.penDraft ? '</div>' : ''}`;
  }
  function alignmentIcon(action, distribute = false) {
    const vertical = ['top', 'center-y', 'bottom', 'gap-y'].includes(action);
    const edge = ['left', 'top'].includes(action)
      ? 0
      : ['right', 'bottom'].includes(action)
        ? 2
        : 1;
    let shape;
    if (action.startsWith('gap-'))
      shape =
        '<rect x="2" y="5" width="4" height="14"/><rect x="18" y="5" width="4" height="14"/><path d="M8 12h8m-6-3-3 3 3 3m4-6 3 3-3 3" fill="none" stroke="currentColor" stroke-width="1.4"/>';
    else if (distribute)
      shape = [4, 11, 18]
        .map(
          (x, i) =>
            `<rect x="${x}" y="${edge === 0 ? 5 : edge === 2 ? 19 - [9, 14, 7][i] : 12 - [9, 14, 7][i] / 2}" width="3" height="${[9, 14, 7][i]}"/>`,
        )
        .join('');
    else
      shape =
        `<path d="M${edge === 0 ? 3 : edge === 2 ? 21 : 12} 2v20" fill="none" stroke="currentColor" stroke-width="1.5"/>` +
        [8, 13, 6]
          .map(
            (width, i) =>
              `<rect x="${edge === 0 ? 5 : edge === 2 ? 19 - width : 12 - width / 2}" y="${4 + i * 6}" width="${width}" height="3"/>`,
          )
          .join('');
    return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" ${vertical ? 'style="transform:rotate(90deg)"' : ''}>${shape}</svg>`;
  }
  function alignmentPanel(move) {
    const resolved = alignmentTargets(move);
    move = resolved.move;
    const count = resolved.count ?? resolved.ids.length;
    const allowed = count > 0 && move.supported;
    const alignReady =
      allowed && count >= (ctx.alignmentPreferences.reference === 'artboard' ? 1 : 2);
    const spreadReady = resolved.scope !== 'nodes' && allowed && count >= 3;
    const gapReady =
      resolved.scope !== 'nodes' &&
      allowed &&
      count >= (ctx.alignmentPreferences.spacing === null ? 3 : 2);
    const selectedIds = esc(JSON.stringify(resolved.ids));
    const busy = alignmentBusy();
    const order = ['left', 'center-x', 'right', 'top', 'center-y', 'bottom'];
    const alignButtons = order
      .map((action) => {
        const label = artworkAlignments.find(([id]) => id === action)[1];
        return `<button data-align-artwork="${action}" data-align-selection="${selectedIds}" data-align-active="${esc(ctx.activeLayer)}" data-align-reference="${ctx.alignmentPreferences.reference}" data-eligible="${alignReady}" ${!alignReady || busy ? 'disabled' : ''} aria-label="Align artwork ${label.toLowerCase()}" title="${esc(label)}"><span>${alignmentIcon(action)}</span></button>`;
      })
      .join('');
    const spreadButtons = order
      .map((action) => {
        const label = artworkDistributions.find(([id]) => id === action)[1];
        return `<button data-distribute-artwork="${action}" data-distribute-selection="${selectedIds}" data-distribute-active="${esc(ctx.activeLayer)}" data-eligible="${spreadReady}" ${!spreadReady || busy ? 'disabled' : ''} aria-label="Distribute artwork ${action}" title="${esc(spreadReady ? label + '; fixed endpoints' : allowed ? 'Select at least three artwork layers' : move?.reason || 'Select artwork layers')}">${alignmentIcon(action, true)}</button>`;
      })
      .join('');
    const gapButtons = artworkGapDistributions
      .map(
        ([action, label]) =>
          `<button data-distribute-gap="${action}" data-distribute-selection="${selectedIds}" data-distribute-active="${esc(ctx.activeLayer)}" data-distribute-spacing="${ctx.alignmentPreferences.spacing ?? ''}" data-eligible="${gapReady}" ${!gapReady || busy ? 'disabled' : ''} aria-label="隙間を等間隔 ${label}" title="${ctx.alignmentPreferences.spacing === null ? 'Equal gaps; fixed outer edges' : `Fixed gap ${ctx.alignmentPreferences.spacing} px; fixed leading edge`}">${alignmentIcon(action)}</button>`,
      )
      .join('');
    return `<section class="alignment-panel" aria-label="Alignment panel"><div class="alignment-heading"><strong>Align</strong><output aria-label="Alignment selection">${count} selected</output><button data-action="align-panel" aria-label="Hide alignment panel" title="Hide alignment panel">×</button></div><div class="alignment-icon-row" role="group" aria-label="Align objects">${alignButtons}</div><div class="alignment-icon-row" role="group" aria-label="Distribute objects">${spreadButtons}</div><div class="alignment-gap-row" role="group" aria-label="Distribute gaps"><span>Spacing</span>${gapButtons}<input type="number" data-align-spacing aria-label="Artwork gap spacing" min="-100000" max="100000" step="any" placeholder="Auto" value="${ctx.alignmentPreferences.spacing ?? ''}" title="Blank: equal gaps with outer edges fixed. Number: fixed gap from leading artwork."><span>px</span></div><div class="alignment-reference"><label>Align to <select data-align-reference aria-label="Alignment reference"><option value="selection" ${ctx.alignmentPreferences.reference === 'selection' ? 'selected' : ''}>Selection</option><option value="artboard" ${ctx.alignmentPreferences.reference === 'artboard' ? 'selected' : ''}>Artboard</option></select></label></div>${allowed || (!count && (ctx.artworkTarget || !ctx.selection.size)) ? '' : `<output class="alignment-error" role="status">${esc(move.reason)}</output>`}</section>`;
  }
  function exportPresetPanelMarkup() {
    const options = (format, selectedPreset) =>
      '<option value=""' +
      (selectedPreset ? '' : ' selected') +
      '>Select ' +
      format.toUpperCase() +
      ' preset</option>' +
      ctx.exportPresets
        .filter((preset) => preset.format === format)
        .map(
          (preset) =>
            '<option value="' +
            esc(preset.name) +
            '"' +
            (preset.name === selectedPreset ? ' selected' : '') +
            '>' +
            esc(preset.name) +
            '</option>',
        )
        .join('');
    return (
      '<details id="export-presets"><summary>Export presets</summary><div class="export-preset-menu">' +
      '<div class="export-preset-row" role="group" aria-label="SVG export presets"><label for="svg-export-preset">SVG</label><select id="svg-export-preset" aria-label="SVG export preset">' +
      options('svg', ctx.selectedSvgExportPreset) +
      '</select><input id="svg-export-preset-name" type="text" maxlength="100" placeholder="SVG preset name" aria-label="SVG preset name" value="' +
      esc(ctx.svgExportPresetName) +
      '"><button type="button" data-action="save-svg-export-preset"></button></div>' +
      '<div class="export-preset-row" role="group" aria-label="PNG export presets"><label for="png-export-preset">PNG</label><select id="png-export-preset" aria-label="PNG export preset">' +
      options('png', ctx.selectedPngExportPreset) +
      '</select><input id="png-export-preset-name" type="text" maxlength="100" placeholder="PNG preset name" aria-label="PNG preset name" value="' +
      esc(ctx.pngExportPresetName) +
      '"><button type="button" data-action="save-png-export-preset"></button></div>' +
      (ctx.exportPresetLoadError
        ? '<output class="export-preset-error" role="alert">' +
          esc(ctx.exportPresetLoadError) +
          '</output>'
        : '') +
      '</div></details>'
    );
  }
  function sourceNavigationPanel() {
    const root = sourceRoot();
    if (ctx.sourcePicker && !sameSourceRoot(ctx.sourcePicker.root, root)) ctx.sourcePicker = null;
    const n = selectedNode();
    let html =
      '<section class="source-navigation" aria-label="Source editing"><h4 data-source-heading tabindex="-1">Source editing</h4>';
    if (ctx.sourceReturn) {
      html += `<button data-source-nav="back">Back: ${esc(ctx.sourceReturn.label)}</button><p>Back restores selection and graph view, not edits.</p>`;
      if (n && ['Text', 'Curve'].includes(n.type)) {
        const uses = directGeometryUses(current(), n.id);
        html += `<p>Source: ${esc(n.type)} · ${esc(nodeDisplayName(n))}. Editing original-stage values; downstream effects may change the final result.</p><p>${uses.directInputs} saved direct geometry inputs (${uses.directNodes} nodes), same composition. Shared uses also follow edits. This is not a visible instance count.</p>${current().locked ? '<p>Locked composition · read-only source.</p>' : ''}`;
      }
    }
    if (!root) html += '<p>Select one artwork or shape-output node to find its source.</p>';
    else if (
      ['Text', 'Curve'].includes(current().nodes.find((item) => item.id === root.nodeId)?.type)
    )
      html += '<p>This node is already a source. Use its existing fields below.</p>';
    else html += '<button data-source-nav="open">Edit source…</button>';
    if (ctx.sourcePicker) {
      const result = ctx.sourcePicker.result;
      html += `<div role="group" aria-label="Shape-content source candidates"><p role="status">${result.candidates.length} distinct Text / Curve sources. ${result.complete ? 'Known geometry routes searched.' : 'Incomplete search: other routes are unconfirmed. Choose explicitly.'}</p>`;
      for (const candidate of result.candidates) {
        const route = candidate.route
          .map((edge) => {
            const owner = current().nodes.find((item) => item.id === edge.nodeId);
            return `${owner?.name || edge.nodeId} / ${edge.input}`;
          })
          .join(' ← ');
        html += `<p><button data-source-nav="enter" data-source-id="${esc(candidate.nodeId)}">${esc(candidate.type)} · ${esc(candidate.name)} · ${esc(candidate.detail)}</button><small> ID: ${esc(candidate.nodeId)} · ${esc(route)} · ${candidate.directInputs} saved direct geometry inputs (${candidate.directNodes} nodes)</small></p>`;
      }
      for (const diagnostic of result.diagnostics)
        html += `<p class="warning">${esc(diagnostic.reason)} · ${esc(diagnostic.nodeId)}</p>`;
      html += '<button data-source-nav="cancel">Cancel source search</button></div>';
    }
    return html + '</section>';
  }
  function nodeGroupControls() {
    const layer = current(),
      groups = layer.nodeGroups || [];
    if (ctx.nodeGroupView.layerId !== layer.id) {
      ctx.nodeGroupView.layerId = layer.id;
      ctx.nodeGroupView.groupId = '';
    }
    const group = groups.find((g) => g.id === ctx.nodeGroupView.groupId);
    if (!group) ctx.nodeGroupView.groupId = '';
    const ids = [...ctx.selection],
      blocked = layer.locked || deletionBusy() || ctx.variableAction || ctx.osTextDrafts.size,
      assignedElsewhere = ids.some(
        (id) => ctx.renderNodeGroups.has(id) && ctx.renderNodeGroups.get(id) !== group,
      ),
      hasMembers = group?.nodeIds.some((id) => ctx.selection.has(id));
    const token = String(++ctx.nodeGroupView.serial);
    ctx.nodeGroupView.scope = {
      token,
      layerId: layer.id,
      groupId: group?.id,
      nodeIds: ids,
      envelope: ctx.session.state,
    };
    const button = (action, label, disabled) =>
      `<button class="mini" data-node-group-action="${action}" data-node-group-token="${token}" ${blocked || disabled ? 'disabled' : ''}>${label}</button>`;
    return `<details class="node-group-controls" data-node-groups ${ctx.nodeGroupView.open ? 'open' : ''}><summary>Groups (${groups.length})</summary><div class="node-group-fields"><select data-node-group-select aria-label="Node group"><option value="">Choose group</option>${groups.map((g) => `<option value="${g.id}" ${g === group ? 'selected' : ''}>${esc(g.name)} (${g.nodeIds.length})</option>`).join('')}</select><input data-node-group-name aria-label="Group name" placeholder="Group name" maxlength="100" value="${esc(group?.name || '')}" ${blocked ? 'disabled' : ''}><output>${ids.length} selected</output></div><div class="node-group-actions">${button('create', 'Create group', !ids.length || ids.some((id) => ctx.renderNodeGroups.has(id)))}${button('rename', 'Rename', !group)}${button('add', 'Add selected', !group || !ids.length || assignedElsewhere)}${button('move', 'Move into group', !group || !ids.length)}${button('remove', 'Remove from group', !hasMembers)}${button('ungroup', 'Ungroup', !group)}${button('cancel', 'Cancel name', false)}</div></details>`;
  }
  function nodePresetControls() {
    const presets = ctx.history.doc.nodePresets || [];
    const chosen = presets.find((p) => p.id === ctx.selectedNodePreset);
    const blocked =
      current().locked || deletionBusy() || ctx.variableAction || ctx.osTextDrafts.size;
    return `<div class="node-preset-controls" role="group" aria-label="Node presets">
    <select id="node-preset" aria-label="Node preset"><option value="">Presets</option>${presets.map((p) => `<option value="${esc(p.id)}" ${p === chosen ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
    <input id="node-preset-name" aria-label="Preset name" placeholder="Preset name" maxlength="100" value="${esc(chosen?.name || '')}">
    <button data-action="save-node-preset" ${blocked || !ctx.selection.size ? 'disabled' : ''}>Save preset</button>
    <button data-action="apply-node-preset" ${blocked || !chosen ? 'disabled' : ''}>Apply preset</button>
    <button data-action="update-node-preset" ${blocked || !chosen || !ctx.selection.size ? 'disabled' : ''}>Update preset</button>
  </div>`;
  }

  return {
    ...fields,
    bypassControl,
    nodeHeader,
    compactFields,
    nameInput,
    textPathControls,
    arrangementControls,
    openTypeControls,
    variableControls,
    desktopAxisControls,
    desktopTypographyControls,
    textControls,
    multiPathControls,
    positionReferenceControls,
    referenceControls,
    smoothControls,
    instancePointsControls,
    luminanceControls,
    roughenControls,
    resampleControls,
    cornerRoundControls,
    dashControls,
    autoHandlesControls,
    taperControls,
    bendControls,
    polarControls,
    twistControls,
    waveControls,
    puckerBloatControls,
    simplifyControls,
    blendExpansionControls,
    expandStrokeControls,
    convertToPathControls,
    trimControls,
    setPathStartControls,
    setClosureControls,
    reversePathControls,
    subdivideControls,
    mirrorControls,
    offsetControls,
    gradientControls,
    strokeControls,
    operationControls,
    nodeActions,
    expandedNodeBody,
    nodeHTML,
    transformControls,
    positionControllerControls,
    radialControls,
    wrapModeOptions,
    wrapControls,
    leadingControls,
    initialManualLeading,
    pairContext,
    matchesPairInput,
    pairKerningControls,
    typographyControls,
    characterFields,
    characterContext,
    characterFloating,
    characterControls,
    artworkQuickField,
    sameArtworkBlockCause,
    artworkQuickControlsMarkup,
    inspectorMarkup,
    alignmentIcon,
    alignmentPanel,
    exportPresetPanelMarkup,
    sourceNavigationPanel,
    nodeGroupControls,
    nodePresetControls,
  };
}
