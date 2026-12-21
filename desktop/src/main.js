import { workspaceIcon } from './ui-icons.js';
import { chooseNewProjectSize } from './new-project-dialog.js';
import { createProjectManager } from './project-manager.js';
import { projectLibrary, projectLibraryDesktop } from './project-library-client.js';
import { createLayerClipboardOwner } from './layer-clipboard-owner.js';
import { samePrivateFontSource } from './private-font-source.js';
import { createFontChoiceController } from './font-choice-controller.js';
import {
  fontPickerCatalogs,
  fontPickerItems,
  selectedFontPickerId,
  migrateFontFavorites,
  fontFamilyGroups,
  FONT_FILE_IMPORT_REQUIRED,
  sameFontFace,
} from './font-choice-ui.js';
import {
  fontChoiceControls,
  fontImportControls,
  textOutlineActions,
} from './font-choice-inspector.js';
import { createColorCoverageView } from './color-coverage-view.js';
import { colorCoveragePasses } from './color-coverage-passes.js';
import { sampleColorCoverage } from './color-coverage-sampling.js';
import { rasterizeCoverageAlpha } from './color-coverage-raster.js';
import { createSharedColorsPanel } from './shared-colors-panel.js';
import { createEffectsPanel } from './effects-panel.js';
import { ARTWORK_EFFECTS, planTransformEffect } from './effect-insert-plan.js';
import { graphWirePath } from './graph-wire-path.js';
import { graphAnchor, resolvePortAnchor } from './graph-wire-anchor.js';
import { createKeyColorRecipePanel } from './key-color-recipe-panel.js';
import { createHslColorPicker } from './hsl-color-popover.js';
import {
  mountAssetLibrary,
  getAssetLibraryPanel,
  closeAssetLibrary,
  canDeactivateAssetLibrary,
} from './asset-library.js';
import { createWorkspacePanels } from './workspace-panels.js';
import { createWorkspaceSurfaceAdapters } from './workspace-surfaces.js';
import { createUiSoundSettings } from './ui-sound-settings.js';
import { installLayerReorder } from './layer-reorder.js';
import { createGraphPanJoystick } from './graph-pan-joystick.js';
import { wrapExtent, basicTextWrap, withWrapExtent } from './text-wrap.js';
import { textWrapResizeContext, resizedTextWrapWidth } from './text-wrap-resize.js';
import {
  ARTBOARD_UNITS,
  displayLengthToDocumentUnits,
  documentUnitsToDisplayLength,
  formatDocumentLength,
} from './artboard-units.js';
import { SVG_EXPORT_PRECISIONS } from './svg-number-format.js';
import { STROKE_MARKERS, STROKE_MARKER_LABELS } from './stroke-markers.js';
import { formatParameterResult } from './parameter-result-format.js';
import { applyExportPreset, loadExportPresets, saveExportPreset } from './export-presets.js';
import { standardLigatureSupport, textFeatureReason } from './opentype-features.js';
import { initialLayerId } from './initial-layer.js';
import {
  planLayerFolderMove,
  planLayerFolderOrder,
  planLayerFolderRemoval,
  descendantLayerIds,
  isNestedFolder,
} from './layer-folders.js';
import {
  toolShortcutTarget,
  commandShortcutForEvent,
  planLockSelection,
  planUnlockAll,
  planHideSelection,
  planShowAll,
  planGroupSelection,
  planUngroupSelection,
} from './illustrator-shortcuts.js';
import { hasDotControls } from './dither-controls.js';
import { repeaterControls } from './repeater.js';
import { angleDialPointer, advanceAngleDial } from './repeater-angle-dial.js';
import { svgPartTarget } from './svg-part.js';
import {
  directSelectionSource,
  transformDirectPath,
  inverseAffineDelta,
  inverseAffinePoint,
} from './direct-selection.js';
import { hasLayerSolo, layerIsVisible } from './layer-visibility.js';
import { osTextIntent } from './os-font-outline.js';
import { desktopTextIntent } from './desktop-font-text.js';
import { queryShapeSources, directGeometryUses } from './source-navigation.js';
import { nodeCatalog, nodeCategories, nodePickerItems, searchNodeItems } from './node-catalog.js';
import { createViewerState, mountViewers, updateViewers } from './node-viewers.js';
import { createCompositionViewStateStore } from './composition-view-state.js';
import { attachExpressionCompletion, expressionReferenceType } from './expression-completion.js';
import { expressionTargetDisplay } from './expression-target-display.js';
import { starParameterLabel } from './parameter-display-label.js';
import { matchingNamedInstance } from './variable-font/named-instances.js';
import { collectCharacterSnapGeometry, characterGapGuidePath } from './character-snapping.js';
import { transformCharacterPoint } from './character-geometry.js';
import {
  constrainDirectionDrag,
  snapDirectionTranslation,
  directionGuidePath,
  snapGraphDirection,
} from './direction-snapping.js';
import { prepareImage, preflightImages, pngDimensions, rasterizeSVG } from './raster.js';
import { captureFocus, restoreFocus } from './focus.js';
import { graphemeDeletionRange, graphemeMovementCorrection } from './grapheme-editing.js';
import { textToolGroup } from './text-tool.js';
import { capturePointer } from './pointer-capture.js';
import { handlePolar, polarHandleValue, commitHandlePolar } from './handle-polar.js';
import {
  createRemapSnapshotGuard,
  inspectFreshRemapOutput,
  inspectRemapOutput,
  remapOutputValue,
  remapOutputDelta,
} from './remap-point-output.js';
import { selectedPointBounds, selectedPointArtboardBounds } from './selected-point-bounds.js';
import {
  boundsFromPathBounds,
  formatDragDelta,
  measureArtboardEdges,
  measureBetweenBounds,
  measureHoverSize,
  unionMeasureBounds,
} from './measure-guides.js';
import './style.css';
import { createNumericControlBehavior } from './numeric-control-behavior.js';
import {
  GRID_OPACITY_SURFACE,
  GEOMETRY_REPEATER_ROTATION_SURFACE,
  nodeParameterSurface,
  parameterPresentation,
  projectParameterPresentation,
  renderParameterPresentations,
} from './parameter-surface.js';
import { tangentCircleKey } from './tangent-circles-protocol.js';
import {
  tangentCanvasOverlay,
  tangentCanvasRows,
  tangentCirclePanel,
  tangentParameterLabel,
} from './tangent-path-ui.js';
import { snapTangentCircleCenter, snapTangentCircleRadius } from './tangent-path-snapping.js';
import { artworkMarqueeIds } from './canvas-artwork-marquee.js';
import { anchorMarqueeIds } from './direct-anchor-marquee.js';
import { anchorAlignments, pointAlignmentContext } from './point-alignment.js';
import { anchorDistributions } from './point-distribution.js';
import { ensureCommandMenus } from './command-menus.js';
import { ensureBoundaryControls, syncBoundaryViewerMode } from './boundary-controls.js';
import { ensureBuildInfo } from './build-info.js';
import {
  createPortableUpdater,
  RELEASE_PAGE_URL,
  checkForUpdate,
  applyPortableUpdate,
  openReleasePage,
} from './portable-updater.js';
import { keyerInputPickContext, planKeyerInputPick } from './keyer-input-pick.js';
import { openKeyerInputPicker } from './keyer-input-picker.js';
import { MAX_MASK_FEATHER } from './appearance-mask.js';
import { arrangeTextInspector, retainTextFontDisclosures } from './text-inspector-layout.js';
const graphemeEditingAvailable = typeof Intl.Segmenter === 'function',
  gridOpacitySliderPresentation = parameterPresentation(GRID_OPACITY_SURFACE, 'slider'),
  gridOpacityNumericPresentation = parameterPresentation(GRID_OPACITY_SURFACE, 'numeric');
// Shared keyboard picker. Document changes stay in the caller's typed Session.
function openSearchPanel({
  title,
  items,
  selectedId,
  query = '',
  action,
  onSelect,
  onCommit,
  onCancel,
  isFavorite,
  toggleFavorite,
  fontFilters = false,
  fontDiscovery,
  onRefreshFonts,
  categories,
  families,
  filterItems,
  rankItems,
  maxVisible,
  context,
  fallbackFocus,
}) {
  const previousFocus = document.activeElement;
  const dialog = document.createElement('dialog');
  dialog.className = 'search-panel';
  dialog.setAttribute('aria-label', title);
  dialog.innerHTML =
    '<header><strong></strong><button type="button" class="picker-close" aria-label="Close">×</button></header><div class="picker-search"><input type="search" autocomplete="off" spellcheck="false"><button type="button" class="picker-favorites" aria-label="Show favorite fonts" aria-pressed="false" title="Favorites">☆</button></div><div class="picker-list" role="listbox"></div><output class="picker-status" role="status"></output><footer><button type="button" class="picker-cancel">Cancel</button><button type="button" class="picker-apply"></button></footer>';
  dialog.querySelector('strong').textContent = title;
  const input = dialog.querySelector('input'),
    list = dialog.querySelector('.picker-list'),
    status = dialog.querySelector('output'),
    apply = dialog.querySelector('.picker-apply'),
    favorites = dialog.querySelector('.picker-favorites');
  const listId = `picker-${Math.random().toString(36).slice(2)}`;
  list.id = listId;
  list.setAttribute('aria-label', fontFilters ? 'Available font faces and styles' : title);
  input.setAttribute('aria-label', `${title} search`);
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-controls', listId);
  input.setAttribute('aria-expanded', 'true');
  input.setAttribute('aria-autocomplete', 'list');
  input.placeholder = `Search ${title.toLowerCase()}`;
  input.value = query;
  apply.textContent = action;
  favorites.hidden = !toggleFavorite;
  let activeId = selectedId,
    rows = [],
    closed = false,
    composing = false,
    favoriteOnly = false,
    lastNotified,
    resultPage = 0;
  let previousPage, nextPage;
  if (maxVisible) {
    previousPage = document.createElement('button');
    previousPage.type = 'button';
    previousPage.textContent = 'Previous';
    previousPage.setAttribute('aria-label', 'Previous results');
    nextPage = document.createElement('button');
    nextPage.type = 'button';
    nextPage.textContent = 'Next';
    nextPage.setAttribute('aria-label', 'Next results');
    dialog.querySelector('footer').prepend(previousPage, nextPage);
  }
  let familyFilter = '',
    weightFilter = '';
  let familySelect, weightSelect, technicalDetails, technicalIdentity;
  let discoveryStatus, refreshFonts;
  function updateFontDiscovery(discovery) {
    if (closed || !discoveryStatus) return;
    discoveryStatus.textContent = discovery.message;
    refreshFonts.disabled = discovery.pending;
  }
  let syncFontFilters = () => {};
  if (fontFilters) {
    const filters = document.createElement('div');
    filters.className = 'picker-search picker-font-filters';
    function select(label) {
      const wrapper = document.createElement('label');
      wrapper.textContent = label + ' ';
      const control = document.createElement('select');
      control.setAttribute('aria-label', label);
      wrapper.append(control);
      filters.append(wrapper);
      return control;
    }
    function option(control, value, label) {
      const entry = document.createElement('option');
      entry.value = value;
      entry.textContent = label;
      control.append(entry);
    }
    familySelect = select('Font family');
    weightSelect = select('Available weight');
    function familyOptions() {
      familySelect.replaceChildren();
      option(familySelect, '', 'All families');
      for (const family of [
        ...new Set(items.map((item) => item.metadata?.family).filter(Boolean)),
      ].sort())
        option(familySelect, `family:${family}`, family);
      option(familySelect, '__unknown__', 'Unknown family / legacy faces');
      if (familyFilter && ![...familySelect.options].some((entry) => entry.value === familyFilter))
        option(familySelect, familyFilter, familyFilter.slice('family:'.length));
      familySelect.value = familyFilter;
    }
    function weights(preserve = false) {
      const previous = preserve ? weightFilter : '';
      weightSelect.replaceChildren();
      option(weightSelect, '', 'All available weights');
      const faces = items.filter(
        (item) =>
          !familyFilter ||
          (familyFilter === '__unknown__'
            ? !item.metadata?.family
            : `family:${item.metadata?.family}` === familyFilter),
      );
      for (const weight of [
        ...new Set(faces.map((item) => item.metadata?.weightClass).filter((w) => w != null)),
      ].sort((a, b) => a - b))
        option(weightSelect, String(weight), String(weight));
      if (faces.some((item) => item.metadata?.weightClass == null))
        option(weightSelect, '__unknown__', 'Unknown weight');
      if (previous && ![...weightSelect.options].some((entry) => entry.value === previous))
        option(weightSelect, previous, previous === '__unknown__' ? 'Unknown weight' : previous);
      weightFilter = previous;
      weightSelect.value = previous;
    }
    familySelect.onchange = () => {
      familyFilter = familySelect.value;
      for (const family of families || [])
        if (
          familyFilter === `family:${family.label}` ||
          (familyFilter === '__unknown__' && !family.known)
        )
          expandedFamilies.add(family.id);
      weights();
      refresh();
    };
    weightSelect.onchange = () => {
      weightFilter = weightSelect.value;
      refresh();
    };
    familyOptions();
    weights();
    syncFontFilters = () => {
      familyOptions();
      weights(true);
    };
    dialog.querySelector('.picker-search').after(filters);
    const note = document.createElement('p');
    note.className = 'font-note';
    note.textContent =
      'Choose a real face/style below. Unknown metadata stays unknown; no synthetic bold or italic.';
    filters.after(note);
    if (fontDiscovery && onRefreshFonts) {
      const discovery = document.createElement('div');
      discovery.className = 'picker-font-discovery';
      discoveryStatus = document.createElement('output');
      discoveryStatus.className = 'picker-font-discovery-status';
      discoveryStatus.setAttribute('role', 'status');
      refreshFonts = document.createElement('button');
      refreshFonts.type = 'button';
      refreshFonts.className = 'picker-refresh-fonts';
      refreshFonts.textContent = 'Refresh fonts';
      refreshFonts.onclick = () => {
        if (!closed && !refreshFonts.disabled) onRefreshFonts();
      };
      discovery.append(discoveryStatus, refreshFonts);
      note.after(discovery);
      updateFontDiscovery(fontDiscovery);
    }
    technicalDetails = document.createElement('details');
    technicalDetails.className = 'font-technical-details';
    technicalDetails.hidden = true;
    const summary = document.createElement('summary');
    summary.textContent = 'Technical details';
    technicalIdentity = document.createElement('code');
    technicalDetails.append(summary, technicalIdentity);
    dialog.querySelector('footer').before(technicalDetails);
  }
  let categoryId = '';
  const expandedCategories = new Set(categories?.slice(0, 1).map((category) => category.id));
  const familyByItem = new Map(
    (families || []).flatMap((family) => family.itemIds.map((id) => [id, family.id])),
  );
  const enabledItemIds = new Set(items.filter((item) => !item.disabled).map((item) => item.id));
  const initialFamily =
    families?.find((family) => family.id === familyByItem.get(selectedId)) ||
    families?.find((family) => family.itemIds.some((id) => enabledItemIds.has(id))) ||
    families?.[0];
  const expandedFamilies = new Set(initialFamily ? [initialFamily.id] : []);
  let previousFontQuery = '';
  let pendingFontUpdate = null;
  let optionElements = [];
  const scrollSpace = document.createElement('div');
  scrollSpace.setAttribute('aria-hidden', 'true');
  let categorySelect, scope, clearScope;
  if (categories) {
    dialog.classList.add('node-search-panel');
    const filters = document.createElement('div');
    filters.className = 'picker-search picker-category-filters';
    const label = document.createElement('label');
    label.textContent = '分類（内蔵） ';
    categorySelect = document.createElement('select');
    categorySelect.setAttribute('aria-label', 'ノード分類');
    for (const category of [{ id: '', label: 'すべて' }, ...categories]) {
      const option = document.createElement('option');
      option.value = category.id;
      option.textContent = category.label;
      categorySelect.append(option);
    }
    label.append(categorySelect);
    scope = document.createElement('span');
    scope.className = 'picker-scope';
    scope.setAttribute('role', 'status');
    clearScope = document.createElement('button');
    clearScope.type = 'button';
    clearScope.textContent = '全体で検索';
    clearScope.className = 'picker-clear-scope';
    categorySelect.onchange = () => {
      categoryId = categorySelect.value;
      refresh();
    };
    clearScope.onclick = () => {
      categoryId = categorySelect.value = '';
      refresh();
      input.focus();
    };
    filters.append(label, scope, clearScope);
    dialog.querySelector('.picker-search').after(filters);
    const destination = document.createElement('p');
    destination.className = 'picker-context';
    destination.textContent = context;
    filters.before(destination);
  }
  const active = () => rows.find((item) => item.id === activeId && !item.disabled);
  // Scroll only this viewport. scrollIntoView can also move the dialog/page.
  function reveal(row, atTop = false) {
    if (!row) return;
    const viewport = list.getBoundingClientRect();
    const bounds = row.getBoundingClientRect();
    const top = bounds.top - viewport.top - list.clientTop + list.scrollTop;
    if (atTop) {
      // A short final category still needs enough trailing room to reach the top.
      const contentEnd =
        scrollSpace.getBoundingClientRect().top - viewport.top - list.clientTop + list.scrollTop;
      scrollSpace.style.height = `${Math.max(0, top + list.clientHeight - contentEnd)}px`;
      list.scrollTop = top;
    } else if (top < list.scrollTop) list.scrollTop = top;
    else if (top + bounds.height > list.scrollTop + list.clientHeight)
      list.scrollTop = top + bounds.height - list.clientHeight;
  }
  function highlight(scroll = !categories, forceNotify = false) {
    for (const row of optionElements)
      row.setAttribute('aria-selected', String(row.dataset.id === activeId));
    const index = rows.findIndex((item) => item.id === activeId);
    if (index >= 0) {
      input.setAttribute('aria-activedescendant', `${listId}-${index}`);
      if (scroll) reveal(optionElements[index]);
    } else input.removeAttribute('aria-activedescendant');
    apply.disabled = !active();
    if (technicalDetails) {
      const item = active();
      technicalDetails.hidden = !item?.technicalIdentity;
      technicalIdentity.textContent = item?.technicalIdentity
        ? `${item.choice.source} · ${item.technicalIdentity}`
        : '';
    }
    if (forceNotify || lastNotified !== activeId) {
      lastNotified = activeId;
      if (!maxVisible) status.textContent = '';
      onSelect?.(active());
    }
  }
  function refresh({ preserveSelection = false, scroll = !categories } = {}) {
    const words = input.value.trim().normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean);
    if (closed) return;
    rows = filterItems
      ? filterItems(items, input.value, categoryId)
      : items.filter(
          (item) =>
            (!favoriteOnly || isFavorite(item)) &&
            (!familyFilter ||
              (familyFilter === '__unknown__'
                ? !item.metadata?.family
                : `family:${item.metadata?.family}` === familyFilter)) &&
            (!weightFilter ||
              (weightFilter === '__unknown__'
                ? item.metadata?.weightClass == null
                : String(item.metadata?.weightClass) === weightFilter)) &&
            words.every((word) =>
              `${item.label} ${item.detail || ''} ${item.searchText || ''} ${item.metadata?.family || ''} ${item.metadata?.subfamily || ''} ${(item.metadata?.localizedNames || []).join(' ')}`
                .normalize('NFKC')
                .toLowerCase()
                .includes(word),
            ),
        );
    if (scope) {
      const label = categories.find((item) => item.id === categoryId)?.label || 'すべて';
      scope.textContent = `${categoryId ? label + '内' : '全体'} ${rows.length}件`;
      clearScope.hidden = !categoryId;
    }
    if (rankItems) rows = rankItems(rows, input.value);
    const grouped = categories && !input.value.trim() && !categoryId;
    const candidates = rows;
    if (maxVisible && !categories && !families) {
      resultPage = Math.min(resultPage, Math.max(0, Math.ceil(candidates.length / maxVisible) - 1));
      rows = candidates.slice(resultPage * maxVisible, (resultPage + 1) * maxVisible);
      previousPage.hidden = nextPage.hidden = candidates.length <= maxVisible;
      previousPage.disabled = resultPage === 0;
      nextPage.disabled = (resultPage + 1) * maxVisible >= candidates.length;
    }
    const familyCandidates = new Map();
    if (families) {
      for (const item of candidates) {
        const id = familyByItem.get(item.id);
        if (!id) continue;
        if (!familyCandidates.has(id)) familyCandidates.set(id, []);
        familyCandidates.get(id).push(item);
      }
      if (input.value !== previousFontQuery) {
        previousFontQuery = input.value;
        if (input.value.trim())
          for (const family of families)
            if (familyCandidates.has(family.id)) expandedFamilies.add(family.id);
      }
      rows = [
        ...candidates.filter((item) => !familyByItem.has(item.id)),
        ...families.flatMap((family) =>
          expandedFamilies.has(family.id) ? familyCandidates.get(family.id) || [] : [],
        ),
      ];
    }
    if (grouped)
      rows = categories.flatMap((category) =>
        expandedCategories.has(category.id)
          ? candidates.filter((item) => item.categoryId === category.id)
          : [],
      );
    const treeMode = grouped || !!families;
    list.setAttribute('role', treeMode ? 'tree' : 'listbox');
    input.setAttribute('aria-haspopup', treeMode ? 'tree' : 'listbox');
    const scrollTop = list.scrollTop;
    if (!grouped) scrollSpace.style.height = '0px';
    if (!rows.some((item) => item.id === activeId && !item.disabled))
      activeId = preserveSelection ? undefined : rows.find((item) => !item.disabled)?.id;
    list.replaceChildren();
    optionElements = [];
    const groups = new Map();
    if (grouped) {
      for (const category of categories) {
        const count = candidates.filter((item) => item.categoryId === category.id).length;
        if (!count) continue;
        const group = document.createElement('div');
        group.className = 'picker-category';
        group.dataset.category = category.id;
        group.setAttribute('role', 'treeitem');
        group.setAttribute('aria-label', category.label);
        group.setAttribute('aria-expanded', String(expandedCategories.has(category.id)));
        group.tabIndex = 0;
        const heading = document.createElement('div');
        heading.className = 'picker-category-heading';
        heading.textContent = `${expandedCategories.has(category.id) ? '▾' : '▸'} ${category.label} (${count})`;
        const children = document.createElement('div');
        children.setAttribute('role', 'group');
        children.hidden = !expandedCategories.has(category.id);
        group.append(heading, children);
        const toggle = () => {
          if (closed || composing) return;
          const opening = !expandedCategories.has(category.id);
          if (opening) expandedCategories.add(category.id);
          else expandedCategories.delete(category.id);
          refresh();
          const next = [...list.children].find((entry) => entry.dataset.category === category.id);
          next?.focus({ preventScroll: true });
          if (opening) reveal(next.querySelector('.picker-category-heading'), true);
        };
        heading.onclick = toggle;
        group.onkeydown = (event) => {
          if (event.target !== group || event.isComposing || event.keyCode === 229 || composing)
            return;
          if (['Enter', ' ', 'ArrowRight', 'ArrowLeft'].includes(event.key)) {
            event.preventDefault();
            if (event.repeat) return;
            if (event.key === 'ArrowRight' && expandedCategories.has(category.id)) return;
            if (event.key === 'ArrowLeft' && !expandedCategories.has(category.id)) return;
            toggle();
          } else if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
            event.preventDefault();
            const next =
              event.key === 'ArrowDown' ? group.nextElementSibling : group.previousElementSibling;
            next?.focus({ preventScroll: true });
            reveal(next?.querySelector('.picker-category-heading'));
          }
        };
        list.append(group);
        groups.set(category.id, children);
      }
    }
    if (families) {
      for (const family of families) {
        const count = familyCandidates.get(family.id)?.length || 0;
        if (!count) continue;
        const group = document.createElement('div');
        group.className = 'picker-category picker-family';
        group.dataset.fontFamily = family.id;
        group.setAttribute('role', 'treeitem');
        group.setAttribute('aria-label', family.label);
        group.setAttribute('aria-expanded', String(expandedFamilies.has(family.id)));
        group.tabIndex = 0;
        const heading = document.createElement('div');
        heading.className = 'picker-category-heading picker-family-heading';
        heading.textContent = `${expandedFamilies.has(family.id) ? '▾' : '▸'} ${family.label} (${count})`;
        const children = document.createElement('div');
        children.setAttribute('role', 'group');
        children.hidden = !expandedFamilies.has(family.id);
        group.append(heading, children);
        const toggle = () => {
          if (closed || composing) return;
          if (expandedFamilies.has(family.id)) expandedFamilies.delete(family.id);
          else expandedFamilies.add(family.id);
          refresh();
          const next = [...list.children].find((entry) => entry.dataset.fontFamily === family.id);
          next?.focus({ preventScroll: true });
          reveal(next?.querySelector('.picker-family-heading'));
        };
        heading.onclick = toggle;
        group.onkeydown = (event) => {
          if (event.target !== group || event.isComposing || event.keyCode === 229 || composing)
            return;
          if (['Enter', ' ', 'ArrowRight', 'ArrowLeft'].includes(event.key)) {
            event.preventDefault();
            if (
              event.repeat ||
              (event.key === 'ArrowRight' && expandedFamilies.has(family.id)) ||
              (event.key === 'ArrowLeft' && !expandedFamilies.has(family.id))
            )
              return;
            toggle();
          } else if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
            event.preventDefault();
            const next =
              event.key === 'ArrowDown' ? group.nextElementSibling : group.previousElementSibling;
            next?.focus({ preventScroll: true });
            reveal(next?.querySelector('.picker-family-heading'));
          }
        };
        list.append(group);
        groups.set(family.id, children);
      }
    }
    rows.forEach((item, index) => {
      const row = document.createElement('div');
      row.className = 'picker-option';
      row.dataset.id = item.id;
      row.id = `${listId}-${index}`;
      row.setAttribute('role', treeMode ? 'treeitem' : 'option');
      row.setAttribute('aria-disabled', String(!!item.disabled));
      const name = document.createElement('span');
      name.textContent =
        families && item.metadata?.subfamily ? item.metadata.subfamily : item.label;
      row.setAttribute('aria-label', `${item.label}${item.detail ? ` · ${item.detail}` : ''}`);
      if (typeof item.fullName === 'function') {
        const fullName = item.fullName();
        row.title = fullName;
        row.setAttribute('aria-description', fullName);
      }
      row.append(name);
      if (item.detail) {
        const detail = document.createElement('small');
        detail.textContent = item.detail;
        row.append(detail);
      }
      if (toggleFavorite) {
        const star = document.createElement('button');
        star.type = 'button';
        star.className = 'picker-star';
        star.textContent = isFavorite(item) ? '★' : '☆';
        star.setAttribute('aria-label', `Favorite ${item.label}`);
        star.setAttribute('aria-pressed', String(isFavorite(item)));
        star.onclick = (event) => {
          event.stopPropagation();
          toggleFavorite(item);
          refresh();
          input.focus();
        };
        row.append(star);
      }
      row.onclick = () => {
        if (closed || item.disabled) return;
        activeId = item.id;
        // Explicitly choosing the same row must re-arm a failed preparation.
        // Passive refreshes still deduplicate selection notifications.
        highlight(!categories, true);
        input.focus({ preventScroll: true });
      };
      row.ondblclick = () => {
        if (!closed && !item.disabled && rows.includes(item)) {
          activeId = item.id;
          commit();
        }
      };
      (groups.get(familyByItem.get(item.id) || item.categoryId) || list).append(row);
      optionElements.push(row);
    });
    if (grouped) {
      list.append(scrollSpace);
      // Keep the current viewport when closing a short category as well.
      const contentEnd =
        scrollSpace.getBoundingClientRect().top -
        list.getBoundingClientRect().top -
        list.clientTop +
        list.scrollTop;
      scrollSpace.style.height = `${Math.max(parseFloat(scrollSpace.style.height) || 0, scrollTop + list.clientHeight - contentEnd)}px`;
    }
    highlight(scroll);
    if (categories) list.scrollTop = scrollTop;
    if (!candidates.length)
      status.textContent = categories ? '該当するノードはありません' : 'No matches';
    else if (maxVisible)
      status.textContent =
        candidates.length > maxVisible
          ? `${resultPage * maxVisible + 1}–${resultPage * maxVisible + rows.length} of ${candidates.length}`
          : '';
  }
  function updateFontItems(nextItems, nextFamilies) {
    if (closed || !fontFilters || !families) return;
    if (composing) {
      pendingFontUpdate = { items: nextItems, families: nextFamilies };
      // Keep the input intact during IME, but invalidate a removed choice now
      // so its in-flight preparation cannot commit before composition ends.
      if (activeId && !nextItems.some((item) => item.id === activeId && !item.disabled)) {
        activeId = undefined;
        highlight(false);
      }
      return;
    }
    const focused = document.activeElement,
      focusedFamily = focused?.closest?.('.picker-family')?.dataset.fontFamily,
      focusedRow = focused?.closest?.('.picker-option')?.dataset.id,
      focusedStar = focused?.classList?.contains('picker-star'),
      focusedInList = list.contains(focused),
      previousActive = activeId,
      wasApplyDisabled = apply.disabled,
      previousScroll = list.scrollTop,
      oldFamilies = new Set(families.map((family) => family.id));
    items = nextItems;
    families = nextFamilies;
    familyByItem.clear();
    for (const family of families) for (const id of family.itemIds) familyByItem.set(id, family.id);
    for (const family of families)
      if (
        !oldFamilies.has(family.id) &&
        (input.value.trim() ||
          familyFilter === `family:${family.label}` ||
          (familyFilter === '__unknown__' && !family.known))
      )
        expandedFamilies.add(family.id);
    syncFontFilters();
    if (status.textContent === 'No matches') status.textContent = '';
    refresh({ preserveSelection: true, scroll: false });
    list.scrollTop = previousScroll;
    if (activeId === previousActive) apply.disabled = wasApplyDisabled || !active();
    if (focusedInList && !focused.isConnected) {
      const row = optionElements.find((element) => element.dataset.id === focusedRow),
        family = [...list.querySelectorAll('.picker-family')].find(
          (element) => element.dataset.fontFamily === focusedFamily,
        );
      (focusedStar ? row?.querySelector('.picker-star') : family || input)?.focus({
        preventScroll: true,
      });
      if (!document.activeElement || !dialog.contains(document.activeElement))
        input.focus({ preventScroll: true });
    }
  }
  const panel = {
    get closed() {
      return closed;
    },
    get activeId() {
      return activeId;
    },
    status(text, ready = true) {
      if (closed) return;
      status.textContent = text;
      apply.disabled = !ready || !active();
    },
    updateFontItems,
    updateFontDiscovery,
    close(cancel = false) {
      if (closed) return;
      closed = true;
      pendingFontUpdate = null;
      if (cancel) onCancel?.();
      dialog.close();
      dialog.remove();
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
      else fallbackFocus?.();
    },
  };
  function commit() {
    if (!closed && !composing && active()) onCommit(active());
  }
  dialog.querySelector('.picker-close').onclick = () => panel.close(true);
  dialog.querySelector('.picker-cancel').onclick = () => panel.close(true);
  apply.onclick = commit;
  favorites.onclick = () => {
    favoriteOnly = !favoriteOnly;
    favorites.setAttribute('aria-pressed', String(favoriteOnly));
    refresh();
    input.focus();
  };
  if (maxVisible) {
    const turnPage = (delta) => {
      resultPage += delta;
      refresh({ scroll: false });
      list.scrollTop = 0;
      if (delta > 0 && nextPage.disabled) previousPage.focus();
      if (delta < 0 && previousPage.disabled) nextPage.focus();
    };
    previousPage.onclick = () => turnPage(-1);
    nextPage.onclick = () => turnPage(1);
  }
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    panel.close(true);
  });
  dialog.addEventListener('compositionstart', () => {
    composing = true;
  });
  dialog.addEventListener('compositionend', () => {
    composing = false;
    resultPage = 0;
    if (pendingFontUpdate) {
      const update = pendingFontUpdate;
      pendingFontUpdate = null;
      updateFontItems(update.items, update.families);
    } else refresh();
  });
  input.oninput = () => {
    if (!composing) {
      resultPage = 0;
      refresh();
    }
  };
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.isComposing || event.keyCode === 229 || composing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      panel.close(true);
    } else if (['ArrowDown', 'ArrowUp'].includes(event.key) && event.target === input) {
      event.preventDefault();
      const enabled = rows.filter((item) => !item.disabled);
      if (!enabled.length) {
        if (families) list.querySelector('.picker-family')?.focus({ preventScroll: true });
        return;
      }
      const index = enabled.findIndex((item) => item.id === activeId);
      activeId =
        enabled[(index + (event.key === 'ArrowDown' ? 1 : -1) + enabled.length) % enabled.length]
          .id;
      // A single visible row can also be reselected from the keyboard.
      highlight(true, true);
    } else if (event.key === 'Enter') {
      // Buttons retain their normal action (favorites/cancel), search commits.
      if (event.target !== input) return;
      event.preventDefault();
      if (!event.repeat) commit();
    }
  });
  document.body.append(dialog);
  dialog.showModal();
  input.focus();
  // Return the handle before a preview callback can use it.
  queueMicrotask(() => {
    if (!closed) refresh();
  });
  return panel;
}

// Keep native select semantics for existing connection dialogs while adding search.
function searchConnectionOptions(dialog) {
  const select = dialog.querySelector('select'),
    apply = dialog.querySelector('[data-confirm]');
  const input = document.createElement('input');
  input.type = 'search';
  input.placeholder = 'Search nodes or output IDs';
  input.setAttribute('aria-label', 'Search connection nodes');
  select.before(input);
  const currentOption = select.querySelector('option[selected]');
  if (currentOption) select.value = currentOption.value;
  const options = [...select.options].map((option) => option.cloneNode(true));
  let selected = select.value;
  select.addEventListener('change', () => {
    selected = select.value;
  });
  input.addEventListener('input', () => {
    const words = input.value.trim().normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean);
    const matches = options.filter((option) =>
      words.every((word) =>
        `${option.textContent} ${option.value}`.normalize('NFKC').toLowerCase().includes(word),
      ),
    );
    select.replaceChildren(...matches.map((option) => option.cloneNode(true)));
    if (matches.some((option) => option.value === selected)) select.value = selected;
    apply.disabled = !matches.some((option) => !option.disabled);
  });
  input.addEventListener('keydown', (event) => {
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      if (!apply.disabled) apply.click();
    }
    if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      const options = [...select.options].filter((option) => !option.disabled);
      if (!options.length) return;
      const index = options.findIndex((option) => option.value === select.value);
      select.value =
        options[
          (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length
        ].value;
      selected = select.value;
    }
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.isComposing) {
      event.preventDefault();
      closeEditorDialog(dialog);
    }
  });
  input.focus();
}

import {
  resolveArtworkDuplicateTarget,
  resolveArtworkDuplicateSelection,
} from './artwork-creation.js';
import { resolveArtworkMoveSelection, translateArtworkTargets } from './artwork-multi-move.js';
import { resolveArtworkQuickControls } from './artwork-quick-controls.js';
import { isGradientFill } from './artwork-gradient.js';
import { resolveGradientHandles, dragGradientHandle } from './gradient-handles.js';
import { resolveRectangleCorners, rectangleCornerDragRadius } from './rectangle-corners.js';
import { formatEyedropperPick, resolveEyedropperTarget, sampleArtworkPaint } from './eyedropper.js';
import { artworkAlignments } from './artwork-alignment.js';
import { artworkDistributions } from './artwork-distribution.js';
import { artworkGapDistributions } from './artwork-gap-distribution.js';
import { resolveArtworkOrderTarget } from './artwork-ordering.js';
import { moveArtworkLayerBefore } from './artwork-ordering.js';
import {
  findFreeNodePosition,
  adjacentNodeOffset,
  fitScale,
  unionBounds,
  anchoredPan,
  anchoredScroll,
  wheelPixels,
} from './layout.js';
import { readSVGSource } from './svg-import.js';
import {
  desktop,
  saveFile,
  openFile,
  openSVGSource,
  writeProject,
  releaseProject,
  chooseUnsaved,
  registerClose,
  listSystemFonts,
  readSystemFont,
  listOsOutlineFonts,
  outlineOsText,
  listDesktopFontFaces,
  listDesktopFontAxes,
  shapeDesktopText,
  openPrivateFontFile,
  listPrivateFontAxes,
  shapePrivateFontText,
  DocumentLifecycle,
  beginRecovery,
  writeRecovery,
  listRecovery,
  readRecovery,
  acknowledgeRecovery,
} from './storage.js';
import { RecoveryAutosave } from './recovery-autosave.js';
import { readOsFontCatalog, osFontAvailability, osFontDiscoveryStatus } from './os-font-catalog.js';
import {
  parseFont,
  resolveFonts,
  makeVariableFontAsset,
  makeFontAsset,
  MAX_FONT_BYTES,
  MAX_PROJECT_BYTES,
} from './fonts.js';
import {
  MAX_COMPOSITIONS,
  activeCompositionDocument,
  deserializeCompositionProject,
  migrateLegacyDocumentToCompositionProject,
  serializeCompositionProject,
  validateCompositionProject,
} from './composition-project-model.js';
import { importsLiveKeyColors } from './color-slots.js';
import { directSharedColorUses } from './shared-color-uses.js';
import {
  COMPOSITION_PROPERTY_REFERENCE_SCHEMA_VERSION,
  QUALIFIED_COLOR_REFERENCE_SCHEMA_VERSION,
  COMPONENT_COMPOSITION_REFERENCE_SCHEMA_VERSION,
  compositionPropertyReferencesInProject,
  qualifiedColorReferencesInProject,
  componentCompositionReferencesInProject,
} from './curve-point-reference.js';
import { createCompositionSessionOwner } from './composition-session-owner-core.js';
import {
  blankDocument,
  hasEmptyOutput,
  node,
  point,
  uid,
  clone,
  cloneDocument,
  bindProjectDocumentContext,
  sameDocument,
  definitions,
  parameters,
  activeParameters,
  booleanInputKeys,
  booleanPendingInputKey,
  operationOptions,
  setOperation,
  bypassContract,
  parseStrokeDash,
  radialSettings,
  assertClosedOffsetChange,
  textPathTargets,
  parameter,
  outputType,
  outputPorts,
  vectorReferenceTargets,
  expressionReferenceTargets,
  expressionReferenceTargetsForDocument,
  expressionReferenceTargetsForProject,
  previewColorExpression,
  referenceTarget,
  socketCompatibleFor,
  evaluate as evaluateCore,
  enableRemapPoint,
  remapFingerprintMatches,
  pathData,
  signature,
  connect,
  disconnect,
  deserialize,
  exportSVG,
  exportScene,
  renderElement,
  createVariableDocumentPreparer,
  createVariablePreparationController,
  scrubNumericValues,
  guideDefaults,
  guideSettings,
  gridAnchors,
  resolveGridOrigin,
  resolveGridBasis,
  gridLineLayout,
  snapTranslation,
  collectSnapLayerBounds,
  pathBounds,
  layoutGridDefaults,
  layoutGridLines,
  characterOccurrences,
  textEditGeometry,
  nearestTextCaret,
  resolveNodeOutputTargets,
  isTransform,
  transformExtensions,
  transformParameter,
  pointControlTargets,
  hitPointControl,
  hitPathSegment,
  insertionRemapDependents,
  inverseCharacterDelta,
  characterBoxPoints,
  hitCharacter,
  setCharacterOffsets,
  characterPairFromIds,
  characterPairInRange,
  CHARACTER_STYLE_KEYS,
  characterIdsInRange,
  createCharacterPositions,
  objectResizeHandles,
  resizedObjectValue,
  anchorFromOutputDelta,
  transformHandleGeometry,
  scaleFromHandle,
  rotationHandleAngle,
  rotationHandleDelta,
  rotationFromHandle,
  expression,
} from './core.js';
const app = document.querySelector('#app');
const uiSound = createUiSoundSettings({
  document,
  storage: {
    getItem: (key) => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value),
  },
  onSaveError: () => notify('Sound preferences could not be saved', true),
});
window.addEventListener('pagehide', (event) => {
  if (!event.persisted) uiSound.dispose();
});
const osTextDrafts = new Map();
let privateFontFiles = []; // Process-only capabilities; never serialized.
let privateFontOpenPending = false;
let osFontCatalog = { families: null, faces: null, familiesError: false, facesError: false };
let osFontCatalogRequest = 0;
let osFontCatalogPending = false;
let editorPicker = null,
  fontPreview = null;
let keyerInputPicker = null;
const ALIGN_PREFERENCES_KEY = 'nect.alignment-panel.v1';
let alignmentPreferences = readAlignmentPreferences();
const keyColorRecipePanel = createKeyColorRecipePanel({
  document,
  getSession: () => session,
  getDocument: () => history.doc,
  getCoverageSnapshot: () => coverageView.snapshot(),
  onArtworkPreview: (immediate = true) => updateCanvas(immediate),
  dispatch: (type, payload, envelope) => commandChange(type, payload, undefined, false, envelope),
  notify: (message, error) => notify(message, error),
});
const sharedColors = createSharedColorsPanel({
  app,
  live: true,
  externalVisibility: true,
  onPreview: () => updateCanvas(true),
  getCoverageSnapshot: () => coverageView.snapshot(),
  getSession: () => session,
  getDocument: () => history.doc,
  getProjectIdentity: () => documents.generation,
  dispatch: (type, payload, envelope, { deferRender = false } = {}) =>
    commandChange(
      type,
      payload,
      undefined,
      type === 'rename-color-slot' && (pointerActive || deferRender),
      envelope,
    ),
  render: () => render(),
  notify: (message, error) => notify(message, error),
  onClose: () => workspacePanels.close('colors'),
  onFindUses: (slotId, anchor) => openDirectColorUses(slotId, anchor),
  onOpenKeyColorRecipe: (anchor) => {
    hslPicker.close();
    keyColorRecipePanel.open(anchor);
  },
});
const hslPicker = createHslColorPicker({
  document,
  onCommit: ({ target, hex }) => {
    if (
      session !== target.session ||
      session.state.sessionId !== target.sessionId ||
      session.state.expectedRevision !== target.revision ||
      current().id !== target.layerId ||
      deletionBusy() ||
      variableAction
    )
      throw Error('Color edit cancelled: document or edit state changed');
    const node = current().nodes.find((n) => n.id === target.nodeId),
      q = node && parameter(node, target.key);
    if (
      !q ||
      q.type !== 'Color' ||
      node.locked ||
      current().locked ||
      q.locked ||
      q.colorSlotId !== undefined
    )
      throw Error('Color is no longer editable');
    const before = q.value || { hex: current().fill, alpha: 1 };
    if (before.hex.toLowerCase() === hex.toLowerCase()) return true;
    const result = commandChange(
      target.base ? 'set-parameter-base' : 'set-parameter',
      { nodeId: target.nodeId, key: target.key, value: { ...before, hex } },
      undefined,
      true,
    );
    if (!result) return false;
    target.revision = session.state.expectedRevision;
    return true;
  },
  onError: (error) => notify(error.message || String(error), true),
});
app.addEventListener(
  'pointerdown',
  (event) => {
    if (event.target.closest?.('[data-hsl-picker-open]')) event.stopImmediatePropagation();
  },
  true,
);
app.addEventListener(
  'click',
  (event) => {
    const swatch = event.target.closest?.('[data-hsl-picker-open]');
    if (!swatch) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (swatch.disabled) return;
    const field = swatch.closest('.field'),
      node = current().nodes.find((n) => n.id === field?.dataset.node),
      q = node && parameter(node, field.dataset.key);
    if (
      !q ||
      q.type !== 'Color' ||
      q.locked ||
      node.locked ||
      current().locked ||
      q.colorSlotId !== undefined
    )
      return;
    const label = node.name + ' ' + field.dataset.key;
    hslPicker.open({
      anchor: swatch,
      label,
      color: q.value || { hex: current().fill, alpha: 1 },
      context: {
        layerId: current().id,
        nodeId: node.id,
        key: field.dataset.key,
        base: !!(q.expression || q.source),
        revision: session.state.expectedRevision,
        sessionId: session.state.sessionId,
        session,
      },
    });
  },
  true,
);
const coverageFontIds = new WeakMap();
let nextCoverageFontId = 0;
const coverageView = createColorCoverageView({
  app,
  isOpen: () => sharedColors.open && workspacePanels.active.left === 'colors',
  getKey: () =>
    JSON.stringify([
      session.state.sessionId,
      session.state.expectedRevision,
      Object.entries(activeFonts())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, font]) => {
          if (font && typeof font === 'object') {
            if (!coverageFontIds.has(font)) coverageFontIds.set(font, ++nextCoverageFontId);
            return [name, coverageFontIds.get(font)];
          }
          return [name, String(font)];
        }),
    ]),
  measure: (isCurrent) => {
    const doc = history.doc;
    const passes = colorCoveragePasses(exportScene(doc, activeFonts()), doc);
    return sampleColorCoverage(
      (doc.colorSlots || []).map((slot) => slot.id),
      passes,
      doc,
      rasterizeCoverageAlpha,
      isCurrent,
    );
  },
});
const effectsPanel = createEffectsPanel({
  document,
  getTarget: effectPanelTarget,
  getTargetVersion: effectPanelVersion,
  getEntries: () =>
    Object.entries(ARTWORK_EFFECTS).map(([id, type]) => {
      const entry = nodeCatalog.find((item) => item.typeId === type);
      return {
        id,
        label: nodeTypeLabel(type),
        aliases: [entry?.labelJa, ...(entry?.aliases || [])].filter(Boolean),
      };
    }),
  onApply: applyArtworkEffect,
  onError: (error) => notify(error.message, true),
});
const workspacePanels = createWorkspacePanels({
  storage: {
    getItem: (key) => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value),
  },
  adapters: createWorkspaceSurfaceAdapters({
    getAssetPanel: getAssetLibraryPanel,
    canDeactivateAssets: canDeactivateAssetLibrary,
    onAssets: (focus = true) => {
      if (getAssetLibraryPanel()) closeAssetLibrary();
      else openAssetLibrary(focus);
    },
    onColors: () => coverageView.refresh(),
    createColorsView: () => sharedColors.createView(),
    canDeactivateColors: () => sharedColors.canDeactivate,
    createEffectsView: () => effectsPanel.createView(),
    refreshEffectsView: () => effectsPanel.refreshTarget(),
    canDeactivateEffects: () => effectsPanel.canDeactivate,
    onAlign: () => {},
  }),
});
function readAlignmentPreferences() {
  try {
    const value = JSON.parse(localStorage.getItem(ALIGN_PREFERENCES_KEY) || '{}');
    return {
      reference: value.reference === 'artboard' ? 'artboard' : 'selection',
      spacing:
        Number.isFinite(value.spacing) && Math.abs(value.spacing) <= 100000 ? value.spacing : null,
    };
  } catch {
    return { reference: 'selection', spacing: null };
  }
}
function saveAlignmentPreferences() {
  try {
    localStorage.setItem(ALIGN_PREFERENCES_KEY, JSON.stringify(alignmentPreferences));
  } catch {
    notify('Alignment preferences could not be saved', true);
  }
}
function editAlignmentSpacing(input, commit = false) {
  const value = input.value.trim() ? Number(input.value) : null;
  if (
    input.validity?.badInput ||
    (value !== null && (!Number.isFinite(value) || Math.abs(value) > 100000))
  ) {
    for (const button of app.querySelectorAll('[data-distribute-gap]')) button.disabled = true;
    if (commit) {
      input.value = alignmentPreferences.spacing ?? '';
      editAlignmentSpacing(input);
      notify('Spacing must be within ±100000 px', true);
    }
    return;
  }
  alignmentPreferences.spacing = value;
  saveAlignmentPreferences();
  const resolved = alignmentTargets();
  const eligible =
    resolved.scope !== 'nodes' &&
    resolved.move.supported &&
    resolved.ids.length >= (value === null ? 3 : 2);
  for (const button of app.querySelectorAll('[data-distribute-gap]')) {
    button.dataset.distributeSpacing = String(value ?? '');
    button.dataset.eligible = String(!!eligible);
    button.disabled = !eligible || alignmentBusy();
    button.title =
      value === null
        ? 'Equal gaps; fixed outer edges'
        : `Fixed gap ${value} px; fixed leading edge`;
  }
}
// Opt-in variable fonts keep active prepared geometry separate from the next candidate.
let bundledFont = null;
let variableBridge = null,
  variableAction = null,
  variablePreviewFonts = null;
const hasVariableFonts = (doc) =>
  Object.values(doc.fontAssets || {}).some((a) => a.kind === 'variable-glyf-v1');
const variableNode = (id) => current().nodes.find((n) => n.id === id)?.variation;
const fontsFromBridge = (bridge) => ({
  ...(bundledFont ? { default: bundledFont } : {}),
  ...(bridge?.fonts() || {}),
});
const activeFonts = () => fontsFromBridge(variableBridge);
function cancelVariableAction() {
  variableAction?.controller.abort();
  if (variableAction?.switching)
    variableAction.owner.cancelPreparedCompositionSwitch(variableAction.bridge);
  else variableAction?.owner.cancelPrepared(variableAction.bridge);
  if (variableAction?.opening || variableAction?.ownedBridge) variableAction.bridge.dispose();
  variableAction = null;
  variablePreviewFonts = null;
  fontPreview = null;
}
function variableError(error) {
  const reasons = {
    VARIABLE_VERTICAL_UNSUPPORTED: 'Variable fonts support horizontal text only.',
    VARIABLE_WRAP_UNSUPPORTED: 'Variable fonts do not support wrapping yet.',
    VARIABLE_PATH_UNSUPPORTED: 'Variable fonts do not support text on a path yet.',
    VARIABLE_ARRANGEMENT_UNSUPPORTED:
      'Variable fonts do not support maintained character arrangements yet.',
    VARIABLE_RANGE_UNSUPPORTED:
      'Variable fonts support whole-text styling only; remove character adjustments first.',
    INVALID_AXES: 'Enter a finite value within the advertised axis range.',
    UNSUPPORTED_MAPPING:
      'This experimental font path supports simple, single-line Latin text only. Complex scripts, combining marks, emoji and line breaks are unsupported.',
    TEXT_LIMIT: 'Variable text must contain 1–1024 characters.',
    TIMEOUT: 'Variable font preparation timed out; try a smaller text or another font.',
    VARIABLE_FEATURES_UNSUPPORTED: 'Variable fonts currently require automatic kerning.',
    UNSUPPORTED_FORMAT:
      'Choose a supported monochrome glyf/gvar variable TTF. CFF2, color and extended variation tables are not supported.',
  };
  return reasons[error.code || error.message] || error.message;
}
async function preparedChange(
  type,
  payload,
  text = 'Updated',
  envelope = session.state,
  preview = false,
  isCurrent = () => true,
  signal,
) {
  if (signal?.aborted) return null;
  cancelVariableAction();
  variableBridge ||= createVariableDocumentPreparer();
  const action = {
    owner: session,
    bridge: variableBridge,
    revision: envelope.expectedRevision,
    controller: createVariablePreparationController(),
  };
  variableAction = action;
  const cancelFromParent = () => {
    if (variableAction === action) cancelVariableAction();
    else action.controller.abort();
  };
  signal?.addEventListener('abort', cancelFromParent, { once: true });
  notify('Preparing variable text… Escape cancels');
  try {
    const token = await action.owner.prepareCommand(
      { ...envelope, type, payload: { layerId: current().id, ...payload } },
      variableBridge,
      { signal: action.controller.signal },
    );
    if (variableAction !== action || session !== action.owner) return null;
    if (!isCurrent()) {
      cancelVariableAction();
      notify('Edit or selection changed; operation cancelled', true);
      if (
        documents.hasDraft() ||
        editingControl(document.activeElement) ||
        sharedColors.editing ||
        numericInputDrafts.has(document.activeElement)
      )
        needsRender = true;
      else render();
      return null;
    }
    if (preview) {
      const prepared = action.owner.preparedSnapshot(token);
      fontPreview = prepared.document;
      variablePreviewFonts = prepared.fonts;
      updateCanvas(true);
      notify('Variable axis preview · finish editing to apply; Escape cancels');
      return token;
    }
    const result = action.owner.commitPrepared(token);
    variableAction = null;
    notify(text);
    render();
    return result;
  } catch (error) {
    if (variableAction === action) {
      variableAction = null;
      notify(
        `Variable font edit rejected; current document preserved: ${variableError(error)}`,
        true,
      );
      render();
    }
    return null;
  } finally {
    signal?.removeEventListener('abort', cancelFromParent);
  }
}
async function prepareOpenDocument(next, options = {}) {
  const project = asCompositionProject(next),
    activeCompositionId = options.activeCompositionId ?? project.compositions[0].id,
    document = activeCompositionDocument(project, activeCompositionId);
  if (!hasVariableFonts(document)) {
    replaceDocument(project, { ...options, activeCompositionId });
    return;
  }
  bindProjectDocumentContext(document, project, activeCompositionId);
  cancelVariableAction();
  const bridge = createVariableDocumentPreparer();
  const owner = session,
    revision = session.state.expectedRevision;
  const action = {
    owner,
    bridge,
    opening: true,
    revision,
    controller: createVariablePreparationController(),
  };
  variableAction = action;
  notify('Preparing variable fonts before opening… Escape cancels');
  try {
    const ticket = await bridge.prepareDocument(document, { signal: action.controller.signal });
    if (
      variableAction !== action ||
      session !== owner ||
      session.state.expectedRevision !== revision
    )
      throw Error('Document changed while preparing; open the file again');
    bridge.activate(ticket);
    variableAction = null;
    replaceDocument(project, { ...options, activeCompositionId, preparedBridge: bridge });
  } catch (error) {
    if (variableAction === action) variableAction = null;
    bridge.dispose();
    throw Error(variableError(error));
  }
}

document.addEventListener(
  'keydown',
  (event) => {
    if (event.key !== 'Escape' || (!variableAction && !fontRequest?.variable)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const switching = variableAction?.switching;
    cancelVariableAction();
    if (fontRequest?.variable) fontRequest = null;
    notify('Variable font preparation cancelled; current document preserved');
    if (!switching) render();
  },
  true,
);
let closeFinalizing = false,
  closeGuardReady = !desktop,
  closeGuardFailed = false;
const startupBodyInert = document.body.inert;
if (!closeGuardReady) document.body.inert = true;
const closeInputBlocked = () => closeFinalizing || !closeGuardReady;
for (const type of [
  'pointerdown',
  'pointerup',
  'click',
  'dblclick',
  'contextmenu',
  'keydown',
  'keyup',
  'paste',
  'cut',
  'dragstart',
  'dragover',
  'drop',
  'beforeinput',
  'input',
  'change',
  'compositionstart',
  'compositionupdate',
  'compositionend',
  'submit',
])
  window.addEventListener(
    type,
    (event) => {
      if (!closeInputBlocked()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true,
  );
const sessionOptions = {
  fonts: activeFonts,
  onCommitted: (state) => {
    if (state.sessionId === session.id && state.operation === 'rename-composition')
      rememberViewNeutralHistory(history.undoToken, history.entryToken);
    // A copied slot reference expires at the first committed removal, even if
    // another import later introduces the same ID while its panel is hidden.
    if (state.sessionId === session.id) {
      if (layerClipboard.hasCopy)
        layerClipboard.observe({
          owner: session,
          generation: documents.generation,
          operation: state.operation,
          history,
        });
      sharedColors.observeCommittedProject();
    }
    // Let the operation finish a document-lifetime transition (e.g. SVG import)
    // before associating its committed state with a recovery document identity.
    queueMicrotask(() => {
      if (state.sessionId !== session.id) return;
      try {
        updateDocumentStatus();
      } catch (error) {
        recovery?.report(recovery.current, {
          phase: 'failed',
          error: error.message || String(error),
        });
      }
    });
  },
  // A numeric pointer reservation first commits any typed value, before it
  // captures a gesture snapshot. Only its started phase owns an authored edit.
  busy: () =>
    !!(
      closeInputBlocked() ||
      penDraft ||
      (drag && !drag.reservingGesture && (drag.type !== 'numeric' || drag.started)) ||
      wiring ||
      composing
    ),
};
function asCompositionProject(value) {
  if (
    value &&
    typeof value === 'object' &&
    (Object.hasOwn(value, 'compositionSchemaVersion') || Object.hasOwn(value, 'compositions'))
  )
    return validateCompositionProject(value);
  return migrateLegacyDocumentToCompositionProject(value);
}
function deserializeProject(text) {
  if (typeof text !== 'string') throw Error('Project JSON must be text');
  if (new TextEncoder().encode(text).byteLength > MAX_PROJECT_BYTES)
    throw Error('Project exceeds 50 MB');
  return deserializeCompositionProject(text, deserialize);
}
function serializeProject(project) {
  const text = serializeCompositionProject(project);
  if (new TextEncoder().encode(text).byteLength > MAX_PROJECT_BYTES)
    throw Error('Project exceeds 50 MB');
  return text;
}

let sourceEpoch = 0,
  sourcePicker = null,
  sourceReturn = null;
let viewerState = createViewerState();
const collapsedLayerFolders = new Map();
const selectedLayerFolders = new Set();
let folderSelectionScope = null;
let session = createCompositionSessionOwner(
  migrateLegacyDocumentToCompositionProject(blankDocument()),
  sessionOptions,
);
let history = session.historyView,
  activeLayer = history.doc.layers[0].id,
  selected = null,
  artworkTarget = null,
  artworkSelection = new Set(),
  layerClipboard = createLayerClipboardOwner({ currentGeneration: () => documents.generation }),
  selectedNodePreset = null,
  tool = 'select',
  textTools = null,
  zoom = 1,
  canvasFit = true,
  composing = false,
  composingTarget = null,
  selectedGuide = null,
  guidesOpen = false,
  gridOpen = false,
  layoutOpen = false,
  gridOpacityDraft = null,
  layoutDraft = null,
  layoutPreview = false,
  snapMatches = [],
  pan = [0, 0],
  graphHeight = 42,
  graphZoom = 1,
  graphFitInset = 0,
  graphOverviewOpen = false,
  graphOverviewObserver = null,
  graphOverviewNodes = null,
  message = 'Ready',
  error = false,
  fonts = {},
  fontRequest = null,
  fontRequestId = 0,
  systemFonts = [],
  systemFontStatus = desktop ? 'Reading Windows fonts…' : '',
  wiring = null,
  drag = null,
  penId = null,
  penDraft = null;
// Composition project History is the file/recovery unit. Switching the active
// Composition does not change the saved project.
let encodedSession = null,
  encodedProjectRevision = null,
  encodedText;
function readDocument() {
  const revision = session.projectRevision;
  if (session !== encodedSession || revision !== encodedProjectRevision) {
    encodedText = serializeProject(session.projectSnapshot());
    encodedSession = session;
    encodedProjectRevision = revision;
  }
  return encodedText;
}
const documents = new DocumentLifecycle({
  read: readDocument,
  write: async (request) => {
    const result = await writeProject(request);
    if (result?.path) void updateProjectThumbnail(result.path);
    return result;
  },
  release: releaseProject,
  choose: chooseUnsaved,
  hasLifecycleDraft: () => !!variableAction,
  hasDraft: () =>
    !!(
      closeInputBlocked() ||
      penDraft ||
      drag ||
      wiring ||
      composing ||
      (nameEdit && (nameEdit.composing || nameEdit.value !== nameEdit.original)) ||
      session.hasTextComposition ||
      session.hasChangedTextDrafts ||
      session.hasGesture ||
      keyColorRecipePanel.editing ||
      [...textDrafts.values()].some((draft) => draft.state.changed) ||
      osTextDrafts.size > 0 ||
      [...app.querySelectorAll('textarea[data-text]')].some(
        (el) =>
          variableNode(el.dataset.text) &&
          el.value !== current().nodes.find((n) => n.id === el.dataset.text)?.text,
      )
    ),
});
const recovery = desktop
  ? new RecoveryAutosave({
      begin: beginRecovery,
      write: writeRecovery,
      acknowledge: acknowledgeRecovery,
      status: updateRecoveryStatus,
    })
  : null;
const portableUpdater = createPortableUpdater({
  isDesktop: desktop,
  document,
  checkForUpdate,
  applyPortableUpdate,
  openReleasePage,
  releasePageUrl: RELEASE_PAGE_URL,
  isDirty: () => documents.dirty,
  hasPendingEdits: () => documents.hasPendingEdits() || closeHasPendingEdits(),
  guardUnsaved: async (action) => {
    const approved = await documents.guard(action);
    updateDocumentStatus();
    return approved;
  },
  flushRecovery: () => recovery?.flush(),
  notify: (text, bad = false) => {
    notify(text, bad);
    projectManager?.reportUpdateStatus?.(text, bad);
  },
  onStateChange: () => projectManager?.syncUpdate?.(),
  onDialogOpen: () => updateLayerDeletionControls(),
  onDialogClose: () => updateLayerDeletionControls(),
});
let openRequest = 0,
  imageRequest = 0,
  imagePick = null,
  svgPartRequest = 0,
  svgPartPick = null,
  artboardUnit = 'px',
  libraryEnabled = desktop && projectLibraryDesktop,
  libraryState = null,
  projectManagerHost = null,
  projectManager = null,
  projectManagerActive = false,
  projectManagerStartupStarted = false,
  svgExportUnit = 'px',
  svgExportSizing = 'fixed',
  svgExportPrecision = 'default',
  pngScale = 1,
  pngExportMode = 'scale',
  pngPpi = 300,
  pngSettingsRevision = 0,
  selectedSvgExportPreset = null,
  svgExportPresetName = '',
  selectedPngExportPreset = null,
  pngExportPresetName = '',
  exportInFlight = false;
let exportPresetStorage = null,
  exportPresets = [],
  exportPresetLoadError = '';
try {
  if (typeof localStorage !== 'undefined') {
    exportPresetStorage = localStorage;
    exportPresets = loadExportPresets(exportPresetStorage);
  }
} catch (reason) {
  exportPresetLoadError = reason?.message || 'Saved export presets could not be loaded';
}
let selection = new Set();
let nodeContextMenu = null;
let contextMenuScroll = new Map();
const detailsState = new Map();
const compositionViewStates = createCompositionViewStateStore({ resolvePointIds: pointPanelIds });
function pruneCompositionViews(compositions) {
  compositionViewStates.prune(compositions);
  const ids = new Set(compositions.map((composition) => composition.id));
  for (const id of collapsedLayerFolders.keys()) if (!ids.has(id)) collapsedLayerFolders.delete(id);
}
const selectionHistory = new WeakMap();
const viewNeutralHistory = new WeakMap();
const deletedCompositionHistory = new WeakMap();
function rememberViewNeutralHistory(before, after) {
  if (!before || !after) return;
  for (const [from, to] of [
    [before, after],
    [after, before],
  ]) {
    if (!viewNeutralHistory.has(from)) viewNeutralHistory.set(from, new WeakSet());
    viewNeutralHistory.get(from).add(to);
  }
}
function rememberDeletedComposition(before, after, compositionId, view) {
  if (!before || !after) return;
  const record = { before, after, compositionId, view };
  for (const [from, to] of [
    [before, after],
    [after, before],
  ]) {
    if (!deletedCompositionHistory.has(from)) deletedCompositionHistory.set(from, new WeakMap());
    deletedCompositionHistory.get(from).set(to, record);
  }
}
function restoreDeletedCompositionView(record) {
  pruneCompositionViews(session.projectSnapshot().compositions);
  if (record && history.entryToken === record.before && record.view)
    compositionViewStates.save(record.compositionId, record.view);
}
let focusedCompositionTabId = null,
  tabRenderSession = null,
  tabRenderCompositionId = null;
function closeTransientPanels(except = '') {
  if (except !== 'grid') gridOpen = false;
  if (except !== 'layout') layoutOpen = false;
  if (except !== 'guides') guidesOpen = false;
}
function selectionSnapshot(withEditSelection = false) {
  return {
    activeLayer,
    selected,
    artworkTarget,
    artworkSelection: new Set(artworkSelection),
    selection: new Set(selection),
    ...(withEditSelection
      ? {
          restoreEditSelection: true,
          characterEdit: characterEdit ? structuredClone(characterEdit) : null,
          selectedGuide,
          remapBatches: structuredClone(remapBatches),
          pointSelection: structuredClone(pointSelection),
          pointFocus: pointFocus ? { ...pointFocus } : null,
        }
      : {}),
  };
}
function selectionSignature(state) {
  return JSON.stringify(state, (_key, value) =>
    value instanceof Set || value instanceof Map ? [...value] : value,
  );
}
function restoreHistorySelection(state) {
  ({ activeLayer, selected, artworkTarget } = state);
  artworkSelection = new Set(state.artworkSelection);
  if (artworkTarget && artworkSelection.has(artworkTarget)) activeLayer = artworkTarget;
  selection = new Set(state.selection);
  characterEdit = state.characterEdit ? structuredClone(state.characterEdit) : null;
  if (state.restoreEditSelection) {
    selectedGuide = state.selectedGuide;
    const owner = current().nodes.find((n) => n.id === state.pointSelection?.nodeId);
    const ids = new Set(pointPanelIds(owner, current(), history.doc) || []);
    pointSelection = {
      nodeId: owner?.id || null,
      ids: new Set([...(state.pointSelection?.ids || [])].filter((id) => ids.has(id))),
    };
    pointFocus =
      state.pointFocus && ids.has(state.pointFocus.pointId) ? { ...state.pointFocus } : null;
    for (const [id, batch] of structuredClone(state.remapBatches)) remapBatches.set(id, batch);
  }
}
function restoreSurvivingHistorySelection(state) {
  const layerIds = new Set(history.doc.layers.map((layer) => layer.id)),
    artworkIds = [...state.artworkSelection].filter((id) => layerIds.has(id)),
    artworkTarget = artworkIds.includes(state.artworkTarget)
      ? state.artworkTarget
      : artworkIds.at(-1) || null,
    active =
      artworkTarget ||
      (layerIds.has(state.activeLayer) ? state.activeLayer : history.doc.layers[0].id),
    layer = history.doc.layers.find((item) => item.id === active),
    nodeIds = new Set(layer.nodes.map((item) => item.id)),
    selectedIds = [...state.selection].filter((id) => nodeIds.has(id)),
    selected = selectedIds.includes(state.selected) ? state.selected : selectedIds.at(-1) || null,
    sameEditTarget = active === state.activeLayer && selected === state.selected;
  restoreHistorySelection({
    ...state,
    activeLayer: active,
    artworkTarget,
    artworkSelection: new Set(artworkIds),
    selected: artworkTarget ? null : selected,
    selection: new Set(artworkTarget ? [] : selectedIds),
    ...(sameEditTarget
      ? {}
      : {
          characterEdit: null,
          pointSelection: { nodeId: null, ids: new Set() },
          pointFocus: null,
          remapBatches: new Map(),
        }),
  });
}
function stepHistory(redo = false) {
  if (osTextDrafts.size) {
    notify('Apply or cancel the OS Text edit before Undo/Redo', true);
    return;
  }
  if (session.hasTextComposition) {
    notify('Finish or cancel text composition before Undo/Redo', true);
    return;
  }
  const priorCompositionId = session.activeCompositionId;
  const entryToken = history.entryToken,
    targetToken = redo ? history.redoToken : history.undoToken,
    deleted = targetToken && deletedCompositionHistory.get(entryToken)?.get(targetToken),
    viewNeutral =
      !!targetToken && (!!deleted || !!viewNeutralHistory.get(entryToken)?.has(targetToken));
  saveCompositionViewState();
  if (deleted && entryToken === deleted.before)
    deleted.view = compositionViewStates.snapshot(deleted.compositionId) || deleted.view;
  const priorUI = selectionSnapshot(
    viewNeutral || selectionHistory.get(history.doc)?.restoreEditSelection,
  );
  resetTransient();
  selectionHistory.set(history.doc, priorUI);
  const target = (redo ? history.future : history.past).at(-1);
  if (hasVariableFonts(history.doc) || (target && hasVariableFonts(target))) {
    // Preserve the current view before async preparation so a later user
    // selection is not overwritten when the History step completes.
    if (viewNeutral) restoreHistorySelection(priorUI);
    const pendingSelection = selectionSignature(selectionSnapshot(true));
    let restoreRecordedSelection = false,
      latestSelection = null;
    const capturePendingDeletion = () => {
      // A draft can start after asynchronous History preparation begins.
      // Do not let the prepared document replace that newer input.
      if (documents.hasDraft() || nameEdit) return false;
      latestSelection = selectionSnapshot(true);
      restoreRecordedSelection =
        !viewNeutral && selectionSignature(latestSelection) === pendingSelection;
      if (deleted && entryToken === deleted.before && history.entryToken === entryToken) {
        saveCompositionViewState();
        deleted.view = compositionViewStates.snapshot(deleted.compositionId) || deleted.view;
      }
      return true;
    };
    void preparedChange(
      redo ? 'redo' : 'undo',
      {},
      redo ? 'Redone' : 'Undone',
      session.state,
      false,
      capturePendingDeletion,
    ).then((result) => {
      if (result) {
        restoreDeletedCompositionView(deleted);
        if (session.activeCompositionId !== priorCompositionId) {
          const graphScroll = restoreCompositionViewState();
          render(false, null, graphScroll);
        } else {
          const state = restoreRecordedSelection && selectionHistory.get(history.doc);
          if (state) restoreHistorySelection(state);
          else if (!viewNeutral && latestSelection)
            restoreSurvivingHistorySelection(latestSelection);
          if (!history.doc.layers.some((layer) => layer.id === activeLayer)) {
            activeLayer = history.doc.layers[0].id;
            selected = null;
            artworkTarget = null;
            artworkSelection = new Set();
            selection = new Set();
          }
          render();
        }
      }
    });
    return;
  }
  session.dispatch({ ...session.state, type: redo ? 'redo' : 'undo' });
  const compositionChanged = session.activeCompositionId !== priorCompositionId;
  restoreDeletedCompositionView(deleted);
  const state = compositionChanged
    ? null
    : viewNeutral
      ? priorUI
      : selectionHistory.get(history.doc);
  if (state) restoreHistorySelection(state);
  if (!history.doc.layers.some((layer) => layer.id === activeLayer)) {
    activeLayer = history.doc.layers[0].id;
    selected = null;
    artworkTarget = null;
    artworkSelection = new Set();
    selection = new Set();
  }
  if (compositionChanged) {
    return restoreCompositionViewState();
  }
  return null;
}
const remapBatches = new Map();
const remapBatchInputVersions = new WeakMap();
let characterEdit = null;
let nameEdit = null,
  lastNameClick = null;
const textDrafts = new Map();
const textRanges = new Map();
const textRangeKey = (el) => `${el.dataset.text}:${el.closest('.node') ? 'node' : 'inspector'}`;
function remapBatch(id) {
  if (!remapBatches.has(id)) remapBatches.set(id, { selected: new Set(), delta: [0, 0] });
  return remapBatches.get(id);
}
let renderEvaluation = null;
let snapLayerBounds = { guides: [], artwork: [] };
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const current = () =>
  penDraft?.layer || history.doc.layers.find((l) => l.id === activeLayer) || history.doc.layers[0];
// Read-only display projection. Authoring adapters continue to resolve committed
// targets through current(); the detached preview is never installed in History.
let textPreview = null,
  textPreviewRevision = null,
  canvasTextEdit = null,
  pendingCanvasTextClick = null,
  lastCanvasTextClick = null;
const displayDocument = () =>
  sharedColors.previewDocument ||
  fontPreview ||
  drag?.preview ||
  (textPreviewRevision === session.state.expectedRevision && textPreview) ||
  keyColorRecipePanel.previewDocument ||
  history.doc;
const evaluate = (layer, fonts = {}, imageAssets = {}, doc = displayDocument()) =>
  evaluateCore(layer, fonts, imageAssets, doc);
const displayLayer = () => {
  const doc = displayDocument();
  return penDraft?.layer || doc.layers.find((layer) => layer.id === activeLayer) || doc.layers[0];
};
const canvasLayers = (doc = history.doc) =>
  penDraft
    ? penDraft.resuming
      ? doc.layers.map((l) => (l.id === penDraft.layer.id ? penDraft.layer : l))
      : [...doc.layers, penDraft.layer]
    : doc.layers;
const selectedNode = () =>
  artworkTarget ? undefined : current().nodes.find((n) => n.id === selected);
function selectArtwork(layerId, { toggle = false, preserve = false } = {}) {
  if (!toggle) selectedLayerFolders.clear();
  if (!artworkTarget) artworkSelection = new Set();
  if (toggle) {
    if (artworkSelection.has(layerId)) artworkSelection.delete(layerId);
    else artworkSelection.add(layerId);
  } else if (!preserve || !artworkSelection.has(layerId)) artworkSelection = new Set([layerId]);
  activeLayer = artworkSelection.has(layerId) ? layerId : [...artworkSelection].at(-1) || layerId;
  artworkTarget = artworkSelection.size ? activeLayer : null;
  // Retain the established empty-composition UI for a plain single selection.
  if (!toggle && artworkSelection.size === 1 && hasEmptyOutput(current())) {
    artworkTarget = null;
    artworkSelection = new Set();
  }
  selected = null;
  selection = new Set();
  characterEdit = null;
  selectedGuide = null;
  pointSelection = { nodeId: null, ids: new Set() };
  pointFocus = null;
  pointHover = null;
}
function artworkMove() {
  return resolveArtworkMoveSelection(history.doc, artworkSelection, { fonts });
}
function effectPanelVersion() {
  const envelope = session.state;
  return [
    session,
    envelope.sessionId,
    envelope.expectedRevision,
    session.projectRevision,
    session.activeCompositionId,
    documents.generation,
    sourceEpoch,
    workspacePanels.active.left,
    activeLayer,
    artworkTarget,
    artworkSelection.size,
    artworkSelection.has(artworkTarget),
    deletionBusy(),
    !!variableAction,
    documents.hasDraft(),
  ];
}
function effectPanelTarget() {
  // Inactive drawers are rebuilt during ordinary renders; avoid planning them.
  if (workspacePanels.active.left !== 'effects') return null;
  if (
    !artworkTarget ||
    artworkSelection.size !== 1 ||
    !artworkSelection.has(artworkTarget) ||
    activeLayer !== artworkTarget
  )
    return artworkSelection.size > 1 ? { reason: 'Select one artwork' } : null;
  const owner = session,
    layer = history.doc.layers.find((item) => item.id === artworkTarget),
    envelope = { ...owner.state },
    projectRevision = owner.projectRevision,
    generation = documents.generation,
    compositionId = owner.activeCompositionId;
  if (!layer) return null;
  if (deletionBusy() || variableAction || documents.hasDraft())
    return { label: layer.name, reason: 'Finish the current edit' };
  let plan;
  try {
    plan = planTransformEffect(history.doc, layer.id, {
      fonts: resolveFonts(history.doc, activeFonts()),
      imageAssets: history.doc.imageAssets,
    });
  } catch (error) {
    return { label: layer.name, reason: error.message };
  }
  if (!plan.supported) return { label: layer.name, reason: plan.reason };
  if (
    owner !== session ||
    owner.state.sessionId !== envelope.sessionId ||
    owner.state.expectedRevision !== envelope.expectedRevision ||
    owner.projectRevision !== projectRevision ||
    owner.activeCompositionId !== compositionId ||
    documents.generation !== generation
  )
    return { label: layer.name, reason: 'Artwork changed' };
  return {
    label: layer.name,
    placement: `Between ${layer.nodes.find((item) => item.id === plan.target.producerNodeId).name} and ${layer.nodes.find((item) => item.id === plan.target.consumerNodeId).name}`,
    snapshot: Object.freeze({
      owner,
      envelope: Object.freeze(envelope),
      projectRevision,
      generation,
      compositionId,
      layerId: layer.id,
      expectedTarget: Object.freeze({ ...plan.target }),
    }),
  };
}
function applyArtworkEffect(effectId, target) {
  const { owner, envelope, projectRevision, generation, compositionId, layerId, expectedTarget } =
    target;
  if (
    !Object.hasOwn(ARTWORK_EFFECTS, effectId) ||
    workspacePanels.active.left !== 'effects' ||
    owner !== session ||
    owner.state.sessionId !== envelope.sessionId ||
    owner.state.expectedRevision !== envelope.expectedRevision ||
    owner.projectRevision !== projectRevision ||
    owner.activeCompositionId !== compositionId ||
    documents.generation !== generation ||
    artworkTarget !== layerId ||
    activeLayer !== layerId ||
    artworkSelection.size !== 1 ||
    !artworkSelection.has(layerId) ||
    deletionBusy() ||
    variableAction ||
    documents.hasDraft()
  )
    throw Error('Artwork changed; select it again');
  const priorUI = selectionSnapshot(true);
  const result = owner.dispatch({
    ...envelope,
    type: 'apply-effect',
    payload: { layerId, effectId, expectedTarget: { ...expectedTarget, effectId } },
  });
  if (!result.changed) return;
  selected = result.nodeId;
  selection = new Set([selected]);
  artworkTarget = null;
  artworkSelection = new Set();
  selectionHistory.set(history.past.at(-1), priorUI);
  selectionHistory.set(history.doc, selectionSnapshot(true));
  if (workspacePanels.active.right !== 'inspector') workspacePanels.select('inspector');
  notify('Effect applied');
  render();
  revealNode(selected);
}
function hasCanvasOnlyMove(move) {
  const targets =
    move?.target?.scope === 'artwork-selection' ? move.target.targets : [move?.target];
  return targets.some((target) => target?.canvasOnly);
}
function alignmentTargets(artworkResolution = null) {
  if (artworkTarget) {
    const move = artworkResolution || artworkMove();
    return {
      scope: 'artwork',
      ids: [...artworkSelection],
      move: hasCanvasOnlyMove(move)
        ? resolveArtworkMoveSelection(history.doc, artworkSelection, {
            fonts,
            allowBooleanTransform: false,
          })
        : move,
    };
  }
  if (!selection.size) return { ids: [], move: { supported: false } };
  const ids = [...selection],
    move = resolveNodeOutputTargets(history.doc, activeLayer, ids, { fonts });
  return { scope: 'nodes', ids, count: move.members?.length || ids.length, move };
}
function sameArtworkMove(target, expected) {
  if (expected.scope === 'artwork-selection')
    return (
      target?.scope === expected.scope &&
      target.targets.length === expected.targets.length &&
      target.targets.every((t, i) => sameArtworkMove(t, expected.targets[i]))
    );
  return (
    target?.layerId === expected.layerId &&
    target?.kind === expected.kind &&
    target?.nodeId === expected.nodeId &&
    target?.parameter === expected.parameter &&
    target?.outputNodeId === expected.outputNodeId &&
    JSON.stringify(target?.gradient) === JSON.stringify(expected.gradient) &&
    (target.kind !== 'curve-point-positions' ||
      (JSON.stringify(target.pointIds) === JSON.stringify(expected.pointIds) &&
        JSON.stringify(target.closed) === JSON.stringify(expected.closed))) &&
    JSON.stringify(target.route) === JSON.stringify(expected.route)
  );
}
function alignmentIcon(action, distribute = false) {
  const vertical = ['top', 'center-y', 'bottom', 'gap-y'].includes(action);
  const edge = ['left', 'top'].includes(action) ? 0 : ['right', 'bottom'].includes(action) ? 2 : 1;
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
  const alignReady = allowed && count >= (alignmentPreferences.reference === 'artboard' ? 1 : 2);
  const spreadReady = resolved.scope !== 'nodes' && allowed && count >= 3;
  const gapReady =
    resolved.scope !== 'nodes' &&
    allowed &&
    count >= (alignmentPreferences.spacing === null ? 3 : 2);
  const selectedIds = esc(JSON.stringify(resolved.ids));
  const busy = alignmentBusy();
  const order = ['left', 'center-x', 'right', 'top', 'center-y', 'bottom'];
  const alignButtons = order
    .map((action) => {
      const label = artworkAlignments.find(([id]) => id === action)[1];
      return `<button data-align-artwork="${action}" data-align-selection="${selectedIds}" data-align-active="${esc(activeLayer)}" data-align-reference="${alignmentPreferences.reference}" data-eligible="${alignReady}" ${!alignReady || busy ? 'disabled' : ''} aria-label="Align artwork ${label.toLowerCase()}" title="${esc(label)}"><span>${alignmentIcon(action)}</span></button>`;
    })
    .join('');
  const spreadButtons = order
    .map((action) => {
      const label = artworkDistributions.find(([id]) => id === action)[1];
      return `<button data-distribute-artwork="${action}" data-distribute-selection="${selectedIds}" data-distribute-active="${esc(activeLayer)}" data-eligible="${spreadReady}" ${!spreadReady || busy ? 'disabled' : ''} aria-label="Distribute artwork ${action}" title="${esc(spreadReady ? label + '; fixed endpoints' : allowed ? 'Select at least three artwork layers' : move?.reason || 'Select artwork layers')}">${alignmentIcon(action, true)}</button>`;
    })
    .join('');
  const gapButtons = artworkGapDistributions
    .map(
      ([action, label]) =>
        `<button data-distribute-gap="${action}" data-distribute-selection="${selectedIds}" data-distribute-active="${esc(activeLayer)}" data-distribute-spacing="${alignmentPreferences.spacing ?? ''}" data-eligible="${gapReady}" ${!gapReady || busy ? 'disabled' : ''} aria-label="隙間を等間隔 ${label}" title="${alignmentPreferences.spacing === null ? 'Equal gaps; fixed outer edges' : `Fixed gap ${alignmentPreferences.spacing} px; fixed leading edge`}">${alignmentIcon(action)}</button>`,
    )
    .join('');
  return `<section class="alignment-panel" aria-label="Alignment panel"><div class="alignment-heading"><strong>Align</strong><output aria-label="Alignment selection">${count} selected</output><button data-action="align-panel" aria-label="Hide alignment panel" title="Hide alignment panel">×</button></div><div class="alignment-icon-row" role="group" aria-label="Align objects">${alignButtons}</div><div class="alignment-icon-row" role="group" aria-label="Distribute objects">${spreadButtons}</div><div class="alignment-gap-row" role="group" aria-label="Distribute gaps"><span>Spacing</span>${gapButtons}<input type="number" data-align-spacing aria-label="Artwork gap spacing" min="-100000" max="100000" step="any" placeholder="Auto" value="${alignmentPreferences.spacing ?? ''}" title="Blank: equal gaps with outer edges fixed. Number: fixed gap from leading artwork."><span>px</span></div><div class="alignment-reference"><label>Align to <select data-align-reference aria-label="Alignment reference"><option value="selection" ${alignmentPreferences.reference === 'selection' ? 'selected' : ''}>Selection</option><option value="artboard" ${alignmentPreferences.reference === 'artboard' ? 'selected' : ''}>Artboard</option></select></label></div>${allowed || (!count && (artworkTarget || !selection.size)) ? '' : `<output class="alignment-error" role="status">${esc(move.reason)}</output>`}</section>`;
}
let privateFontMissingStatus = null;
function notify(text, bad = false) {
  if (closeGuardFailed) {
    text = 'Close protection unavailable. Restart Nect.';
    bad = true;
  }
  privateFontMissingStatus = null;
  message = text;
  error = bad;
  let s = document.querySelector('.status');
  if (s) {
    s.classList.toggle('error', bad);
    s.querySelector('.message').textContent = text;
  }
}
let pendingRender = null,
  needsRender = false,
  pointerActive = false;
// Replacing a focused numeric input can emit a native change during removal.
// Keep the real input alive from focus until commit/blur: number controls do not
// expose their native selection, so replacement also loses select-all before
// the first input event. Value restoration cannot restore either browser state.
const numericInputDrafts = new WeakSet();
// Numeric controls have no text-composition lifecycle. Track their IME state
// per control so it can stop numeric gestures without freezing render().
const numericComposingInputs = new Set();
const numericCompositionTarget = (target) =>
  !!target?.matches?.('input[type="number"], input[data-numeric-expression]');
function pruneNumericComposing() {
  for (const input of numericComposingInputs)
    if (!input.isConnected) numericComposingInputs.delete(input);
}
const inputComposing = (input) =>
  composing || (numericComposingInputs.has(input) && input.isConnected);
const anyComposing = () => {
  pruneNumericComposing();
  return composing || numericComposingInputs.size > 0;
};
const textCompositionTarget = (target) =>
  !!target?.matches?.(
    'textarea, input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="url"], input[type="tel"], input[type="password"], [contenteditable]:not([contenteditable="false"])',
  );
function releaseNameEditComposition(windowBlur = false) {
  if (!nameEdit?.composing) return false;
  const input = document.querySelector('[data-rename-name]');
  if (input && nameEdit.value !== input.value) nameEdit.value = input.value;
  nameEdit.composing = false;
  const pending = !!nameEdit.pendingCommit;
  nameEdit.pendingCommit = false;
  if (windowBlur && pending) finishNameEdit(true, true);
  else if (needsRender) scheduleRender();
  return true;
}
function releaseTextDraftComposition(el) {
  if (!el?.matches?.('textarea[data-text]')) return false;
  const draft = textDrafts.get(el.dataset.text);
  if (!draft?.composition) return false;
  const transaction = draft.composition,
    pending = !!draft.pendingCommit;
  draft.composition = null;
  draft.pendingCommit = false;
  draft.capture = null;
  const staged = el.isConnected
    ? stageTextInput(el, {
        ...transaction,
        inputType: 'insertCompositionText',
        composition: true,
        isComposing: false,
      })
    : true;
  if (!staged) {
    try {
      session.dispatch({
        ...session.state,
        type: 'cancel-text-draft',
        payload: { draftId: draft.state.draftId },
      });
    } catch {}
    textDrafts.delete(el.dataset.text);
    textPreview = null;
  } else if (pending && el.isConnected && !el.matches('.canvas-text-editor')) {
    try {
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (error) {
      notify(error.message || String(error), true);
    }
  }
  if (needsRender) scheduleRender();
  return true;
}
function releaseOsTextDraftComposition(el) {
  if (!el?.matches?.('textarea[data-os-text]')) return false;
  const draft = osTextDrafts.get(el.dataset.osText);
  if (!draft?.composing) return false;
  stageOsText(el, false);
  if (needsRender) scheduleRender();
  return true;
}
function resetComposingAfterBlur(target, windowBlur = false) {
  if (target) numericComposingInputs.delete(target);
  const trackedComposition = (node) =>
    !!node?.matches?.('textarea[data-text], textarea[data-os-text], [data-rename-name]');
  const clearGlobalComposition = () => {
    if (!composing) return;
    composing = false;
    composingTarget = null;
    updateLayerDeletionControls();
    if (needsRender) scheduleRender();
  };
  // Release the global latch before owner cleanup so a pending commit or rename
  // is not rejected as GESTURE_ACTIVE by Session.busy().
  if (
    composing &&
    (trackedComposition(target) ||
      (windowBlur && trackedComposition(document.activeElement)) ||
      (!windowBlur && target === composingTarget))
  )
    clearGlobalComposition();
  let released = releaseNameEditComposition(windowBlur);
  if (releaseTextDraftComposition(target)) released = true;
  if (releaseOsTextDraftComposition(target)) released = true;
  if (windowBlur) {
    for (const el of app.querySelectorAll('textarea[data-text]'))
      if (releaseTextDraftComposition(el)) released = true;
    for (const el of app.querySelectorAll('textarea[data-os-text]'))
      if (releaseOsTextDraftComposition(el)) released = true;
    // A draft whose control was replaced must not retain a composition latch.
    for (const [id, draft] of [...textDrafts]) {
      if (!draft.composition) continue;
      draft.composition = null;
      draft.pendingCommit = false;
      released = true;
      try {
        session.dispatch({
          ...session.state,
          type: 'cancel-text-draft',
          payload: { draftId: draft.state.draftId },
        });
      } catch {}
      textDrafts.delete(id);
      textPreview = null;
    }
    for (const draft of osTextDrafts.values())
      if (draft.composing) {
        draft.composing = false;
        released = true;
      }
  }
  if (!composing) return;
  const forceTextTargetReset =
    released ||
    trackedComposition(target) ||
    (windowBlur && trackedComposition(document.activeElement));
  if (
    windowBlur
      ? textCompositionTarget(document.activeElement) && !forceTextTargetReset
      : target !== composingTarget
  )
    return;
  clearGlobalComposition();
}
const remapOutputEdited = new WeakSet();
const tabSelectedNumericInputs = new WeakSet();
let restoringControlFocus = false;
let tabFocusExpected = false;
app.addEventListener(
  'keydown',
  (event) => {
    if (event.key !== 'Tab') return;
    tabFocusExpected = true;
    setTimeout(() => {
      tabFocusExpected = false;
    }, 0);
  },
  true,
);
const reserveNumericInput = (event) => {
  if (
    !restoringControlFocus &&
    event.target.matches('input[type="number"], input[data-numeric-expression]')
  ) {
    // Tab selects the next number without starting a draft. Let the previous
    // committed edit update the canvas and controls, restoring that select-all.
    if (event.type === 'focusin' && tabFocusExpected) {
      tabSelectedNumericInputs.add(event.target);
      return;
    }
    tabSelectedNumericInputs.delete(event.target);
    numericInputDrafts.add(event.target);
  }
};
for (const event of ['focusin', 'pointerdown', 'keydown'])
  app.addEventListener(event, reserveNumericInput, true);
app.addEventListener(
  'input',
  (event) => {
    if (event.target.matches('input[type="number"], input[data-numeric-expression]')) {
      tabSelectedNumericInputs.delete(event.target);
      numericInputDrafts.add(event.target);
      if (event.target.dataset.remapOutput !== undefined) remapOutputEdited.add(event.target);
    }
  },
  true,
);
app.addEventListener('change', (event) => numericInputDrafts.delete(event.target), true);
app.addEventListener('focusout', (event) => {
  const input = event.target;
  if (remapOutputEdited.has(input))
    queueMicrotask(() => {
      if (input.isConnected && document.activeElement !== input && remapOutputEdited.has(input))
        input.dispatchEvent(new window.Event('change', { bubbles: true }));
    });
  numericInputDrafts.delete(event.target);
  resetComposingAfterBlur(event.target);
  if (needsRender) scheduleRender();
});
document.addEventListener(
  'pointerdown',
  (event) => {
    pointerActive = true;
    const title = event.target.closest?.('[data-rename-node], [data-select-layer]');
    if (
      lastNameClick &&
      (!title ||
        event.button !== 0 ||
        event.shiftKey ||
        event.ctrlKey ||
        event.metaKey ||
        lastNameClick.layerId !== (title.dataset.selectLayer || current().id) ||
        lastNameClick.nodeId !== (title.dataset.renameNode || null))
    )
      lastNameClick = null;
  },
  true,
);
function resetPointerActive() {
  pointerActive = false;
  if (needsRender) scheduleRender();
}
for (const event of ['pointerup', 'pointercancel'])
  document.addEventListener(event, resetPointerActive, true);
function scheduleRender() {
  needsRender = true;
  if (pendingRender === null)
    pendingRender = setTimeout(() => {
      pendingRender = null;
      if (!pointerActive && !numericInputDrafts.has(document.activeElement)) render();
    }, 0);
}
function commandChange(
  type,
  payload,
  text,
  deferRender = false,
  envelope = session.state,
  afterChange = null,
) {
  if (
    type === 'set-text-settings' &&
    (variableNode(payload.nodeId) ||
      history.doc.fontAssets?.[payload.settings?.font]?.kind === 'variable-glyf-v1')
  ) {
    if (Object.hasOwn(payload.settings || {}, 'font'))
      void preparedChange(
        'set-variable-font',
        {
          nodeId: payload.nodeId,
          fontId: payload.settings.font,
          axes:
            history.doc.fontAssets?.[payload.settings.font]?.kind === 'variable-glyf-v1'
              ? {}
              : null,
        },
        text,
        envelope,
      );
    else void preparedChange(type, payload, text, envelope);
    return null;
  }
  const beforeDocument = history.doc,
    beforeEntry = history.entryToken,
    oldPast = history.past.at(-1),
    pointUI = [
      'translate-points',
      'align-points',
      'distribute-points',
      'space-points',
      'delete-point',
      'set-point-mode',
    ].includes(type)
      ? selectionSnapshot(true)
      : null;
  let result = null;
  try {
    result = session.dispatch({
      ...envelope,
      type,
      // Project palette commands have closed payloads; do not inject layer identity.
      payload:
        type === 'create-harmony-palette' ||
        type === 'add-harmony-color' ||
        type === 'delete-color-slot' ||
        type === 'initialize-key-color-recipe' ||
        type === 'initialize-live-key-color-recipe' ||
        type === 'apply-live-key-color-recipe-snapshot' ||
        type === 'edit-live-key-color-recipe' ||
        type === 'detach-live-key-color-recipe' ||
        type === 'apply-key-color-recipe-snapshot'
          ? payload
          : { layerId: current().id, ...payload },
    });
    if (
      result.changed &&
      [
        'create-layer-folder',
        'rename-layer-folder',
        'add-layers-to-folder',
        'remove-layers-from-folder',
        'dissolve-layer-folder',
      ].includes(type)
    )
      rememberViewNeutralHistory(beforeEntry, history.entryToken);
    if (result.changed && afterChange) afterChange(result);
    if (pointUI && history.doc !== beforeDocument && history.past.at(-1) !== oldPast) {
      selectionHistory.set(history.past.at(-1), pointUI);
      selectionHistory.set(history.doc, selectionSnapshot(true));
    }
    notify(text || 'Updated');
  } catch (error) {
    notify(error.message, true);
  }
  if (deferRender) scheduleRender();
  else render();
  return result;
}
function clearLayerCommandSelection() {
  artworkTarget = null;
  artworkSelection = new Set();
  selectedLayerFolders.clear();
  selected = null;
  selection = new Set();
  characterEdit = null;
  selectedGuide = null;
  pointSelection = { nodeId: null, ids: new Set() };
  pointFocus = null;
  pointHover = null;
}
function layerCommandSelection() {
  return {
    artworkSelection: [...artworkSelection],
    selectedLayerFolders: [...selectedLayerFolders],
    fallbackLayerId: current().id,
  };
}
function runShortcutCommand(shortcut) {
  if (shortcut === 'fit-artboard') {
    if (!navigationBusy()) fitArtboard();
    return;
  }
  const layerSelection = layerCommandSelection();
  if (shortcut === 'lock-selection') {
    const plan = planLockSelection(history.doc, layerSelection);
    if (!plan.layerIds.length) {
      notify(plan.status);
      return;
    }
    commandChange(
      'set-layers-state',
      { layerIds: plan.layerIds, key: 'locked', value: true },
      plan.status,
      false,
      session.state,
      clearLayerCommandSelection,
    );
    return;
  }
  if (shortcut === 'unlock-all') {
    const plan = planUnlockAll(history.doc);
    if (!plan.layerIds.length) {
      notify(plan.status);
      return;
    }
    commandChange(
      'set-layers-state',
      { layerIds: plan.layerIds, key: 'locked', value: false },
      plan.status,
    );
    return;
  }
  if (shortcut === 'hide-selection') {
    const plan = planHideSelection(history.doc, layerSelection);
    if (!plan.layerIds.length) {
      notify(plan.status);
      return;
    }
    commandChange(
      'set-layers-state',
      { layerIds: plan.layerIds, key: 'visible', value: false },
      plan.status,
      false,
      session.state,
      clearLayerCommandSelection,
    );
    return;
  }
  if (shortcut === 'show-all') {
    const plan = planShowAll(history.doc);
    if (!plan.layerIds.length) {
      notify(plan.status);
      return;
    }
    commandChange(
      'set-layers-state',
      { layerIds: plan.layerIds, key: 'visible', value: true },
      plan.status,
    );
    return;
  }
  if (shortcut === 'group-selection') {
    const plan = planGroupSelection(history.doc, layerSelection);
    if (!plan.supported) {
      notify(plan.reason, true);
      return;
    }
    commandChange('create-layer-folder', plan.payload, plan.status);
    return;
  }
  if (shortcut === 'ungroup-selection') {
    const plan = planUngroupSelection(history.doc, layerSelection);
    if (!plan.supported) {
      notify(plan.reason, true);
      return;
    }
    commandChange('dissolve-layer-folder', plan.payload, plan.status);
  }
}
function canonicalNumericDisplay(n, key, value, factor = 1) {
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
function settleNumericControl(input, result) {
  if (!input.matches('input[type="number"], input[data-numeric-expression]')) return;
  if (result === null) {
    input.value = input.defaultValue;
    return;
  }
  const field = input.closest('.field[data-node]'),
    n = field && current().nodes.find((node) => node.id === field.dataset.node),
    q = n && parameter(n, field.dataset.key);
  let display = null;
  if (
    q &&
    ['Scalar', 'Vector2'].includes(q.type) &&
    (input.dataset.value !== undefined || input.dataset.base !== undefined)
  ) {
    const values = q.type === 'Vector2' ? q.value : [q.value],
      value = values[Number(input.dataset.axis || 0)],
      factor = Number(input.dataset.valueFactor || 1);
    if (typeof value === 'number' && Number.isFinite(value))
      display =
        input.dataset.base !== undefined
          ? String(value * factor)
          : canonicalNumericDisplay(n, field.dataset.key, value, factor);
  }
  // Controls without a direct parameter already show their normalized text.
  if (display === null && input.value.trim() && Number.isFinite(Number(input.value)))
    display = input.value;
  if (!display || !display.trim() || !Number.isFinite(Number(display))) {
    input.value = input.defaultValue;
    return;
  }
  input.value = display;
  input.defaultValue = display;
}
function resetTransient() {
  keyColorRecipePanel.close(false);
  hslPicker.close();
  sharedColors.cancelEdit();
  keyerInputPicker?.close();
  pointAlignmentActions.clear();
  osTextDrafts.clear();
  gridOpacityDraft = null;
  closeNodeContextMenu();
  nodeGroupView.layerId = null;
  nodeGroupView.groupId = '';
  nodeGroupView.scope = null;
  nodeGroupView.open = false;
  nodeGroupView.composing = false;
  renderNodeGroups.clear();
  pointPanelViews.clear();
  pointScopeActions.clear();
  pointDeltaDraft = null;
  pointSpacingDraft = null;
  pointFocus = null;
  pointSelection = { nodeId: null, ids: new Set() };
  pointHover = null;
  penSegmentHover = null;
  for (const { face } of editorFonts.values()) document.fonts?.delete(face);
  editorFonts.clear();
  textPreview = null;
  canvasTextEdit = null;
  lastCanvasTextClick = null;
  pendingCanvasTextClick = null;
  editorPicker?.close(true);
  discardPenDraft();
  composing = false;
  composingTarget = null;
  for (const input of [...numericComposingInputs]) numericComposingInputs.delete(input);
  nameEdit = null;
  lastNameClick = null;
  stopGraphDrag();
  imageRequest++;
  imagePick = null;
  svgPartPick = null;
  svgPartRequest++;
  layoutDraft = null;
  layoutPreview = false;
  if (drag?.behavior) drag.behavior.cancel();
  else if (drag?.gesture)
    session.dispatch({
      ...session.state,
      type: 'cancel-gesture',
      payload: { gestureId: drag.gesture.gestureId },
    });
  selectedGuide = null;
  snapMatches = [];
  remapBatches.clear();
  characterEdit = null;
  for (const draft of textDrafts.values())
    session.dispatch({
      ...session.state,
      type: 'cancel-text-draft',
      payload: { draftId: draft.state.draftId },
    });
  textDrafts.clear();
  textRanges.clear();
  closeEditorDialog(document.querySelector('.character-choice'));
  drag = null;
  const oldWire = wiring;
  wiring = null;
  releaseWirePointer(oldWire);
  penId = null;
}
// Bounds are shared by rendered controls and pointer scrubbing.
function numericLimits(n, key) {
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
function numericAttributes(n, key) {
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
// Presentation scopes reject detached or revision-stale controls without adding model state.
const repeaterAngleScopes = new WeakMap();
function repeaterAngleControl(n, q) {
  const base = q.source || q.expression ? ' base' : '',
    disabled = current().locked || q.locked,
    angle = projectParameterPresentation(GEOMETRY_REPEATER_ROTATION_SURFACE, 'angle-dial', {
      authored: q.value,
    }),
    edit = GEOMETRY_REPEATER_ROTATION_SURFACE.edit;
  return `<button type="button" class="repeater-angle-dial" data-repeater-angle role="slider" aria-label="${esc(n.name + ' Rotation' + base + ' dial')}" aria-valuemin="${-Number.MAX_VALUE}" aria-valuemax="${Number.MAX_VALUE}" aria-valuenow="${q.value}" aria-valuetext="${q.value} degrees${base}; indicator ${angle} degrees" aria-disabled="${!!disabled}" title="0° right; clockwise positive. Arrow keys ${edit.step}°; Shift ${edit.coarseStep}°; Alt ${edit.fineStep}°." ${disabled ? 'disabled' : ''}><span class="angle-dial-face" aria-hidden="true"><span data-angle-indicator style="transform:rotate(${angle}deg)"></span></span></button>`;
}
function repeaterAngleContext(control) {
  const scope = repeaterAngleScopes.get(control),
    state = session.state,
    field = control.closest('.field'),
    n = current().nodes.find((n) => n.id === field?.dataset.node),
    q = n?.params.rotation;
  if (
    !scope ||
    scope.owner !== session ||
    scope.envelope.sessionId !== state.sessionId ||
    scope.envelope.expectedRevision !== state.expectedRevision ||
    scope.layerId !== current().id ||
    !control.isConnected ||
    control.disabled ||
    current().locked ||
    n?.type !== 'Geometry Repeater' ||
    field.dataset.key !== 'rotation' ||
    q?.type !== 'Scalar' ||
    q.locked ||
    !Number.isFinite(q.value)
  )
    return null;
  return {
    n,
    q,
    target: {
      kind: 'parameter',
      layerId: scope.layerId,
      nodeId: n.id,
      key: 'rotation',
      authoredBase: true,
    },
  };
}
function startRepeaterAngle(control, event) {
  if (!repeaterAngleContext(control) || deletionBusy() || variableAction || osTextDrafts.size)
    return;
  // Settle a typed rotation through its existing change command before capturing
  // the gesture baseline. Do not depend on browser-specific focus/change ordering.
  const active = document.activeElement,
    row = control.closest('.field');
  if (
    active?.closest('.field') === row &&
    active.matches('input[data-value], input[data-base]') &&
    active.value !== active.defaultValue
  ) {
    const raw = active.value,
      expected = Number(raw),
      scope = repeaterAngleScopes.get(control),
      before = session.state;
    active.dispatchEvent(new window.Event('change', { bubbles: true }));
    const after = session.state,
      q = current().nodes.find((n) => n.id === row.dataset.node)?.params.rotation;
    if (
      !raw.trim() ||
      !Number.isFinite(expected) ||
      q?.value !== expected ||
      before.sessionId !== after.sessionId ||
      after.expectedRevision < before.expectedRevision ||
      after.expectedRevision > before.expectedRevision + 1
    )
      return;
    active.defaultValue = active.value;
    repeaterAngleScopes.set(control, { ...scope, envelope: after });
    renderRepeaterAnglePresentations(control, q);
  }
  const beforeFocus = repeaterAngleContext(control),
    focusScope = repeaterAngleScopes.get(control);
  control.focus({ preventScroll: true });
  // A different numeric field can emit its native change while losing focus.
  // Admit only that one revision, and never rebase a changed rotation target.
  if (
    beforeFocus &&
    active?.matches('input[type="number"], input[data-numeric-expression]') &&
    active.closest('.field[data-node]') &&
    focusScope.owner === session &&
    focusScope.envelope.sessionId === session.state.sessionId &&
    session.state.expectedRevision === focusScope.envelope.expectedRevision + 1 &&
    JSON.stringify(current().nodes.find((n) => n.id === beforeFocus.n.id)?.params.rotation) ===
      JSON.stringify(beforeFocus.q)
  )
    repeaterAngleScopes.set(control, { ...focusScope, envelope: session.state });
  const context = repeaterAngleContext(control);
  if (!context) return;
  const gesture = beginGraphGesture(context.target);
  if (!gesture) return;
  drag = {
    type: 'repeater-angle',
    capture: control,
    pointerId: event.pointerId,
    gesture,
    nodeId: context.n.id,
    presentations: repeaterAnglePresentationAdapters(control),
    original: context.q.value,
    angle: angleDialPointer(control.getBoundingClientRect(), [event.clientX, event.clientY]),
    delta: 0,
  };
  control.classList.add('scrubbing');
  if (!capturePointer(control, event.pointerId)) cancelInteraction();
}
function repeaterAnglePresentationAdapters(control) {
  const field = control.closest('.field'),
    rows = [...app.querySelectorAll('.field[data-node][data-key="rotation"]')].filter(
      (row) => row.dataset.node === field.dataset.node,
    ),
    numericInputs = rows
      .map((row) => row.querySelector('input[data-base], input[data-value]'))
      .filter(Boolean),
    dials = rows.flatMap((row) => [...row.querySelectorAll('[data-repeater-angle]')]);
  return {
    numeric: ({ value }) => {
      for (const input of numericInputs) input.value = String(value);
    },
    'angle-dial': ({ value, snapshot }) => {
      for (const dial of dials) {
        dial.setAttribute('aria-valuenow', String(snapshot.authored));
        dial.setAttribute(
          'aria-valuetext',
          `${snapshot.authored} degrees${snapshot.source || snapshot.expression ? ' base' : ''}; indicator ${value} degrees`,
        );
        dial.querySelector('[data-angle-indicator]').style.transform = `rotate(${value}deg)`;
      }
    },
  };
}
function renderRepeaterAnglePresentations(
  control,
  parameter,
  adapters = repeaterAnglePresentationAdapters(control),
) {
  renderParameterPresentations(
    GEOMETRY_REPEATER_ROTATION_SURFACE,
    {
      authored: parameter.value,
      revision: session.state.expectedRevision,
      readOnly: control.disabled,
      source: parameter.source || null,
      expression: parameter.expression || null,
    },
    adapters,
  );
}
function moveRepeaterAngle(event) {
  const d = drag;
  if (!repeaterAngleContext(d.capture)) {
    cancelInteraction();
    return;
  }
  event.preventDefault();
  const next = advanceAngleDial(
    d,
    angleDialPointer(d.capture.getBoundingClientRect(), [event.clientX, event.clientY]),
  );
  d.angle = next.angle;
  d.delta = next.delta;
  const value = d.original + d.delta;
  if (!Number.isFinite(value)) return;
  const previewLayer = updateGraphGesture({ value }),
    parameter = previewLayer?.nodes.find((node) => node.id === d.nodeId)?.params.rotation;
  if (!parameter) return;
  // Keep the captured peer set stable. Every view reads the detached Session snapshot.
  renderRepeaterAnglePresentations(d.capture, parameter, d.presentations);
  updateCanvas();
}
app.addEventListener(
  'keydown',
  (event) => {
    const control = event.target.closest?.('[data-repeater-angle]');
    if (!control || event.isComposing || anyComposing() || event.ctrlKey || event.metaKey) return;
    const direction = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const context = repeaterAngleContext(control);
    if (!context || deletionBusy() || variableAction || osTextDrafts.size) return;
    let token = beginGraphGesture(context.target);
    if (!token) return;
    try {
      token = session.dispatch({
        ...session.state,
        type: 'update-gesture',
        payload: {
          ...token,
          update: {
            value:
              context.q.value +
              direction *
                (event.altKey
                  ? GEOMETRY_REPEATER_ROTATION_SURFACE.edit.fineStep
                  : event.shiftKey
                    ? GEOMETRY_REPEATER_ROTATION_SURFACE.edit.coarseStep
                    : GEOMETRY_REPEATER_ROTATION_SURFACE.edit.step),
          },
        },
      });
      session.dispatch({ ...session.state, type: 'commit-gesture', payload: token });
    } catch (error) {
      session.dispatch({ ...session.state, type: 'cancel-gesture', payload: token });
      notify(error.message, true);
    }
    render();
  },
  true,
);
function numericControlTarget(input) {
  const d = input.dataset,
    payload = { layerId: current().id };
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
    !current().nodes.find((n) => n.id === d.arrangementGap)?.characterArrangement
  )
    return { localNumeric: true };
  else if (d.layoutField || d.batchAxis !== undefined || d.alignSpacing !== undefined)
    return { localNumeric: true };
  return command
    ? { commandTarget: { kind: 'numeric-command', command, payload, initial: Number(input.value) } }
    : null;
}
const remapOutputScopes = new WeakMap();
let remapSelectionKey = '',
  remapSelectionEpoch = 0;
function syncRemapSelection() {
  const next = JSON.stringify([
    selected,
    [...selection],
    pointSelection.nodeId,
    [...pointSelection.ids],
    pointFocus?.nodeId,
    pointFocus?.pointId,
  ]);
  if (next !== remapSelectionKey) {
    remapSelectionKey = next;
    remapSelectionEpoch++;
  }
  return remapSelectionEpoch;
}
function makeRemapOutputScope(input, snapshot, validSnapshot = null) {
  return {
    owner: session,
    envelope: session.state,
    projectRevision: session.projectRevision,
    compositionId: session.activeCompositionId,
    layerId: current().id,
    sourceEpoch,
    selectionEpoch: syncRemapSelection(),
    nodeId: input.dataset.node,
    pointId: input.dataset.point,
    key: input.dataset.remapOutput,
    component: input.dataset.remapOutputComponent,
    snapshot,
    validSnapshot:
      validSnapshot ||
      createRemapSnapshotGuard(history.doc, activeFonts(), snapshot, (fresh) =>
        currentRemapOutput(input, fresh),
      ),
  };
}
function currentRemapOutput(input, fresh = false) {
  try {
    if (fresh)
      return inspectFreshRemapOutput(
        session,
        session.activeCompositionId,
        current().id,
        input.dataset.node,
        activeFonts(),
        [input.dataset.point],
      ).get(input.dataset.point);
    const doc = history.doc;
    return inspectRemapOutput(
      doc,
      current().id,
      input.dataset.node,
      resolveFonts(doc, activeFonts()),
      null,
      [input.dataset.point],
    ).get(input.dataset.point);
  } catch {
    return null;
  }
}
function refreshCleanRemapScope(input) {
  if (
    input.value !== input.defaultValue ||
    numericInputDrafts.has(input) ||
    remapOutputEdited.has(input)
  )
    return;
  const snapshot = currentRemapOutput(input);
  if (snapshot) remapOutputScopes.set(input, makeRemapOutputScope(input, snapshot));
}
function validRemapOutputScope(input, scope, gesture = null, fresh = false) {
  if (
    !scope ||
    scope.owner !== session ||
    scope.owner.activeCompositionId !== scope.compositionId ||
    scope.owner.state.sessionId !== scope.envelope.sessionId ||
    scope.owner.state.expectedRevision !== scope.envelope.expectedRevision ||
    scope.owner.projectRevision !== scope.projectRevision ||
    current().id !== scope.layerId ||
    sourceEpoch !== scope.sourceEpoch ||
    syncRemapSelection() !== scope.selectionEpoch ||
    selected !== scope.nodeId ||
    !input.isConnected ||
    input.disabled ||
    input.readOnly ||
    input.dataset.node !== scope.nodeId ||
    input.dataset.point !== scope.pointId ||
    input.dataset.remapOutput !== scope.key ||
    input.dataset.remapOutputComponent !== scope.component ||
    inputComposing(input) ||
    penDraft ||
    nameEdit ||
    variableAction ||
    scope.owner.hasTextComposition ||
    document.querySelector('dialog[open]') ||
    (scope.owner.hasGesture && !gesture)
  )
    return false;
  return (
    scope.snapshot.editable[scope.key] &&
    (scope.component !== 'angle' || handlePolar(scope.snapshot.output[scope.key]).length > 0) &&
    scope.validSnapshot(history.doc, activeFonts(), fresh)
  );
}
function commitRemapOutput(input, scope, value) {
  if (!validRemapOutputScope(input, scope)) throw Error('Point changed. Start the edit again.');
  const before = selectionSnapshot(true),
    delta = remapOutputDelta(scope.snapshot, scope.key, scope.component, value),
    owner = scope.owner;
  let gesture;
  try {
    gesture = owner.dispatch({
      ...scope.envelope,
      type: 'begin-gesture',
      payload: {
        target: {
          kind: 'remap-point',
          layerId: scope.layerId,
          nodeId: scope.nodeId,
          pointId: scope.pointId,
          key: scope.key,
        },
      },
    });
    if (!validRemapOutputScope(input, scope, gesture))
      throw Error('Point changed. Start the edit again.');
    gesture = owner.dispatch({
      ...owner.state,
      type: 'update-gesture',
      payload: { ...gesture, update: { value: delta } },
    });
    if (!validRemapOutputScope(input, scope, gesture, true))
      throw Error('Point changed. Start the edit again.');
    const result = owner.dispatch({ ...owner.state, type: 'commit-gesture', payload: gesture });
    gesture = null;
    if (result.changed) {
      selectionHistory.set(history.past.at(-1), before);
      selectionHistory.set(history.doc, selectionSnapshot(true));
    }
    return result;
  } finally {
    if (gesture && owner === session && owner.hasGesture)
      owner.dispatch({
        ...owner.state,
        type: 'cancel-gesture',
        payload: { gestureId: gesture.gestureId },
      });
  }
}
function remapOutputNumericBinding(input) {
  if (input.dataset.remapOutput === undefined) return null;
  refreshCleanRemapScope(input);
  let scope = remapOutputScopes.get(input),
    gesture = null,
    beforeUI,
    originalInput,
    previewInput;
  const valid = () => validRemapOutputScope(input, scope, gesture);
  const onInput = () => {
    if (drag?.capture !== input || !drag.behavior) return;
    const typed = input.value;
    cancelInteraction(false);
    if (input.isConnected) input.value = typed;
    updateCanvas(true);
  };
  return {
    mode: 'live',
    valid,
    canHandoff(source) {
      const other = remapOutputScopes.get(source);
      return (
        !gesture &&
        valid() &&
        source !== input &&
        source.isConnected &&
        (source.value !== source.defaultValue || remapOutputEdited.has(source)) &&
        other?.owner === scope.owner &&
        other.nodeId === scope.nodeId &&
        other.pointId === scope.pointId &&
        validRemapOutputScope(source, other)
      );
    },
    acceptHandoff() {
      const snapshot = currentRemapOutput(input);
      if (!snapshot || !input.isConnected) return;
      scope = makeRemapOutputScope(input, snapshot);
      remapOutputScopes.set(input, scope);
      input.value = String(
        Number(remapOutputValue(snapshot, scope.key, scope.component).toFixed(3)),
      );
      input.defaultValue = input.value;
    },
    read() {
      originalInput = input.value;
      if (!originalInput.trim() || !Number.isFinite(Number(originalInput)))
        throw Error('Expected a finite number');
      if (input.value !== input.defaultValue || remapOutputEdited.has(input)) {
        input.dispatchEvent(new window.Event('change', { bubbles: true }));
        scope = remapOutputScopes.get(input);
        if (!valid() || input.value !== input.defaultValue) throw Error('Point change cancelled');
      }
      return [remapOutputValue(scope.snapshot, scope.key, scope.component)];
    },
    step: () => Number(input.dataset.scrubStep),
    bounds: () => [scope.component === 'length' ? 0 : -Number.MAX_VALUE, Number.MAX_VALUE],
    begin() {
      beforeUI = selectionSnapshot(true);
      gesture = scope.owner.dispatch({
        ...scope.envelope,
        type: 'begin-gesture',
        payload: {
          target: {
            kind: 'remap-point',
            layerId: scope.layerId,
            nodeId: scope.nodeId,
            pointId: scope.pointId,
            key: scope.key,
          },
        },
      });
      input.addEventListener('input', onInput);
    },
    preview([value]) {
      if (!valid()) throw Error('Point changed. Start the edit again.');
      const delta = remapOutputDelta(scope.snapshot, scope.key, scope.component, value);
      gesture = scope.owner.dispatch({
        ...scope.owner.state,
        type: 'update-gesture',
        payload: { ...gesture, update: { value: delta } },
      });
      drag.preview = scope.owner.previewSnapshot(gesture.gestureId).document;
      input.value = String(value);
      previewInput = input.value;
      updateCanvas();
    },
    commit() {
      input.removeEventListener('input', onInput);
      if (!validRemapOutputScope(input, scope, gesture, true))
        throw Error('Point changed. Start the edit again.');
      const result = scope.owner.dispatch({
        ...scope.owner.state,
        type: 'commit-gesture',
        payload: gesture,
      });
      gesture = null;
      if (result.changed) {
        selectionHistory.set(history.past.at(-1), beforeUI);
        selectionHistory.set(history.doc, selectionSnapshot(true));
      }
      settleNumericControl(input, result);
    },
    cancel() {
      input.removeEventListener('input', onInput);
      if (gesture && scope.owner === session && scope.owner.hasGesture)
        scope.owner.dispatch({
          ...scope.owner.state,
          type: 'cancel-gesture',
          payload: { gestureId: gesture.gestureId },
        });
      gesture = null;
      if (input.isConnected && input.value === previewInput) input.value = originalInput;
    },
  };
}
app.addEventListener('focusin', (event) => {
  const input = event.target;
  if (input.matches?.('[data-remap-output]')) refreshCleanRemapScope(input);
});
// Surface adapters retain their existing Session or staged-draft commit authority.
// Unmigrated numeric surfaces keep their previous route.
function numericBehaviorBinding(input) {
  return (
    alignmentSpacingNumericBinding(input) ||
    remapOutputNumericBinding(input) ||
    remapIndividualNumericBinding(input) ||
    remapBatchNumericBinding(input) ||
    handlePolarNumericBinding(input) ||
    pngPpiNumericBinding(input) ||
    textPathStartNumericBinding(input) ||
    manualLeadingNumericBinding(input) ||
    textWrapNumericBinding(input) ||
    pairKerningNumericBinding(input) ||
    textSelectionNumericBinding(input) ||
    layoutGridNumericBinding(input) ||
    numericCommandBinding(input) ||
    pointSpacingNumericBinding(input) ||
    pointOrScalarNumericBinding(input)
  );
}
// Point spacing is a staged local draft; only its existing Set X/Y commands edit the document.
function pointSpacingNumericBinding(input) {
  const nodeId = input.dataset.pointSpacing,
    token = input.dataset.pointSpacingToken;
  if (!nodeId || !token) return null;
  const record = pointAlignmentActions.get(nodeId),
    owner = session,
    step = input.dataset.scrubStep;
  if (!record || record.token !== token) return null;
  let originalInput,
    priorDraft,
    stagedRecord,
    started = false;
  const valid = (allowComposition = false) => {
    const n = selectedNode(),
      state = owner.state;
    return (
      owner === session &&
      owner.activeCompositionId === record.compositionId &&
      current().id === record.layerId &&
      sourceEpoch === record.epoch &&
      state.sessionId === record.envelope.sessionId &&
      state.expectedRevision === record.envelope.expectedRevision &&
      pointAlignmentActions.get(nodeId) === record &&
      input.isConnected &&
      input.matches('input[type="number"]') &&
      input.dataset.pointSpacing === nodeId &&
      input.dataset.pointSpacingToken === token &&
      input.dataset.scrubStep === step &&
      (!started || pointSpacingDraft === stagedRecord) &&
      !input.disabled &&
      !input.readOnly &&
      !current().locked &&
      n?.id === nodeId &&
      selected === nodeId &&
      selection.size === 1 &&
      selection.has(nodeId) &&
      !artworkTarget &&
      (allowComposition || !inputComposing(input)) &&
      !penDraft &&
      !nameEdit &&
      !variableAction &&
      !owner.hasTextComposition &&
      !owner.hasGesture &&
      !document.querySelector('dialog[open]') &&
      JSON.stringify(record.pointIds) === JSON.stringify(selectedPointIds(n)) &&
      samePointScope(record.scope, pointScopeIdentity(pointPanelSource(n), {}))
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
      priorDraft = pointSpacingDraft;
      stagedRecord = priorDraft;
      started = true;
      return [value];
    },
    step: () => Number(step),
    bounds: () => [0, Number.MAX_VALUE],
    begin() {},
    preview([value]) {
      input.value = String(value);
      stagePointSpacing(input);
      stagedRecord = pointSpacingDraft;
    },
    commit() {},
    cancel() {
      if (pointSpacingDraft !== stagedRecord) return;
      const restore = valid(true);
      pointSpacingDraft = restore ? priorDraft : null;
      if (restore)
        for (const peer of document.querySelectorAll('[data-point-spacing]'))
          if (peer.dataset.pointSpacing === nodeId && peer.dataset.pointSpacingToken === token)
            peer.value = originalInput;
    },
  };
}
function handlePolarNumericBinding(input) {
  const { handlePolar: component, node: nodeId, point: pointId, handle: key } = input.dataset;
  if (!['angle', 'length'].includes(component)) return null;
  const owner = session,
    compositionId = owner.activeCompositionId,
    layerId = current().id,
    epoch = sourceEpoch,
    selectedIds = [...selection],
    pointIds = selectedPointIds(current().nodes.find((n) => n.id === nodeId)),
    step = input.dataset.scrubStep;
  let envelope = owner.state,
    gesture,
    originalInput,
    originalVector;
  const getParameter = () =>
    current()
      .nodes.find((n) => n.id === nodeId)
      ?.points?.find((p) => p.id === pointId)?.[key];
  const validTarget = () => {
    const n = current().nodes.find((item) => item.id === nodeId),
      q = getParameter(),
      livePointIds = n ? selectedPointIds(n) : [];
    return (
      owner === session &&
      owner.activeCompositionId === compositionId &&
      current().id === layerId &&
      sourceEpoch === epoch &&
      selected === nodeId &&
      selectedIds.length === selection.size &&
      selectedIds.every((id) => selection.has(id)) &&
      pointIds.length === livePointIds.length &&
      pointIds.every((id) => livePointIds.includes(id)) &&
      input.isConnected &&
      input.matches('input[type="number"]') &&
      input.dataset.scrubStep === step &&
      !input.disabled &&
      !input.readOnly &&
      !current().locked &&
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
      !inputComposing(input) &&
      !penDraft &&
      !nameEdit &&
      !variableAction &&
      !owner.hasTextComposition &&
      !document.querySelector('dialog[open]') &&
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
        !inputComposing(input) &&
        !owner.hasTextComposition
      );
    },
    acceptHandoff() {
      if (validTarget() && !gesture) envelope = owner.state;
    },
    read() {
      originalInput = input.value;
      if (!originalInput.trim() || !Number.isFinite(Number(originalInput)))
        throw Error('Expected a finite number');
      if (input.value !== input.defaultValue) {
        const expected = polarHandleValue(getParameter().value, component, Number(input.value));
        input.dispatchEvent(new window.Event('change', { bubbles: true }));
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
      drag.preview = owner.previewSnapshot(gesture.gestureId).document;
      input.value = String(value);
      updateCanvas();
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
function layoutGridNumericBinding(input) {
  const key = input.dataset.layoutField;
  if (!['columns', 'rows', 'marginX', 'marginY', 'gutterX', 'gutterY'].includes(key)) return null;
  const owner = session,
    envelope = owner.state,
    compositionId = owner.activeCompositionId,
    epoch = sourceEpoch,
    layerId = current().id,
    bounds = [Number(input.min), Number(input.max)],
    step = input.dataset.scrubStep;
  let expectedDraft = layoutDraft,
    priorDraft,
    originalInput;
  const sameOwner = () =>
    owner === session &&
    owner.state.sessionId === envelope.sessionId &&
    owner.activeCompositionId === compositionId &&
    sourceEpoch === epoch &&
    current().id === layerId;
  const sameContext = () =>
    sameOwner() &&
    layoutOpen &&
    input.isConnected &&
    input.dataset.layoutField === key &&
    input.dataset.scrubStep === step &&
    Number(input.min) === bounds[0] &&
    Number(input.max) === bounds[1] &&
    !input.disabled &&
    !input.readOnly &&
    !inputComposing(input);
  return {
    mode: 'staged',
    valid: () =>
      sameContext() &&
      owner.state.expectedRevision === envelope.expectedRevision &&
      layoutDraft === expectedDraft,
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
      if (value !== layoutConfig()[key]) {
        layoutDraft = { ...layoutConfig(), [key]: value };
        expectedDraft = layoutDraft;
      }
      priorDraft = layoutDraft;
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
      layoutDraft = { ...layoutConfig(), [key]: value };
      expectedDraft = layoutDraft;
      input.value = String(value);
      updateCanvas();
    },
    commit() {},
    cancel() {
      if (sameOwner() && layoutDraft === expectedDraft) {
        layoutDraft = priorDraft;
        expectedDraft = priorDraft;
        if (input.isConnected) input.value = originalInput;
        updateCanvas();
      }
    },
  };
}
function pngPpiNumericBinding(input) {
  if (input.id !== 'png-ppi') return null;
  const owner = session,
    envelope = owner.state,
    compositionId = owner.activeCompositionId,
    epoch = sourceEpoch,
    settingsRevision = pngSettingsRevision,
    step = input.dataset.scrubStep;
  let original, originalInput, originalPreset;
  const ownsSettings = () => settingsRevision === pngSettingsRevision && pngExportMode === 'ppi';
  return {
    // Export settings are local UI state; no Session gesture or document Undo.
    mode: 'staged',
    valid: () =>
      ownsSettings() &&
      owner === session &&
      owner.state.sessionId === envelope.sessionId &&
      owner.state.expectedRevision === envelope.expectedRevision &&
      owner.activeCompositionId === compositionId &&
      sourceEpoch === epoch &&
      input === app.querySelector('#png-ppi') &&
      input.isConnected &&
      !input.disabled &&
      !input.readOnly &&
      input.dataset.scrubStep === step &&
      !inputComposing(input) &&
      !owner.hasGesture &&
      !owner.hasTextComposition &&
      !document.querySelector('dialog[open]') &&
      !!input.closest('[data-output-settings]') &&
      !input.closest('details:not([open])'),
    read() {
      original = pngPpi;
      originalInput = input.value;
      originalPreset = selectedPngExportPreset;
      pngDimensions(history.doc, { mode: 'ppi', ppi: original });
      if (!originalInput.trim() || Number(originalInput) !== original)
        throw Error('Expected a valid PNG PPI');
      return [original];
    },
    step: () => Number(step),
    // Positive PPI and document-dependent size limits remain raster.js's authority.
    bounds: () => [0, Number.MAX_VALUE],
    begin() {},
    preview([value]) {
      pngDimensions(history.doc, { mode: 'ppi', ppi: value });
      pngPpi = value;
      clearExportPresetSelection('png');
      input.value = value === original ? originalInput : String(value);
      updatePngExportPreview();
    },
    commit() {
      pngSettingsRevision++;
    },
    cancel() {
      // A newer typed value, mode or preset owns its settings; never roll it back.
      if (!ownsSettings()) return;
      pngPpi = original;
      selectedPngExportPreset = originalPreset;
      const currentInput = app.querySelector('#png-ppi'),
        preset = app.querySelector('#png-export-preset');
      if (currentInput) currentInput.value = originalInput;
      if (preset) preset.value = originalPreset || '';
      updatePngExportPreview();
    },
  };
}
function invalidatePngNumericScrub() {
  if (drag?.capture?.id === 'png-ppi' && drag.behavior) cancelInteraction(false);
  pngSettingsRevision++;
}
// Type on Path retains the existing numeric-command Session owner and path validator.
function textPathStartNumericBinding(input) {
  const nodeId = input.dataset.textPathStart;
  if (!nodeId) return null;
  const owner = session,
    compositionId = owner.activeCompositionId,
    layerId = current().id,
    epoch = sourceEpoch,
    selectedIds = [...selection],
    originalNode = current().nodes.find((n) => n.id === nodeId);
  if (
    originalNode?.type !== 'Text' ||
    !originalNode.pathAttachment ||
    originalNode.osFont ||
    originalNode.variation ||
    history.doc.fontAssets?.[originalNode.font]?.kind === 'variable-glyf-v1'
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
  const state = () => current().nodes.find((n) => n.id === nodeId);
  const valid = () => {
    const n = state(),
      path = n?.pathAttachment;
    return (
      owner === session &&
      owner.activeCompositionId === compositionId &&
      current().id === layerId &&
      sourceEpoch === epoch &&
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
      !current().locked &&
      !inputComposing(input) &&
      !penDraft &&
      !nameEdit &&
      !variableAction &&
      !owner.hasTextComposition &&
      !document.querySelector('dialog[open]') &&
      (!owner.hasGesture || !!gesture) &&
      selected === nodeId &&
      selectedIds.length === selection.size &&
      selectedIds.every((id) => selection.has(id)) &&
      n?.type === 'Text' &&
      n.text === sourceText &&
      n.font === font &&
      n.alignment === alignment &&
      !n.osFont &&
      !n.variation &&
      history.doc.fontAssets?.[n.font]?.kind !== 'variable-glyf-v1' &&
      path?.nodeId === pathId &&
      path.contourId === contourId &&
      path.startMode === startMode &&
      path.reversed === reversed
    );
  };
  const onInput = () => {
    if (drag?.capture !== input || !drag.behavior) return;
    const typed = input.value;
    cancelInteraction(false);
    if (input.isConnected && input.dataset.textPathStart === nodeId) input.value = typed;
    updateCanvas(true);
  };
  return {
    mode: 'live',
    valid,
    read() {
      originalInput = input.value;
      if (input.value !== input.defaultValue) {
        const expected = Number(originalInput);
        if (!originalInput.trim() || !Number.isFinite(expected))
          throw Error('Expected a finite number');
        input.dispatchEvent(new window.Event('change', { bubbles: true }));
        if (state()?.pathAttachment?.start !== expected) throw Error('Number change cancelled');
        settleNumericControl(input, true);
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
      drag.preview = owner.previewSnapshot(gesture.gestureId).document;
      input.value = String(value);
      previewInput = input.value;
      updateCanvas();
    },
    commit() {
      input.removeEventListener('input', onInput);
      settleNumericControl(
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
function manualLeadingNumericBinding(input) {
  return nodeTextNumericBinding(input, 'leading');
}
function textWrapNumericBinding(input) {
  return nodeTextNumericBinding(input, 'wrap');
}
function nodeTextNumericBinding(input, textKind) {
  const attribute = textKind === 'leading' ? 'textLeadingValue' : 'textWrapWidth',
    nodeId = input.dataset[attribute];
  if (!nodeId) return null;
  const owner = session,
    compositionId = owner.activeCompositionId,
    layerId = current().id,
    epoch = sourceEpoch,
    originalNode = current().nodes.find((n) => n.id === nodeId);
  if (
    originalNode?.type !== 'Text' ||
    (textKind === 'leading' ? originalNode.leading?.mode !== 'manual' : !originalNode.textWrap) ||
    originalNode.variation ||
    history.doc.fontAssets?.[originalNode.font]?.kind === 'variable-glyf-v1'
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
    if (drag?.capture !== input || !drag.behavior) return;
    const typed = input.value;
    cancelInteraction(false);
    if (input.isConnected && input.dataset[attribute] === nodeId) input.value = typed;
    updateCanvas(true);
  };
  const state = () => textNumericState({ textKind, nodeId, started: true, sourceText });
  const valid = () => {
    const n = current().nodes.find((entry) => entry.id === nodeId);
    return (
      owner === session &&
      owner.activeCompositionId === compositionId &&
      current().id === layerId &&
      sourceEpoch === epoch &&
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
      !current().locked &&
      !inputComposing(input) &&
      !penDraft &&
      !nameEdit &&
      !variableAction &&
      !owner.hasTextComposition &&
      !document.querySelector('dialog[open]') &&
      (!owner.hasGesture || !!gesture) &&
      selected === nodeId &&
      n?.font === font &&
      (textKind !== 'wrap' ||
        (n?.writingMode === writingMode &&
          (Object.hasOwn(n?.textWrap || {}, 'height') ? 'height' : 'width') === wrapAxis &&
          n?.textWrap?.policy === wrapPolicy)) &&
      !n?.variation &&
      history.doc.fontAssets?.[n?.font]?.kind !== 'variable-glyf-v1' &&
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
        if (!originalInput.trim() || !Number.isFinite(expected))
          throw Error('Expected a finite number');
        input.dispatchEvent(new window.Event('change', { bubbles: true }));
        const committed = state();
        if (!committed || committed.values[0] !== expected) throw Error('Number change cancelled');
        settleNumericControl(input, true);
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
      drag.preview = owner.previewSnapshot(gesture.gestureId).document;
      input.value = mixedNumericDisplay(values);
      previewInput = input.value;
      updateCanvas();
    },
    commit() {
      input.removeEventListener('input', onInput);
      settleNumericControl(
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
function pairKerningNumericBinding(input) {
  if (input.dataset.characterKerning === undefined) return null;
  const target = textNumericTarget(input);
  if (!target || target.textKind !== 'kerning') return null;
  const owner = session,
    compositionId = owner.activeCompositionId,
    layerId = current().id,
    epoch = sourceEpoch,
    nodeId = target.nodeId,
    sourceText = target.targetText,
    route = characterEdit.route,
    ids = [...target.ids],
    key = target.pairKey,
    originalNode = current().nodes.find((n) => n.id === nodeId),
    context = characterContext(),
    pair = pairContext(context),
    units = [input.dataset.scrubStep, input.min, input.max];
  if (
    originalNode?.osFont ||
    originalNode?.variation ||
    history.doc.fontAssets?.[originalNode?.font]?.kind === 'variable-glyf-v1' ||
    pair?.rows.some((row) => history.doc.fontAssets?.[row.font]?.kind === 'variable-glyf-v1')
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
  const state = () => textNumericState({ ...target, started: true, sourceText });
  const valid = () =>
    owner === session &&
    owner.activeCompositionId === compositionId &&
    current().id === layerId &&
    sourceEpoch === epoch &&
    owner.state.sessionId === envelope.sessionId &&
    owner.state.expectedRevision === envelope.expectedRevision &&
    sameControl() &&
    input.matches('input[type="number"]') &&
    !input.disabled &&
    !input.readOnly &&
    input.dataset.scrubStep === units[0] &&
    input.min === units[1] &&
    input.max === units[2] &&
    !current().locked &&
    !inputComposing(input) &&
    !penDraft &&
    !nameEdit &&
    !variableAction &&
    !owner.hasTextComposition &&
    !document.querySelector('dialog[open]') &&
    (!owner.hasGesture || !!gesture) &&
    selected === nodeId &&
    characterEdit?.node === nodeId &&
    characterEdit?.layer === layerId &&
    characterEdit.route === route &&
    !current().nodes.find((n) => n.id === nodeId)?.osFont &&
    !current().nodes.find((n) => n.id === nodeId)?.variation &&
    history.doc.fontAssets?.[current().nodes.find((n) => n.id === nodeId)?.font]?.kind !==
      'variable-glyf-v1' &&
    characterEdit.selected.size === ids.length &&
    ids.every((id) => characterEdit.selected.has(id)) &&
    !!state();
  const onInput = () => {
    if (drag?.capture !== input || !drag.behavior) return;
    const typed = input.value;
    cancelInteraction(false);
    if (sameControl()) input.value = typed;
    updateCanvas(true);
  };
  return {
    mode: 'live',
    valid,
    read() {
      originalInput = input.value;
      if (input.value !== input.defaultValue) {
        const expected = Number(originalInput);
        if (!originalInput.trim() || !Number.isFinite(expected))
          throw Error('Expected a finite number');
        input.dispatchEvent(new window.Event('change', { bubbles: true }));
        const committed = state();
        if (!committed?.manual || committed.values[0] !== expected)
          throw Error('Number change cancelled');
        settleNumericControl(input, true);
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
      drag.preview = owner.previewSnapshot(gesture.gestureId).document;
      input.value = !originalManual && values[0] === originalValue ? '' : String(values[0]);
      previewInput = input.value;
      updateCanvas();
    },
    commit() {
      input.removeEventListener('input', onInput);
      settleNumericControl(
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
function textSelectionNumericBinding(input) {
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
  const target = textNumericTarget(input);
  if (!target || !['offset', 'transform', 'style'].includes(target.textKind)) return null;
  const owner = session,
    compositionId = owner.activeCompositionId,
    layerId = current().id,
    epoch = sourceEpoch,
    sourceText = current().nodes.find((n) => n.id === target.nodeId)?.text,
    route = characterEdit.route,
    ids = [...target.ids],
    factor = target.factor,
    units = { step: input.dataset.scrubStep, min: input.min, max: input.max };
  let envelope = owner.state,
    gesture = null,
    originalInput;
  const state = () => textNumericState({ ...target, started: true, sourceText });
  const sameTarget = () => {
    if (
      owner !== session ||
      owner.activeCompositionId !== compositionId ||
      current().id !== layerId ||
      sourceEpoch !== epoch ||
      owner.state.sessionId !== envelope.sessionId ||
      owner.state.expectedRevision !== envelope.expectedRevision ||
      !input.isConnected ||
      input.disabled ||
      input.readOnly ||
      current().locked ||
      inputComposing(input) ||
      penDraft ||
      nameEdit ||
      variableAction ||
      owner.hasTextComposition ||
      document.querySelector('dialog[open]') ||
      (owner.hasGesture && !gesture) ||
      input.dataset.characterStyle !== style ||
      input.dataset.characterTransform !== transform ||
      input.dataset.characterAxis !== axis ||
      input.dataset.scrubStep !== units.step ||
      input.min !== units.min ||
      input.max !== units.max ||
      selected !== target.nodeId ||
      characterEdit?.node !== target.nodeId ||
      characterEdit?.layer !== layerId ||
      characterEdit.route !== route ||
      characterEdit.selected.size !== ids.length ||
      !ids.every((id) => characterEdit.selected.has(id))
    )
      return false;
    return !!state() && characterEdit.route === route;
  };
  return {
    mode: 'live',
    valid: sameTarget,
    read() {
      originalInput = input.value;
      if (input.value !== input.defaultValue) {
        const expected = Number(originalInput);
        if (!originalInput.trim() || !Number.isFinite(expected))
          throw Error('Expected a finite number');
        input.dispatchEvent(new window.Event('change', { bubbles: true }));
        const committed = state();
        // Both sides are displayed units: width/height percentages, not saved multipliers.
        if (
          !committed ||
          !committed.values.every(
            (value) => Math.abs(value - expected) <= 1e-12 * Math.max(1, Math.abs(expected)),
          )
        )
          throw Error('Number change cancelled');
        settleNumericControl(input, true);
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
      drag.preview = owner.previewSnapshot(gesture.gestureId).document;
      input.value = mixedNumericDisplay(values);
      updateCanvas();
    },
    commit() {
      settleNumericControl(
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
function numericCommandBinding(input) {
  const data = input.dataset,
    dimension = data.dimension,
    guideId = data.guidePosition,
    setting = data.guideSetting,
    opacity = data.gridOpacity !== undefined,
    opacityAttribute = data.gridOpacity,
    opacityUnits = opacity ? [input.dataset.scrubStep, input.min, input.max] : null;
  if (!dimension && !guideId && !opacity && !['gridSize', 'gridAngle'].includes(setting))
    return null;
  const target = numericControlTarget(input).commandTarget,
    owner = session,
    compositionId = owner.activeCompositionId,
    layerId = current().id,
    epoch = sourceEpoch,
    unit = dimension ? data.dimensionUnit || 'px' : null,
    guideAxis = guideId
      ? guideSettings(history.doc).guides.find((g) => g.id === guideId)?.axis
      : null;
  let envelope = opacity ? owner.state : null,
    gesture = null,
    originalInput,
    originalCanonical,
    originalDisplay;
  const canonical = () =>
    dimension
      ? history.doc[dimension]
      : guideId
        ? guideSettings(history.doc).guides.find((g) => g.id === guideId)?.position
        : guideSettings(history.doc)[opacity ? 'gridOpacity' : setting];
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
      owner !== session ||
      owner.activeCompositionId !== compositionId ||
      current().id !== layerId ||
      sourceEpoch !== epoch ||
      !input.isConnected ||
      input.disabled ||
      input.readOnly ||
      current().locked ||
      inputComposing(input) ||
      penDraft ||
      nameEdit ||
      variableAction ||
      owner.hasTextComposition ||
      document.querySelector('dialog[open]') ||
      (owner.hasGesture && !gesture)
    )
      return false;
    if (dimension && (artboardUnit !== unit || input.dataset.dimensionUnit !== unit)) return false;
    if (guideId) {
      const settings = guideSettings(history.doc),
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
        throw Error('Expected a finite number');
      if (input.value !== input.defaultValue) {
        const expected = dimension
          ? displayLengthToDocumentUnits(input.value, unit)
          : Number(input.value) / (opacity ? 100 : 1);
        input.dispatchEvent(new window.Event('change', { bubbles: true }));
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
      drag.preview = owner.previewSnapshot(gesture.gestureId).document;
      drag.commandTarget = target;
      if (opacity) previewGridOpacity(next, String(value));
      input.value = String(value);
      if (dimension) fitCanvas();
      updateCanvas();
    },
    commit() {
      if (opacity) gridOpacityDraft = null;
      settleNumericControl(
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
      if (opacity) cancelGridOpacity();
      if (sameTarget() && sameRevision()) input.value = originalInput;
    },
  };
}
function pointOrScalarNumericBinding(input) {
  const field = input.closest('.field[data-node]'),
    pointDelta = input.dataset.pointDeltaAxis !== undefined,
    nodeId = pointDelta ? input.dataset.node : field?.dataset.node,
    n = current().nodes.find((node) => node.id === nodeId),
    axis = Number(input.dataset.pointDeltaAxis),
    key = field?.dataset.key;
  if (
    pointDelta
      ? !['Curve', 'Multi Path'].includes(n?.type) || ![0, 1].includes(axis)
      : n?.type !== 'Circle' || key !== 'radius' || !input.matches('[data-value]')
  )
    return null;
  const owner = session,
    compositionId = session.activeCompositionId,
    layerId = current().id,
    epoch = sourceEpoch,
    selectedIds = [...selection],
    pointIds = pointDelta ? selectedPointIds(n) : null;
  if (pointDelta && !pointIds.length) return null;
  let envelope = null,
    gesture = null,
    originalInput,
    priorDraft,
    priorValues,
    stagedRecord;
  const sameTarget = () => {
    const live = current().nodes.find((node) => node.id === nodeId);
    if (
      owner !== session ||
      compositionId !== session.activeCompositionId ||
      layerId !== current().id ||
      epoch !== sourceEpoch ||
      selected !== nodeId ||
      inputComposing(input) ||
      penDraft ||
      nameEdit ||
      document.querySelector('dialog[open]') ||
      variableAction ||
      owner.hasTextComposition ||
      (owner.hasGesture && !gesture) ||
      selectedIds.length !== selection.size ||
      !selectedIds.every((id) => selection.has(id)) ||
      !selection.has(nodeId) ||
      !input.isConnected ||
      !input.matches('input[type="number"]') ||
      input.disabled ||
      input.readOnly ||
      current().locked ||
      !live ||
      live.locked ||
      live.bypassed
    )
      return false;
    if (pointDelta) {
      const ids = selectedPointIds(live),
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
        !pointDeltaDraft ||
        (pointDeltaMatches(nodeId, pointIds) && sameRevision(pointDeltaDraft.envelope))),
    read() {
      originalInput = input.value;
      if (!input.value.trim() || !Number.isFinite(Number(input.value)))
        throw Error('Expected a finite number');
      if (!pointDelta && input.value !== input.defaultValue) {
        const expected = Number(input.value);
        input.dispatchEvent(new window.Event('change', { bubbles: true }));
        if (current().nodes.find((node) => node.id === nodeId)?.params[key].value !== expected)
          throw Error('Number change cancelled');
      }
      envelope = owner.state;
      if (pointDelta) {
        priorDraft = pointDeltaDraft ? structuredClone(pointDeltaDraft) : null;
        priorValues = priorDraft ? [...priorDraft.values] : ['0', '0'];
        priorValues[axis] = originalInput;
        stagedRecord = pointDeltaDraft;
        return [Number(input.value)];
      }
      return [current().nodes.find((node) => node.id === nodeId).params[key].value];
    },
    step: () => Number(input.dataset.scrubStep),
    bounds: () =>
      pointDelta
        ? [-Number.MAX_VALUE, Number.MAX_VALUE]
        : numericLimits(
            current().nodes.find((node) => node.id === nodeId),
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
        stagePointDelta(input);
        stagedRecord = pointDeltaDraft;
      } else {
        gesture = owner.dispatch({
          ...owner.state,
          type: 'update-gesture',
          payload: { ...gesture, update: { value } },
        });
        drag.preview = owner.previewSnapshot(gesture.gestureId).document;
        input.value = String(value);
        updateCanvas();
      }
    },
    commit() {
      if (!pointDelta) owner.dispatch({ ...owner.state, type: 'commit-gesture', payload: gesture });
    },
    cancel() {
      if (pointDelta) {
        if (pointDeltaDraft !== stagedRecord) return;
        if (sameTarget() && sameRevision()) {
          pointDeltaDraft = priorDraft;
          for (const peer of document.querySelectorAll('[data-point-delta-axis]'))
            if (peer.dataset.node === nodeId)
              peer.value = priorValues[Number(peer.dataset.pointDeltaAxis)];
        } else cancelPointDelta();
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
// Artwork gap is a local preference, not a document or history gesture.
function alignmentSpacingNumericBinding(input) {
  if (input.dataset.alignSpacing === undefined) return null;
  const owner = session,
    envelope = owner.state,
    compositionId = owner.activeCompositionId,
    layerId = current().id,
    epoch = sourceEpoch,
    selectedIds = [...selection],
    artworkIds = [...artworkSelection],
    target = artworkTarget,
    reference = alignmentPreferences.reference,
    units = [input.dataset.scrubStep, input.min, input.max];
  let originalInput,
    originalValue,
    originalStorage,
    lastInput,
    lastValue,
    started = false;
  const sameTarget = () =>
    owner === session &&
    owner.activeCompositionId === compositionId &&
    owner.state.sessionId === envelope.sessionId &&
    owner.state.expectedRevision === envelope.expectedRevision &&
    current().id === layerId &&
    sourceEpoch === epoch &&
    selectedIds.length === selection.size &&
    selectedIds.every((id) => selection.has(id)) &&
    artworkIds.length === artworkSelection.size &&
    artworkIds.every((id) => artworkSelection.has(id)) &&
    artworkTarget === target &&
    alignmentPreferences.reference === reference &&
    input.isConnected &&
    input.matches('input[type="number"][data-align-spacing]') &&
    input.dataset.scrubStep === units[0] &&
    input.min === units[1] &&
    input.max === units[2] &&
    !input.disabled &&
    !input.readOnly &&
    !inputComposing(input) &&
    !penDraft &&
    !nameEdit &&
    !variableAction &&
    !owner.hasTextComposition &&
    !owner.hasGesture &&
    !document.querySelector('dialog[open]');
  const onInput = () => {
    if (drag?.capture === input && drag.behavior) cancelInteraction(false);
  };
  return {
    mode: 'staged',
    valid: () =>
      sameTarget() &&
      (!started || (input.value === lastInput && alignmentPreferences.spacing === lastValue)),
    read() {
      originalInput = input.value;
      originalValue = alignmentPreferences.spacing;
      if (
        input.validity.badInput ||
        (originalInput.trim() &&
          (!Number.isFinite(Number(originalInput)) || Number(originalInput) !== originalValue))
      )
        throw Error('Invalid spacing');
      try {
        originalStorage = localStorage.getItem(ALIGN_PREFERENCES_KEY);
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
      editAlignmentSpacing(input);
      lastInput = input.value;
      lastValue = value;
    },
    commit() {
      input.removeEventListener('input', onInput);
    },
    cancel() {
      input.removeEventListener('input', onInput);
      if (alignmentPreferences.spacing !== lastValue) return;
      const live = document.querySelector('[data-align-spacing]');
      if (live && live.value !== lastInput) return;
      alignmentPreferences.spacing = originalValue;
      if (live) {
        live.value = originalInput;
        editAlignmentSpacing(live);
      }
      if (alignmentPreferences.reference !== reference) {
        saveAlignmentPreferences();
        return;
      }
      try {
        if (originalStorage === null) localStorage.removeItem(ALIGN_PREFERENCES_KEY);
        else if (originalStorage !== undefined)
          localStorage.setItem(ALIGN_PREFERENCES_KEY, originalStorage);
      } catch {
        /* The existing preference owner handles unavailable storage. */
      }
    },
  };
}
// Individual raw remap controls retain the existing edit-remap Session owner.
function remapIndividualNumericBinding(input) {
  const { remap: pointId, node: nodeId, component, axis: axisText } = input.dataset,
    axis = Number(axisText);
  if (
    !pointId ||
    !nodeId ||
    !['position', 'handleA', 'handleB'].includes(component) ||
    ![0, 1].includes(axis)
  )
    return null;
  const owner = session,
    compositionId = owner.activeCompositionId,
    layerId = current().id,
    epoch = sourceEpoch,
    selectedIds = [...selection],
    originalNode = current().nodes.find((n) => n.id === nodeId),
    sourceId = originalNode?.params?.path?.source,
    units = [input.dataset.scrubStep, input.min, input.max];
  let envelope = owner.state,
    gesture = null,
    originalInput,
    previewInput;
  const state = () => {
    const n = current().nodes.find((entry) => entry.id === nodeId);
    if (n?.type !== 'Path Remap' || !sourceId || n.params?.path?.source !== sourceId) return null;
    try {
      const path = evaluate(
          current(),
          resolveFonts(history.doc, activeFonts()),
          history.doc.imageAssets,
        ).run(sourceId),
        edit = n.edits.find((entry) => entry.pointId === pointId);
      if (
        !path?.contours.some((contour) => contour.points.some((point) => point.id === pointId)) ||
        edit?.params ||
        (edit && path.unstable && !remapFingerprintMatches(path, edit.fingerprint))
      )
        return null;
      return {
        n,
        signature: JSON.stringify({
          fingerprint: path.fingerprint || null,
          unstable: !!path.unstable,
          contours: path.contours.map((contour) => ({
            id: contour.id,
            closed: contour.closed,
            points: contour.points.map((point) => point.id),
          })),
        }),
        value: edit?.[component]?.[axis] ?? 0,
      };
    } catch {
      return null;
    }
  };
  const initial = state(),
    signature = initial?.signature;
  const valid = () => {
    const currentState = state();
    return (
      owner === session &&
      owner.activeCompositionId === compositionId &&
      current().id === layerId &&
      sourceEpoch === epoch &&
      owner.state.sessionId === envelope.sessionId &&
      owner.state.expectedRevision === envelope.expectedRevision &&
      selected === nodeId &&
      selectedIds.length === selection.size &&
      selectedIds.every((id) => selection.has(id)) &&
      input.isConnected &&
      input.matches('input[type="number"]') &&
      input.dataset.remap === pointId &&
      input.dataset.node === nodeId &&
      input.dataset.component === component &&
      input.dataset.axis === axisText &&
      input.dataset.scrubStep === units[0] &&
      input.min === units[1] &&
      input.max === units[2] &&
      !input.disabled &&
      !input.readOnly &&
      !current().locked &&
      !currentState?.n.locked &&
      !currentState?.n.bypassed &&
      !inputComposing(input) &&
      !penDraft &&
      !nameEdit &&
      !variableAction &&
      !owner.hasTextComposition &&
      !document.querySelector('dialog[open]') &&
      (!owner.hasGesture || !!gesture) &&
      !!currentState &&
      currentState.signature === signature
    );
  };
  const sameControl = () =>
    owner === session &&
    owner.activeCompositionId === compositionId &&
    current().id === layerId &&
    sourceEpoch === epoch &&
    current().nodes.find((node) => node.id === nodeId)?.params?.path?.source === sourceId &&
    input.isConnected &&
    input.dataset.remap === pointId &&
    input.dataset.node === nodeId &&
    input.dataset.component === component &&
    input.dataset.axis === axisText;
  const onInput = () => {
    if (drag?.capture !== input || !drag.behavior) return;
    const typed = input.value;
    cancelInteraction(false);
    if (sameControl()) input.value = typed;
    updateCanvas(true);
  };
  return {
    mode: 'live',
    valid,
    read() {
      originalInput = input.value;
      if (input.value !== input.defaultValue) {
        const expected = Number(originalInput);
        if (!originalInput.trim() || !Number.isFinite(expected))
          throw Error('Expected a finite number');
        input.dispatchEvent(new window.Event('change', { bubbles: true }));
        if (state()?.value !== expected) throw Error('Number change cancelled');
        settleNumericControl(input, true);
      }
      envelope = owner.state;
      const currentState = state();
      if (!currentState || currentState.signature !== signature)
        throw Error('Remap target changed');
      return [currentState.value];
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
            command: 'edit-remap',
            payload: { layerId, nodeId, action: 'set', pointId, component, axis },
            initial: state().value,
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
      drag.preview = owner.previewSnapshot(gesture.gestureId).document;
      input.value = String(value);
      previewInput = input.value;
      updateCanvas();
    },
    commit() {
      input.removeEventListener('input', onInput);
      settleNumericControl(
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
// Remap batch deltas are local drafts; only the existing Move command edits points.
function remapBatchNumericBinding(input) {
  const nodeId = input.dataset.node,
    axis = Number(input.dataset.batchAxis),
    batch = remapBatches.get(nodeId);
  if (input.dataset.batchAxis === undefined || !nodeId || ![0, 1].includes(axis) || !batch)
    return null;
  const owner = session,
    envelope = owner.state,
    compositionId = owner.activeCompositionId,
    layerId = current().id,
    epoch = sourceEpoch,
    selectedIds = [...batch.selected],
    step = input.dataset.scrubStep;
  let originalInput,
    originalValue,
    lastInput,
    lastValue,
    inputVersion,
    started = false;
  const sameTarget = () =>
    owner === session &&
    owner.activeCompositionId === compositionId &&
    owner.state.sessionId === envelope.sessionId &&
    owner.state.expectedRevision === envelope.expectedRevision &&
    current().id === layerId &&
    sourceEpoch === epoch &&
    current().nodes.some((n) => n.id === nodeId && n.type === 'Path Remap') &&
    remapBatches.get(nodeId) === batch &&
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
      !inputComposing(input) &&
      !penDraft &&
      !nameEdit &&
      !variableAction &&
      !owner.hasTextComposition &&
      !owner.hasGesture &&
      !document.querySelector('dialog[open]') &&
      (!started ||
        (batch.delta[axis] === lastValue &&
          input.value === lastInput &&
          (remapBatchInputVersions.get(input) || 0) === inputVersion)),
    read() {
      originalInput = input.value;
      const value = Number(originalInput);
      if (!originalInput.trim() || !Number.isFinite(value))
        throw Error('Expected a finite batch delta');
      // Preserve a value typed before the drag, even when its native change has not fired yet.
      if (batch.delta[axis] !== value) {
        input.dispatchEvent(new window.Event('change', { bubbles: true }));
        if (batch.delta[axis] !== value) throw Error('Batch delta change cancelled');
      }
      originalValue = lastValue = value;
      lastInput = originalInput;
      inputVersion = remapBatchInputVersions.get(input) || 0;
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
      if (remapBatches.get(nodeId) !== batch || batch.delta[axis] !== lastValue) return;
      const newerInput =
        input.isConnected &&
        (input.value !== lastInput || (remapBatchInputVersions.get(input) || 0) !== inputVersion);
      const typed = newerInput && input.value.trim() ? Number(input.value) : NaN;
      batch.delta[axis] = Number.isFinite(typed) && sameTarget() ? typed : originalValue;
      if (!newerInput)
        for (const peer of document.querySelectorAll('[data-batch-axis]'))
          if (
            peer.dataset.node === nodeId &&
            peer.dataset.batchAxis === String(axis) &&
            peer.value === lastInput
          )
            peer.value = originalInput;
    },
  };
}
function setLocalNumeric(input, value) {
  const d = input.dataset;
  if (d.layoutField) {
    layoutDraft = { ...layoutConfig(), [d.layoutField]: value };
    updateCanvas();
  } else if (d.batchAxis !== undefined) remapBatch(d.node).delta[Number(d.batchAxis)] = value;
  else if (d.alignSpacing !== undefined) editAlignmentSpacing(input);
}
function moveOtherNumeric(d, e, dx) {
  if (!d.started) {
    const text = d.capture.value;
    if (!text.trim() || !Number.isFinite(Number(text))) {
      d.capture.value = d.capture.defaultValue;
      notify('Expected a finite number', true);
      cancelInteraction();
      return;
    }
    // Validate before dispatching change: Number("") is 0 and would otherwise
    // overwrite the authored value before the cancelled scrub returns.
    if (d.commandTarget && text !== d.capture.defaultValue)
      d.capture.dispatchEvent(new window.Event('change', { bubbles: true }));
    d.originalInput = d.capture.value;
    d.original = Number(d.capture.value);
    if (!d.capture.value.trim() || !Number.isFinite(d.original)) {
      notify('Expected a finite number', true);
      cancelInteraction();
      return;
    }
    if (d.commandTarget) {
      const initial = d.capture.dataset.dimension
        ? displayLengthToDocumentUnits(d.original, d.capture.dataset.dimensionUnit || 'px')
        : d.original;
      d.gesture = beginGraphGesture({ ...d.commandTarget, initial });
      if (!d.gesture) {
        cancelInteraction();
        return;
      }
    }
    d.started = true;
    if (!capturePointer(d.capture, e.pointerId)) {
      cancelInteraction();
      return;
    }
    d.capture.classList.add('scrubbing');
  }
  e.preventDefault();
  const value = scrubNumericValues(
    [d.original],
    dx,
    Number(d.capture.dataset.scrubStep),
    Number(d.capture.min || -Number.MAX_VALUE),
    Number(d.capture.max || Number.MAX_VALUE),
  )[0];
  d.capture.value = String(value);
  if (d.localNumeric) {
    setLocalNumeric(d.capture, value);
    return;
  }
  try {
    const commandValue = d.capture.dataset.dimension
      ? displayLengthToDocumentUnits(value, d.capture.dataset.dimensionUnit || 'px')
      : value;
    d.gesture = session.dispatch({
      ...session.state,
      type: 'update-gesture',
      payload: { ...d.gesture, update: { value: commandValue } },
    });
    d.preview = session.previewSnapshot(d.gesture.gestureId).document;
    if (d.commandTarget.command === 'set-document-settings') fitCanvas();
    updateCanvas();
  } catch (error) {
    notify(error.message, true);
    cancelInteraction();
  }
}
// Character and layout controls are source edits, not graph parameter fields.
// Resolve their real targets explicitly; the floating palette has no .field wrapper.
function textNumericTarget(input) {
  const data = input.dataset;
  if (data.arrangementGap) {
    const n = current().nodes.find((n) => n.id === data.arrangementGap);
    return n?.characterArrangement ? { textKind: 'arrangement-gap', nodeId: n.id } : null;
  }
  if (data.textLeadingValue || data.textWrapWidth)
    return {
      textKind: data.textLeadingValue ? 'leading' : 'wrap',
      nodeId: data.textLeadingValue || data.textWrapWidth,
    };
  const context = characterContext();
  if (!context) return null;
  if (data.characterKerning !== undefined) {
    const pair = pairContext(context);
    return pair && matchesPairInput(input, context, pair)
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
function textNumericState(d) {
  const layer = displayLayer(),
    n = layer.nodes.find((n) => n.id === d.nodeId);
  if (n?.type !== 'Text' || (d.started && n.text !== d.sourceText)) return null;
  if (d.textKind === 'arrangement-gap')
    return n.characterArrangement ? { n, values: [n.characterArrangement.gap] } : null;
  if (d.textKind === 'leading')
    return n.leading?.mode === 'manual' ? { n, values: [n.leading.value] } : null;
  if (d.textKind === 'wrap') return n.textWrap ? { n, values: [wrapExtent(n.textWrap)] } : null;
  const context = characterContext(evaluate(layer, fonts, displayDocument().imageAssets));
  if (d.textKind === 'kerning') {
    const pair = pairContext(context);
    return context?.n.id === d.nodeId && n.text === d.targetText && pair?.key === d.pairKey
      ? { n, values: [pair.value], manual: pair.manual }
      : null;
  }
  if (
    context?.n.id !== d.nodeId ||
    (d.textKind === 'style' ? context.typographyReason : context.layout.reason) ||
    characterEdit.selected.size !== d.ids.length ||
    !d.ids.every((id) => characterEdit.selected.has(id))
  )
    return null;
  const selectedRows = d.textKind === 'style' ? context.typographySelected : context.selected,
    rows = d.ids.map((id) => selectedRows.find((g) => g.id === id));
  if (rows.some((g) => !g)) return null;
  return {
    n,
    rows,
    values: rows.map((g) => (d.textKind === 'offset' ? g.offset[d.axis] : g[d.key] * d.factor)),
  };
}
function moveTextNumeric(d, event, dx) {
  let state = textNumericState(d);
  if (!state) {
    cancelInteraction();
    return;
  }
  if (!d.started && d.capture.value !== d.capture.defaultValue) {
    const text = d.capture.value,
      expected = Number(text) / (d.factor || 1);
    // Validate before dispatching change: Number("") is 0 and would otherwise
    // commit a zero gap/edit before the cancelled scrub restores the model value.
    if (!text.trim() || !Number.isFinite(expected)) {
      d.capture.value = d.capture.defaultValue;
      notify('Expected a finite number', true);
      cancelInteraction();
      return;
    }
    d.capture.dispatchEvent(new window.Event('change', { bubbles: true }));
    state = textNumericState(d);
    if (
      !state ||
      !state.values.every(
        (value) => Math.abs(value - expected) <= 1e-12 * Math.max(1, Math.abs(expected)),
      )
    ) {
      cancelInteraction();
      return;
    }
  }
  if (!d.started) {
    d.sourceText = state.n.text;
    d.originalValues = state.values;
    d.originalManual = state.manual;
    d.originalInput =
      d.textKind === 'kerning' && !state.manual ? '' : mixedNumericDisplay(state.values);
    d.gesture = beginGraphGesture({
      kind: 'text-values',
      layerId: d.layerId,
      nodeId: d.nodeId,
      textKind: d.textKind,
      ids: d.ids,
      key: d.key,
      axis: d.axis,
      pairKey: d.pairKey,
    });
    if (!d.gesture) {
      cancelInteraction();
      return;
    }
    d.started = true;
    if (!capturePointer(d.capture, event.pointerId)) {
      cancelInteraction();
      return;
    }
    d.capture.classList.add('scrubbing');
  }
  event.preventDefault();
  const values = scrubNumericValues(
    d.originalValues,
    dx,
    Number(d.capture.dataset.scrubStep),
    Number(d.capture.min),
    Number(d.capture.max),
  );
  try {
    d.gesture = session.dispatch({
      ...session.state,
      type: 'update-gesture',
      payload: {
        ...d.gesture,
        update: {
          values: d.textKind === 'style' ? values.map((value) => value / d.factor) : values,
        },
      },
    });
    d.preview = session.previewSnapshot(d.gesture.gestureId).document;
  } catch (error) {
    notify(error.message, true);
    cancelInteraction();
    return;
  }
  d.capture.value =
    d.textKind === 'kerning' && !d.originalManual && values[0] === d.originalValues[0]
      ? ''
      : mixedNumericDisplay(values);
  updateCanvas();
}
function mixedNumericDisplay(values) {
  return values.some((value) => value !== values[0]) ? '' : String(values[0]);
}
const nodeTypeLabel = (type) => (type === 'Join Geometry' ? 'Join Paths' : type);
const nodeDisplayName = (n) =>
  n.type === 'Join Geometry' && n.name === 'Join Geometry' ? 'Join Paths' : n.name;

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
function colorDraftValidity(input, nodeId, key) {
  let error = '';
  try {
    previewColorExpression(
      current(),
      nodeId,
      key,
      input.value,
      resolveFonts(history.doc, activeFonts()),
      history.doc.imageAssets,
      history.doc,
    );
  } catch (e) {
    error = e.message;
  }
  input.setCustomValidity(error);
  input.setAttribute('aria-invalid', String(!!error));
  input.title = error || 'Color expression';
  return !error;
}
function authoredExpressionTargets(nodeId, type, targetKey, project, compositionId) {
  const layer = current();
  if (penDraft?.layer === layer) return expressionReferenceTargets(layer, nodeId, type);
  if (!project)
    return expressionReferenceTargetsForDocument(history.doc, layer.id, nodeId, type, targetKey);
  return expressionReferenceTargetsForProject(
    project,
    compositionId,
    layer.id,
    nodeId,
    type,
    targetKey,
  );
}
function transformUniformScale(n) {
  try {
    return renderEvaluation?.parameterValue(n.id, 'uniformScale') ?? true;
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
    result = renderEvaluation.parameterValue(n.id, key);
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
                                                  : n.type === 'Rectangle' && key === 'cornerRadius'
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
      displayed = renderEvaluation.parameterValue(n.id, key);
    } catch {}
  }
  if (
    isTransform(n) &&
    !n.params[key] &&
    ['position', 'scaleWidth'].includes(key) &&
    renderEvaluation
  ) {
    try {
      displayed = renderEvaluation.parameterValue(n.id, key);
    } catch {
      // An inherited virtual value is unavailable until its own driver resolves.
      // Do not show its authored fallback as though it were evaluated.
      displayed = q.type === 'Vector2' ? [null, null] : null;
      locked = true;
    }
  }
  if (source && renderEvaluation) {
    try {
      displayed = renderEvaluation.run(source.id, q.sourcePort);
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
        const effective = renderEvaluation.parameterValue(n.id, key);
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
      const effective = renderEvaluation.parameterValue(n.id, key);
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
// Presentation-only state; Canvas selection remains the single point selection owner.
const pointPanelViews = new Map();
const nodeGroupView = {
  layerId: null,
  groupId: '',
  scope: null,
  serial: 0,
  open: false,
  composing: false,
};
let renderNodeGroups = new Map();
const pointScopeActions = new Map();
const pointAlignmentActions = new Map();
let pointScopeSerial = 0;
const POINT_PANEL_PAGE_SIZE = 24;
let pointDeltaDraft = null;
let pointSpacingDraft = null;
function pointBoundsSummary(n) {
  const ids = selectedPointIds(n),
    local = selectedPointBounds(n, ids, current().locked),
    artboard = selectedPointArtboardBounds(history.doc, current().id, n.id, ids, {
      fonts: resolveFonts(history.doc, activeFonts()),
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
    !pointDeltaDraft ||
    pointDeltaDraft.nodeId !== nodeId ||
    pointDeltaDraft.layerId !== current().id ||
    pointDeltaDraft.pointIds.length !== ids.length
  )
    return false;
  const captured = new Set(pointDeltaDraft.pointIds);
  return ids.every((id) => captured.has(id));
}
function pointAlignmentFields(n) {
  const ids = selectedPointIds(n);
  if (!ids.length) return '';
  let context,
    scope,
    reason = '';
  try {
    if (selected !== n.id || selection.size !== 1 || !selection.has(n.id) || artworkTarget)
      throw Error('Select one source path');
    scope = pointScopeIdentity(pointPanelSource(n), {});
    context = pointAlignmentContext(history.doc, current().id, n.id, ids, {
      fonts: resolveFonts(history.doc, activeFonts()),
    });
  } catch (error) {
    reason = error.message;
  }
  let record = pointAlignmentActions.get(n.id);
  const envelope = session.state;
  if (reason) pointAlignmentActions.delete(n.id);
  else if (
    !record ||
    record.envelope.sessionId !== envelope.sessionId ||
    record.envelope.expectedRevision !== envelope.expectedRevision ||
    record.layerId !== current().id ||
    record.compositionId !== session.activeCompositionId ||
    record.epoch !== sourceEpoch ||
    record.sourceKey !== context.sourceKey ||
    !samePointScope(record.scope, scope) ||
    JSON.stringify(record.pointIds) !== JSON.stringify(ids)
  ) {
    record = {
      envelope,
      layerId: current().id,
      nodeId: n.id,
      compositionId: session.activeCompositionId,
      epoch: sourceEpoch,
      scope,
      sourceKey: context.sourceKey,
      pointIds: ids,
      token: String(++pointScopeSerial),
    };
    pointAlignmentActions.set(n.id, record);
  }
  return `<div class="batch-edit" data-point-align-panel="${n.id}" role="group" aria-label="Align anchors in artboard coordinates"><p>Align anchors · Artboard</p><div class="point-panel-pages">${anchorAlignments.map(([action, label]) => `<button class="mini" data-point-align="${action}" data-point-align-node="${n.id}" data-point-align-token="${record?.token || ''}" ${reason ? 'disabled' : ''} title="${esc(reason || label + ' · Artboard coordinates')}" aria-label="Align anchors ${label}">${label}</button>`).join('')}</div>${reason ? `<output data-point-align-status>${esc(reason)}</output>` : ''}</div>`;
}
function pointSpacingFields(n) {
  const ids = selectedPointIds(n);
  if (!ids.length) return '';
  const record = pointAlignmentActions.get(n.id),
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
  const record = pointAlignmentActions.get(n.id),
    value =
      pointSpacingDraft?.token === record?.token && pointSpacingDraft?.nodeId === n.id
        ? pointSpacingDraft.value
        : '10';
  return `<div class="batch-edit" data-point-spacing-panel="${n.id}" role="group" aria-label="Set anchor spacing in artboard coordinates"><p>Set spacing · Artboard</p><label>Interval · document units<input type="number" min="0" step="any" data-point-spacing="${n.id}" data-point-spacing-token="${record?.token || ''}" value="${esc(value)}" ${record ? '' : 'disabled'} aria-label="Anchor spacing in document units"></label><p class="point-panel-summary">Min fixed · max moves</p><div class="point-panel-pages">${anchorDistributions.map(([axis, label]) => `<button class="mini" data-point-set-spacing="${axis}" data-point-align-node="${n.id}" data-point-align-token="${record?.token || ''}" ${record ? '' : 'disabled'} title="${label} spacing in artboard document units; minimum fixed, maximum moves">Set ${axis.toUpperCase()} spacing</button>`).join('')}</div></div>`;
}
function stagePointSpacing(input) {
  const nodeId = input.dataset.pointSpacing,
    token = input.dataset.pointSpacingToken;
  if (!token || pointAlignmentActions.get(nodeId)?.token !== token) return;
  pointSpacingDraft = { nodeId, token, value: input.value };
  for (const peer of document.querySelectorAll('[data-point-spacing]'))
    if (peer.dataset.pointSpacing === nodeId && peer.dataset.pointSpacingToken === token)
      peer.value = input.value;
}
function cancelPointSpacing() {
  pointSpacingDraft = null;
  for (const input of document.querySelectorAll('[data-point-spacing]')) input.value = '10';
}
function alignSelectedPoints(nodeId, token, action, type = 'align-points', spacingValue) {
  const label = type === 'align-points' ? 'Point alignment' : 'Point spacing';
  try {
    const record = pointAlignmentActions.get(nodeId),
      n = selectedNode(),
      envelope = session.state;
    if (
      !record ||
      record.token !== token ||
      n?.id !== nodeId ||
      selected !== nodeId ||
      selection.size !== 1 ||
      !selection.has(nodeId) ||
      artworkTarget ||
      record.layerId !== current().id ||
      record.compositionId !== session.activeCompositionId ||
      record.epoch !== sourceEpoch ||
      record.envelope.sessionId !== envelope.sessionId ||
      record.envelope.expectedRevision !== envelope.expectedRevision ||
      JSON.stringify(record.pointIds) !== JSON.stringify(selectedPointIds(n))
    )
      throw Error(`${label} cancelled: selection or revision changed`);
    if (
      navigationBusy() ||
      composing ||
      penDraft ||
      session.hasGesture ||
      session.hasTextComposition
    )
      throw Error('Finish the current edit before aligning anchors');
    const scope = pointScopeIdentity(pointPanelSource(n), {});
    if (!samePointScope(record.scope, scope)) throw Error(`${label} cancelled: source changed`);
    cancelPointDelta();
    const result = commandChange(
      type,
      {
        layerId: record.layerId,
        nodeId,
        pointIds: record.pointIds,
        action,
        sourceKey: record.sourceKey,
        ...(type === 'space-points'
          ? {
              spacing:
                typeof spacingValue === 'string' && spacingValue.trim()
                  ? Number(spacingValue)
                  : NaN,
            }
          : {}),
      },
      type === 'space-points'
        ? 'Set selected anchor spacing'
        : type === 'distribute-points'
          ? 'Evenly spaced selected anchors'
          : 'Aligned selected anchors',
      false,
      record.envelope,
    );
    if (result && type === 'space-points') {
      const input = [...document.querySelectorAll('[data-point-spacing]')].find(
        (el) => el.dataset.pointSpacing === nodeId,
      );
      if (input) {
        input.value = spacingValue;
        stagePointSpacing(input);
      }
    }
  } catch (error) {
    notify(error.message, true);
  }
}
function ownedPointDeltaFields(n) {
  const ids = selectedPointIds(n);
  if (!['Curve', 'Multi Path'].includes(n.type) || !ids.length) return '';
  if (pointDeltaDraft && !pointDeltaMatches(n.id, ids)) pointDeltaDraft = null;
  const points = new Map(n.points.map((p) => [p.id, p]));
  const disabled =
    current().locked ||
    n.locked ||
    n.bypassed ||
    ids.some((id) => {
      const q = points.get(id)?.position;
      return !q || q.locked || q.source || q.expression;
    });
  const values = pointDeltaDraft?.nodeId === n.id ? pointDeltaDraft.values : ['0', '0'];
  return `<div class="batch-edit" data-point-delta-panel="${n.id}" role="group" aria-label="Move selected points"><p>${ids.length} selected points · Node-local · document units</p><div class="field-controls">${values.map((value, axis) => `<label>Δ${axis ? 'Y' : 'X'}<input type="number" step="any" data-point-delta-axis="${axis}" data-node="${n.id}" aria-label="Selected points delta ${axis ? 'Y' : 'X'}" title="Node-local document units; Enter to apply both axes; Escape to cancel" value="${esc(value)}" ${disabled ? 'disabled' : ''}></label>`).join('')}</div><button class="mini" data-apply-point-delta="${n.id}" ${disabled ? 'disabled' : ''}>Move points</button><button class="mini" data-cancel-point-delta="${n.id}">Cancel</button></div>`;
}
function stagePointDelta(input) {
  const nodeId = input.dataset.node,
    ids = selectedPointIds(current().nodes.find((n) => n.id === nodeId));
  if (!pointDeltaDraft)
    pointDeltaDraft = {
      nodeId,
      layerId: current().id,
      pointIds: ids,
      envelope: session.state,
      values: ['0', '0'],
    };
  if (pointDeltaDraft.nodeId !== nodeId) return;
  pointDeltaDraft.values[Number(input.dataset.pointDeltaAxis)] = input.value;
  for (const peer of document.querySelectorAll('[data-point-delta-axis]'))
    if (
      peer !== input &&
      peer.dataset.node === nodeId &&
      peer.dataset.pointDeltaAxis === input.dataset.pointDeltaAxis
    )
      peer.value = input.value;
}
function cancelPointDelta() {
  pointDeltaDraft = null;
  for (const input of document.querySelectorAll('[data-point-delta-axis]')) input.value = '0';
}
function applyPointDelta(nodeId) {
  const draft = pointDeltaDraft;
  if (!draft) return;
  const ids = selectedPointIds(current().nodes.find((n) => n.id === nodeId));
  if (!pointDeltaMatches(nodeId, ids)) {
    cancelPointDelta();
    notify('Point move cancelled: selection changed', true);
    return;
  }
  const delta = draft.values.map((value) => (value.trim() ? Number(value) : NaN));
  if (!delta.every(Number.isFinite)) {
    notify('Point delta must contain two finite numbers', true);
    return;
  }
  pointDeltaDraft = null;
  commandChange(
    'translate-points',
    {
      layerId: draft.layerId,
      nodeId: draft.nodeId,
      pointIds: draft.pointIds,
      delta,
    },
    'Selected points moved',
    false,
    draft.envelope,
  );
}
function pointPanelIds(n, layer, doc) {
  if (!n) return null;
  try {
    return pointPanelSource(n, undefined, layer, doc).points?.map((point) => point.id);
  } catch {
    return null;
  }
}
function pointPanelSource(n, input, layer = current(), doc = history.doc) {
  if (n.type === 'Path Remap' && !input && n.params.path.source) {
    try {
      input = evaluate(layer, resolveFonts(doc, activeFonts()), doc.imageAssets, doc).run(
        n.params.path.source,
      );
    } catch {}
  }
  return {
    points: n.type === 'Path Remap' ? input?.contours.flatMap((c) => c.points) || [] : n.points,
    contours:
      n.type === 'Multi Path'
        ? n.contours.map((c, index) => ({ ...c, index }))
        : input?.contours.map((c, index) => ({
            id: c.id,
            index,
            closed: c.closed,
            points: c.points.map((p) => p.id),
          })) || [],
    units: n.type === 'Multi Path' ? n.units : [],
    fingerprint: input?.fingerprint || null,
  };
}
function scopedPointPanel(entries, source, view) {
  const unit = source.units.find((u) => u.id === view.unitId),
    unitContours = unit ? new Set(unit.contours) : null,
    contours = source.contours.filter((c) => !unitContours || unitContours.has(c.id)),
    contour = contours.find((c) => c.id === view.contourId),
    ids = contour?.points || (unit ? contours.flatMap((c) => c.points) : null),
    byId = new Map(entries.map((entry) => [entry.pt.id, entry]));
  return {
    view: { ...view, unitId: unit?.id || '', contourId: contour?.id || '' },
    contours,
    entries: ids ? ids.map((id) => byId.get(id)).filter(Boolean) : entries,
  };
}
function pointScopeIdentity(source, view) {
  const unit = source.units.find((u) => u.id === view.unitId),
    contours = source.contours.filter((c) => !unit || unit.contours.includes(c.id)),
    contour = contours.find((c) => c.id === view.contourId);
  if (
    (view.unitId && !unit) ||
    (view.contourId && !contour) ||
    unit?.contours.some((id) => !source.contours.some((c) => c.id === id))
  )
    throw Error('Point selection scope changed');
  const allIds = source.points.map((p) => p.id),
    available = new Set(allIds),
    ids = contour?.points || (unit ? contours.flatMap((c) => c.points) : allIds);
  if (
    available.size !== allIds.length ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => typeof id !== 'string' || !available.has(id))
  )
    throw Error('Point selection target changed');
  return {
    unitId: unit?.id || '',
    contourId: contour?.id || '',
    ids,
    fingerprint: source.fingerprint,
    name: contour
      ? `contour ${contour.index + 1}`
      : unit
        ? `unit ${source.units.indexOf(unit) + 1}`
        : 'this path',
  };
}
function samePointScope(a, b) {
  return (
    a.unitId === b.unitId &&
    a.contourId === b.contourId &&
    a.fingerprint === b.fingerprint &&
    a.ids.length === b.ids.length &&
    a.ids.every((id, i) => id === b.ids[i])
  );
}
function pointScopeControls(n, source, view) {
  let scope;
  try {
    scope = pointScopeIdentity(source, view);
  } catch {
    pointScopeActions.delete(n.id);
    return '<p class="point-panel-summary">Point selection unavailable</p>';
  }
  const envelope = session.state;
  let record = pointScopeActions.get(n.id);
  if (
    !record ||
    record.layerId !== current().id ||
    record.envelope.sessionId !== envelope.sessionId ||
    record.envelope.expectedRevision !== envelope.expectedRevision ||
    !samePointScope(record, scope)
  ) {
    record = { ...scope, layerId: current().id, envelope, token: String(++pointScopeSerial) };
    pointScopeActions.set(n.id, record);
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
function selectPointScope(nodeId, token, action) {
  try {
    const record = pointScopeActions.get(nodeId),
      n = current().nodes.find((n) => n.id === nodeId),
      envelope = session.state;
    if (
      !record ||
      !n ||
      record.token !== token ||
      record.layerId !== current().id ||
      record.envelope.sessionId !== envelope.sessionId ||
      record.envelope.expectedRevision !== envelope.expectedRevision
    )
      throw Error('Point selection cancelled: scope or revision changed');
    if (anyComposing() || session.hasGesture)
      throw Error('Finish the current edit before selecting points');
    const scope = pointScopeIdentity(pointPanelSource(n), pointPanelViews.get(n.id) || {});
    if (!samePointScope(record, scope)) throw Error('Point selection cancelled: targets changed');
    if (!['all', 'invert'].includes(action)) throw Error('Invalid point selection action');
    if (!scope.ids.length) return;
    const before = new Set(selectedPointIds(n)),
      ids = action === 'all' ? scope.ids : scope.ids.filter((id) => !before.has(id));
    cancelPointDelta();
    selected = n.id;
    selection = new Set([n.id]);
    artworkTarget = null;
    artworkSelection = new Set();
    pointSelection = { nodeId: n.id, ids: new Set(ids) };
    pointHover = null;
    const active = ids.includes(pointFocus?.pointId) ? pointFocus.pointId : ids[0];
    pointFocus = active ? { nodeId: n.id, pointId: active } : null;
    if (active) followPointPanelTarget(n, active);
    else pointPanelViews.set(n.id, { ...pointPanelViews.get(n.id), all: false, page: 0 });
    render();
  } catch (error) {
    notify(error.message, true);
  }
}
function followPointPanelTarget(n, pointId) {
  const source = pointPanelSource(n),
    entries = source.points.map((pt) => ({ pt }));
  let scoped = scopedPointPanel(entries, source, pointPanelViews.get(n.id) || {}),
    view = scoped.view;
  if ((view.unitId || view.contourId) && !scoped.entries.some(({ pt }) => pt.id === pointId)) {
    const contour = source.contours.find((c) => c.points.includes(pointId));
    view = {
      ...view,
      contourId: contour?.id || '',
      unitId: source.units.find((u) => u.contours.includes(contour?.id))?.id || '',
    };
    scoped = scopedPointPanel(entries, source, view);
  }
  const index = scoped.entries
    .filter(({ pt }) => pointSelection.ids.has(pt.id))
    .findIndex(({ pt }) => pt.id === pointId);
  pointPanelViews.set(n.id, {
    ...view,
    all: false,
    page: Math.max(0, Math.floor(index / POINT_PANEL_PAGE_SIZE)),
  });
}
function pointRowClass(n, id) {
  return `${selectedPointIds(n).includes(id) ? 'point-selected' : ''} ${pointFocus?.nodeId === n.id && pointFocus.pointId === id ? 'point-active' : ''}`;
}
function pointPanel(n, entries, renderRows, source = pointPanelSource(n)) {
  const selectedIds = new Set(selectedPointIds(n));
  const scoped = scopedPointPanel(
    entries,
    source,
    pointPanelViews.get(n.id) || { all: false, page: 0 },
  );
  const view = scoped.view,
    chosen = scoped.entries.filter(({ pt }) => selectedIds.has(pt.id));
  const chosenTotal = entries.filter(({ pt }) => selectedIds.has(pt.id)).length;
  const candidates = view.all ? scoped.entries : chosen;
  const pages = Math.max(1, Math.ceil(candidates.length / POINT_PANEL_PAGE_SIZE));
  const page = Math.min(view.page, pages - 1);
  pointPanelViews.set(n.id, { ...view, page });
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
    value = renderEvaluation?.parameterValue(n.id, `${pt.id}.${key}`) ?? value;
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
function prepareNumericInputs(root, evaluation = null) {
  const remapSnapshots = new Map(),
    remapGuards = new Map(),
    remapInputs = [...root.querySelectorAll('input[data-remap-output]')];
  for (const input of root.querySelectorAll('input[type="number"]')) {
    if (!input.dataset.scrubStep)
      input.dataset.scrubStep = input.step && input.step !== 'any' ? input.step : '1';
    input.title ||= 'Drag horizontally to adjust; click to type';
    if (input.dataset.remapOutput !== undefined && !remapOutputScopes.has(input)) {
      const nodeId = input.dataset.node;
      if (!remapSnapshots.has(nodeId)) {
        try {
          remapSnapshots.set(
            nodeId,
            inspectRemapOutput(
              history.doc,
              current().id,
              nodeId,
              resolveFonts(history.doc, activeFonts()),
              evaluation,
              remapInputs
                .filter((item) => item.dataset.node === nodeId)
                .map((item) => item.dataset.point),
            ),
          );
        } catch {
          remapSnapshots.set(nodeId, new Map());
        }
      }
      const snapshot = remapSnapshots.get(nodeId).get(input.dataset.point);
      if (snapshot) {
        const key = JSON.stringify([nodeId, input.dataset.point]);
        if (!remapGuards.has(key))
          remapGuards.set(
            key,
            createRemapSnapshotGuard(history.doc, activeFonts(), snapshot, (fresh) =>
              currentRemapOutput(input, fresh),
            ),
          );
        remapOutputScopes.set(input, makeRemapOutputScope(input, snapshot, remapGuards.get(key)));
      }
    }
  }
}
function revealActivePointRow() {
  for (const row of document.querySelectorAll('.graph .point-panel-rows > .point-active')) {
    row.open = true;
    row.parentElement.scrollTop = row.offsetTop;
  }
}
function refreshPointPanels() {
  // Do not rebuild the stage or disturb an active numeric/IME edit.
  if (composing) return;
  syncRemapSelection();
  const result = evaluate(
    current(),
    resolveFonts(history.doc, activeFonts()),
    history.doc.imageAssets,
  );
  for (const panel of document.querySelectorAll(
    '.graph [data-point-panel], .inspector [data-point-panel]',
  )) {
    const n = current().nodes.find((node) => node.id === panel.dataset.pointPanel);
    if (!n) continue;
    if (
      panel.contains(document.activeElement) &&
      !document.activeElement.matches('[data-point-panel-unit], [data-point-panel-contour]')
    ) {
      // Read-only selection geometry must follow Canvas selection even while a field keeps focus.
      const bounds = panel.querySelector('[data-point-bounds-summary]');
      if (bounds) bounds.outerHTML = pointBoundsSummary(n);
      continue;
    }
    panel.outerHTML = n.type === 'Path Remap' ? remapFields(n, result, true) : ownedPointFields(n);
  }
  for (const panel of document.querySelectorAll(
    '.graph [data-point-panel], .inspector [data-point-panel]',
  ))
    prepareNumericInputs(panel, result);
  revealActivePointRow();
  requestAnimationFrame(() => {
    updateGraphBounds();
    drawWires();
  });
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
          history.doc,
          current().id,
          n.id,
          fonts,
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
// A name edit belongs to stable document IDs, never the currently selected row.
function nameInput(kind, id) {
  return `<input class="inline-name" data-rename-name="${id}" aria-label="${kind === 'node' ? 'Node' : kind === 'folder' ? 'Folder' : 'Layer'} name" value="${esc(nameEdit.value)}" maxlength="100000" spellcheck="false">`;
}
function beginFolderNameEdit(folderId) {
  const folder = history.doc.editor?.layerFolders?.find((item) => item.id === folderId);
  if (!folder || deletionBusy() || variableAction) return;
  nameEdit = { folderId, original: folder.name, value: folder.name, composing: false };
  render();
  const input = document.querySelector('[data-rename-name]');
  input.focus({ preventScroll: true });
  input.select();
}
function beginNameEdit(layerId, nodeId = null) {
  if (penDraft && !finishPenDraft()) return;
  const l = history.doc.layers.find((l) => l.id === layerId),
    target = nodeId ? l?.nodes.find((n) => n.id === nodeId) : l;
  if (!target || l.locked) {
    notify('Composition is locked', true);
    return;
  }
  cancelInteraction();
  nameEdit = { layerId, nodeId, original: target.name, value: target.name, composing: false };
  lastNameClick = null;
  render();
  const input = document.querySelector('[data-rename-name]');
  input.focus({ preventScroll: true });
  input.select();
}
function finishNameEdit(commit, deferred = false) {
  const edit = nameEdit;
  if (!edit) return;
  if (commit && edit.composing) {
    edit.pendingCommit = true;
    return;
  }
  nameEdit = null;
  lastNameClick = null;
  if (commit) {
    if (edit.folderId) {
      const folder = history.doc.editor?.layerFolders?.find((item) => item.id === edit.folderId);
      if (!folder || folder.name !== edit.original)
        notify('Name edit cancelled: Folder changed', true);
      else if (!edit.value.trim()) notify('Name cannot be empty', true);
      else
        commandChange(
          'rename-layer-folder',
          {
            folderId: edit.folderId,
            name: edit.value,
            expectedName: edit.original,
          },
          'Name updated',
          true,
        );
      if (deferred) scheduleRender();
      else render();
      return;
    }
    const l = history.doc.layers.find((l) => l.id === edit.layerId),
      target = edit.nodeId ? l?.nodes.find((n) => n.id === edit.nodeId) : l,
      value = edit.value.trim();
    if (!target || l.locked || target.name !== edit.original)
      notify('Name edit cancelled: target changed or composition is locked', true);
    else if (!value) notify('Name cannot be empty', true);
    else {
      commandChange(
        'rename',
        {
          layerId: edit.layerId,
          ...(edit.nodeId ? { nodeId: edit.nodeId } : {}),
          name: value,
          expectedName: edit.original,
        },
        'Name updated',
        true,
      );
    }
  }
  if (deferred) scheduleRender();
  else render();
}
// Structural renders and graph pointer capture can remove the native dblclick target.
// Recognize two completed, stationary title clicks by stable IDs as well.
function nameClicked(layerId, nodeId, event) {
  const now = performance.now(),
    previous = lastNameClick;
  lastNameClick = { layerId, nodeId, time: now, x: event.clientX, y: event.clientY };
  if (
    previous &&
    previous.layerId === layerId &&
    previous.nodeId === nodeId &&
    now - previous.time < 500 &&
    Math.hypot(event.clientX - previous.x, event.clientY - previous.y) < 5
  ) {
    beginNameEdit(layerId, nodeId);
    return true;
  }
  return false;
}
function bypassControl(n, compact = false) {
  const contract = bypassContract(n, current()),
    label = n.bypassed ? 'Restore effect' : 'Bypass effect';
  return `<button class="mini node-bypass ${n.bypassed ? 'active' : ''}" data-bypass="${n.id}" aria-label="${label}: ${esc(nodeDisplayName(n))}" aria-pressed="${!!n.bypassed}" title="${esc(contract.reason)}" ${current().locked || !contract.supported ? 'disabled' : ''}>${compact ? (n.bypassed ? 'Bypassed' : 'Bypass') : label}</button>`;
}
function nodeHeader(n) {
  return `<div class="node-head"><button class="node-collapse" data-collapse="${n.id}" aria-expanded="${!n.collapsed}" aria-label="Toggle ${esc(nodeDisplayName(n))} node details" title="${n.collapsed ? 'Expand' : 'Collapse'} node">${n.collapsed ? '▸' : '▾'}</button>${nameEdit?.nodeId === n.id && nameEdit.layerId === current().id ? nameInput('node', n.id) : `<strong data-rename-node="${n.id}" tabindex="0" role="button" aria-label="Rename ${esc(nodeDisplayName(n))}" title="Double-click or F2 to rename; right-click for node actions">${esc(nodeDisplayName(n))}</strong>`}<span class="type-tag">${outputType(n) || 'Scalar X/Y'}</span>${outputPorts(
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
function textPathControls(n) {
  const attachment = n.pathAttachment,
    targets = textPathTargets(current(), n.id, fonts, history.doc.imageAssets, history.doc),
    value = attachment ? JSON.stringify([attachment.nodeId, attachment.contourId]) : '',
    missing =
      attachment &&
      !targets.some((t) => t.nodeId === attachment.nodeId && t.contourId === attachment.contourId),
    disabled = current().locked ? 'disabled' : '';
  return `<section class="text-path-controls" aria-label="Type on Path"><h4>Type on Path</h4><label>Explicit path · contour<select data-text-path="${n.id}" aria-label="Type on Path contour" ${disabled}><option value="">Detached (ordinary text)</option>${missing ? `<option value="${esc(value)}" selected disabled>Unavailable: ${esc(attachment.contourId)}</option>` : ''}${targets.map((t) => `<option value="${esc(JSON.stringify([t.nodeId, t.contourId]))}" ${value === JSON.stringify([t.nodeId, t.contourId]) ? 'selected' : ''}>${esc(t.name)} · ${esc(t.contourId)} · ${t.closed ? 'closed' : 'open'}</option>`).join('')}</select></label>${attachment ? `<label>Start unit<select data-text-path-mode="${n.id}" aria-label="Type on Path start unit" ${disabled}>${['distance', 'normalized'].map((mode) => `<option value="${mode}" ${mode === attachment.startMode ? 'selected' : ''}>${mode === 'distance' ? 'Distance px' : 'Normalized (0–1)'}</option>`).join('')}</select></label><label>Start anchor<input type="number" step="any" data-text-path-start="${n.id}" aria-label="Type on Path start" value="${attachment.start}" ${disabled}></label><label class="text-path-reverse"><input type="checkbox" data-text-path-reversed="${n.id}" aria-label="Type on Path reverse" ${attachment.reversed ? 'checked' : ''} ${disabled}>Reverse traversal</label><p class="font-note">Alignment below anchors the full advance span at this start. Position and flat reference controls are retained for detach. Typography reflows advances; character rotation/scale and local XY are applied before tangent projection. Canvas character dragging is unavailable while attached.</p>` : ''}<p class="font-note">One horizontal line on one stable contour. Closed paths wrap once; overflow rejects the edit. Generated/unstable contours and suspended Path Remap edits are unavailable. Detach restores original flat Position, references and character adjustments.</p></section>`;
}
// This source arrangement is independent from transient canvas snap guides.
function arrangementLayout(n) {
  try {
    return (
      renderEvaluation || evaluate(displayLayer(), fonts, displayDocument().imageAssets)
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
function arrangementControls(n) {
  const layout = arrangementLayout(n),
    status = layout?.arrangementStatus,
    eligibility = layout?.arrangementEligibility,
    reason = current().locked ? 'Composition is locked' : eligibility?.reason,
    disabled = current().locked || !eligibility?.eligible;
  return `<section class="character-arrangement" aria-label="Maintain equal ink gaps"><h4>Maintain equal ink gaps</h4><label>Gap · Text-local px<input type="number" min="0" max="100000" step="any" data-scrub-step="1" data-arrangement-gap="${n.id}" aria-label="Maintained ink gap" value="${n.characterArrangement?.gap ?? 10}" ${current().locked ? 'disabled' : ''}></label><button data-arrangement-apply="${n.id}" ${disabled ? 'disabled' : ''}>${n.characterArrangement ? 'Reapply to current text' : 'Apply'}</button>${n.characterArrangement ? `<button data-arrangement-clear="${n.id}" ${current().locked ? 'disabled' : ''}>Disable maintained gaps</button>` : ''}<output data-arrangement-status role="status">${esc(status?.suspended ? 'Suspended: ' + status.reason : status?.active ? 'Active · equal ink gaps' : reason || 'Off · Apply to the whole line or column')}</output><p class="font-note">Text-local ink gaps; downstream effects may change visible spacing. Font and size remain editable. Maintained ink gaps control spacing; disable to edit tracking, kerning or axial positions. Disable restores authored positions and may move letters.</p></section>`;
}
function flushArrangementText(nodeId, scope) {
  const draft = textDrafts.get(nodeId);
  if (draft?.composition) {
    notify('Finish or cancel text composition first', true);
    return false;
  }
  const el = (scope || document).querySelector(`[data-text="${nodeId}"]`),
    n = current().nodes.find((n) => n.id === nodeId);
  if (el && (el.value !== n.text || draft?.state.changed))
    el.dispatchEvent(new Event('change', { bubbles: true }));
  return (
    !textDrafts.get(nodeId)?.state.changed &&
    (!el || el.value === current().nodes.find((n) => n.id === nodeId)?.text)
  );
}
async function selectVariableInstance(el, preview = false) {
  const n = current().nodes.find((n) => n.id === el.dataset.variableInstance),
    instances = fonts[n?.font]?.nectVariable?.namedInstances;
  if (!n?.variation || !/^(0|[1-9][0-9]*)$/.test(el.value)) return;
  const instance = instances?.[Number(el.value)];
  if (!instance) return;
  await preparedChange(
    'set-variable-font',
    { nodeId: n.id, fontId: n.font, axes: { ...instance.coordinates } },
    'Variable named instance updated',
    session.state,
    preview,
  );
}
function openTypeControls(n) {
  const reason = textFeatureReason(n, fonts[n.font]),
    supported = !reason && standardLigatureSupport(fonts[n.font]),
    value = n.fontFeatures === undefined ? '' : n.fontFeatures.liga ? 'on' : 'off';
  return `<div class="field"><label>Standard ligatures (liga)</label><select data-text-ligatures="${n.id}" aria-label="Standard ligatures (liga)" ${current().locked || reason ? 'disabled' : ''}><option value="" ${value === '' ? 'selected' : ''}>Legacy layout</option><option value="off" ${value === 'off' ? 'selected' : ''}>Off</option><option value="on" ${value === 'on' ? 'selected' : ''} ${supported ? '' : 'disabled'}>On</option></select></div><p class="font-note" data-text-feature-status>${esc(reason || (supported ? 'Latin standard ligatures only. Joined glyphs use Graph Text editing; character and Canvas caret editing require ligatures Off. Other OpenType tags are unsupported.' : 'This font has no supported Latin liga lookup. Other OpenType tags are unsupported.'))}</p>`;
}
function variableControls(n) {
  const metadata = fonts[n.font]?.nectVariable,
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
  const disabled = !desktop || current().locked || n.locked || osTextDrafts.has(n.id);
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
    const draft = osTextDrafts.get(n.id),
      availability = n.osFont.source
        ? privateFontChoice(n.osFont.source) &&
          sameFontFace(privateFontChoice(n.osFont.source).face, n.osFont.face)
          ? 'Font file attached for this session'
          : 'Font file missing; reattach the same file to edit text or font settings. Saved appearance is retained.'
        : osFontAvailability(n.osFont, {
            ...osFontCatalog,
            desktop,
            pending: osFontCatalogPending,
          });
    return `<div class="text-controls"><div class="field"><label>Text</label><textarea rows="3" data-os-text="${n.id}" aria-label="Text content" ${current().locked || n.locked ? 'disabled' : ''}>${esc(draft?.value ?? n.text)}</textarea></div><button class="mini" data-apply-os-text="${n.id}" ${draft?.pending ? 'disabled' : ''}>Apply text</button><button class="mini" data-cancel-os-text="${n.id}">Cancel text edit</button>${fontChoiceControls(n, { assets: history.doc.fontAssets, locked: current().locked, status: availability, desktop })}${desktopTypographyControls(n)}${fontImportControls(n, { locked: current().locked, desktop })}${textOutlineActions(n, { locked: current().locked })}</div>`;
  }
  return `<div class="text-controls"><div class="field"><label>Text</label><textarea rows="3" data-text="${n.id}" aria-label="Text content">${esc(n.text)}</textarea></div><button class="mini" data-style-text-range="${n.id}" ${current().locked ? 'disabled' : ''}>Style selected text</button><button class="mini" data-kern-text-cursor="${n.id}" ${maintainedAxis(n) !== null || current().locked ? 'disabled' : ''}>Kerning at cursor</button><p class="font-note">Highlight text above, then Style selected text. Or use Character position to select on the canvas. Font and size below are defaults; selected-character overrides stay in place.</p>${fontChoiceControls(n, { assets: history.doc.fontAssets, locked: current().locked, desktop })}${variableControls(n)}${openTypeControls(n)}${fontImportControls(n, { locked: current().locked, desktop })}${textOutlineActions(n, { locked: current().locked })}${arrangementControls(n)}${textPathControls(n)}${wrapControls(n)}${leadingControls(n)}<div class="field"><label>Writing</label><select data-writing-mode="${n.id}" aria-label="Writing direction"><option value="horizontal-tb" ${n.writingMode !== 'vertical-rl' ? 'selected' : ''}>Horizontal →</option><option value="vertical-rl" ${n.writingMode === 'vertical-rl' ? 'selected' : ''}>Vertical ↓ / columns ←</option></select></div><div class="field"><label>Position reference ${n.writingMode === 'vertical-rl' ? 'Y' : 'X'}</label><select data-text-alignment="${n.id}" aria-label="Text alignment">${['start', 'center', 'end'].map((v, i) => `<option value="${v}" ${(n.alignment || 'start') === v ? 'selected' : ''}>${(n.writingMode === 'vertical-rl' ? ['Top', 'Center', 'Bottom'] : ['Left', 'Center', 'Right'])[i]}</option>`).join('')}</select></div><div class="field"><label>Reference bounds</label><select data-reference-bounds="${n.id}" aria-label="Text reference bounds">${['visible', 'advance'].map((v) => `<option value="${v}" ${(n.referenceBounds || 'advance') === v ? 'selected' : ''}>${v === 'visible' ? 'Visible outline' : 'Advance (legacy)'}</option>`).join('')}</select></div><div class="field"><label>Position reference ${n.writingMode === 'vertical-rl' ? 'X' : 'Y'}</label><select data-cross-alignment="${n.id}" aria-label="Text cross-axis reference">${['origin', 'start', 'center', 'end'].map((v, i) => `<option value="${v}" ${(n.crossAlignment || 'origin') === v ? 'selected' : ''}>${(n.writingMode === 'vertical-rl' ? ['First column center', 'Left', 'Center', 'Right'] : ['First baseline', 'Top', 'Center', 'Bottom'])[i]}</option>`).join('')}</select></div><div class="field"><label>Automatic font kerning (horizontal)</label><input type="checkbox" data-text-kerning="${n.id}" aria-label="Text kerning" ${maintainedAxis(n) !== null ? 'disabled' : ''} ${n.kerning !== false ? 'checked' : ''}></div><p class="font-note">Position reference holds each line/column’s chosen visible edge, or legacy advance including spaces. Cross-axis edges use the whole visible block. letterSpacing: inherited tracking in px. lineSpacing: auto-leading factor; ignored by manual leading. Enter starts a hard line or column. Wrap width adds derived horizontal lines without changing the source text. Changing a reference keeps Position fixed and moves the outline; font and size changes keep the chosen reference fixed.</p><p class="font-note">Position OUT is the evaluated Vector2 at this reference, before downstream Transform. Connect it to another Position, or Separate X/Y and Combine to keep one axis independent. Add Vector Math for an offset. Move or snap the source Text; connected followers do not edit it.</p></div>`;
}
function unitPointIds(n, unit) {
  return n.contours.filter((c) => unit.contours.includes(c.id)).flatMap((c) => c.points);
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
    const source = history.doc.layers.find((l) => l.id === n.compositionReference?.compositionId);
    const consumers = source
      ? history.doc.layers
          .flatMap((l) => l.nodes)
          .filter((item) => item.compositionReference?.compositionId === source.id).length
      : 0;
    return `<div class="field"><label>SVG source</label><span>${esc(n.svgAsset.relativePath)}</span></div><div class="field"><label>License</label><span>${esc(n.svgAsset.license || 'Unspecified')}</span></div>${consumers > 1 ? `<p class="font-note">Source edits affect ${consumers} nodes</p>` : ''}${source ? `<button class="mini" data-composition-jump="${esc(source.id)}">Open source</button>` : '<span>Missing SVG source</span>'}`;
  }
  if (n.type === 'Composition Reference') {
    const targetId = n.compositionReference?.compositionId || '',
      source = history.doc.layers.find((l) => l.id === targetId);
    return `<div class="field"><label>Source Composition</label><select data-composition-target="${n.id}" aria-label="Source Composition" ${current().locked ? 'disabled' : ''}><option value="">Choose Composition…</option>${targetId && !source ? `<option value="${esc(targetId)}" selected disabled>Missing: ${esc(targetId)}</option>` : ''}${history.doc.layers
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
  return `<section class="node ${n.bypassed ? 'bypassed' : ''} ${selection.has(n.id) ? 'selected' : ''} ${n.collapsed ? 'collapsed' : ''}" data-id="${n.id}" style="left:${n.position[0]}px;top:${n.position[1]}px;width:${n.width || 264}px">${renderNodeGroups.has(n.id) ? `<div class="node-group-label" data-node-group-id="${renderNodeGroups.get(n.id).id}" title="${esc(renderNodeGroups.get(n.id).name)}">Group · ${esc(renderNodeGroups.get(n.id).name)}</div>` : ''}${nodeHeader(n)}${body}<div class="node-resize" title="Drag to resize node" aria-hidden="true"></div></section>`;
}
function updateArtboardUnitDisplay() {
  for (const input of app.querySelectorAll('[data-dimension]')) {
    const dimension = input.dataset.dimension,
      shortName = dimension === 'width' ? 'W' : 'H';
    const displayValue = formatDocumentLength(history.doc[dimension], artboardUnit);
    input.dataset.dimensionUnit = artboardUnit;
    input.defaultValue = displayValue;
    input.value = displayValue;
    input.setAttribute('aria-label', `Artboard ${dimension} (${artboardUnit})`);
    const label = input.closest('.field')?.querySelector('label');
    if (label) label.textContent = `Artboard ${shortName} (${artboardUnit})`;
  }
  const size = app.querySelector('[data-artboard-size]');
  if (size) {
    size.textContent = `${formatDocumentLength(history.doc.width, artboardUnit)} × ${formatDocumentLength(
      history.doc.height,
      artboardUnit,
    )} ${artboardUnit}`;
  }
}
function pngExportSettings() {
  return pngExportMode === 'ppi'
    ? { mode: 'ppi', ppi: pngPpi }
    : { mode: 'scale', scale: pngScale };
}
function exportPresetPanelMarkup() {
  const options = (format, selected) =>
    '<option value=""' +
    (selected ? '' : ' selected') +
    '>Select ' +
    format.toUpperCase() +
    ' preset</option>' +
    exportPresets
      .filter((preset) => preset.format === format)
      .map(
        (preset) =>
          '<option value="' +
          esc(preset.name) +
          '"' +
          (preset.name === selected ? ' selected' : '') +
          '>' +
          esc(preset.name) +
          '</option>',
      )
      .join('');
  return (
    '<details id="export-presets"><summary>Export presets</summary><div class="export-preset-menu">' +
    '<div class="export-preset-row" role="group" aria-label="SVG export presets"><label for="svg-export-preset">SVG</label><select id="svg-export-preset" aria-label="SVG export preset">' +
    options('svg', selectedSvgExportPreset) +
    '</select><input id="svg-export-preset-name" type="text" maxlength="100" placeholder="SVG preset name" aria-label="SVG preset name" value="' +
    esc(svgExportPresetName) +
    '"><button type="button" data-action="save-svg-export-preset"></button></div>' +
    '<div class="export-preset-row" role="group" aria-label="PNG export presets"><label for="png-export-preset">PNG</label><select id="png-export-preset" aria-label="PNG export preset">' +
    options('png', selectedPngExportPreset) +
    '</select><input id="png-export-preset-name" type="text" maxlength="100" placeholder="PNG preset name" aria-label="PNG preset name" value="' +
    esc(pngExportPresetName) +
    '"><button type="button" data-action="save-png-export-preset"></button></div>' +
    (exportPresetLoadError
      ? '<output class="export-preset-error" role="alert">' +
        esc(exportPresetLoadError) +
        '</output>'
      : '') +
    '</div></details>'
  );
}
function updateExportPresetSaveLabel(format) {
  const name = app.querySelector('#' + format + '-export-preset-name')?.value.trim() || '',
    exists = exportPresets.some((preset) => preset.format === format && preset.name === name),
    button = app.querySelector('[data-action="save-' + format + '-export-preset"]');
  if (button)
    button.textContent = (exists ? 'Update ' : 'Save ') + format.toUpperCase() + ' preset';
}
function clearExportPresetSelection(format) {
  if (format === 'svg') {
    selectedSvgExportPreset = null;
    const select = app.querySelector('#svg-export-preset');
    if (select) select.value = '';
  } else {
    selectedPngExportPreset = null;
    const select = app.querySelector('#png-export-preset');
    if (select) select.value = '';
  }
}
function saveCurrentExportPreset(format) {
  if (format === 'png') invalidatePngNumericScrub();
  const nameInput = app.querySelector('#' + format + '-export-preset-name'),
    settings =
      format === 'svg'
        ? { sizing: svgExportSizing, unit: svgExportUnit, precision: svgExportPrecision }
        : pngExportSettings(),
    result = saveExportPreset(exportPresetStorage, {
      format,
      name: nameInput?.value ?? '',
      settings,
    });
  exportPresets = result.presets;
  exportPresetLoadError = '';
  if (format === 'svg') {
    selectedSvgExportPreset = result.preset.name;
    svgExportPresetName = result.preset.name;
  } else {
    selectedPngExportPreset = result.preset.name;
    pngExportPresetName = result.preset.name;
  }
  render();
  notify(format.toUpperCase() + ' preset saved');
}
function applySavedExportPreset(format, name) {
  const preset = exportPresets.find((item) => item.format === format && item.name === name);
  if (!preset) throw Error('Saved export preset was not found');
  const settings = applyExportPreset(preset, format);
  if (format === 'png') invalidatePngNumericScrub();
  if (format === 'svg') {
    svgExportSizing = settings.sizing;
    svgExportUnit = settings.unit;
    svgExportPrecision = settings.precision;
    selectedSvgExportPreset = preset.name;
    svgExportPresetName = preset.name;
  } else {
    pngExportMode = settings.mode;
    if (settings.mode === 'scale') pngScale = settings.scale;
    else pngPpi = settings.ppi;
    selectedPngExportPreset = preset.name;
    pngExportPresetName = preset.name;
  }
  render();
  notify(format.toUpperCase() + ' preset applied');
}
function pngExportPreview(doc) {
  try {
    const size = pngDimensions(doc, pngExportSettings());
    return { size, label: `${size.width} × ${size.height} px` };
  } catch (error) {
    return { size: null, label: error.message || 'Invalid PNG dimensions' };
  }
}
function updatePngExportPreview() {
  const output = app.querySelector('[data-png-dimensions]');
  if (!output) return;
  const preview = pngExportPreview(history.doc);
  output.textContent = preview.label;
  output.dataset.valid = String(!!preview.size);
  const button = app.querySelector('[data-action="export-png"]');
  if (button) button.disabled = !preview.size;
}
function eyedropperHitLayer(event) {
  const direct = event.target?.closest?.('[data-layer]')?.dataset.layer;
  if (direct) return direct;
  if (typeof document.elementsFromPoint !== 'function') return null;
  try {
    for (const element of document.elementsFromPoint(event.clientX, event.clientY)) {
      const id = element.closest?.('[data-layer]')?.dataset.layer;
      if (id) return id;
    }
  } catch {
    // Synthetic DOMs without layout simply fall back to the direct hit target.
  }
  return null;
}
function pickEyedropper(event) {
  const mode = event.shiftKey ? 'stroke' : 'fill',
    doc = history.doc,
    focusStage = () => document.querySelector('.canvas-stage')?.focus({ preventScroll: true }),
    fail = (reason) => {
      notify(reason, true);
      focusStage();
      return false;
    };
  const layerId = eyedropperHitLayer(event),
    sampleLayer = layerId ? doc.layers.find((layer) => layer.id === layerId) : null;
  if (!sampleLayer || !layerShown(sampleLayer))
    return fail(
      mode === 'fill'
        ? 'Eyedropper: click a visible shape to pick its fill.'
        : 'Eyedropper: Shift-click a visible shape to pick its stroke.',
    );
  const evaluated = evaluate(sampleLayer, fonts, doc.imageAssets, doc);
  if (evaluated.error) return fail(`Cannot sample ${sampleLayer.name}: ${evaluated.error}`);
  const sample = sampleArtworkPaint(evaluated.path, { mode });
  if (!sample.ok) return fail(sample.reason);
  if (!artworkTarget || artworkSelection.size !== 1 || !artworkSelection.has(artworkTarget))
    return fail('Select one artwork layer to apply the picked color.');
  const targetLayer = doc.layers.find((layer) => layer.id === artworkTarget);
  if (!targetLayer) return fail('Select one artwork layer to apply the picked color.');
  const target = resolveEyedropperTarget(targetLayer, { mode });
  if (!target.ok) return fail(target.reason);
  const result = commandChange(
    'set-parameter',
    {
      layerId: target.layerId,
      nodeId: target.nodeId,
      key: target.key,
      value: { hex: sample.hex, alpha: sample.alpha },
    },
    formatEyedropperPick(mode, sample),
  );
  focusStage();
  return !!result;
}
function canvasSelectionHintMarkup(n, l, move) {
  if (tool === 'eyedropper')
    return '<div class="canvas-selection-hint"><span>Eyedropper</span><span aria-hidden="true">·</span><span>Click fill · Shift-click stroke</span></div>';
  if (tool !== 'pen' && artworkTarget) {
    const target = artworkSelection.size > 1 ? `${artworkSelection.size} selected` : esc(l.name);
    const operation =
      move && !move.supported && move.reason
        ? `<details class="canvas-move-details"><summary aria-label="Move artwork availability">Move artwork</summary><p>${esc(move.reason)}</p></details>`
        : '<span>Move artwork</span>';
    return `<div class="canvas-selection-hint"><span class="canvas-hint-target" title="${target}">Artwork · ${target}</span><span aria-hidden="true">·</span>${operation}</div>`;
  }
  return `<div class="canvas-selection-hint">${tool === 'pen' ? 'Pen' : n ? `Node · ${esc(nodeDisplayName(n))}${n.type === 'Transform' ? ' · Selected Transform output' : ''}${selection.size > 1 ? ` + ${selection.size - 1} generators` : ``} · ${esc(l.name)}${l.locked ? ' · Locked' : ''}` : 'Select artwork'}</div>`;
}

app.addEventListener('keydown', (event) => {
  const details = event.target.closest?.('.canvas-move-details[open]');
  if (event.key !== 'Escape' || !details) return;
  event.preventDefault();
  event.stopPropagation();
  details.open = false;
});

function mountSelectionViewers(doc, l, n, results) {
  for (const element of app.querySelectorAll('.viewer-tabs, .node-viewers')) element.remove();
  mountViewers(app, viewerState, {
    doc,
    fonts,
    layer: l,
    node: n,
    canAssign: selection.size === 1,
    busy: !!(penDraft || drag || wiring || anyComposing() || canvasTextEdit),
    evaluations: new Map(results.map(([layer, result]) => [layer.id, result])),
    onModeChange: () => {
      workspacePanels.refresh();
      syncBoundaryViewerMode(app);
    },
  });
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
// The Inspector already states why whole-artwork Move is unavailable. When the
// Quick Properties fallback repeats the same cause, keep only the graph action
// visible instead of printing the same reason twice.
function sameArtworkBlockCause(moveReason, quickReason) {
  if (typeof moveReason !== 'string' || typeof quickReason !== 'string') return false;
  const cause = (reason) => reason.split('. ')[0].trim();
  return cause(moveReason) !== '' && cause(moveReason) === cause(quickReason);
}
function artworkQuickControlsMarkup(layer, move) {
  if (activeLayer !== layer.id || artworkTarget !== layer.id || artworkSelection.size !== 1)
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
  return `${n ? `<h3 class="inspector-node-title">${esc(nodeDisplayName(n))}</h3><p class="inspector-node-type">Node · ${esc(nodeTypeLabel(n.type))} · ${outputType(n) || 'Scalar X/Y'}</p>` : ''}${sourceNavigationPanel()}${penDraft ? '<p role="status">Draft curve. Finish to edit its graph and properties; Cancel path discards it.</p><div inert>' : ''}${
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
      : artworkTarget
        ? `<h3>Artwork · ${artworkSelection.size > 1 ? `${artworkSelection.size} selected` : esc(l.name)}</h3><button data-duplicate-artwork="${esc(l.id)}" ${!duplication.supported || deletionBusy() ? 'disabled' : ''} title="${esc(duplication.supported ? 'Create independent copies immediately above each source at the same coordinates (one Undo)' : duplication.reason)}">Duplicate in place</button><p class="artwork-duplicate-status"${sharedEligibility ? ' hidden' : ''}>${esc(duplication.supported ? '' : duplication.reason)}</p>${artworkSelection.size > 1 ? `<p class="artwork-active">Active layer ${esc(l.name)}</p>` : ''}<p class="artwork-move-status">${esc(move.supported ? 'Drag artwork to move' : move.reason)}</p>${artworkQuickControlsMarkup(l, move)}`
        : hasEmptyOutput(l)
          ? '<h3>Empty composition</h3>'
          : '<p>Select artwork or a graph node.</p>'
  }<hr style="border:0;border-top:1px solid #d8dde2"><div class="field"><label>Layer name</label><input class="string" data-layer-name value="${esc(l.name)}" aria-label="Layer name"></div>${results
    .filter(([, r]) => r.error || r.warnings.length)
    .map(
      ([x, r]) => `<p class="warning">${esc(x.name)}: ${esc(r.error || r.warnings.join(' '))}</p>`,
    )
    .join('')}${penDraft ? '</div>' : ''}`;
}

function prepareEditingRegion(region) {
  const notes = [...region.querySelectorAll('.font-note')].filter(
    (note) => !note.hasAttribute('role') && !note.textContent.startsWith('At a wrap break'),
  );
  if (!notes.length) return;
  const help = document.createElement('details');
  help.className = 'control-help';
  const summary = document.createElement('summary');
  summary.textContent = 'Help';
  help.append(summary, ...notes);
  region.append(help);
}

function prepareFontSearchControls(root) {
  for (const control of root.querySelectorAll(
    '#add-node, [data-change-font], [data-font], [data-character-style="font"]',
  )) {
    control.setAttribute('aria-haspopup', 'dialog');
    control.title =
      control.id === 'add-node' ? 'Search nodes (Ctrl+Space)' : 'Search and preview fonts';
  }
}

function refreshNodeControlInspector(afterFocus = false) {
  syncRemapSelection();
  const inspector = app.querySelector('.inspector-body'),
    n = selectedNode();
  if (!inspector || !n || inspector.dataset.inspectorNode === n.id) return;
  const active = document.activeElement;
  if (inspector.contains(active)) {
    // Let the original control's native blur/change run before replacing its view.
    if (!afterFocus) {
      setTimeout(() => refreshNodeControlInspector(true), 0);
      return;
    }
    if (composing) {
      active.addEventListener(
        'compositionend',
        () => setTimeout(() => refreshNodeControlInspector(true), 0),
        { once: true },
      );
      return;
    }
    active.blur();
    if (!inspector.isConnected) return;
  }
  const l = current(),
    results = canvasLayers().map((layer) => [
      layer,
      evaluate(layer, fonts, history.doc.imageAssets),
    ]),
    result = results.find(([layer]) => layer.id === l.id)[1];
  if (
    characterEdit &&
    (characterEdit.node !== n.id || characterEdit.layer !== l.id || l.locked || !layerShown(l))
  )
    characterEdit = null;
  inspector.innerHTML = inspectorMarkup(n, l, result, results, null, null);
  inspector.dataset.inspectorNode = n.id;
  mountSelectionViewers(history.doc, l, n, results);
  const hint = app.querySelector('.canvas-selection-hint');
  if (hint) hint.outerHTML = canvasSelectionHintMarkup(n, l, null);
  updateCanvas();
  retainTextFontDisclosures(inspector);
  prepareNumericInputs(inspector, result);
  prepareEditingRegion(inspector);
  prepareFontSearchControls(inspector);
  compactTextInspector();
  for (const dial of inspector.querySelectorAll('[data-repeater-angle]'))
    repeaterAngleScopes.set(dial, { owner: session, envelope: session.state, layerId: l.id });
  workspacePanels.refresh();
}

function syncLayerFolderSelection() {
  const scope = [session, session.activeCompositionId, session.projectRevision];
  if (
    !folderSelectionScope ||
    scope.some((value, index) => value !== folderSelectionScope[index])
  ) {
    selectedLayerFolders.clear();
    folderSelectionScope = scope;
  }
  const valid = new Set((history.doc.editor?.layerFolders || []).map((folder) => folder.id));
  for (const id of selectedLayerFolders) if (!valid.has(id)) selectedLayerFolders.delete(id);
}
function selectLayerFolder(folderId, toggle = false) {
  syncLayerFolderSelection();
  if (!(history.doc.editor?.layerFolders || []).some((folder) => folder.id === folderId)) return;
  if (!toggle) {
    selectedLayerFolders.clear();
    artworkSelection.clear();
    artworkTarget = null;
  }
  if (toggle && selectedLayerFolders.has(folderId)) selectedLayerFolders.delete(folderId);
  else selectedLayerFolders.add(folderId);
}
function layerFolderActionState(doc, folder, selectedIds) {
  const memberIds = new Set(folder.members.map((member) => member.layerId)),
    descendants = new Set(descendantLayerIds(doc, folder.id)),
    indices = doc.layers.flatMap((layer, index) => (descendants.has(layer.id) ? [index] : [])),
    locked = doc.layers.some((layer) => descendants.has(layer.id) && layer.locked),
    busy = deletionBusy() || !!variableAction,
    reasons = {};
  const allowed = (key, planner, payload, eligible = true) => {
    if (isNestedFolder(doc, folder.id)) {
      reasons[key] = 'Nested Folder moves are not supported; Ungroup and regroup adjacent siblings';
      return false;
    }
    if (!eligible) return false;
    try {
      planner(doc, payload);
      return true;
    } catch (error) {
      reasons[key] = error.message;
      return false;
    }
  };
  if (locked) reasons.dissolve = 'Unlock descendant Layers before ungrouping';
  return {
    busy,
    reasons,
    dissolve: !locked,
    add: allowed(
      'add',
      planLayerFolderMove,
      { folderId: folder.id, layerIds: selectedIds },
      !!selectedIds.length && selectedIds.some((id) => !memberIds.has(id)),
    ),
    out: allowed(
      'out',
      planLayerFolderRemoval,
      { folderId: folder.id, layerIds: selectedIds },
      !!selectedIds.length && selectedIds.every((id) => memberIds.has(id)),
    ),
    forward: allowed(
      'forward',
      planLayerFolderOrder,
      {
        folderId: folder.id,
        direction: 'forward',
      },
      !!indices.length && !locked && indices.at(-1) < doc.layers.length - 1,
    ),
    backward: allowed(
      'backward',
      planLayerFolderOrder,
      {
        folderId: folder.id,
        direction: 'backward',
      },
      !!indices.length && !locked && indices[0] > 0,
    ),
  };
}
function refreshLayerFolderActions() {
  const doc = history.doc,
    folders = new Map((doc.editor?.layerFolders || []).map((folder) => [folder.id, folder])),
    selectedIds = [...artworkSelection];
  for (const row of app.querySelectorAll('[data-layer-folder]')) {
    const folder = folders.get(row.dataset.layerFolder),
      state = folder && layerFolderActionState(doc, folder, selectedIds);
    for (const button of row.querySelectorAll(
      '[data-folder-add], [data-folder-out], [data-folder-order], [data-folder-dissolve]',
    )) {
      const action =
        button.dataset.folderAdd !== undefined
          ? 'add'
          : button.dataset.folderOut !== undefined
            ? 'out'
            : button.dataset.folderOrder !== undefined
              ? button.dataset.folderDirection
              : 'dissolve';
      button.disabled = !state || state.busy || !state[action];
      if (state?.reasons[action]) button.title = state.reasons[action];
    }
  }
}
function layerPanelRows(doc) {
  syncLayerFolderSelection();
  const folders = doc.editor?.layerFolders || [];
  const collapsed = collapsedLayerFolders.get(session.activeCompositionId) || new Set();
  const valid = new Set(folders.map((folder) => folder.id));
  for (const id of collapsed) if (!valid.has(id)) collapsed.delete(id);
  collapsedLayerFolders.set(session.activeCompositionId, collapsed);
  const selectedIds = [...artworkSelection];
  const owner = new Map(
    folders.flatMap((folder) => folder.members.map((member) => [member.layerId, folder.id])),
  );
  const header = (folder, depth) => {
    const expanded = !collapsed.has(folder.id),
      state = layerFolderActionState(doc, folder, selectedIds);
    const orderButtons = ['forward', 'backward']
      .map((direction) => {
        return `<button class="mini" data-folder-order="${esc(folder.id)}" data-folder-direction="${direction}" aria-label="Move Folder ${esc(folder.name)} ${direction}" title="${esc(state.reasons[direction] || `Move Folder ${direction}`)}" ${state.busy || !state[direction] ? 'disabled' : ''}>${direction === 'forward' ? '↑' : '↓'}</button>`;
      })
      .join('');
    return `<div class="layer-folder ${selectedLayerFolders.has(folder.id) ? 'selected' : ''}" data-layer-folder="${esc(folder.id)}" data-folder-depth="${depth}" style="margin-left:${depth * 12}px"><button class="layer-folder-toggle" data-folder-toggle="${esc(folder.id)}" aria-expanded="${expanded}" aria-label="${expanded ? 'Collapse' : 'Expand'} Folder: ${esc(folder.name)}">${expanded ? '▾' : '▸'}</button><button class="mini" data-folder-select="${esc(folder.id)}" aria-label="Select Folder: ${esc(folder.name)}" aria-pressed="${selectedLayerFolders.has(folder.id)}" title="Select Folder; Shift-click to add/remove">${selectedLayerFolders.has(folder.id) ? 'Selected' : 'Select'}</button>${nameEdit?.folderId === folder.id ? nameInput('folder', folder.id) : `<button class="layer-folder-name" data-folder-name="${esc(folder.id)}" title="Double-click or F2 to rename">${esc(folder.name)}</button>`}${orderButtons}<div class="layer-folder-move-actions"><button class="mini" data-folder-add="${esc(folder.id)}" aria-label="Move selected Layers to ${esc(folder.name)}" title="${esc(state.reasons.add || 'Move selected Layers here')}" ${state.busy || !state.add ? 'disabled' : ''}>Move here</button><button class="mini" data-folder-out="${esc(folder.id)}" aria-label="Move selected Layers out of ${esc(folder.name)}" title="${esc(state.reasons.out || 'Move selected Layers out')}" ${state.busy || !state.out ? 'disabled' : ''}>Move out</button><button class="mini" data-folder-dissolve="${esc(folder.id)}" aria-label="Ungroup ${esc(folder.name)}" title="${esc(state.reasons.dissolve || 'Ungroup Folder')}" ${state.busy || !state.dissolve ? 'disabled' : ''}>Ungroup</button></div></div>`;
  };
  const rows = [];
  const append = (parentId, depth) => {
    const children = folders.filter((folder) => folder.parentId === parentId);
    const empty = children.filter((folder) => !descendantLayerIds(doc, folder.id).length);
    for (const folder of [...empty].reverse()) {
      rows.push(header(folder, depth));
      if (!collapsed.has(folder.id)) append(folder.id, depth + 1);
    }
    const branch = new Map(
      children.flatMap((folder) => descendantLayerIds(doc, folder.id).map((id) => [id, folder])),
    );
    const seen = new Set();
    for (const layer of [...doc.layers].reverse()) {
      const folder = branch.get(layer.id);
      if (folder) {
        if (seen.has(folder.id)) continue;
        seen.add(folder.id);
        rows.push(header(folder, depth));
        if (!collapsed.has(folder.id)) append(folder.id, depth + 1);
      } else if (owner.get(layer.id) === parentId) {
        rows.push({ ...layer, folderMember: parentId !== undefined, folderDepth: depth });
      }
    }
  };
  append(undefined, 0);
  return rows;
}

function render(resetView = false, artworkResolution = null, graphScrollOverride = null) {
  syncRemapSelection();
  if (closeFinalizing) {
    needsRender = true;
    return;
  }
  keyColorRecipePanel.reconcile();
  keyerInputPicker?.validate();
  textTools?.cancel();
  const osOwners = new Set(
    history.doc.layers.flatMap((layer) => layer.nodes.filter((n) => n.osFont).map((n) => n.id)),
  );
  for (const id of osTextDrafts.keys()) if (!osOwners.has(id)) osTextDrafts.delete(id);
  const pointOwner = current().nodes.find((n) => n.id === pointSelection.nodeId);
  if (pointOwner && ['Curve', 'Multi Path'].includes(pointOwner.type)) {
    const ids = new Set(pointOwner.points.map((p) => p.id));
    pointSelection.ids = new Set([...pointSelection.ids].filter((id) => ids.has(id)));
    if (pointFocus?.nodeId === pointOwner.id && !ids.has(pointFocus.pointId)) pointFocus = null;
  }
  gridOpacityDraft = null;
  closeNodeContextMenu();
  if (
    variableAction &&
    (variableAction.owner !== session || variableAction.revision !== session.state.expectedRevision)
  )
    cancelVariableAction();
  if (composing || nameEdit?.composing) {
    needsRender = true;
    return;
  }
  needsRender = false;
  if (pendingRender !== null) {
    clearTimeout(pendingRender);
    pendingRender = null;
  }
  if (drag?.type === 'graph-overview') cancelInteraction();
  graphOverviewObserver?.disconnect();
  const svgPartInput = svgPartPick ? app.querySelector('#svg-part-file') : null;
  const focused = resetView ? null : captureFocus(app),
    focusedRemapEdited = focused && remapOutputEdited.has(document.activeElement),
    focusedRemapScope =
      focused && (!focused.cleanNumber || focusedRemapEdited)
        ? remapOutputScopes.get(document.activeElement)
        : null;
  const tabSelectedNumber = !resetView && tabSelectedNumericInputs.has(document.activeElement);
  graphPanJoystick?.destroy();
  graphPanJoystick = null;
  const exportPresetsOpen = app.querySelector('#export-presets')?.open ?? false;
  const previousOutputSettings = app.querySelector('[data-output-settings]');
  const outputSettingsOpen = previousOutputSettings?.open ?? false;
  const outputMenuOpen =
    outputSettingsOpen && !!previousOutputSettings?.closest('.command-menu')?.open;
  const previousSoundSettings = app.querySelector('[data-ui-sound-settings]');
  const soundSettingsOpen = previousSoundSettings?.open ?? false;
  const soundMenuOpen =
    soundSettingsOpen && !!previousSoundSettings?.closest('.command-menu')?.open;
  const pointScroll =
    !resetView && document.activeElement?.closest('.point-panel')
      ? [...app.querySelectorAll('.point-panel-rows')].map((el) => el.scrollTop)
      : null;
  const canvasEditor =
    !resetView && canvasTextEdit ? app.querySelector('.canvas-text-editor') : null;
  const canvasEditorFocused = canvasEditor === document.activeElement;
  const inspectorScroll = resetView ? 0 : document.querySelector('.inspector')?.scrollTop || 0;
  const layersScroll = resetView ? 0 : document.querySelector('.layers')?.scrollTop || 0;
  const openLayerMenus = new Set(
    resetView
      ? []
      : [...app.querySelectorAll('.layer-menu[open]')].map(
          (menu) => menu.closest('.layer').dataset.layer,
        ),
  );
  const colorsScroll = resetView ? 0 : app.querySelector('.shared-colors-panel')?.scrollTop || 0;
  const guideScroll = resetView
    ? [0, 0]
    : ['.guides-panel', '.guide-list'].map(
        (selector) => document.querySelector(selector)?.scrollTop || 0,
      );
  for (const el of document.querySelectorAll('.graph details[data-detail]'))
    detailsState.set(`${el.closest('.node').dataset.id}/${el.dataset.detail}`, el.open);
  if (artworkTarget && !history.doc.layers.some((l) => l.id === artworkTarget)) {
    artworkTarget = null;
    artworkSelection = new Set();
  }
  // Authoring controls resolve their target through current()/activeLayer.
  // A single artwork selection must therefore keep the artwork layer active.
  if (
    artworkTarget &&
    artworkSelection.has(artworkTarget) &&
    history.doc.layers.some((l) => l.id === artworkTarget)
  )
    activeLayer = artworkTarget;
  if (selected && !current().nodes.some((n) => n.id === selected)) selected = null;
  if (penId && !current().nodes.some((n) => n.id === penId && n.type === 'Curve')) penId = null;
  if (!selection.has(selected)) selection = new Set(selected ? [selected] : []);
  selection = new Set([...selection].filter((id) => current().nodes.some((n) => n.id === id)));
  let scroll = document.querySelector('.graph-scroll'),
    oldScroll =
      graphScrollOverride ||
      (scroll && !resetView ? [scroll.scrollLeft, scroll.scrollTop] : [0, 0]);
  const doc = history.doc,
    pngPreview = pngExportPreview(doc),
    aids = guideSettings(doc),
    l = current();
  activeLayer = l.id;
  renderNodeGroups = new Map((l.nodeGroups || []).flatMap((g) => g.nodeIds.map((id) => [id, g])));
  const n = selectedNode();
  if (
    characterEdit &&
    (characterEdit.node !== n?.id || characterEdit.layer !== l.id || l.locked || !layerShown(l))
  )
    characterEdit = null;
  fonts = resolveFonts(doc, activeFonts());
  let results = canvasLayers().map((x) => [x, evaluate(x, fonts, history.doc.imageAssets)]),
    result = results.find(([x]) => x.id === l.id)[1];
  renderEvaluation = result;
  measureBoundsByLayer = new Map();
  for (const [layer, evaluated] of results) {
    if (!evaluated.path) continue;
    if (
      evaluated.path.kind !== 'image' &&
      !evaluated.path.contours.some((contour) => contour.points.length)
    )
      continue;
    try {
      const rect = boundsFromPathBounds(pathBounds(evaluated.path));
      if ([rect.x, rect.y, rect.width, rect.height].every(Number.isFinite))
        measureBoundsByLayer.set(layer.id, rect);
    } catch {
      // A layer that cannot be measured stays unmeasured; the overlay is optional.
    }
  }
  // One synchronous status resolution for both hint and Inspector; callers may
  // reuse a just-resolved unchanged document, never a persistent cached target.
  const move = artworkTarget ? artworkResolution || artworkMove() : null;
  let duplication =
    artworkSelection.size > 1
      ? resolveArtworkDuplicateSelection(doc, artworkSelection, { fonts })
      : artworkTarget
        ? resolveArtworkDuplicateTarget(
            doc,
            artworkTarget,
            { fonts },
            move?.target?.canvasOnly ? undefined : move,
          )
        : null;
  if (duplication?.code === 'unsupported-graph' && hasCanvasOnlyMove(move))
    duplication = {
      ...duplication,
      reason:
        artworkSelection.size === 1
          ? 'Duplicate in place is unavailable for this artwork.'
          : 'Duplicate in place is unavailable for this selection.',
    };
  snapLayerBounds = collectSnapLayerBounds(
    doc,
    results,
    artworkTarget ? artworkSelection : l.id,
    pathBounds,
  );
  sharedColors.captureViewState();
  app.innerHTML = `<header><div class="brand"><b>Nect</b><small>SVG</small></div>${desktop ? '<button data-action="project-manager" class="projects-button" title="Project Manager">Projects</button>' : ''}<button data-action="new">New document</button><button data-action="open">Open JSON</button>${
    session.projectSnapshot().compositions.length > 1
      ? `<label>Composition <select data-active-composition aria-label="Composition">${session
          .projectSnapshot()
          .compositions.map(
            (composition) =>
              `<option value="${esc(composition.id)}" ${composition.id === session.activeCompositionId ? 'selected' : ''}>${esc(composition.name)}</option>`,
          )
          .join('')}</select></label>`
      : ''
  }<button data-action="add-composition">Add composition</button><button data-action="asset-library">${workspaceIcon('assets')}<span>Assets</span></button><button data-action="add-svg-part" title="Add vector SVG to the current Composition">Add SVG node</button><button data-action="import-svg" title="Replace the active Composition with imported SVG; other Compositions and shared assets are kept">Import SVG document</button><button data-action="import-image">Import image</button><button data-action="save" title="Ctrl+S">Save</button><button data-action="save-as" title="Ctrl+Shift+S">Save As…</button><span data-document-status class="muted"></span>${desktop ? '<button data-recovery-status data-recovery-retry></button><button data-recovery-open>Recovery copies</button><details class="recovery-failures" data-recovery-failures hidden><summary>Recovery failed</summary><div class="command-menu-items"><select data-recovery-failed-target aria-label="Failed recovery document"></select><button data-recovery-retry-target>Retry document</button></div></details>' : ''}<button data-action="export">Export SVG</button><select id="svg-export-sizing" data-svg-export-sizing aria-label="SVG output sizing"><option value="fixed" ${svgExportSizing === 'fixed' ? 'selected' : ''}>Fixed</option><option value="responsive" ${svgExportSizing === 'responsive' ? 'selected' : ''}>Responsive</option></select><select id="svg-export-unit" data-svg-export-unit aria-label="SVG export units" title="SVG width and height units" ${svgExportSizing === 'fixed' ? '' : 'hidden'}>${ARTBOARD_UNITS.map((unit) => `<option value="${unit}" ${unit === svgExportUnit ? 'selected' : ''}>${unit}</option>`).join('')}</select><select id="svg-export-precision" data-svg-export-precision aria-label="SVG geometry precision" title="Round geometry numbers in the SVG copy; Default keeps the current output"><option value="default" ${svgExportPrecision === 'default' ? 'selected' : ''}>Default</option>${SVG_EXPORT_PRECISIONS.map((digits) => `<option value="${digits}" ${String(digits) === svgExportPrecision ? 'selected' : ''}>${digits} decimals</option>`).join('')}</select><select id="png-export-mode" aria-label="PNG size mode" title="Choose scale or physical PPI"><option value="scale" ${pngExportMode === 'scale' ? 'selected' : ''}>Scale</option><option value="ppi" ${pngExportMode === 'ppi' ? 'selected' : ''}>Physical × PPI</option></select><select id="png-scale" aria-label="PNG export scale" ${pngExportMode === 'scale' ? '' : 'hidden'}>${[0.5, 1, 2, 4].map((v) => `<option value="${v}" ${v === pngScale ? 'selected' : ''}>${v}×</option>`).join('')}</select><label ${pngExportMode === 'ppi' ? '' : 'hidden'}>PPI<input id="png-ppi" type="number" step="any" value="${Number.isFinite(pngPpi) ? pngPpi : ''}" aria-label="PNG resolution (PPI)"></label><output data-png-dimensions data-valid="${!!pngPreview.size}" aria-label="PNG output dimensions" aria-live="polite">${esc(pngPreview.label)}</output><button data-action="export-png" ${pngPreview.size ? '' : 'disabled'} title="Transparent artboard · ${esc(pngPreview.label)}">Export PNG</button><span class="divider"></span><button data-action="undo" ${history.past.length || penDraft ? '' : 'disabled'} title="Ctrl+Z">${workspaceIcon('undo')}<span>Undo</span></button><button data-action="redo" ${history.future.length && !penDraft ? '' : 'disabled'} title="Ctrl+Shift+Z">${workspaceIcon('redo')}<span>Redo</span></button><span class="spacer"></span><span class="muted" data-document-title>${esc(doc.name)}</span><button data-action="help">?</button></header><div class="workspace"><nav class="tools" aria-label="Tools">${[
    ['direct', 'Direct selection (A)'],
    ['select', 'Select / move', 'Select / move (V)'],
    ['pen', 'Pen / Curve', 'Pen / Curve (P)'],
    ['Circle', 'Add Circle', 'Add Circle (C)'],
    ['Rectangle', 'Add Rectangle', 'Add Rectangle (M / R)'],
    ['Ellipse', 'Add Ellipse', 'Add Ellipse (L)'],
    ['Polygon', 'Add Polygon', 'Add Polygon'],
    ['Star', 'Add Star', 'Add Star'],
    ['Text', 'Horizontal Text', 'Horizontal Text (T)'],
    ['eyedropper', 'Eyedropper (I)'],
  ]
    .map(
      ([id, label, title = label]) =>
        `<button data-tool="${id}" title="${title}" aria-label="${label}" aria-pressed="${tool === id}" class="${tool === id ? 'active' : ''}">${workspaceIcon(id)}</button>`,
    )
    .join(
      '',
    )}</nav><main class="middle"><div class="canvas-wrap"><div class="canvas-toolbar" role="toolbar" aria-label="Artboard view"><div class="canvas-toolbar-group" role="group" aria-label="Zoom"><button data-action="zoom-out" aria-label="Artboard zoom out" title="Zoom out (−)">−</button><output data-zoom="canvas" aria-label="Artboard zoom"></output><button data-action="zoom-in" aria-label="Artboard zoom in" title="Zoom in (+)">+</button><button data-action="fit" title="Fit artboard (Ctrl/Cmd+0 or Shift+1)">Fit artboard</button><button data-action="actual-size" title="Actual size: one document unit per CSS pixel (Ctrl/Cmd+1)">100%</button></div><div class="canvas-toolbar-group" role="group" aria-label="Editing aids"><button data-action="snap" class="${aids.snap ? 'active' : ''}" aria-pressed="${aids.snap}" title="Snap to enabled guides, artwork, artboard, grid and 45° directions; hold Alt to bypass">Snap</button><button data-action="align-panel" aria-pressed="${workspacePanels.active.right === 'align'}" title="Show alignment panel">Align</button></div><div class="canvas-toolbar-group" role="group" aria-label="Grid and guides"><button data-action="grid-panel" aria-expanded="${gridOpen}">Grid</button><button data-action="layout-panel" aria-expanded="${layoutOpen}">Layout Grid</button><button data-action="guides-panel" aria-expanded="${guidesOpen}">Guides</button></div><span data-artboard-size aria-label="Artboard size">${formatDocumentLength(doc.width, artboardUnit)} &#215; ${formatDocumentLength(doc.height, artboardUnit)} ${artboardUnit}</span>${penDraft ? '<button data-pen-finish>Finish path</button><button data-pen-cancel>Cancel path</button>' : ''}</div>${gridPanel()}${layoutOpen ? `<section class="guides-panel" aria-label="Layout Grid">${layoutPanel()}</section>` : ''}${guidesPanel()}<div class="canvas-stage${tool === 'eyedropper' ? ' eyedropper-active' : ''}" tabindex="0" aria-label="Artboard viewport" aria-describedby="canvas-navigation-hint" title="Wheel: pan · Alt or Ctrl/Cmd+wheel: zoom · Space or middle drag: pan; Select blank drag: bounds overlap; Shift adds"><svg class="artboard" viewBox="0 0 ${doc.width} ${doc.height}" aria-label="Artwork canvas">${gridOverlay()}${results
    .filter(([x, r]) => layerShown(x) && r.path)
    .map(([x, r]) => layerShape(x, r.path))
    .join(
      '',
    )}${guidesOverlay()}${canvasOverlay(n, result)}</svg>${characterFloating()}</div><div class="hint"><span id="canvas-navigation-hint" class="visually-hidden">Space drag: pan · Ctrl/Cmd wheel: zoom</span>${canvasSelectionHintMarkup(n, l, move)}</div></div><div class="splitter" role="separator" aria-label="Resize node graph" tabindex="0"></div><section class="graph-panel" style="height:${graphHeight}%"><div class="panel-head graph-toolbar" role="toolbar" aria-label="Node graph view"><strong>Node graph</strong><span class="muted graph-layer-name" title="${esc(l.name)}">${esc(l.name)}</span><span class="spacer"></span><select id="add-node" aria-label="Add node" ${penDraft ? 'disabled' : ''}><option value="">+ Add node</option>${Object.keys(
    definitions,
  )
    .filter((x) => !['Output', 'Image Output', 'Image'].includes(x))
    .map((x) => `<option value="${x}">${nodeTypeLabel(x)}</option>`)
    .join(
      '',
    )}</select><button data-action="blend-selected" title="Blend two selected painted nodes; existing Output wiring is unchanged" ${l.locked || penDraft || selection.size !== 2 ? 'disabled' : ''}>Blend selected</button><button data-action="find-node" title="Search existing nodes in this composition">Find node</button><button data-action="graph-zoom-out" aria-label="Node graph zoom out" title="Zoom out (−)">−</button><output data-zoom="graph" aria-label="Node graph zoom"></output><button data-action="graph-zoom-in" aria-label="Node graph zoom in" title="Zoom in (+)">+</button><button data-action="graph-fit" title="Fit all nodes (Shift+1)">Fit all</button><button data-action="graph-fit-selection" title="Fit selected nodes (Shift+2)">Fit selection</button><button data-action="graph-reset" title="Reset graph to 100% and origin">Reset view</button><button data-action="graph-overview" aria-label="Toggle node graph overview" aria-controls="graph-overview" aria-expanded="${graphOverviewOpen}" title="Show or hide graph overview">Overview</button></div>${nodePresetControls()}${nodeGroupControls()}<div class="graph-body"><div id="graph-overview" class="graph-overview" ${graphOverviewOpen ? '' : 'hidden'}><svg class="graph-overview-map" tabindex="0" role="img" aria-label="Node graph overview. Click or drag to navigate; arrow keys pan; Escape closes." preserveAspectRatio="none"></svg></div><div class="graph-scroll" tabindex="0" aria-label="Node graph viewport" aria-describedby="graph-navigation-hint" title="Space, middle or Ctrl/Cmd+Shift drag: pan · Alt or Ctrl/Cmd+wheel: zoom · Ctrl/Cmd+1: actual size"><div class="graph-space"><div class="graph"><svg class="wires"></svg><svg class="graph-snap-guides" aria-hidden="true"></svg>${penDraft ? '<div inert class="pen-graph-preview">' : ''}${l.nodes.map((x) => nodeHTML(x, result)).join('')}${penDraft ? '</div>' : ''}</div></div></div></div><div class="visually-hidden" id="graph-navigation-hint">Space drag: pan · Alt or Ctrl/Cmd wheel: zoom · Shift+1: fit all · Shift+2: fit selection · Node drag: align edges/centers; Shift locks horizontal, vertical or 45°; Ctrl/Cmd bypasses snapping</div></section></main><aside class="right"><section class="layers"><div class="panel-head"><strong>Layers</strong><span class="spacer"></span><button class="mini" data-action="add-layer-folder" aria-label="Create Folder">+ Folder</button><button class="mini" data-action="add-blank-layer" aria-label="Add blank layer" title="Add a blank layer with an empty vector Output">+ Blank</button></div><div class="layer-solo-status" role="status">${hasLayerSolo(doc) ? `Solo ${doc.layers.filter((l) => l.solo === true).length} · SVG/PNG <button class="mini" data-action="clear-layer-solo" aria-label="Clear all layer Solo">Clear</button>` : 'All visible layers · SVG/PNG'}<small>Hidden layers stay hidden</small></div>${layerPanelRows(
    doc,
  )
    .map((x) =>
      typeof x === 'string'
        ? x
        : `<div class="layer ${x.folderMember ? 'folder-member' : ''} ${!x.visible ? 'is-hidden' : ''} ${x.guide ? 'is-guide' : ''} ${(artworkTarget ? artworkSelection.has(x.id) : !selectedLayerFolders.size && x.id === l.id) ? 'selected' : ''}" data-layer="${x.id}" data-folder-depth="${x.folderDepth}" style="margin-left:${x.folderDepth * 12}px"><button class="layer-visibility" data-visible="${x.id}" aria-label="${x.visible ? 'Hide' : 'Show'} layer: ${esc(x.name)}" aria-pressed="${x.visible}" title="${x.visible ? 'Hide' : 'Show'} layer in canvas and export">${workspaceIcon(x.visible ? 'eye' : 'eye-off')}</button>${nameEdit?.layerId === x.id && !nameEdit.nodeId ? nameInput('layer', x.id) : `<button class="name" data-select-layer="${x.id}" aria-pressed="${artworkTarget ? artworkSelection.has(x.id) : false}" title="${esc(x.name)} · Click to select; Shift-click to add/remove. Double-click or F2 to rename">${esc(x.name)}</button>`}<details class="layer-menu"><summary aria-label="Layer actions: ${esc(x.name)}" title="Layer actions">⋯</summary><div class="layer-actions"><button class="layer-solo" data-layer-solo="${x.id}" aria-label="Solo layer: ${esc(x.name)}" aria-pressed="${x.solo === true}" title="Solo in preview and SVG/PNG; multiple allowed; Hide remains in effect">S</button><button data-layer-guide="${x.id}" class="${x.guide ? 'active' : ''}" aria-label="${x.guide ? 'Make artwork layer' : 'Make guide layer'}: ${esc(x.name)}" aria-pressed="${!!x.guide}" title="${x.guide ? 'Guide layer: excluded from SVG' : 'Convert to guide layer'}" ${x.locked ? 'disabled' : ''}>${x.guide ? 'Guide' : '◇'}</button><button data-layer-lock="${x.id}" title="Toggle layer lock">${x.locked ? '🔒' : '○'}</button>${['backward', 'forward'].map((direction) => `<button data-order-layer="${x.id}" data-order-direction="${direction}" aria-label="${direction === 'forward' ? 'Forward' : 'Backward'} one position: ${esc(x.name)}">${direction === 'forward' ? 'Forward ↑' : 'Backward ↓'}</button>`).join('')}<button class="danger" data-delete-layer="${x.id}" aria-label="Delete layer: ${esc(x.name)}" ${x.locked || deletionBusy() ? 'disabled' : ''} title="Delete this entire layer and its graph (Undo available)">Delete layer</button></div></details></div>`,
    )
    .join(
      '',
    )}${penDraft ? '<div class="layer selected" data-pen-draft role="status">Curve · Draft (not saved)</div>' : ''}<section class="artboard-settings" aria-label="Composition artboard settings"><h3>Artboard</h3><p>Target · ${esc(session.projectSnapshot().compositions.find((composition) => composition.id === session.activeCompositionId)?.name || 'Active composition')}</p><div class="field"><label for="artboard-unit">Artboard units</label><select id="artboard-unit" data-artboard-unit aria-label="Artboard units">${ARTBOARD_UNITS.map((unit) => `<option value="${unit}" ${unit === artboardUnit ? 'selected' : ''}>${unit}</option>`).join('')}</select></div><div class="field"><label>Artboard W (${artboardUnit})</label><input type="number" step="any" data-dimension="width" data-dimension-unit="${artboardUnit}" value="${formatDocumentLength(doc.width, artboardUnit)}" aria-label="Artboard width (${artboardUnit})"></div><div class="field"><label>Artboard H (${artboardUnit})</label><input type="number" step="any" data-dimension="height" data-dimension-unit="${artboardUnit}" value="${formatDocumentLength(doc.height, artboardUnit)}" aria-label="Artboard height (${artboardUnit})"></div></section></section>${alignmentPanel(move)}<section class="inspector"><div class="panel-head"><strong>Inspector</strong></div><div class="inspector-body" data-inspector-node="${esc(n?.id || '')}">${inspectorMarkup(n, l, result, results, move, duplication)}</div></section></aside></div><footer class="status ${error ? 'error' : ''}"><span class="message">${esc(message)}</span><span class="spacer"></span><span>Local document · ${l.nodes.length} nodes</span></footer><input id="image-file" type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" hidden><input id="font-file" type="file" accept=".ttf,.otf,font/ttf,font/otf" hidden><input id="open-file" type="file" accept=".json,application/json" hidden><input id="import-svg-file" type="file" accept=".svg,image/svg+xml" hidden><input id="svg-part-file" type="file" accept=".svg,image/svg+xml" hidden>`;
  retainTextFontDisclosures(app);
  renderCompositionTablist();
  // A deferred view/font refresh must not detach an active browser chooser.
  // Document replacement clears svgPartPick and retains its existing stale guard.
  if (svgPartInput) app.querySelector('#svg-part-file')?.replaceWith(svgPartInput);
  mountSelectionViewers(doc, l, n, results);
  const pngExportButton = app.querySelector('[data-action="export-png"]');
  if (pngExportButton) {
    pngExportButton.insertAdjacentHTML('afterend', exportPresetPanelMarkup());
    const panel = app.querySelector('#export-presets');
    if (panel) panel.open = exportPresetsOpen;
    updateExportPresetSaveLabel('svg');
    updateExportPresetSaveLabel('png');
  }
  const svgPrecision = app.querySelector('#svg-export-precision');
  if (svgPrecision) svgPrecision.value = svgExportPrecision;
  workspacePanels.attach(app);
  pruneNumericComposing();
  prepareNumericInputs(app, result);
  for (const row of app.querySelectorAll('.layer[data-layer]')) row.tabIndex = 0;
  for (const menu of app.querySelectorAll('.layer-menu'))
    if (openLayerMenus.has(menu.closest('.layer').dataset.layer)) menu.open = true;
  // Keep controls and actionable states visible; put reference prose in
  // one optional help disclosure per editing region.
  for (const region of app.querySelectorAll('.node-body, .inspector-body'))
    prepareEditingRegion(region);
  prepareFontSearchControls(app);
  const duplicateButton = document.querySelector('[data-duplicate-artwork]');
  if (duplicateButton) {
    duplicateButton.dataset.duplicateSelection = JSON.stringify([...artworkSelection]);
    duplicateButton.dataset.eligible = String(duplication.supported);
    duplicateButton.dataset.availableTitle = duplicateButton.title;
  }
  const instanceControl = document.querySelector('[data-character-instance]');
  if (instanceControl && characterEdit) instanceControl.value = characterEdit.route || '';
  const characterList = document.querySelector('[data-character-selection]');
  if (characterList && characterEdit)
    for (const option of characterList.options)
      option.selected = characterEdit.selected.has(option.value);
  if (resetView) {
    graphZoom = 1;
    graphFitInset = 0;
    canvasFit = true;
    pan = [0, 0];
  }
  updateGraphBounds(oldScroll);
  const gs = document.querySelector('.graph-scroll');
  gs.scrollLeft = oldScroll[0];
  gs.scrollTop = oldScroll[1];
  for (const el of document.querySelectorAll('.graph details[data-detail]')) {
    const key = `${el.closest('.node').dataset.id}/${el.dataset.detail}`;
    if (detailsState.has(key)) el.open = detailsState.get(key);
  }
  observeGraphOverview();
  revealActivePointRow();
  for (const select of app.querySelectorAll('[data-stroke-preset]'))
    select.value = select.querySelector('option[selected]').value;
  // Finalize header geometry before fitting. Deferring menu compaction to the
  // observer changes the stage height between the two presses of a double-click.
  ensureCommandMenus(app, document, uiSound);
  const outputSettings = app.querySelector('[data-output-settings]');
  if (outputSettings) {
    outputSettings.open = outputSettingsOpen;
    if (outputMenuOpen) outputSettings.closest('.command-menu').open = true;
  }
  const soundSettings = app.querySelector('[data-ui-sound-settings]');
  if (soundSettings) {
    soundSettings.open = soundSettingsOpen;
    if (soundMenuOpen) soundSettings.closest('.command-menu').open = true;
  }
  ensureBoundaryControls(app, document);
  workspacePanels.refresh();
  ensureBuildInfo(app, document);
  portableUpdater.sync(app);
  fitCanvas();
  compactTextInspector();
  if (canvasEditor && canvasTextEdit && current().id === canvasTextEdit.layerId)
    app.querySelector('.canvas-stage').append(canvasEditor);
  textTools?.sync();
  updateNavigation();
  for (const dial of app.querySelectorAll('[data-repeater-angle]'))
    repeaterAngleScopes.set(dial, { owner: session, envelope: session.state, layerId: l.id });
  restoringControlFocus = true;
  try {
    restoreFocus(app, focused);
    if (focusedRemapScope && document.activeElement?.dataset.remapOutput !== undefined) {
      remapOutputScopes.set(document.activeElement, focusedRemapScope);
      if (focusedRemapEdited) {
        document.activeElement.value = focused.value;
        remapOutputEdited.add(document.activeElement);
        numericInputDrafts.add(document.activeElement);
      }
    }
    if (tabSelectedNumber && document.activeElement?.matches('input[type="number"]')) {
      document.activeElement.select();
      tabSelectedNumericInputs.add(document.activeElement);
    }
  } finally {
    restoringControlFocus = false;
  }
  if (pointScroll)
    app.querySelectorAll('.point-panel-rows').forEach((el, i) => {
      el.scrollTop = pointScroll[i] ?? 0;
    });
  if (canvasEditorFocused && canvasEditor?.isConnected) canvasEditor.focus({ preventScroll: true });
  document.querySelector('.inspector').scrollTop = inspectorScroll;
  document.querySelector('.layers').scrollTop = layersScroll;
  const colorsPanel = app.querySelector('.shared-colors-panel');
  if (colorsPanel) colorsPanel.scrollTop = colorsScroll;
  ['.guides-panel', '.guide-list'].forEach((selector, index) => {
    const el = document.querySelector(selector);
    if (el) el.scrollTop = guideScroll[index];
  });
  requestAnimationFrame(() => {
    updateGraphBounds();
    drawWires();
  });
  if (
    keyColorRecipePanel.previewDocument ||
    sharedColors.previewDocument ||
    fontPreview ||
    textPreview
  )
    updateCanvas(true);
  coverageView.refresh();
}
function editGuides(type, payload, deferRender = false) {
  snapMatches = [];
  return commandChange(type, payload, 'Editing aids updated', deferRender);
}
function layerShown(l) {
  return layerIsVisible(history.doc, l) && (!l.guide || guideSettings(history.doc).visible);
}
function layerShape(l, path) {
  return renderElement(
    path,
    { ...l, name: l.id },
    history.doc.imageAssets,
    `class="shape ${l.guide ? 'guide-layer-shape' : ''}"`,
    `nect-gradient-${history.doc.layers.indexOf(l)}`,
  );
}
function layoutConfig() {
  return layoutDraft || guideSettings(history.doc).layoutGrid || layoutGridDefaults();
}
function layoutPanel() {
  const a = guideSettings(history.doc),
    config = layoutConfig();
  let error = '',
    lines = [];
  try {
    lines = layoutGridLines(history.doc, config);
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
    )}</div><label><input type="checkbox" data-layout-preview ${layoutPreview ? 'checked' : ''}>Preview layout</label><p class="layout-grid-summary ${error ? 'warning' : ''}">${esc(error || `${lines.length} guides · artboard-based · margins on both sides`)}</p><div class="guide-add"><button data-layout-apply ${error || locked ? 'disabled' : ''}>${a.layoutGrid ? 'Update layout' : 'Create layout'}</button><button data-layout-cancel>Cancel</button><button data-layout-remove ${!a.layoutGrid || locked ? 'disabled' : ''}>Remove layout</button></div><p>Updates replace only layout guides. Manual guides stay. Unlock layout guides before updating.</p></div>`;
}
function layoutOverlay() {
  if (!layoutPreview || !layoutOpen) return '';
  try {
    return layoutGridLines(history.doc, layoutConfig())
      .map((g) => guideLine(g.axis, g.position, 'class="layout-preview"'))
      .join('');
  } catch {
    return '';
  }
}
function guidesPanel() {
  if (!guidesOpen) return '';
  const a = guideSettings(history.doc);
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
    )}</div><div class="guide-add"><button data-add-guide="y" ${a.locked ? 'disabled' : ''}>+ Horizontal</button><button data-add-guide="x" ${a.locked ? 'disabled' : ''}>+ Vertical</button></div><div class="guide-list">${a.guides.map((g, i) => `<div class="guide-row ${selectedGuide === g.id ? 'selected' : ''}"><button data-select-guide="${g.id}" aria-label="Select guide ${i + 1}" aria-pressed="${selectedGuide === g.id}">${g.origin === 'layout' ? '▦ ' : ''}${g.axis === 'x' ? 'V · X' : 'H · Y'}</button><input type="number" step="any" min="-100000" max="100000" data-guide-position="${g.id}" aria-label="Guide ${i + 1} position" value="${g.position}" ${a.locked || g.locked ? 'disabled' : ''}><button data-lock-guide="${g.id}" aria-label="${g.locked ? 'Unlock' : 'Lock'} guide ${i + 1}" aria-pressed="${g.locked}" ${a.locked ? 'disabled' : ''}>${g.locked ? '🔒' : '○'}</button><button data-delete-guide="${g.id}" aria-label="Delete guide ${i + 1}" ${a.locked || g.locked ? 'disabled' : ''}>×</button></div>`).join('')}</div><p>Drag a guide to move it. Hidden guides do not snap; locked guides still snap. Snap artwork aligns to other visible layers’ geometry edges and centers (without stroke), including locked layers. The editing layer is excluded. Alt bypasses snapping.</p></section>`;
}
function gridPanel() {
  if (!gridOpen) return '';
  const a = guideSettings(history.doc),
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
    )}</div><label>Grid spacing <input type="number" step="any" min="1" max="10000" data-guide-setting="gridSize" aria-label="Grid spacing" value="${a.gridSize}"></label><div><label>Origin <select data-guide-setting="gridAnchor" aria-label="Grid origin">${gridAnchors.map((anchor) => `<option value="${anchor}" ${a.gridAnchor === anchor ? 'selected' : ''}>${anchor[0].toUpperCase() + anchor.slice(1).replaceAll('-', ' ')}</option>`).join('')}</select></label></div><div><label>Angle ° <input type="number" min="-360" max="360" step="any" data-scrub-step="1" data-guide-setting="gridAngle" aria-label="Grid angle" value="${a.gridAngle}"></label></div><small data-grid-density ${resolveGridBasis(history.doc, a).angle === 0 || angledGridDisplay(history.doc, a).stride === 1 ? 'hidden' : ''}>${resolveGridBasis(history.doc, a).angle !== 0 && angledGridDisplay(history.doc, a).stride > 1 ? `Display every ${angledGridDisplay(history.doc, a).stride} lines` : ''}</small><label>Grid opacity <input type="range" min="${gridOpacitySliderPresentation.min}" max="${gridOpacitySliderPresentation.max}" step="${gridOpacitySliderPresentation.step}" data-grid-opacity aria-label="Grid opacity" value="${sliderValue}"><input type="number" min="${gridOpacityNumericPresentation.min}" max="${gridOpacityNumericPresentation.max}" step="${gridOpacityNumericPresentation.step}" data-grid-opacity aria-label="Grid opacity percent" value="${numericValue}">%</label><p>Grid snapping works even when hidden or transparent. Alt bypasses snapping.</p></section>`;
}
function gridOverlay() {
  const doc =
    drag?.type === 'numeric' && drag.commandTarget?.payload?.key === 'gridAngle'
      ? displayDocument()
      : history.doc;
  const a = guideSettings(doc);
  if (!a.gridVisible) return '';
  if (resolveGridBasis(doc, a).angle !== 0) {
    const layout = angledGridDisplay(doc, a);
    return `<g data-grid-overlay data-grid-angle="${layout.basis.angle}" data-grid-stride="${layout.stride}" opacity="${gridOpacityDraft ?? a.gridOpacity}" pointer-events="none">${layout.markup}</g>`;
  }
  const [x, y] = resolveGridOrigin(history.doc, a);
  return `<defs><pattern id="editing-grid" patternTransform="translate(${x} ${y})" width="${a.gridSize}" height="${a.gridSize}" patternUnits="userSpaceOnUse"><path d="M ${a.gridSize} 0 H 0 V ${a.gridSize}" class="editing-grid-line"/></pattern></defs><rect data-grid-overlay width="${history.doc.width}" height="${history.doc.height}" opacity="${gridOpacityDraft ?? a.gridOpacity}" fill="url(#editing-grid)" pointer-events="none"/>`;
}
let gridDisplayCache = null;
let gridViewState = null;
function angledGridDisplay(doc, settings) {
  const view =
    gridViewState?.sessionId === session.id &&
    gridViewState.width === doc.width &&
    gridViewState.height === doc.height &&
    gridViewState.zoom === zoom &&
    gridViewState.pan.every((v, i) => v === pan[i])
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
  const doc = history.doc,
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
    sessionId: session.id,
    width: doc.width,
    height: doc.height,
    zoom,
    pan: [...pan],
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
function previewGridOpacity(value, displayed) {
  gridOpacityDraft = value;
  renderParameterPresentations(
    GRID_OPACITY_SURFACE,
    { authored: value, revision: session.state.expectedRevision },
    {
      overlay: ({ value: opacity }) =>
        app.querySelector('[data-grid-overlay]')?.setAttribute('opacity', opacity),
      slider: ({ value: projected }) => {
        const input = app.querySelector('input[type="range"][data-grid-opacity]');
        if (input) input.value = displayed ?? String(projected);
      },
      numeric: ({ value: projected }) => {
        const input = app.querySelector('input[type="number"][data-grid-opacity]');
        if (input) input.value = displayed ?? String(projected);
      },
    },
  );
}
function cancelGridOpacity() {
  if (gridOpacityDraft === null) return;
  previewGridOpacity(guideSettings(history.doc).gridOpacity);
  gridOpacityDraft = null;
}
function guideLine(axis, position, attributes) {
  return `<line ${axis === 'x' ? `x1="${position}" x2="${position}" y1="0" y2="${history.doc.height}"` : `y1="${position}" y2="${position}" x1="0" x2="${history.doc.width}"`} ${attributes}/>`;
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
                `class="editing-guide ${selectedGuide === g.id ? 'selected' : ''} ${a.locked || g.locked ? 'locked' : ''}" data-guide="${g.id}" data-axis="${g.axis}"`,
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
    snapMatches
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
// Only dedicated Nulls and explicitly opted-in Vectors are canvas positions.
// Both edit the same parameter shown in numeric fields; no separate point state.
function positionController(n) {
  if (n?.type === 'Null') return { key: 'position', kind: 'null', label: 'Position' };
  if (n?.type === 'Vector' && n.canvasPositionHandle === true)
    return { key: 'value', kind: 'vector', label: 'Value as canvas position' };
  return null;
}
function radialControls(n) {
  return ['Polygon', 'Star'].includes(n.type)
    ? '<p class="font-note">Closed straight-edge path. Count: 3–256. Radii: >0 to 100000 px; inner ≤ outer. Rotation: clockwise degrees from the top vertex. Count changes suspend existing vertex edits.</p>'
    : '';
}
function canvasScale() {
  const ctm = document.querySelector('.artboard')?.getScreenCTM();
  return Math.hypot(ctm?.a ?? 1, ctm?.b ?? 0) || 1;
}
function snapped(
  sources,
  delta,
  event,
  excludedGuide = null,
  direction = null,
  origin = drag?.directionOrigin || drag?.start || [0, 0],
  offset = drag?.directionOffset || [0, 0],
) {
  const scale = canvasScale();
  const result = snapDirectionTranslation(
    (allowed, value, targetScale, gridOptions) =>
      snapTranslation(
        history.doc,
        allowed,
        value,
        targetScale,
        event.altKey,
        excludedGuide,
        snapLayerBounds.guides,
        snapLayerBounds.artwork,
        drag?.type === 'character' ? drag.snapCandidates : [],
        gridOptions,
      ),
    sources,
    delta,
    { direction, scale, origin, offset, enabled: guideSettings(history.doc).snap && !event.altKey },
  );
  snapMatches = result.matches;
  return result.delta;
}
// Apply the constraint before snapping and suppress every forbidden-axis target.
// Character drags call this before their inverse output-transform conversion.
function artworkDelta(sources, delta, event) {
  const offset = drag.directionOffset || [0, 0];
  const handle =
    ['pen', 'point-handles'].includes(drag.type) ||
    (['point', 'remap'].includes(drag.type) && drag.key !== 'position');
  const constraint = constrainDirectionDrag(
    handle ? {} : drag,
    delta.map((v, i) => v + offset[i]),
    [event.clientX - drag.startClient[0], event.clientY - drag.startClient[1]],
    event.shiftKey,
  );
  // The direction adapter filters forbidden world axes. Retain paired source
  // coordinates here so a rotated grid can intersect that constrained ray.
  const allowed = constraint.pending ? sources.map(() => []) : sources;
  const movement = constraint.pending ? [0, 0] : constraint.delta.map((v, i) => v - offset[i]);
  return snapped(allowed, movement, event, null, constraint.direction);
}
const artworkDrag = () =>
  ['character', 'position-controller', 'shape', 'point', 'remap', 'artwork'].includes(drag?.type);
const directionDrag = () =>
  artworkDrag() ||
  ['pen', 'point-handles', 'path-unit'].includes(drag?.type) ||
  (drag?.type === 'transform' && drag.key === 'anchor');
function captureArtworkPointer(event, capture) {
  if (['point', 'remap'].includes(drag.type) && drag.key !== 'position') {
    const context = directPointContext(selectedNode());
    const path = context?.path || renderEvaluation.run(drag.nodeId);
    const p = path.contours.flatMap((c) => c.points).find((p) => p.id === drag.pointId);
    drag.directionOrigin = [...p.position];
    drag.directionOffset = [...p[drag.key]];
  }
  drag.startClient = [event.clientX, event.clientY];
  drag.pointerId = event.pointerId;
  drag.capture = capture;
  if (!capturePointer(capture, event.pointerId)) {
    cancelInteraction();
    return false;
  }
  return true;
}
// Character position is a source edit, with an explicit final-output occurrence.
function characterContext(result = renderEvaluation) {
  const layer = displayLayer(),
    n = artworkTarget ? undefined : layer.nodes.find((node) => node.id === selected);
  if (
    !characterEdit ||
    n?.id !== characterEdit.node ||
    current().id !== characterEdit.layer ||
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
    characterEdit.selected = new Set([...characterEdit.selected].filter((id) => ids.has(id)));
  } catch (error) {
    typographyReason = error.message;
  }
  const typographySelected = typographyCharacters.filter((unit) =>
    characterEdit.selected.has(unit.id),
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
    if (!characterEdit.route && editable.length === 1) characterEdit.route = editable[0].route;
    if (characterEdit.route && !editable.some((o) => o.route === characterEdit.route))
      characterEdit.route = null;
    return {
      n,
      typographyCharacters,
      typographySelected,
      typographyReason,
      layout,
      occurrences,
      editable,
      occurrence: editable.find((o) => o.route === characterEdit.route),
      selected: layout.characters.filter((g) => characterEdit.selected.has(g.id)),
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
function initialManualLeading(n) {
  let distance;
  try {
    distance = renderEvaluation.textLayout(n.id)?.lineOffsets?.[1];
  } catch {
    // Missing font coverage must not prevent editing layout defaults.
  }
  if (!Number.isFinite(distance)) {
    const defaults = renderEvaluation.textDefaults(n.id);
    distance = defaults.size * defaults.lineSpacing;
  }
  return Math.min(100000, Math.max(0.01, distance));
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
    <label>Font<select data-character-style="font" aria-label="Selected character font" ${disabled || fontRequest ? 'disabled' : ''}>
    <option value="__mixed" disabled ${mixed ? 'selected' : ''}>Mixed</option><option value="">Inherit default font</option>
    <option value="default" ${fontValue === 'default' ? 'selected' : ''}>DejaVu Sans (Latin)</option>
    ${Object.entries(history.doc.fontAssets || {})
      .map(
        ([id, asset]) =>
          `<option value="${esc(id)}" ${fontValue === id ? 'selected' : ''}>${esc(asset.name)}</option>`,
      )
      .join('')}
    ${desktop && systemFonts.length ? `<optgroup label="Installed Windows fonts">${systemFonts.map(([id, name, reason]) => `<option value="${esc(id)}" disabled>${esc(name)} — ${esc(reason || FONT_FILE_IMPORT_REQUIRED)}</option>`).join('')}</optgroup>` : ''}</select></label>
    <details class="text-font-advanced text-character-font-advanced text-inspector-details"><summary>Advanced font import</summary><button class="mini" data-load-character-font="${context.n.id}" ${disabled || fontRequest ? 'disabled' : ''}>Import font for selection…</button><p class="font-note" role="note">Imported font bytes stay local and are included in saved JSON. Use a file licensed for editable embedding; file flags do not guarantee permission.</p></details>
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
                    `<option value="${esc(o.route)}" ${o.route === characterEdit.route ? 'selected' : ''}>Instance ${i + 1} · ${esc(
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
        }<label>Characters <select multiple size="${Math.min(6, Math.max(2, context.typographyCharacters.length))}" data-character-selection aria-label="Select characters">${context.typographyCharacters.map((g) => `<option value="${g.id}" ${characterEdit.selected.has(g.id) ? 'selected' : ''}>${g.sourceIndex + 1} · ${g.whitespace ? '[space]' : esc(g.text)}</option>`).join('')}</select></label><p>${context.typographySelected.length} selected${context.typographySelected.some((g) => g.whitespace) ? ' · Moving a space changes its visual position only. Use letterSpacing/kerning for spacing.' : ''}</p>${typographyControls(context)}${pairKerningControls(context)}${characterFields(context)}<button data-character-reset="all" ${current().locked ? 'disabled' : ''}>Reset all adjustments and maintained gaps</button><p class="font-note">Local X points right; Y points down. Rotation (clockwise) and uniform scale use each normal-layout advance-cell center, then XY is added, before downstream Transform. Selected characters receive the same absolute value around their own pivots. These shape controls preserve font size and advance. Position and Position OUT stay fixed.</p>`
      : ''
  }</section>`;
}
function characterFloating() {
  const context = characterContext();
  if (!context?.selected.length || !context.occurrence) return '';
  return `<div class="character-floating" aria-label="Quick character position">${characterFields(context, true)}</div>`;
}
function positionCharacterFloating() {
  const toolbar = document.querySelector('.character-floating'),
    stage = document.querySelector('.canvas-stage'),
    svg = document.querySelector('.artboard'),
    context = characterContext();
  if (!toolbar || !stage || !context?.occurrence || !context.selected.length) return;
  const ctm = svg.getScreenCTM(),
    rect = stage.getBoundingClientRect();
  if (!ctm) return;
  const points = context.selected
    .flatMap((g) => characterBoxPoints(g, context.occurrence.matrix))
    .map((p) => new DOMPoint(...p).matrixTransform(ctm));
  const box = [
    Math.min(...points.map((p) => p.x)) - rect.left,
    Math.min(...points.map((p) => p.y)) - rect.top,
    Math.max(...points.map((p) => p.x)) - rect.left,
    Math.max(...points.map((p) => p.y)) - rect.top,
  ];
  const width = toolbar.offsetWidth || 250,
    height = toolbar.offsetHeight || 44,
    gap = 10;
  const clamp = (v, max) => Math.max(6, Math.min(Math.max(6, max - 6), v));
  const candidates = [
    [box[0], box[1] - height - gap],
    [box[0], box[3] + gap],
    [box[2] + gap, box[1]],
    [box[0] - width - gap, box[1]],
  ].map(([x, y]) => [clamp(x, stage.clientWidth - width), clamp(y, stage.clientHeight - height)]);
  const overlap = ([x, y]) =>
    Math.max(0, Math.min(x + width, box[2]) - Math.max(x, box[0])) *
    Math.max(0, Math.min(y + height, box[3]) - Math.max(y, box[1]));
  candidates.sort((a, b) => overlap(a) - overlap(b));
  // Keep the palette under the pointer while its own numeric input is captured.
  if (!(drag?.type === 'numeric' && drag.started && toolbar.contains(drag.capture))) {
    toolbar.style.left = candidates[0][0] + 'px';
    toolbar.style.top = candidates[0][1] + 'px';
  }
  for (const input of document.querySelectorAll(
    '[data-character-axis], [data-character-transform]',
  ))
    if (input !== document.activeElement && input !== drag?.capture) {
      const property = input.dataset.characterTransform,
        fallback = property === 'scale' ? 1 : 0;
      const values = context.selected.map((g) =>
          property ? g[property] : g.offset[Number(input.dataset.characterAxis)],
        ),
        mixed = values.some((v) => v !== values[0]);
      input.value = mixed ? '' : String(values[0] ?? fallback);
      input.placeholder = mixed ? 'Mixed' : String(fallback);
    }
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
              chosen = characterEdit.selected.has(g.id),
              hovered = characterEdit.hover === `${o.route}:${g.id}`;
            return `<rect class="character-hit ${chosen ? 'selected' : ''} ${hovered ? 'hovered' : ''} ${g.whitespace ? 'whitespace' : ''}" data-character="${g.id}" data-character-instance-index="${instance}" x="${x1}" y="${y1}" width="${Math.max(0.01, x2 - x1)}" height="${Math.max(0.01, y2 - y1)}"/><path class="character-outline ${chosen ? 'selected' : ''}" d="${esc(g.path)}"/>${chosen ? `<path class="character-base" data-character-pivot="${g.id}" d="M${g.pivot[0] + g.offset[0] + (g.arrangementOffset?.[0] || 0) - 3} ${g.pivot[1] + g.offset[1] + (g.arrangementOffset?.[1] || 0)}h6 M${g.pivot[0] + g.offset[0] + (g.arrangementOffset?.[0] || 0)} ${g.pivot[1] + g.offset[1] + (g.arrangementOffset?.[1] || 0) - 3}v6"/>` : ''}`;
          })
          .join('')}</g>`,
    )
    .join('');
}
function chooseCharacter(hit, additive = false) {
  characterEdit.route = hit.occurrence.route;
  if (additive) {
    if (characterEdit.selected.has(hit.glyph.id)) characterEdit.selected.delete(hit.glyph.id);
    else characterEdit.selected.add(hit.glyph.id);
  } else if (!characterEdit.selected.has(hit.glyph.id))
    characterEdit.selected = new Set([hit.glyph.id]);
}
function selectOverlappingCharacters(hits, additive) {
  const dialog = document.createElement('dialog');
  dialog.className = 'character-choice';
  dialog.innerHTML = `<h3>Choose overlapping character</h3><p>Each entry identifies a character and displayed instance.</p>${hits.map((hit, i) => `<button data-choice="${i}">${hit.glyph.sourceIndex + 1} · ${esc(hit.glyph.whitespace ? '[space]' : hit.glyph.text)} · Instance ${hit.instance + 1}</button>`).join('')}<button data-close-choice>Cancel</button>`;
  dialog.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.choice !== undefined && characterEdit)
      chooseCharacter(hits[Number(b.dataset.choice)], additive);
    closeEditorDialog(dialog);
    render();
    document.querySelector('.canvas-stage').focus({ preventScroll: true });
  });
  dialog.addEventListener('cancel', () => closeEditorDialog(dialog));
  showEditorDialog(dialog);
}

function wrapResizeSelection() {
  return JSON.stringify([
    activeLayer,
    selected,
    artworkTarget,
    [...selection].sort(),
    [...artworkSelection].sort(),
  ]);
}
function wrapResizeContext(result = renderEvaluation) {
  if (
    tool !== 'select' ||
    penDraft ||
    characterEdit ||
    canvasTextEdit ||
    nameEdit ||
    layoutDraft ||
    gridOpacityDraft
  )
    return null;
  const layer = displayLayer(),
    whole = artworkTarget === layer.id && artworkSelection.size === 1;
  const source =
    !artworkTarget && selection.size === 1 && selection.has(selected) ? selected : null;
  if (!whole && !source) return null;
  const context = textWrapResizeContext(layer, result, fonts, source);
  return context.supported ? context : null;
}
function textWrapResizeOverlay(result) {
  const context = wrapResizeContext(result);
  if (!context) return '';
  return `<g class="text-wrap-resize-overlay"><polygon class="guide" pointer-events="none" points="${context.corners.map((p) => p.join(',')).join(' ')}"/><g class="object-resize-control" data-text-wrap-resize="${esc(context.nodeId)}" data-wrap-layer="${esc(context.layerId)}" aria-label="Resize Text wrap width" style="cursor:${context.cursor}" transform="translate(${context.handle.join(' ')})"><title>Wrap width</title><g transform="scale(${1 / canvasScale()})"><rect x="-6" y="-6" width="12" height="12"/></g></g></g>`;
}
function wrapResizeFresh(d) {
  const state = session.state,
    n = current().nodes.find((n) => n.id === d.nodeId);
  return (
    drag === d &&
    d.capture.isConnected &&
    d.epoch === sourceEpoch &&
    state.sessionId === d.envelope.sessionId &&
    state.expectedRevision === d.envelope.expectedRevision &&
    current().id === d.layerId &&
    layerShown(current()) &&
    !current().locked &&
    wrapResizeSelection() === d.selectionIdentity &&
    n?.type === 'Text' &&
    !n.locked &&
    !n.bypassed &&
    n.text === d.sourceText &&
    (n.alignment || 'start') === d.wrapReference &&
    (n.crossAlignment || 'origin') === d.wrapCrossReference &&
    n.textWrap?.width === d.originalWidth
  );
}
function flushWrapResize(d) {
  if (d.wrapFrame !== null) window.cancelAnimationFrame(d.wrapFrame);
  d.wrapFrame = null;
  if (!wrapResizeFresh(d)) {
    if (drag === d) cancelInteraction();
    return false;
  }
  const width = d.pendingWidth;
  d.pendingWidth = null;
  if (width === null || width === d.lastWidth) return true;
  if (
    !updateCanvasGesture(
      { kind: 'text-values', layerId: d.layerId, nodeId: d.nodeId, textKind: 'wrap' },
      { values: [width] },
    )
  )
    return false;
  d.lastWidth = width;
  for (const input of app.querySelectorAll('[data-text-wrap-width]'))
    if (input.dataset.textWrapWidth === d.nodeId) input.value = String(width);
  updateCanvas(true);
  return true;
}
function queueWrapResize(event) {
  const d = drag;
  if (!wrapResizeFresh(d)) {
    cancelInteraction();
    return;
  }
  if (
    !d.started &&
    Math.hypot(event.clientX - d.startClient[0], event.clientY - d.startClient[1]) < 3
  )
    return;
  const point = canvasPoint(event);
  d.pendingWidth = resizedTextWrapWidth(
    d.originalWidth,
    d.matrix,
    point.map((v, i) => v - d.start[i]),
    d.wrapReference,
  );
  d.started = true;
  if (d.wrapFrame === null)
    d.wrapFrame = requestAnimationFrame(() => {
      if (drag === d) flushWrapResize(d);
    });
  event.preventDefault();
}
function objectResizeContext(n, result) {
  if (!n || n.pathAttachment || selection.size !== 1 || !selection.has(n.id)) return [];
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
  if (n?.bypassed || n?.type !== 'Transform' || selection.size !== 1 || !selection.has(n.id))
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

function directPointContext(n, doc = displayDocument()) {
  if (!n || !['direct', 'pen'].includes(tool)) return null;
  const fonts = resolveFonts(doc, activeFonts());
  if (penDraft?.resuming && n.id === penDraft.token.nodeId) {
    const matrix = penDraft.matrix;
    return {
      supported: true,
      matrix,
      path: transformDirectPath(
        evaluate(penDraft.layer, fonts, doc.imageAssets, doc).run(n.id),
        matrix,
      ),
      nodeId: n.id,
    };
  }
  const result = directSelectionSource(doc, current().id, { sourceId: n.id, fonts });
  return tool === 'pen' && !result.supported ? null : result;
}
const tangentCircleSelection = new Map();

function tangentSelectionKey(node) {
  return current().id + ':' + node.id;
}

function selectedTangentCircle(node) {
  const id = tangentCircleSelection.get(tangentSelectionKey(node));
  return node.tangentCircleIds.includes(id) ? id : node.tangentCircleIds[0];
}

function chooseTangentCircle(node, id) {
  if (!node.tangentCircleIds.includes(id)) return;
  tangentCircleSelection.set(tangentSelectionKey(node), id);
  if (selected !== node.id || artworkTarget) {
    selected = node.id;
    selection = new Set([node.id]);
    artworkTarget = null;
    artworkSelection = new Set();
    render();
    return;
  }
  for (const panel of app.querySelectorAll('[data-tangent-node]')) {
    if (panel.dataset.tangentNode !== node.id) continue;
    for (const row of panel.querySelectorAll('[data-tangent-row]')) {
      const active = row.dataset.tangentRow === id;
      row.querySelector('[data-tangent-select]').setAttribute('aria-pressed', String(active));
      if (active) row.open = true;
    }
  }
  updateCanvas(true);
}

function tangentCircleControls(node, result, inspector = false) {
  return tangentCirclePanel(node, {
    selectedId: selectedTangentCircle(node),
    locked: current().locked,
    inspector,
    result,
    field,
    esc,
  });
}

function tangentPanelTarget(element) {
  const id = element.closest('[data-tangent-node]')?.dataset.tangentNode;
  return current().nodes.find((item) => item.id === id && item.type === 'Tangent Path');
}

app.addEventListener('click', (event) => {
  const control = event.target.closest('[data-tangent-select],[data-tangent-action]');
  if (!control) return;
  const node = tangentPanelTarget(control);
  if (!node) return;
  event.preventDefault();
  if (control.dataset.tangentSelect) {
    chooseTangentCircle(node, control.dataset.tangentSelect);
    return;
  }
  if (current().locked || control.disabled) return;
  const { tangentAction: action, tangentId: circleId } = control.dataset;
  let type = action + '-tangent-circle';
  let payload = { nodeId: node.id, circleId };
  if (action === 'up' || action === 'down') {
    const circleIds = [...node.tangentCircleIds];
    const index = circleIds.indexOf(circleId);
    const destination = index + (action === 'up' ? -1 : 1);
    if (index < 0 || destination < 0 || destination >= circleIds.length) return;
    circleIds.splice(index, 1);
    circleIds.splice(destination, 0, circleId);
    type = 'reorder-tangent-circles';
    payload = { nodeId: node.id, circleIds };
  }
  const result = commandChange(type, payload, undefined, true);
  if (result?.circleId) {
    const changed = current().nodes.find((item) => item.id === node.id);
    if (changed) chooseTangentCircle(changed, result.circleId);
  }
});

let tangentRowDrag = null;
app.addEventListener('dragstart', (event) => {
  const grip = event.target.closest('[data-tangent-grip]');
  const node = grip && tangentPanelTarget(grip);
  if (!node || current().locked) return;
  const circleId = grip.closest('[data-tangent-row]').dataset.tangentRow;
  tangentRowDrag = { layerId: current().id, nodeId: node.id, circleId };
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', circleId);
});
app.addEventListener('dragend', () => {
  tangentRowDrag = null;
  app
    .querySelectorAll('[data-tangent-drop]')
    .forEach((row) => row.removeAttribute('data-tangent-drop'));
});
function tangentRowDrop(event) {
  const row = event.target.closest('[data-tangent-row]');
  const node = row && tangentPanelTarget(row);
  if (
    !node ||
    !tangentRowDrag ||
    tangentRowDrag.nodeId !== node.id ||
    tangentRowDrag.layerId !== current().id ||
    current().locked
  )
    return null;
  const targetId = row.dataset.tangentRow;
  if (targetId === tangentRowDrag.circleId) return null;
  const rect = row.querySelector('summary').getBoundingClientRect();
  return { row, node, targetId, after: event.clientY > rect.top + rect.height / 2 };
}
app.addEventListener('dragover', (event) => {
  const drop = tangentRowDrop(event);
  app
    .querySelectorAll('[data-tangent-drop]')
    .forEach((row) => row.removeAttribute('data-tangent-drop'));
  if (!drop) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
  drop.row.dataset.tangentDrop = drop.after ? 'after' : 'before';
});
app.addEventListener('drop', (event) => {
  const drop = tangentRowDrop(event);
  if (!drop) return;
  event.preventDefault();
  const circleIds = drop.node.tangentCircleIds.filter((id) => id !== tangentRowDrag.circleId);
  const index = circleIds.indexOf(drop.targetId);
  circleIds.splice(index + (drop.after ? 1 : 0), 0, tangentRowDrag.circleId);
  tangentRowDrag = null;
  commandChange('reorder-tangent-circles', { nodeId: drop.node.id, circleIds });
});

function beginTangentCircleDrag(event, handle, stage) {
  const active = selectedNode();
  if (active?.type !== 'Tangent Path' || active.id !== handle.dataset.tangentNodeId) return;
  const { tangentId: id, tangentHandle: kind } = handle.dataset;
  stage.focus({ preventScroll: true });
  const node = selectedNode();
  if (node?.id !== active.id || !node.tangentCircleIds.includes(id)) return;
  chooseTangentCircle(node, id);
  const key = tangentCircleKey(id, kind);
  const q = node.params[key];
  if (current().locked || q.locked || q.source || q.expression) return;
  const rows = tangentCanvasRows(node, renderEvaluation);
  const row = rows.find((item) => item.id === id);
  if (!row) return;
  drag = {
    type: 'tangent-circle',
    pointerId: event.pointerId,
    capture: stage,
    start: canvasPoint(event),
    startClient: [event.clientX, event.clientY],
    target: { kind: 'parameter', layerId: current().id, nodeId: node.id, key },
    row,
    others: rows.filter((item) => item.evaluated && item.id !== id),
    kind,
  };
  if (!capturePointer(stage, event.pointerId)) cancelInteraction();
}

function moveTangentCircle(event) {
  const d = drag;
  if (
    !d.gesture &&
    Math.hypot(event.clientX - d.startClient[0], event.clientY - d.startClient[1]) < 2
  )
    return;
  const position = canvasPoint(event);
  const { row } = d;
  const tolerance = 6 / canvasScale();
  const snap = guideSettings(history.doc).snap && !event.altKey;
  let value;
  d.snapGuide = null;
  if (d.kind === 'center') {
    const proposed = row.center.map(
      (coordinate, axis) => coordinate + position[axis] - d.start[axis],
    );
    const result = snap
      ? snapTangentCircleCenter(proposed, row, d.others, tolerance)
      : { center: proposed };
    d.snapGuide = result.guide;
    value = result.center;
  } else {
    const fromCenter = (point) => Math.hypot(point[0] - row.center[0], point[1] - row.center[1]);
    const proposed = row.radius + fromCenter(position) - fromCenter(d.start);
    if (!(proposed > 0)) return;
    const result = snap
      ? snapTangentCircleRadius(proposed, row, d.others, tolerance)
      : { radius: proposed };
    d.snapGuide = result.guide;
    value = result.radius;
  }
  if (updateCanvasGesture(d.target, { value })) updateCanvas(true);
}

function gradientHandleContext(layer = displayLayer()) {
  if (penDraft || characterEdit || canvasTextEdit) return null;
  if (!['select', 'direct'].includes(tool)) return null;
  if (!layer || !layerShown(layer)) return null;
  const artworkSelected =
    artworkTarget === layer.id && artworkSelection.size === 1 && artworkSelection.has(layer.id);
  const selectedNodeId =
    !artworkTarget && selection.size === 1 && selection.has(selected) ? selected : null;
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
// Keep visible parameter fields synchronized while a gradient handle previews
// in the detached gesture document. Node cards and Quick Properties both use
// the same `.field[data-node][data-key]` contract.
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
// Keep visible parameter fields synchronized while a rectangle corner handle
// previews in the detached gesture document. Node cards and Quick Properties
// both use the same `.field[data-node][data-key]` contract.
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
  if (penDraft || characterEdit || canvasTextEdit) return null;
  if (!['select', 'direct'].includes(tool)) return null;
  if (!layer || !layerShown(layer)) return null;
  const artworkSelected =
    artworkTarget === layer.id && artworkSelection.size === 1 && artworkSelection.has(layer.id);
  const selectedNodeId =
    !artworkTarget && selection.size === 1 && selection.has(selected) ? selected : null;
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
const cornerRadiusText = (value) => String(Number(Number(value).toFixed(2)));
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
  } else if (drag?.type === 'corner-handle' && drag.nodeId === resolved.nodeId) {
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
  if (canvasTextEdit) return canvasTextOverlay(result);
  if (characterEdit) return characterOverlay(result);
  const gradient = gradientOverlay();
  if (artworkTarget) {
    return (
      [...artworkSelection]
        .map((id) => {
          const l = history.doc.layers.find((l) => l.id === id);
          if (!l || !layerShown(l)) return '';
          const r = id === activeLayer ? result : evaluate(l, fonts, history.doc.imageAssets);
          if (!r.path || (r.path.kind !== 'image' && !r.path.contours.some((c) => c.points.length)))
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
    if (tool === 'pen') return '';
    const doc = displayDocument();
    return tangentCanvasOverlay(n, result, {
      selectedId: selectedTangentCircle(n),
      scale: canvasScale(),
      locked: current().locked,
      width: doc.width,
      height: doc.height,
      snap: drag?.type === 'tangent-circle' ? drag.snapGuide : null,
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
  if (['Composition Reference', 'SVG'].includes(n.type) || (n.type === 'Transform' && n.paintMode))
    return (
      `<path class="guide" d="${esc(pathData(path))}" stroke-dasharray="5 4"/>` +
      nodeStageMoveMarker(n, path) +
      (n.type === 'Transform' ? transformOverlay(n, result) : '')
    );
  if (outputType(n) !== 'Path') return '';
  let out =
    tool === 'direct'
      ? `<path class="guide" d="${esc(pathData(path))}" stroke-dasharray="5 4"/>`
      : `<path class="node-stage-hit" data-node-stage-move="${n.id}" data-node-stage-layer="${current().id}" d="${esc(pathData(path))}"/><path class="guide" d="${esc(pathData(path))}" stroke-dasharray="5 4"/>` +
        nodeStageMoveMarker(n, path);
  const insertionPreview =
    drag?.type === 'path-insert'
      ? !drag.cancelled && drag.payload.nodeId === n.id
        ? drag
        : null
      : tool === 'pen' &&
          !penDraft &&
          penSegmentHover?.nodeId === n.id &&
          penSegmentHover.revision === session.state.expectedRevision
        ? penSegmentHover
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
        ...[pointFocus, pointHover].filter((t) => t?.nodeId === n.id).map((t) => t.pointId),
      ];
    for (const target of pointControlTargets(path, scale, focused)) {
      const [x, y] = target.position,
        key = target.key,
        selected =
          selectedPointIds(n).includes(target.pointId) ||
          (pointFocus?.nodeId === n.id && pointFocus?.pointId === target.pointId);
      const attrs = `data-point="${target.pointId}"${key === 'position' ? '' : ` data-handle="${key}"`}`;
      if (key !== 'position') {
        const p = path.contours.flatMap((c) => c.points).find((p) => p.id === target.pointId);
        out += `<line class="guide" x1="${p.position[0]}" y1="${p.position[1]}" x2="${x}" y2="${y}"/>`;
      }
      out += `<circle class="point-hit" ${attrs} cx="${x}" cy="${y}" r="${target.radius / scale}"/><circle class="${key === 'position' ? 'vertex' : 'handle'} point-marker ${selected ? 'active' : ''}" ${attrs} cx="${x}" cy="${y}" r="${(key === 'position' ? 3 : 2.5) / scale}"><title>${key === 'position' ? 'Point' : key} · ${target.pointId}</title></circle>`;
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
  if (penDraft || (path.kind !== 'image' && !path.contours?.some((c) => c.points.length)))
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
let penSegmentHover = null;
let pointFocus = null,
  pointHover = null,
  pointSelection = { nodeId: null, ids: new Set() };
function selectedPointIds(n) {
  return pointSelection.nodeId === n?.id ? [...pointSelection.ids] : [];
}
function selectPointTarget(n, target, event) {
  cancelPointDelta();
  if (target.key !== 'position') {
    refreshPointPanels();
    return true;
  }
  if (pointSelection.nodeId !== n.id) pointSelection = { nodeId: n.id, ids: new Set() };
  if (event.shiftKey && pointSelection.ids.has(target.pointId)) {
    pointSelection.ids.delete(target.pointId);
    pointFocus = null;
    pointPanelViews.set(n.id, { ...pointPanelViews.get(n.id), all: false, page: 0 });
    refreshPointPanels();
    updateCanvas(true);
    return false;
  }
  if (!event.shiftKey && !pointSelection.ids.has(target.pointId)) pointSelection.ids.clear();
  pointSelection.ids.add(target.pointId);
  followPointPanelTarget(n, target.pointId);
  refreshPointPanels();
  updateCanvas(true);
  return true;
}
let canvasFrame = null;
function updateCanvas(immediate = false) {
  if (immediate) {
    if (canvasFrame !== null) window.cancelAnimationFrame(canvasFrame);
    drawCanvas();
  } else if (canvasFrame === null) canvasFrame = requestAnimationFrame(drawCanvas);
}
function drawCanvas() {
  canvasFrame = null;
  const svg = document.querySelector('.artboard');
  if (!svg) return;
  const display = displayDocument(),
    fonts = resolveFonts(display, { ...activeFonts(), ...(variablePreviewFonts || {}) }),
    l =
      penDraft?.layer ||
      display.layers.find((layer) => layer.id === activeLayer) ||
      display.layers[0];
  if (drag?.before) {
    try {
      assertClosedOffsetChange(
        l,
        drag.before.layers.find((x) => x.id === l.id),
        fonts,
        display.imageAssets,
        fonts,
        display,
        drag.before,
      );
    } catch (error) {
      cancelInteraction();
      notify(error.message, true);
      return;
    }
  }
  const r = evaluate(l, fonts, display.imageAssets, display),
    nextMeasureBounds = new Map();
  svg.innerHTML =
    gridOverlay() +
    canvasLayers(display)
      .filter((x) => layerShown(x))
      .map((x) => {
        const value = x === l ? r : evaluate(x, fonts, display.imageAssets, display);
        if (
          value.path &&
          (value.path.kind === 'image' ||
            value.path.contours.some((contour) => contour.points.length))
        )
          try {
            const rect = boundsFromPathBounds(pathBounds(value.path));
            if ([rect.x, rect.y, rect.width, rect.height].every(Number.isFinite))
              nextMeasureBounds.set(x.id, rect);
          } catch {
            // Ignore unmeasurable preview geometry.
          }
        return value.path ? layerShape(x, value.path) : '';
      })
      .join('') +
    guidesOverlay() +
    canvasOverlay(artworkTarget ? undefined : l.nodes.find((node) => node.id === selected), r);
  measureBoundsByLayer = nextMeasureBounds;
  renderEvaluation = r;
  if (drag?.type === 'repeater-angle') {
    const context = repeaterAngleContext(drag.capture);
    if (context && (context.q.source || context.q.expression)) {
      let result;
      try {
        result = formatParameterResult(r.parameterValue(context.n.id, 'rotation'));
      } catch {
        result = '— Cannot evaluate';
      }
      for (const row of app.querySelectorAll('.field[data-node][data-key="rotation"]')) {
        if (row.dataset.node !== context.n.id) continue;
        const output = row.querySelector('.parameter-result');
        if (output)
          output.textContent = `${context.q.source ? 'Connected result' : 'Result'} · ${result}`;
      }
    }
  }
  updateViewers(app, viewerState, display, fonts, new Map([[l.id, r]]));
  sizePositionHandle();
  positionCharacterFloating();
  positionCanvasTextEditor();
}
function sizePositionHandle() {
  document
    .querySelector('.position-marker-size')
    ?.setAttribute('transform', `scale(${1 / canvasScale()})`);
}
const CANVAS_LIMITS = [0.00001, 8],
  GRAPH_LIMITS = [0.05, 2];
function zoomLabel(scale) {
  return `${Number((scale * 100).toFixed(scale < 0.01 ? 3 : scale < 0.1 ? 1 : 0))}%`;
}
// Session UI only: do not serialize this preference or put it in Undo history.
let graphPanJoystick = null,
  graphPanJoystickVisible = true;
function mountGraphPanJoystick() {
  const container = document.querySelector('.graph-toolbar'),
    toggle = container?.querySelector('.boundary-toggle'),
    viewport = document.querySelector('.graph-scroll');
  if (!toggle || !viewport || graphPanJoystick?.element.parentElement === container) return;
  graphPanJoystick?.destroy();
  let intent = null,
    observed = null;
  graphPanJoystick = createGraphPanJoystick({
    visible: graphPanJoystickVisible,
    container,
    viewport,
    canPan: () =>
      !navigationBusy(false) &&
      !documents.hasDraft() &&
      !canvasTextEdit &&
      !sourcePicker &&
      !penDraft &&
      !nameEdit &&
      !variableAction &&
      !editingControl(document.activeElement) &&
      !document.querySelector('dialog[open], .node-context-menu, .command-menu[open]'),
    pan(delta) {
      const current = [viewport.scrollLeft, viewport.scrollTop];
      if (!observed || current.some((value, axis) => value !== observed[axis])) intent = current;
      // Move the viewport toward the knob; visible content travels the other way.
      // Retain fractional intent even on browsers rounding native scroll offsets.
      intent = intent.map((value, axis) => Math.max(0, value + delta[axis]));
      if (
        intent[0] + viewport.clientWidth > viewport.scrollWidth ||
        intent[1] + viewport.clientHeight > viewport.scrollHeight
      )
        updateGraphBounds(intent);
      viewport.scrollLeft = intent[0];
      viewport.scrollTop = intent[1];
      observed = [viewport.scrollLeft, viewport.scrollTop];
      if (observed.some((value, axis) => value !== current[axis])) updateGraphOverview(false);
    },
  });
  toggle.after(graphPanJoystick.element);
}
function updateNavigation() {
  mountGraphPanJoystick();
  updateGraphOverview();
  updateLayerDeletionControls();
  for (const [view, value, limits, prefix] of [
    ['canvas', zoom, CANVAS_LIMITS, ''],
    ['graph', graphZoom, GRAPH_LIMITS, 'graph-'],
  ]) {
    const output = document.querySelector(`[data-zoom="${view}"]`);
    if (output) {
      output.textContent = zoomLabel(value);
      output.title = `${view === 'canvas' ? 'Artboard' : 'Node graph'} actual scale · ${limits[0] * 100}–${limits[1] * 100}%`;
    }
    const minus = document.querySelector(`[data-action="${prefix}zoom-out"]`),
      plus = document.querySelector(`[data-action="${prefix}zoom-in"]`);
    if (minus) minus.disabled = value <= limits[0];
    if (plus) plus.disabled = value >= limits[1];
  }
  const fitSelection = document.querySelector('[data-action="graph-fit-selection"]');
  if (fitSelection) {
    fitSelection.disabled = !selection.size;
    fitSelection.title = selection.size
      ? 'Fit selected nodes (Shift+2)'
      : 'Select a node to fit selection';
  }
  for (const [selector, type] of [
    ['.canvas-stage', 'pan'],
    ['.graph-scroll', 'graph-pan'],
  ]) {
    const viewport = document.querySelector(selector);
    viewport?.classList.toggle('pan-ready', space && !navigationBusy());
    viewport?.classList.toggle('panning', drag?.type === type);
  }
}
function fitCanvas() {
  const stage = document.querySelector('.canvas-stage'),
    svg = document.querySelector('.artboard');
  if (!stage || !svg) return;
  // Fit follows viewport resize; manual zoom keeps its real scale and center world point.
  if (canvasFit && stage.clientWidth && stage.clientHeight)
    zoom = fitScale(history.doc, [stage.clientWidth, stage.clientHeight], 35, CANVAS_LIMITS).scale;
  const shownDoc = displayDocument();
  svg.setAttribute('viewBox', `0 0 ${shownDoc.width} ${shownDoc.height}`);
  const oldWidth = svg.style.width,
    oldHeight = svg.style.height;
  svg.style.width = shownDoc.width * zoom + 'px';
  svg.style.height = shownDoc.height * zoom + 'px';
  // Compare CSSOM-normalized values so float serialization cannot turn a pan into a redraw.
  const scaleChanged = svg.style.width !== oldWidth || svg.style.height !== oldHeight;
  svg.style.transform = `translate(${pan[0]}px,${pan[1]}px)`;
  updateAngledGridView(stage, svg);
  sizePositionHandle();
  positionCharacterFloating();
  positionCanvasTextEditor();
  updateNavigation();
  // Keep screen-sized handles and their hit targets atomic with the new view scale.
  // Only the SVG changes; graph/input drafts and focus stay intact.
  clearMeasureHover();
  if ((selectedNode() || artworkTarget) && scaleChanged) updateCanvas(true);
}
function zoomCanvas(next, clientX, clientY) {
  const r = document.querySelector('.artboard').getBoundingClientRect();
  next = Math.max(CANVAS_LIMITS[0], Math.min(CANVAS_LIMITS[1], next));
  const center = [r.left + r.width / 2, r.top + r.height / 2];
  // A toolbar zoom anchors the viewport center, including the stage's unequal padding.
  const anchor =
    clientX === undefined ? pan.map((v) => -v) : [clientX - center[0], clientY - center[1]];
  pan = anchoredPan(pan, anchor, next / zoom);
  canvasFit = false;
  zoom = next;
  fitCanvas();
}
function fitArtboard() {
  canvasFit = true;
  pan = [0, 0];
  fitCanvas();
}
// Disclosures change card geometry without changing authored graph state.
app.addEventListener(
  'toggle',
  (event) => {
    if (
      event.target.matches?.(
        '.node-actions-menu, .field-source-picker, .parameter-expression, .tangent-circle-row',
      )
    )
      requestAnimationFrame(drawWires);
  },
  true,
);
let wireDrawPending = false;
function scheduleWireDraw() {
  if (wireDrawPending) return;
  wireDrawPending = true;
  requestAnimationFrame(() => {
    wireDrawPending = false;
    drawWires();
  });
}
function drawWires() {
  updateGraphOverview();
  let graph = document.querySelector('.graph'),
    svg = document.querySelector('.wires');
  if (!graph) return;
  const nodes = current().nodes,
    repeaters = new Set(
      nodes.filter((node) => node.type === 'Geometry Repeater').map((node) => node.id),
    );
  let rect = graph.getBoundingClientRect(),
    html = '',
    fields,
    cardBounds;
  for (const n of nodes)
    for (const [key, q] of parameters(n)) {
      if (!q.source) continue;
      // Reuse target discovery only within this draw. Structural/field changes
      // are resolved afresh next time; duplicate addresses retain find-first.
      if (!fields) {
        fields = new Map();
        for (const el of graph.querySelectorAll('.field')) {
          const id = el.dataset.node,
            key = el.dataset.key;
          if (!fields.has(id)) fields.set(id, new Map());
          const nodeFields = fields.get(id);
          if (!nodeFields.has(key)) nodeFields.set(key, el);
        }
      }
      let from = graph.querySelector(
          `[data-source="${q.source}"]${q.sourcePort ? `[data-source-port="${q.sourcePort}"]` : ':not([data-source-port])'}`,
        ),
        to = fields.get(n.id)?.get(key)?.querySelector('.input');
      if (!from || !to) continue;
      const fromAnchor = resolvePortAnchor(from, 'output'),
        toAnchor = resolvePortAnchor(to, 'input');
      if (!fromAnchor || !toAnchor) continue;
      let [x, y] = graphAnchor(rect, graphZoom, fromAnchor),
        [xx, yy] = graphAnchor(rect, graphZoom, toAnchor);
      let cards;
      if (repeaters.has(n.id) || repeaters.has(q.source)) {
        cardBounds ??= new Map(
          [...graph.querySelectorAll('.node')].map((card) => [
            card.dataset.id,
            {
              left: card.offsetLeft,
              top: card.offsetTop,
              right: card.offsetLeft + card.offsetWidth,
              bottom: card.offsetTop + card.offsetHeight,
            },
          ]),
        );
        const prior = cardBounds.get(q.source),
          next = cardBounds.get(n.id);
        if (prior && next)
          cards = [
            prior,
            next,
            ...[...cardBounds.values()].filter((box) => box !== prior && box !== next),
          ];
      }
      html += `<path class="wire" data-wire-source="${esc(q.source)}" data-wire-target="${esc(n.id)}" data-wire-key="${esc(key)}"${q.sourcePort ? ` data-wire-port="${esc(q.sourcePort)}"` : ''} marker-end="url(#graph-wire-direction)" d="${graphWirePath([x, y], [xx, yy], cards)}"/>`;
    }
  if (wiring?.pointer) {
    const target = wiring.disconnect && current().nodes.find((n) => n.id === wiring.node);
    const q = target ? parameter(target, wiring.key) : null;
    const source = q?.source || wiring.source,
      port = q?.sourcePort || wiring.port;
    const from = graph.querySelector(
      `[data-source="${source}"]${port ? `[data-source-port="${port}"]` : ':not([data-source-port])'}`,
    );
    if (from) {
      const fromAnchor = resolvePortAnchor(from, 'output');
      if (fromAnchor) {
        const [x, y] = graphAnchor(rect, graphZoom, fromAnchor);
        const [xx, yy] = graphAnchor(rect, graphZoom, {
          x: wiring.pointer[0],
          y: wiring.pointer[1],
        });
        html += `<path class="wire wire-preview" d="M${x},${y} C${x + 80},${y} ${xx - 80},${yy} ${xx},${yy}"/>`;
      }
    }
  }
  const direction =
    '<defs><marker id="graph-wire-direction" viewBox="0 0 9 8" markerWidth="9" markerHeight="8" markerUnits="userSpaceOnUse" refX="13" refY="4" orient="auto" overflow="visible"><path d="M1 1L8 4L1 7Z" fill="#507080"/></marker></defs>';
  svg.innerHTML = html ? direction + html : '';
}
app.addEventListener(
  'scroll',
  (e) => {
    if (e.target.matches('.graph-scroll')) {
      updateGraphOverview(false);
      if (wiring) drawWires();
      else scheduleWireDraw();
    }
  },
  true,
);
function updateGraphBounds(requiredScroll = null) {
  const viewport = document.querySelector('.graph-scroll');
  requiredScroll ||= viewport ? [viewport.scrollLeft, viewport.scrollTop] : null;
  const graph = document.querySelector('.graph');
  if (!graph) return;
  const nodes = [...graph.querySelectorAll('.node')];
  graph.style.width =
    Math.max(
      2400,
      requiredScroll
        ? (Math.max(0, requiredScroll[0]) + document.querySelector('.graph-scroll').clientWidth) /
            graphZoom
        : 0,
      ...nodes.map((el) => el.offsetLeft + el.offsetWidth + 80),
    ) + 'px';
  graph.style.height =
    Math.max(
      1600,
      requiredScroll
        ? (Math.max(0, requiredScroll[1]) + document.querySelector('.graph-scroll').clientHeight) /
            graphZoom
        : 0,
      ...nodes.map((el) => el.offsetTop + el.offsetHeight + 100),
    ) + 'px';
  // Scale the rendered graph without relaying inherited CSS zoom through every
  // control. The outer space owns scroll extents, including both 16px margins.
  graph.style.transform = `scale(${graphZoom})`;
  graph.style.left = 16 * graphZoom + 'px';
  graph.style.top = (16 + graphFitInset) * graphZoom + 'px';
  const space = graph.parentElement;
  space.style.width = (parseFloat(graph.style.width) + 32) * graphZoom + 'px';
  space.style.height = (parseFloat(graph.style.height) + 32 + graphFitInset) * graphZoom + 'px';
}
function freePosition(type) {
  const measurements = {};
  for (const el of document.querySelectorAll('.graph .node'))
    measurements[el.dataset.id] = { width: el.offsetWidth, height: el.offsetHeight };
  return findFreeNodePosition(current().nodes, measurements, {
    width: 264,
    height: type === 'Curve' ? 520 : 260,
  });
}
// Source navigation is editor-local. It never dispatches a document command.
function sourceRoot() {
  const l = current();
  const id =
    artworkTarget && artworkSelection.size === 1
      ? l.output
      : !artworkTarget && selection.size === 1 && selection.has(selected)
        ? selected
        : null;
  const n = l.nodes.find((item) => item.id === id);
  return n && ['Path', 'PaintedPath'].includes(outputType(n))
    ? { documentEpoch: sourceEpoch, layerId: l.id, nodeId: n.id, port: undefined }
    : null;
}
function sameSourceRoot(a, b) {
  return (
    a &&
    b &&
    a.documentEpoch === b.documentEpoch &&
    a.layerId === b.layerId &&
    a.nodeId === b.nodeId &&
    a.port === b.port
  );
}
function controlHasUncommittedValue(control) {
  if (hslPicker.element?.contains(control)) return hslPicker.hasDraft;
  if (control.matches('select')) {
    const options = [...control.options];
    if (control.multiple)
      return options.some((option) => option.selected !== option.hasAttribute('selected'));
    const initial =
      options.filter((option) => option.hasAttribute('selected')).at(-1) ||
      options.find((option) => !option.disabled && !option.parentElement?.disabled);
    return control.value !== (initial?.value ?? '');
  }
  if (control.matches('input[type="checkbox"],input[type="radio"]'))
    return control.checked !== control.hasAttribute('checked');
  if (control.matches('input,textarea'))
    return control.value !== control.defaultValue || !!control.validity?.badInput;
  return true;
}
function sourceNavigationBusy(
  allowedDialog = null,
  allowedAction = null,
  allowCleanControl = false,
) {
  // Source navigation normally requires leaving even a clean control. Tab switching
  // may leave a clean control, but must check dirty values before pointerdown blurs it.
  const activeControl = editingControl(document.activeElement);
  return !!(
    navigationBusy() ||
    penDraft ||
    nameEdit ||
    canvasTextEdit ||
    editorPicker ||
    (variableAction && variableAction !== allowedAction) ||
    session.hasGesture ||
    session.hasTextComposition ||
    layoutDraft ||
    gridOpacityDraft ||
    [...document.querySelectorAll('dialog[open]')].some((dialog) => dialog !== allowedDialog) ||
    (activeControl &&
      !allowedDialog?.contains(document.activeElement) &&
      (!allowCleanControl || controlHasUncommittedValue(activeControl))) ||
    [...textDrafts.values()].some((draft) => draft.state.changed)
  );
}

function colorUseNavigationBusy(
  allowedDialog = null,
  allowedAction = null,
  allowCleanControl = false,
) {
  const pendingRemaps = new Set(
    [...remapBatches].filter(([, batch]) => batch.selected.size).map(([id]) => id),
  );
  const hasOwnedRemap =
    pendingRemaps.size > 0 &&
    history.doc.layers.some((layer) =>
      layer.nodes.some((node) => node.type === 'Path Remap' && pendingRemaps.has(node.id)),
    );
  return !!(
    sourceNavigationBusy(allowedDialog, allowedAction, allowCleanControl) ||
    documents.hasDraft() ||
    sharedColors.editing ||
    (hslPicker.element && (!allowCleanControl || hslPicker.hasDraft)) ||
    (pointSpacingDraft &&
      current().nodes.some((node) => node.id === pointSpacingDraft.nodeId) &&
      pointAlignmentActions.get(pointSpacingDraft.nodeId)?.token === pointSpacingDraft.token) ||
    session.hasTextDrafts ||
    hasOwnedRemap
  );
}

function openDirectColorUses(slotId, anchor) {
  if (colorUseNavigationBusy())
    throw Error('Finish or cancel the current edit before finding color uses');
  const owner = session,
    envelope = session.state,
    revision = session.projectRevision,
    generation = documents.generation,
    project = session.projectSnapshot(),
    slot = project.colorSlots?.find((entry) => entry.id === slotId),
    uses = directSharedColorUses(project, slotId);
  const dialog = document.createElement('dialog');
  dialog.className = 'shared-color-uses-dialog';
  dialog.setAttribute('aria-labelledby', 'shared-color-uses-heading');
  dialog.innerHTML =
    '<h2 id="shared-color-uses-heading"></h2><ul data-color-uses-list></ul><output role="status" data-color-uses-status></output><div class="shared-color-uses-paging"><button type="button" data-color-uses-previous>Previous</button><span data-color-uses-page></span><button type="button" data-color-uses-next>Next</button></div><footer><button type="button" data-color-uses-close>Close</button></footer>';
  dialog.querySelector('h2').textContent = `Direct uses · ${slot.name}`;
  const list = dialog.querySelector('[data-color-uses-list]'),
    status = dialog.querySelector('[data-color-uses-status]'),
    previous = dialog.querySelector('[data-color-uses-previous]'),
    next = dialog.querySelector('[data-color-uses-next]'),
    pageLabel = dialog.querySelector('[data-color-uses-page]'),
    paging = dialog.querySelector('.shared-color-uses-paging');
  let page = 0,
    navigating = null;
  const pageSize = 100;
  async function goTo(use) {
    if (navigating) return;
    let request;
    try {
      if (
        session !== owner ||
        documents.generation !== generation ||
        session.projectRevision !== revision ||
        session.state.sessionId !== envelope.sessionId ||
        session.state.expectedRevision !== envelope.expectedRevision ||
        colorUseNavigationBusy(dialog)
      )
        throw Error('The project or current edit changed. Close and find uses again.');
      const target = () => {
        const currentProject = session.projectSnapshot(),
          composition = currentProject.compositions.find((entry) => entry.id === use.compositionId),
          layer = composition?.layers.find((entry) => entry.id === use.layerId),
          node = layer?.nodes.find((entry) => entry.id === use.nodeId),
          parameter = node?.params?.[use.key];
        if (
          !currentProject.colorSlots?.some((entry) => entry.id === slotId) ||
          parameter?.type !== 'Color' ||
          parameter.colorSlotId !== slotId
        )
          throw Error('This direct use is no longer available. Close and find uses again.');
        return { composition, layer, node };
      };
      let { composition, layer, node } = target();
      const view = () =>
          JSON.stringify([
            activeLayer,
            selected,
            [...selection],
            artworkTarget,
            [...artworkSelection],
          ]),
        originalView = view();
      request = { interactionEpoch: compositionInteractionEpoch };
      navigating = request;
      if (session.activeCompositionId !== composition.id) {
        const switching = switchActiveComposition(composition.id, {
          allowedDialog: dialog,
          isCurrent: () => navigating === request && dialog.open && view() === originalView,
        });
        if (switching && typeof switching.then === 'function') {
          request.action = variableAction;
          if (!(await switching)) {
            if (navigating === request) navigating = null;
            return;
          }
        }
      }
      if (
        navigating !== request ||
        !dialog.open ||
        session !== owner ||
        documents.generation !== generation ||
        session.projectRevision !== revision ||
        compositionInteractionEpoch !== request.interactionEpoch ||
        session.activeCompositionId !== use.compositionId ||
        colorUseNavigationBusy(dialog)
      )
        throw Error('The project or current edit changed. Close and find uses again.');
      ({ composition, layer, node } = target());
      navigating = true;
      dialog.close('selected');
      activeLayer = layer.id;
      selected = node.id;
      selection = new Set([node.id]);
      artworkTarget = null;
      artworkSelection = new Set();
      sourcePicker = null;
      sourceReturn = null;
      clearSourceEditSelection();
      render();
      if (workspacePanels.active.right !== 'inspector')
        workspacePanels.select('inspector', { focus: false });
      const revealEpoch = compositionInteractionEpoch;
      requestAnimationFrame(() => {
        if (
          session !== owner ||
          documents.generation !== generation ||
          session.projectRevision !== revision ||
          session.activeCompositionId !== composition.id ||
          selected !== node.id ||
          compositionInteractionEpoch !== revealEpoch
        )
          return;
        [...document.querySelectorAll('.graph .node')]
          .find((entry) => entry.dataset.id === node.id)
          ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        const field = [...app.querySelectorAll('.inspector .field[data-node][data-key]')].find(
          (entry) => entry.dataset.node === node.id && entry.dataset.key === use.key,
        );
        if (!field) {
          app.querySelector('.inspector')?.focus({ preventScroll: true });
          notify('This color input is inactive in the current node mode.');
          return;
        }
        field.scrollIntoView({ block: 'nearest' });
        const binding = field.querySelector('[data-shared-color-binding]');
        const focusTarget =
          binding && !binding.disabled
            ? binding
            : field.querySelector('button[data-lock]:not(:disabled),button:not(:disabled)');
        if (!focusTarget) {
          field.tabIndex = -1;
          field.setAttribute('role', 'group');
          field.setAttribute('aria-label', `${node.name} ${use.key}`);
        }
        (focusTarget || field).focus({ preventScroll: true });
      });
    } catch (error) {
      if (navigating === request) navigating = null;
      if (dialog.open) status.textContent = error.message;
      else notify(error.message, true);
    }
  }
  function drawPage() {
    list.replaceChildren();
    const start = page * pageSize;
    for (const use of uses.slice(start, start + pageSize)) {
      const item = document.createElement('li'),
        button = document.createElement('button');
      button.type = 'button';
      button.textContent = use.label;
      button.addEventListener('click', () => goTo(use));
      item.append(button);
      if (use.fullNames) {
        const details = document.createElement('details'),
          summary = document.createElement('summary');
        summary.textContent = 'Full names';
        summary.setAttribute('aria-label', `Full names for ${use.label}`);
        details.append(summary);
        details.addEventListener('toggle', () => {
          if (!details.open || details.querySelector('.shared-color-use-full-names')) return;
          const content = document.createElement('div');
          content.className = 'shared-color-use-full-names';
          for (const [index, name] of use.fullNames.entries()) {
            const line = document.createElement('p'),
              heading = document.createElement('strong');
            heading.textContent = ['Composition', 'Layer', 'Node', 'Parameter'][index] + ': ';
            line.append(heading, document.createTextNode(name));
            content.append(line);
          }
          details.append(content);
        });
        item.append(details);
      }
      list.append(item);
    }
    status.textContent = uses.length ? '' : 'No direct uses.';
    paging.hidden = uses.length <= pageSize;
    previous.disabled = page === 0;
    next.disabled = start + pageSize >= uses.length;
    pageLabel.textContent = `${start + 1}–${Math.min(start + pageSize, uses.length)} / ${uses.length}`;
    list.scrollTop = 0;
  }
  previous.addEventListener('click', () => {
    if (previous.disabled) return;
    page--;
    drawPage();
    (previous.disabled ? next : previous).focus();
  });
  next.addEventListener('click', () => {
    if (next.disabled) return;
    page++;
    drawPage();
    (next.disabled ? previous : next).focus();
  });
  dialog
    .querySelector('[data-color-uses-close]')
    .addEventListener('click', () => dialog.close('cancel'));
  dialog.addEventListener('close', () => {
    const completed = navigating === true,
      action = navigating?.action;
    navigating = null;
    if (action && variableAction === action) cancelVariableAction();
    if (!completed && anchor?.isConnected) anchor.focus({ preventScroll: true });
  });
  drawPage();
  showEditorDialog(dialog);
  (list.querySelector('button') || dialog.querySelector('[data-color-uses-close]')).focus();
}
function sourceNavigationPanel() {
  const root = sourceRoot();
  if (sourcePicker && !sameSourceRoot(sourcePicker.root, root)) sourcePicker = null;
  const n = selectedNode();
  let html =
    '<section class="source-navigation" aria-label="Source editing"><h4 data-source-heading tabindex="-1">Source editing</h4>';
  if (sourceReturn) {
    html += `<button data-source-nav="back">Back: ${esc(sourceReturn.label)}</button><p>Back restores selection and graph view, not edits.</p>`;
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
  if (sourcePicker) {
    const result = sourcePicker.result;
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
function focusSourceHeading() {
  app.querySelector('[data-source-heading]')?.focus({ preventScroll: true });
}
function clearSourceEditSelection() {
  characterEdit = null;
  pointSelection = { nodeId: null, ids: new Set() };
  pointFocus = null;
  pointHover = null;
  penSegmentHover = null;
  remapBatches.clear();
  selectedGuide = null;
  snapMatches = [];
}
function sourceNavigationAction(button) {
  if (sourceNavigationBusy()) {
    notify(
      'Finish or cancel the current field edit or interaction before source navigation.',
      true,
    );
    return;
  }
  const action = button.dataset.sourceNav;
  if (action === 'cancel') {
    sourcePicker = null;
    render();
    app.querySelector('[data-source-nav="open"]')?.focus({ preventScroll: true });
    return;
  }
  if (action === 'back') {
    const ticket = sourceReturn;
    sourceReturn = null;
    sourcePicker = null;
    if (!ticket || ticket.epoch !== sourceEpoch) return;
    const l = history.doc.layers.find((item) => item.id === ticket.ui.activeLayer);
    clearSourceEditSelection();
    if (!l) {
      selected = null;
      selection.clear();
      artworkTarget = null;
      artworkSelection.clear();
      render();
      focusSourceHeading();
      notify('Return composition no longer exists.', true);
      return;
    }
    activeLayer = l.id;
    selection = new Set([...ticket.ui.selection].filter((id) => l.nodes.some((n) => n.id === id)));
    selected = l.nodes.some((n) => n.id === ticket.ui.selected) ? ticket.ui.selected : null;
    artworkSelection = new Set(
      [...ticket.ui.artworkSelection].filter((id) =>
        history.doc.layers.some((item) => item.id === id),
      ),
    );
    artworkTarget = artworkSelection.has(ticket.ui.artworkTarget) ? ticket.ui.artworkTarget : null;
    // Conservative correspondence boundary: any committed edit invalidates old point/character scopes.
    if (ticket.doc === history.doc) {
      characterEdit = ticket.ui.characterEdit;
      selectedGuide = ticket.ui.selectedGuide;
      for (const [id, batch] of ticket.ui.remapBatches) remapBatches.set(id, batch);
      pointSelection = ticket.points;
      pointFocus = ticket.pointFocus;
    }
    graphZoom = ticket.graphZoom;
    graphFitInset = ticket.graphFitInset ?? 0;
    render();
    const viewport = app.querySelector('.graph-scroll');
    const scroll = ticket.center.map((value, axis) =>
      Math.max(0, value * graphZoom - (axis ? viewport.clientHeight : viewport.clientWidth) / 2),
    );
    updateGraphBounds(scroll);
    viewport.scrollLeft = scroll[0];
    viewport.scrollTop = scroll[1];
    app.querySelector('.inspector').scrollTop = ticket.inspectorScroll;
    focusSourceHeading();
    notify(
      selected || artworkTarget
        ? 'Returned. Source edits are retained.'
        : 'Returned; original selection no longer exists.',
    );
    return;
  }
  const root = sourceRoot();
  if (!root) return;
  if (action === 'open') {
    sourcePicker = {
      root,
      doc: history.doc,
      result: queryShapeSources(history.doc, root, session.state.expectedRevision),
    };
    render();
    return;
  }
  if (action !== 'enter' || !sourcePicker || !sameSourceRoot(root, sourcePicker.root)) return;
  if (
    sourcePicker.doc !== history.doc ||
    sourcePicker.result.revision !== session.state.expectedRevision
  ) {
    sourcePicker = {
      root,
      doc: history.doc,
      result: queryShapeSources(history.doc, root, session.state.expectedRevision),
    };
    render();
    notify('Sources changed. Review the refreshed list and choose again.');
    return;
  }
  const fresh = queryShapeSources(history.doc, root, session.state.expectedRevision);
  const candidate = fresh.candidates.find((item) => item.nodeId === button.dataset.sourceId);
  if (!candidate) {
    sourcePicker.result = fresh;
    render();
    notify('Source is no longer available.', true);
    return;
  }
  if (!sourceReturn) {
    const viewport = app.querySelector('.graph-scroll');
    sourceReturn = {
      epoch: sourceEpoch,
      doc: history.doc,
      ui: selectionSnapshot(true),
      points: structuredClone(pointSelection),
      pointFocus: structuredClone(pointFocus),
      graphZoom,
      graphFitInset,
      center: [
        (viewport.scrollLeft + viewport.clientWidth / 2) / graphZoom,
        (viewport.scrollTop + viewport.clientHeight / 2) / graphZoom,
      ],
      inspectorScroll: app.querySelector('.inspector').scrollTop,
      label: artworkTarget
        ? 'Artwork'
        : nodeDisplayName(current().nodes.find((item) => item.id === root.nodeId)),
    };
  }
  sourcePicker = null;
  selected = candidate.nodeId;
  selection = new Set([selected]);
  artworkTarget = null;
  artworkSelection = new Set();
  clearSourceEditSelection();
  render();
  app.querySelector('.inspector').scrollTop = 0;
  focusSourceHeading();
  // Do not expand authored collapsed cards, change Output, or bind a Viewer.
  const destination = selected,
    epoch = sourceEpoch;
  requestAnimationFrame(() => {
    if (epoch !== sourceEpoch || selected !== destination) return;
    [...app.querySelectorAll('.node')]
      .find((el) => el.dataset.id === destination)
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
}
app.addEventListener(
  'pointerdown',
  (event) => {
    if (!event.target.closest?.('[data-source-nav],[data-shared-color-uses]')) return;
    if (
      event.target.closest?.('[data-shared-color-uses]')
        ? colorUseNavigationBusy()
        : sourceNavigationBusy()
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      notify(
        'Finish or cancel the current field edit or interaction before source navigation.',
        true,
      );
    }
  },
  true,
);

// A prevented pointerdown can still be followed by click. Do not let that
// click redraw away the field whose draft blocked navigation.
app.addEventListener(
  'click',
  (event) => {
    if (!event.target.closest?.('[data-shared-color-uses]') || !colorUseNavigationBusy()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    notify(
      'Finish or cancel the current field edit or interaction before source navigation.',
      true,
    );
  },
  true,
);

app.addEventListener(
  'keydown',
  (event) => {
    if (
      event.key !== 'Escape' ||
      event.isComposing ||
      composing ||
      !sourcePicker ||
      !event.target.closest?.('.source-navigation')
    )
      return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const cancel = app.querySelector('[data-source-nav="cancel"]');
    if (cancel) sourceNavigationAction(cancel);
  },
  true,
);

function revealNode(id) {
  requestAnimationFrame(() =>
    document
      .querySelector(`.node[data-id="${id}"]`)
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' }),
  );
}
function addNode(type, envelope = session.state, layerId = current().id) {
  const result = commandChange(
    'create-node',
    { layerId, nodeType: type, position: freePosition(type) },
    `Added ${type}`,
    true,
    envelope,
  );
  if (result) {
    selected = result.nodeId;
    selection = new Set([selected]);
    artworkTarget = null;
    artworkSelection = new Set();
    render();
    revealNode(selected);
  }
  return result;
}

function openNodePicker() {
  if (current().locked) {
    notify('Composition is locked. Unlock it or select another Composition.', true);
    return;
  }
  if (
    editorPicker ||
    document.querySelector('dialog[open]') ||
    navigationBusy() ||
    penDraft ||
    nameEdit
  )
    return;
  const envelope = session.state,
    layerId = current().id;
  editorPicker = openSearchPanel({
    title: 'ノードを追加',
    action: '追加',
    context: `作成先: ${current().name}`,
    categories: nodePickerItems(definitions).some((item) => item.categoryId === 'uncategorized')
      ? [...nodeCategories, { id: 'uncategorized', label: '未分類' }]
      : nodeCategories,
    items: nodePickerItems(definitions, nodeTypeLabel),
    filterItems: searchNodeItems,
    fallbackFocus: () => document.querySelector('.graph-scroll')?.focus({ preventScroll: true }),
    onCommit(item) {
      if (!item || !editorPicker || editorPicker.closed) return;
      const picker = editorPicker;
      if (
        current().id !== layerId ||
        current().locked ||
        penDraft ||
        navigationBusy() ||
        nameEdit
      ) {
        picker.status(
          '作成先または編集状態が変わりました。閉じてから再度追加してください。',
          false,
        );
        return;
      }
      editorPicker = null;
      picker.close();
      if (addNode(item.id, envelope, layerId))
        document.querySelector('.graph-scroll')?.focus({ preventScroll: true });
    },
    onCancel() {
      editorPicker = null;
    },
  });
}

const FONT_FAVORITES_KEY = 'nect.font-favorites.v1';
function fontFavorites() {
  try {
    const value = JSON.parse(localStorage.getItem(FONT_FAVORITES_KEY) || '[]');
    return new Set(Array.isArray(value) ? value.filter((item) => typeof item === 'string') : []);
  } catch {
    return new Set();
  }
}
function openFontPicker(control, query = '') {
  if (
    editorPicker ||
    document.querySelector('dialog[open]') ||
    current().locked ||
    navigationBusy() ||
    penDraft ||
    variableAction
  )
    return;
  document.activeElement?.blur();
  const context = control.dataset.characterStyle === 'font' ? characterContext() : null;
  const nodeId = context?.n.id || control.dataset.changeFont || control.dataset.font;
  if (!nodeId || (context && (!context.typographySelected.length || context.typographyReason)))
    return;
  if (osTextDrafts.has(nodeId)) {
    notify('Apply or cancel the Text edit first', true);
    return;
  }
  if (!flushArrangementText(nodeId)) return;
  const source = current().nodes.find((n) => n.id === nodeId);
  if (source?.type !== 'Text' || source.locked || source.bypassed) {
    notify('Select an unlocked enabled Text', true);
    return;
  }
  const owner = session,
    envelope = owner.state,
    layerId = current().id;
  const selectedAtOpen = selected,
    documentAtOpen = readDocument(),
    generation = documents.generation;
  const characterIds = context ? [...characterEdit.selected] : undefined;
  const characterKey = characterIds && JSON.stringify([...characterIds].sort());
  const isCurrent = () =>
    session === owner &&
    documents.generation === generation &&
    readDocument() === documentAtOpen &&
    current().id === layerId &&
    selected === selectedAtOpen &&
    !current().locked &&
    (characterIds === undefined ||
      (characterEdit?.node === nodeId &&
        JSON.stringify([...(characterEdit?.selected || [])].sort()) === characterKey));
  const collectItems = () =>
    fontPickerItems(
      fontPickerCatalogs({
        assets: history.doc.fontAssets,
        fonts,
        bundledFont,
        installed: systemFonts,
        windows: osFontCatalog.faces || [],
        fileNative: privateFontFiles,
      }),
      source,
      { characterIds },
    );
  const nativeDiscovery = () => ({
    message: osFontDiscoveryStatus({ ...osFontCatalog, desktop, pending: osFontCatalogPending }),
    pending: osFontCatalogPending,
  });
  const items = collectItems();
  const favorites = migrateFontFavorites(fontFavorites(), items);
  let picker;
  const controller = createFontChoiceController({
    owner,
    envelope,
    layerId,
    nodeId,
    source,
    characterIds,
    isCurrent,
    async importInstalled(choice, { signal, isCurrent: fresh }) {
      const request = {
        id: ++fontRequestId,
        layer: layerId,
        node: nodeId,
        before: readDocument(),
        commandState: envelope,
        ...(characterIds === undefined ? {} : { characters: characterIds }),
        isCurrent: () => !signal.aborted && fresh(),
        signal,
      };
      fontRequest = request;
      try {
        const bytes = await readSystemFont(choice.id);
        if (!request.isCurrent()) throw Error('Document or selection changed; reopen Font');
        const result = await commitFont(bytes, choice.label, request);
        if (!result) throw Error('Font was not applied; reopen Font');
        return result;
      } finally {
        if (fontRequest?.id === request.id) fontRequest = null;
      }
    },
    prepareWindows: (node, face, options) => prepareDesktopText(node, face, options.settings, true),
    preparePrivate: (node, choice, options) => preparePrivateText(node, choice, options.settings),
    async prepareVariable(command, { signal }) {
      variableBridge ||= createVariableDocumentPreparer();
      const bridge = variableBridge;
      const token = await owner.prepareCommand(command, bridge, { signal });
      let active = true;
      return {
        commit() {
          if (!active) throw Error('Font preparation expired; choose the font again');
          const result = owner.commitPrepared(token);
          active = false;
          return result;
        },
        cancel() {
          if (!active) return;
          active = false;
          owner.cancelPrepared(bridge);
        },
      };
    },
    onPreview(document) {
      fontPreview = document;
      updateCanvas(true);
    },
    onStatus(message, ready) {
      picker?.status(message, ready);
    },
    onApplied() {
      if (editorPicker === picker) editorPicker = null;
      picker.close();
      if (current().nodes.find((n) => n.id === nodeId)?.osFont) characterEdit = null;
      notify('Font updated');
      render();
    },
  });
  picker = editorPicker = openSearchPanel({
    title: 'Font',
    fontFilters: true,
    fontDiscovery: desktop ? nativeDiscovery() : undefined,
    onRefreshFonts: () => void refreshOsFontCatalog(),
    families: fontFamilyGroups(items),
    action: 'Apply font',
    items,
    query,
    selectedId: context
      ? items.find((row) => row.choice.source === 'embedded' && row.choice.id === control.value)?.id
      : selectedFontPickerId(source, items),
    isFavorite: (item) => favorites.has(item.key),
    toggleFavorite(item) {
      if (favorites.has(item.key)) favorites.delete(item.key);
      else favorites.add(item.key);
      try {
        localStorage.setItem(FONT_FAVORITES_KEY, JSON.stringify([...favorites]));
      } catch {
        picker.status('Favorites could not be saved', false);
      }
    },
    onSelect: (item) => controller.select(item),
    onCommit: (item) => controller.apply(item),
    onCancel() {
      controller.cancel();
      if (editorPicker === picker) editorPicker = null;
    },
  });
  picker.updateFontCatalog = () => {
    if (
      editorPicker !== picker ||
      picker.closed ||
      !isCurrent() ||
      owner.state.sessionId !== envelope.sessionId ||
      owner.state.expectedRevision !== envelope.expectedRevision
    )
      return;
    picker.updateFontDiscovery(nativeDiscovery());
    const nextItems = collectItems(),
      migrated = migrateFontFavorites(favorites, nextItems);
    favorites.clear();
    for (const favorite of migrated) favorites.add(favorite);
    picker.updateFontItems(nextItems, fontFamilyGroups(nextItems));
  };
}

// Retain the standard controls for accessibility; route normal pointer/keyboard
// browsing to a searchable picker with an explicit commit/cancel boundary.
app.addEventListener(
  'pointerdown',
  (event) => {
    const control = event.target.closest?.(
      '#add-node, [data-change-font], [data-font], [data-character-style="font"]',
    );
    if (!control || event.button !== 0 || control.disabled) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    control.id === 'add-node' ? openNodePicker() : openFontPicker(control);
  },
  true,
);
app.addEventListener(
  'keydown',
  (event) => {
    if (event.isComposing || event.keyCode === 229 || composing) return;
    const control = event.target.closest?.(
      '#add-node, [data-change-font], [data-font], [data-character-style="font"]',
    );
    if (!control || control.disabled || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key) && event.key.length !== 1)
      return;
    event.preventDefault();
    event.stopImmediatePropagation();
    control.id === 'add-node'
      ? openNodePicker()
      : openFontPicker(control, event.key.length === 1 && event.key !== ' ' ? event.key : '');
  },
  true,
);
document.addEventListener(
  'keydown',
  (event) => {
    if (
      !(event.ctrlKey && event.code === 'Space') ||
      event.altKey ||
      event.shiftKey ||
      event.metaKey ||
      event.repeat ||
      event.isComposing ||
      event.keyCode === 229 ||
      composing ||
      editingControl(event.target) ||
      event.target.closest('dialog')
    )
      return;
    event.preventDefault();
    event.stopImmediatePropagation();
    openNodePicker();
  },
  true,
);
function deletionBusy() {
  return !!(penDraft || navigationBusy() || nameEdit || document.querySelector('dialog[open]'));
}
function alignmentBusy() {
  return deletionBusy() || tool !== 'select' || space;
}
function updateLayerDeletionControls() {
  const busy = deletionBusy();
  for (const button of document.querySelectorAll(
    '[data-align-artwork], [data-distribute-artwork], [data-distribute-gap]',
  ))
    button.disabled = alignmentBusy() || button.dataset.eligible !== 'true';
  for (const button of document.querySelectorAll('[data-order-layer]')) {
    const target = resolveArtworkOrderTarget(
      history.doc,
      button.dataset.orderLayer,
      button.dataset.orderDirection,
    );
    // Boundary controls stay focusable so a keyboard user keeps the same exact
    // row/direction after a swap. The handler enforces aria-disabled as well.
    button.disabled = busy || (!target.supported && target.code !== 'boundary');
    button.setAttribute('aria-disabled', String(busy || !target.supported));
    button.title = busy
      ? 'Finish or cancel the current edit before ordering a layer'
      : target.supported
        ? `Move this layer ${button.dataset.orderDirection} one paint position (Undo available)`
        : target.reason;
  }
  for (const button of document.querySelectorAll('[data-delete-layer]')) {
    const target = history.doc.layers.find((layer) => layer.id === button.dataset.deleteLayer);
    button.disabled = busy || !target || target.locked;
    button.title = busy
      ? 'Finish or cancel the current edit before deleting a layer'
      : target?.locked
        ? 'Unlock this layer before deleting it'
        : 'Delete this entire layer and its graph (Undo available)';
  }
  for (const button of document.querySelectorAll('[data-duplicate-artwork]')) {
    button.disabled =
      busy ||
      button.dataset.duplicateArtwork !== artworkTarget ||
      button.dataset.duplicateSelection !== JSON.stringify([...artworkSelection]) ||
      button.dataset.eligible !== 'true';
    if (busy) button.title = 'Finish or cancel the current edit before duplicating artwork';
    else button.title = button.dataset.availableTitle;
  }
}
// Keep modal availability tied to editor lifecycle, independent of DOM observers.
function closeEditorDialog(dialog) {
  dialog?.remove();
  updateLayerDeletionControls();
}
function showEditorDialog(dialog) {
  document.body.append(dialog);
  // Native Escape/close clears `open` before this event; explicit buttons remove directly.
  dialog.addEventListener('close', () => closeEditorDialog(dialog));
  dialog.showModal();
  updateLayerDeletionControls();
}
function pickKeyerInputColor(nodeId) {
  try {
    if (
      keyerInputPicker ||
      editorPicker ||
      deletionBusy() ||
      session.hasGesture ||
      session.hasTextComposition
    )
      throw Error('Finish the current edit before picking a key color');
    if (
      selected !== nodeId ||
      selectedNode()?.type !== 'Keyer' ||
      selection.size !== 1 ||
      !selection.has(nodeId)
    )
      throw Error('Select one Keyer');
    const envelope = session.state,
      layerId = current().id,
      compositionId = session.activeCompositionId,
      epoch = sourceEpoch,
      context = keyerInputPickContext(history.doc, layerId, nodeId, {
        fonts: resolveFonts(history.doc, activeFonts()),
      }),
      isCurrent = () =>
        selected === nodeId &&
        selectedNode()?.id === nodeId &&
        selection.size === 1 &&
        selection.has(nodeId) &&
        current().id === layerId &&
        session.activeCompositionId === compositionId &&
        sourceEpoch === epoch &&
        session.state.sessionId === envelope.sessionId &&
        session.state.expectedRevision === envelope.expectedRevision;
    keyerInputPicker = openKeyerInputPicker({
      context,
      title:
        context.color.source || context.color.expression ? 'Pick Key color base' : 'Pick Key color',
      isCurrent,
      onClose: () => {
        keyerInputPicker = null;
        updateLayerDeletionControls();
      },
      onPick: (point, close) => {
        if (!isCurrent()) {
          close();
          return;
        }
        try {
          const plan = planKeyerInputPick(history.doc, context, point, {
            fonts: resolveFonts(history.doc, activeFonts()),
          });
          if (plan.state !== 'color') return;
          close();
          commandChange(plan.type, plan.payload, 'Picked key color', false, envelope);
        } catch (error) {
          close();
          notify(error.message, true);
        }
      },
    });
    updateLayerDeletionControls();
  } catch (error) {
    notify(error.message, true);
  }
}
function deleteArtwork(layerId) {
  // Reject before taking a history snapshot or touching any detached draft.
  if (deletionBusy()) return;
  if (variableAction) {
    notify('Finish or cancel variable font preparation before deleting a layer', true);
    return;
  }
  try {
    const target = history.doc.layers.find((layer) => layer.id === layerId);
    if (!target) throw Error('Layer is unavailable; select it again');
    if (target.locked) throw Error('Composition is locked');
    const priorUI = selectionSnapshot(true);
    const deleted = session.dispatch({
      ...session.state,
      type: 'delete-layer',
      payload: { layerId },
    });
    resetTransient();
    activeLayer = deleted.nextLayerId;
    selected = null;
    artworkTarget = null;
    artworkSelection = new Set();
    selection = new Set();
    tool = 'select';
    selectionHistory.set(history.past.at(-1), priorUI);
    selectionHistory.set(history.doc, selectionSnapshot(true));
    notify(
      deleted.replacedLastLayer ? 'Layer deleted · empty composition retained' : 'Layer deleted',
    );
    render();
    document.querySelector('.canvas-stage').focus({ preventScroll: true });
  } catch (error) {
    notify(error.message, true);
  }
}
function selectArtworkGraphNode(nodeId, layerId, button) {
  // An Inspector fallback button selects exactly the node it names on the
  // artwork layer it was rendered for, then hands the view to the graph.
  if (
    deletionBusy() ||
    variableAction ||
    !app.contains(button) ||
    artworkTarget !== layerId ||
    activeLayer !== layerId ||
    artworkSelection.size !== 1 ||
    !artworkSelection.has(layerId)
  )
    return;
  const layer = current(),
    node = layer?.nodes.find((entry) => entry.id === nodeId);
  if (!layer || layer.id !== layerId || !node) return;
  artworkTarget = null;
  artworkSelection = new Set();
  selected = node.id;
  selection = new Set([selected]);
  selectedGuide = null;
  characterEdit = null;
  pointSelection = { nodeId: null, ids: new Set() };
  pointFocus = null;
  pointHover = null;
  render();
  document.querySelector('.graph-scroll')?.focus({ preventScroll: true });
  revealNode(selected);
}
function duplicateArtwork(layerId, selectionKey) {
  // A stale/forced click must not finish a draft, cancel a gesture, or duplicate
  // whichever layer happens to be active after the original button was rendered.
  if (
    deletionBusy() ||
    !artworkSelection.size ||
    (selectionKey === undefined
      ? artworkSelection.size !== 1
      : selectionKey !== JSON.stringify([...artworkSelection])) ||
    artworkTarget !== layerId ||
    activeLayer !== layerId
  )
    return;
  try {
    const priorUI = selectionSnapshot(true);
    const { copies: created } = session.dispatch({
      ...session.state,
      type: 'duplicate-artworks',
      payload: { layerIds: [...artworkSelection] },
    });
    const nextActive = created.find((copy) => copy.sourceLayerId === layerId).layerId;
    artworkSelection = new Set(created.map((copy) => copy.layerId));
    selectArtwork(nextActive, { preserve: true });
    tool = 'select';
    selectionHistory.set(history.past.at(-1), priorUI);
    selectionHistory.set(history.doc, selectionSnapshot(true));
    notify('Duplicated independent artwork in place');
    render();
    document.querySelector('.canvas-stage').focus({ preventScroll: true });
  } catch (error) {
    notify(error.message, true);
  }
}
function duplicateFocusedLayer(layerId, clipboardToken = null) {
  if (variableAction) {
    notify('Finish or cancel variable font preparation first', true);
    return;
  }
  if (deletionBusy()) return;
  try {
    const priorUI = selectionSnapshot(true);
    if (clipboardToken && hasVariableFonts(history.doc)) {
      const owner = session,
        generation = documents.generation,
        compositionId = owner.activeCompositionId,
        envelope = owner.state,
        sameSelection = () =>
          activeLayer === priorUI.activeLayer &&
          artworkTarget === priorUI.artworkTarget &&
          selected === priorUI.selected &&
          JSON.stringify([...artworkSelection]) === JSON.stringify([...priorUI.artworkSelection]) &&
          JSON.stringify([...selection]) === JSON.stringify([...priorUI.selection]),
        isCurrent = () =>
          session === owner &&
          documents.generation === generation &&
          owner.activeCompositionId === compositionId &&
          sameSelection() &&
          layerClipboard.token({ owner, generation, compositionId }) === clipboardToken;
      void preparedChange(
        'paste-layer-snapshot',
        { token: clipboardToken },
        'Layer pasted',
        envelope,
        false,
        isCurrent,
      ).then((created) => {
        if (!created?.changed || session !== owner || documents.generation !== generation) return;
        activeLayer = created.layerId;
        artworkTarget = created.layerId;
        artworkSelection = new Set([created.layerId]);
        selectionHistory.set(history.past.at(-1), priorUI);
        selectionHistory.set(history.doc, selectionSnapshot(true));
        render();
      });
      return;
    }
    const created = session.dispatch({
      ...session.state,
      type: clipboardToken ? 'paste-layer-snapshot' : 'duplicate-layer',
      payload: clipboardToken ? { token: clipboardToken } : { layerId },
    });
    activeLayer = created.layerId;
    artworkTarget = created.layerId;
    artworkSelection = new Set([created.layerId]);
    selectionHistory.set(history.past.at(-1), priorUI);
    selectionHistory.set(history.doc, selectionSnapshot(true));
    notify(clipboardToken ? 'Layer pasted' : 'Layer duplicated');
    render();
  } catch (error) {
    notify(error.message, true);
  }
}
function alignArtwork(button) {
  const targets = alignmentTargets();
  // Reject stale or forced controls before the generic click path can finish Pen.
  if (
    !app.contains(button) ||
    alignmentBusy() ||
    button.dataset.alignActive !== activeLayer ||
    button.dataset.alignReference !== alignmentPreferences.reference ||
    button.dataset.alignSelection !== JSON.stringify(targets.ids)
  )
    return;
  try {
    const priorUI = selectionSnapshot(true),
      oldPast = history.past.at(-1);
    const { changed } = session.dispatch({
      ...session.state,
      type: targets.scope === 'nodes' ? 'align-node-outputs' : 'align-artworks',
      payload: {
        ...(targets.scope === 'nodes'
          ? { layerId: activeLayer, nodeIds: targets.ids }
          : { layerIds: targets.ids }),
        action: button.dataset.alignArtwork,
        reference: alignmentPreferences.reference,
      },
    });
    if (history.past.at(-1) !== oldPast) {
      selectionHistory.set(history.past.at(-1), priorUI);
      selectionHistory.set(history.doc, selectionSnapshot(true));
    }
    notify(
      changed ? `Artwork aligned to ${alignmentPreferences.reference}` : 'Artwork already aligned',
    );
    render();
  } catch (error) {
    notify(error.message, true);
  }
}
function distributeArtwork(button) {
  const targets = alignmentTargets();
  if (targets.scope === 'nodes') return;
  if (
    !app.contains(button) ||
    alignmentBusy() ||
    button.dataset.distributeActive !== activeLayer ||
    (button.dataset.distributeGap !== undefined &&
      button.dataset.distributeSpacing !== String(alignmentPreferences.spacing ?? '')) ||
    button.dataset.distributeSelection !== JSON.stringify(targets.ids)
  )
    return;
  try {
    const priorUI = selectionSnapshot(true),
      oldPast = history.past.at(-1);
    const action = button.dataset.distributeArtwork ?? button.dataset.distributeGap;
    const { changed } = session.dispatch({
      ...session.state,
      type:
        button.dataset.distributeGap !== undefined
          ? 'distribute-artwork-gaps'
          : 'distribute-artworks',
      payload: {
        layerIds: targets.ids,
        action,
        ...(button.dataset.distributeGap !== undefined && alignmentPreferences.spacing !== null
          ? { spacing: alignmentPreferences.spacing }
          : {}),
      },
    });
    if (history.past.at(-1) !== oldPast) {
      selectionHistory.set(history.past.at(-1), priorUI);
      selectionHistory.set(history.doc, selectionSnapshot(true));
    }
    const subject = button.dataset.distributeGap !== undefined ? 'gaps' : 'centers';
    notify(
      changed
        ? `Artwork ${subject} distributed equally`
        : `Artwork ${subject} already equally spaced`,
    );
    render();
  } catch (error) {
    notify(error.message, true);
  }
}
function orderArtwork(layerId, direction) {
  // This guard runs before the generic click handler can auto-finish a Pen
  // draft. Resolve the exact ID afresh even for a stale/forced DOM event.
  if (deletionBusy()) return;
  const target = resolveArtworkOrderTarget(history.doc, layerId, direction);
  if (!target.supported) return;
  const priorUI = selectionSnapshot(true);
  session.dispatch({ ...session.state, type: 'order-layer', payload: { layerId, direction } });
  selectionHistory.set(history.past.at(-1), priorUI);
  selectionHistory.set(history.doc, selectionSnapshot(true));
  notify(`Layer moved ${direction} one position`);
  render();
}
function createArtwork(
  type,
  { at = [history.doc.width / 2, history.doc.height / 2], writingMode } = {},
) {
  try {
    const priorUI = selectionSnapshot();
    const created = session.dispatch({
      ...session.state,
      type: 'create-artwork',
      payload: { artworkType: type, at, ...(writingMode ? { writingMode } : {}) },
    });
    selectArtwork(created.layerId);
    selectionHistory.set(history.past.at(-1), priorUI);
    selectionHistory.set(history.doc, selectionSnapshot());
    notify(`Added independent ${type} artwork`);
    render();
    revealNode(created.nodeId);
    document.querySelector('.canvas-stage').focus({ preventScroll: true });
  } catch (error) {
    notify(error.message, true);
  }
}
// Pen previews stay detached from history.doc. Only Finish appends a layer.
function restorePenSelection(state) {
  ({ activeLayer, selected, artworkTarget } = state);
  artworkSelection = new Set(state.artworkSelection);
  selection = new Set(state.selection);
  pointSelection = state.pointSelection
    ? structuredClone(state.pointSelection)
    : { nodeId: null, ids: new Set() };
  pointFocus = state.pointFocus ? { ...state.pointFocus } : null;
}
function releasePenPointer() {
  if (drag?.type !== 'pen') return;
  const old = drag;
  drag = null;
  if (old.capture?.hasPointerCapture?.(old.pointerId))
    old.capture.releasePointerCapture(old.pointerId);
  pointerActive = false;
  snapMatches = [];
}
function discardPenDraft() {
  if (!penDraft) return;
  releasePenPointer();
  const prior = penDraft.priorUI;
  session.dispatch({
    ...session.state,
    type: 'cancel-gesture',
    payload: { gestureId: penDraft.token.gestureId },
  });
  penDraft = null;
  penId = null;
  restorePenSelection(prior);
}
function penCommand(type, payload = {}) {
  const result = session.dispatch({
    ...session.state,
    type,
    payload: { ...penDraft.token, ...payload },
  });
  if (!result.discarded && session.hasGesture) {
    penDraft.token = result;
    penDraft.layer = session
      .previewSnapshot(result.gestureId)
      .document.layers.find((l) => l.id === result.layerId);
  }
  return result;
}
const penSource = (draft = penDraft) =>
  draft?.layer.nodes.find((n) => n.id === (draft.token.nodeId ?? draft.layer.nodes[0].id));
function startPenContinuation(n, pointId, contourId) {
  const priorUI = selectionSnapshot(true),
    context = directPointContext(n);
  if (context?.locked) throw Error('Path route is locked');
  const result = session.dispatch({
    ...session.state,
    type: 'begin-gesture',
    payload: {
      target: {
        kind: 'pen',
        layerId: current().id,
        nodeId: n.id,
        endpointId: pointId,
        ...(contourId ? { contourId } : {}),
      },
    },
  });
  const layer = session
    .previewSnapshot(result.gestureId)
    .document.layers.find((l) => l.id === result.layerId);
  penDraft = {
    layer,
    priorUI,
    token: result,
    resuming: true,
    matrix: context?.matrix || [1, 0, 0, 1, 0, 0],
    closingPointId: result.closingPointId,
  };
  penId = result.nodeId;
  activeLayer = layer.id;
  selected = penId;
  selection = new Set([selected]);
  artworkTarget = null;
  artworkSelection = new Set();
  render();
  document.querySelector('.canvas-stage')?.focus({ preventScroll: true });
  notify('Continue path · click to add · Enter to finish · Ctrl+Z to cancel');
}
function finishPenDraft(closed = false, redraw = true) {
  // A key or tool change during a pressed point never commits its partial handles.
  if (drag?.type === 'pen') cancelInteraction();
  const draft = penDraft;
  if (!draft) return true;
  const curve = penSource(draft);
  if (!draft.resuming && curve.points.length < 2) {
    discardPenDraft();
    tool = 'select';
    notify('One-point draft discarded; a path needs two points');
  } else {
    try {
      const created = penCommand('commit-pen', { closed });
      penDraft = null;
      penId = null;
      tool = 'select';
      if (draft.resuming) {
        activeLayer = created.layerId;
        selected = created.nodeId;
        selection = new Set([selected]);
        artworkTarget = null;
        artworkSelection = new Set();
        if (
          directSelectionSource(history.doc, activeLayer, {
            sourceId: selected,
            fonts: resolveFonts(history.doc, activeFonts()),
          }).supported
        )
          tool = 'direct';
      } else selectArtwork(created.layerId);
      if (created.changed) {
        selectionHistory.set(history.past.at(-1), draft.priorUI);
        selectionHistory.set(history.doc, selectionSnapshot(true));
      }
      notify(
        draft.resuming
          ? created.changed
            ? 'Path extended'
            : 'Continuation ended without changes'
          : `Added independent ${closed ? 'closed' : 'open'} Curve artwork`,
      );
    } catch (error) {
      notify(error.message, true);
      if (redraw) render();
      return false;
    }
  }
  if (redraw) {
    render();
    document.querySelector('.canvas-stage').focus({ preventScroll: true });
  }
  return true;
}

async function confirmReplace(action = 'opening another document') {
  const accepted = await documents.guard(action);
  updateDocumentStatus();
  return accepted;
}
function projectStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}
function isProjectLibraryState(value) {
  return !!(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Array.isArray(value.locations) &&
    Array.isArray(value.recentFiles) &&
    value.fileAssociation &&
    typeof value.fileAssociation === 'object'
  );
}
function managerErrorMessage(error) {
  return error && typeof error === 'object' && 'message' in error
    ? String(error.message)
    : String(error ?? 'Operation failed');
}
function updateProjectThumbnail(path) {
  if (!libraryEnabled || typeof path !== 'string' || !path) return Promise.resolve(false);
  let svg;
  try {
    svg = exportSVG(
      activeCompositionDocument(session.projectSnapshot(), session.activeCompositionId),
      fonts,
    );
  } catch {
    return Promise.resolve(false);
  }
  if (typeof svg !== 'string' || !svg.trimStart().startsWith('<svg')) return Promise.resolve(false);
  try {
    return Promise.resolve(projectLibrary.saveThumbnail(path, svg)).catch(() => false);
  } catch {
    return Promise.resolve(false);
  }
}
function ensureProjectManager() {
  if (!libraryEnabled) return null;
  if (projectManager) return projectManager;
  projectManagerHost = document.createElement('div');
  projectManagerHost.className = 'project-manager-host';
  projectManagerHost.hidden = true;
  document.body.append(projectManagerHost);
  projectManager = createProjectManager({
    container: projectManagerHost,
    document,
    storage: projectStorage(),
    library: {
      getState: () => projectLibrary.getState(),
      ensureDefaultLocation: () => projectLibrary.ensureDefaultLocation(),
      pickAndAddLocation: () => projectLibrary.pickAndAddLocation(),
      setDefaultLocation: (id) => projectLibrary.setDefaultLocation(id),
      renameLocation: (id, name) => projectLibrary.renameLocation(id, name),
      removeLocation: (id) => projectLibrary.removeLocation(id),
      listEntries: (locationId, subpath) => projectLibrary.listEntries(locationId, subpath),
      createFolder: (locationId, subpath, folderName) =>
        projectLibrary.createFolder(locationId, subpath, folderName),
      renameProject: (path, newName) => projectLibrary.renameProject(path, newName),
      duplicateProject: (path) => projectLibrary.duplicateProject(path),
      deleteProject: (path) => projectLibrary.deleteProject(path),
      revealProject: (path) => projectLibrary.revealProject(path),
      registerFileAssociation: () => projectLibrary.registerFileAssociation(),
      getRecoveryCount: async () => {
        try {
          const copies = await listRecovery();
          return Array.isArray(copies) ? copies.length : 0;
        } catch {
          return 0;
        }
      },
    },
    onOpenProject: (path) => openLibraryPath(path),
    onOpenFile: () => openProjectFileFlow({ fromManager: true }),
    onNewProject: () => runNewProjectFlow({ fromManager: true }),
    onOpenRecovery: async () => {
      const restored = await showRecoveryCopies(false);
      if (restored) leaveProjectManager();
    },
    onStateChange: (state) => {
      if (isProjectLibraryState(state)) libraryState = state;
    },
    onError: (message) => notify(message, true),
    update: {
      getState: () => portableUpdater.getState(),
      onAction: () => portableUpdater.handlePrimaryAction(app),
    },
  });
  return projectManager;
}
function showProjectManager() {
  if (!libraryEnabled) return;
  const controller = ensureProjectManager();
  if (!controller) return;
  projectManagerActive = true;
  if (projectManagerHost) projectManagerHost.hidden = false;
  app.hidden = true;
  document.body.classList.add('project-manager-active');
  controller.syncUpdate?.();
  void controller.refresh();
}
function leaveProjectManager() {
  if (!projectManagerActive) return;
  projectManagerActive = false;
  if (projectManagerHost) projectManagerHost.hidden = true;
  app.hidden = false;
  document.body.classList.remove('project-manager-active');
  portableUpdater.sync(app);
}
async function refreshLibraryState() {
  const next = await projectLibrary.getState();
  if (isProjectLibraryState(next)) libraryState = next;
  return isProjectLibraryState(next) ? next : libraryState;
}
async function addProjectLocationForDialog() {
  if (!libraryEnabled) return null;
  const added = await projectLibrary.pickAndAddLocation();
  if (!added) return null;
  const next = await refreshLibraryState();
  return {
    locations: next?.locations || [added],
    defaultLocationId: next?.defaultLocationId ?? null,
    ...(added?.id ? { addedId: added.id } : {}),
  };
}
async function enterProjectManager() {
  if (!libraryEnabled || projectManagerActive) return;
  if (!(await confirmReplace('returning to the project manager'))) return;
  if (documents.hasPendingEdits()) return;
  if (documents.dirty) {
    documents.saved = documents.observe();
    documents.savedRevision = documents.revision;
    updateDocumentStatus();
  }
  showProjectManager();
}
async function runNewProjectFlow({ fromManager = false } = {}) {
  if (documents.saving || documents.transitioning || document.querySelector('dialog[open]'))
    return false;
  const owner = session,
    state = owner.state,
    projectRevision = owner.projectRevision,
    compositionId = owner.activeCompositionId,
    generation = documents.generation,
    isCurrent = () =>
      session === owner &&
      documents.generation === generation &&
      owner.projectRevision === projectRevision &&
      owner.activeCompositionId === compositionId &&
      owner.state.sessionId === state.sessionId &&
      owner.state.expectedRevision === state.expectedRevision &&
      !documents.hasPendingEdits();
  let context = null;
  if (libraryEnabled) {
    try {
      await refreshLibraryState();
    } catch {}
    const managerContext = fromManager ? projectManager?.getContext?.() : null;
    const locations = Array.isArray(libraryState?.locations) ? libraryState.locations : [];
    const defaultId =
      libraryState?.defaultLocationId &&
      locations.some((location) => location.id === libraryState.defaultLocationId)
        ? libraryState.defaultLocationId
        : null;
    const selectedId =
      managerContext?.locationId &&
      locations.some((location) => location.id === managerContext.locationId)
        ? managerContext.locationId
        : defaultId || locations[0]?.id || null;
    context = {
      locations,
      defaultLocationId: defaultId,
      selectedLocationId: selectedId,
      subpath: managerContext?.subpath || '',
    };
  }
  const blank = blankDocument();
  const size = await chooseNewProjectSize({
    width: blank.width,
    height: blank.height,
    isCurrent,
    unit: 'px',
    desktop: libraryEnabled,
    locations: context?.locations,
    defaultLocationId: context?.defaultLocationId,
    selectedLocationId: context?.selectedLocationId,
    subpath: context?.subpath,
    storage: projectStorage(),
    onAddLocation: libraryEnabled ? addProjectLocationForDialog : undefined,
  });
  if (!size) return false;
  if (!isCurrent()) throw Error('Project changed. Start New again.');
  if (!fromManager && !(await confirmReplace('creating a new document'))) return false;
  if (!isCurrent()) throw Error('Project changed. Start New again.');
  const projectName =
    typeof size.name === 'string' && size.name.trim() ? size.name.trim() : 'Untitled';
  const unit = ARTBOARD_UNITS.includes(size.unit) ? size.unit : 'px';
  const project = migrateLegacyDocumentToCompositionProject({
    ...blank,
    width: size.width,
    height: size.height,
    name: projectName,
  });
  let binding = null;
  if (libraryEnabled && size.locationId) {
    let created = null;
    try {
      created = await projectLibrary.createProject({
        locationId: size.locationId,
        subpath: size.subpath || '',
        projectName,
        contents: serializeProject(project),
      });
    } catch (error) {
      notify(managerErrorMessage(error), true);
      return false;
    }
    if (!created?.binding?.token) {
      notify('Project could not be created', true);
      return false;
    }
    binding = created.binding;
  }
  replaceDocument(project, binding ? { binding, saved: true } : {});
  artboardUnit = unit;
  selected = null;
  artworkTarget = null;
  artworkSelection = new Set();
  selection = new Set();
  tool = 'select';
  leaveProjectManager();
  notify(
    binding
      ? `Project created · ${binding.path}`
      : 'New blank document · add artwork or graph nodes',
  );
  render(true);
  if (binding?.path) void updateProjectThumbnail(binding.path);
  document.querySelector('.canvas-stage')?.focus({ preventScroll: true });
  return true;
}
async function openLibraryPath(path) {
  if (typeof path !== 'string' || !path) return false;
  const request = ++openRequest,
    before = readDocument(),
    generation = documents.generation;
  const opened = await projectLibrary.openFromPath(path);
  try {
    if (request !== openRequest || generation !== documents.generation) return false;
    if (readDocument() !== before)
      throw Error('Document changed while reading; open the file again');
    if (!opened) return false;
    const next = deserializeProject(opened.contents);
    await preflightImages(next);
    if (
      request !== openRequest ||
      generation !== documents.generation ||
      documents.hasPendingEdits() ||
      readDocument() !== before
    )
      throw Error('Document changed while reading; open the file again');
    await prepareOpenDocument(next, { binding: opened.binding, saved: true });
    leaveProjectManager();
    render(true);
    notify('Project restored');
    return true;
  } finally {
    await documents.releaseUnused(opened?.binding);
  }
}
async function openProjectFileFlow({ fromManager = false } = {}) {
  if (!fromManager && !(await confirmReplace())) return false;
  if (desktop) {
    const request = ++openRequest,
      before = readDocument(),
      generation = documents.generation;
    const opened = await openFile();
    try {
      if (request !== openRequest || generation !== documents.generation) return false;
      if (readDocument() !== before)
        throw Error('Document changed while reading; open the file again');
      if (opened !== null) {
        const next = deserializeProject(opened.contents);
        await preflightImages(next);
        if (
          request !== openRequest ||
          generation !== documents.generation ||
          documents.hasPendingEdits() ||
          readDocument() !== before
        )
          throw Error('Document changed while reading; open the file again');
        await prepareOpenDocument(next, { binding: opened.binding, saved: true });
        leaveProjectManager();
        render(true);
        notify('Project restored');
        return true;
      }
      return false;
    } finally {
      // Accepted tokens stay active; every rejected/stale Open is retired.
      await documents.releaseUnused(opened?.binding);
    }
  } else {
    document.querySelector('#open-file').value = '';
    document.querySelector('#open-file').click();
    return false;
  }
}
async function handleOpenFileEvent(path) {
  if (typeof path !== 'string' || !path || closeInputBlocked()) return;
  try {
    if (projectManagerActive) {
      await openLibraryPath(path);
      return;
    }
    if (!(await confirmReplace('opening a project'))) return;
    await openLibraryPath(path);
  } catch (error) {
    const message = managerErrorMessage(error);
    notify(message, true);
    if (projectManagerActive) projectManager?.reportError?.(message);
  }
}
async function initializeProjectLibraryStartup() {
  if (!libraryEnabled || projectManagerStartupStarted) return false;
  projectManagerStartupStarted = true;
  let state;
  try {
    state = await projectLibrary.getState();
  } catch {
    return false;
  }
  if (!isProjectLibraryState(state)) return false;
  libraryState = state;
  void projectLibrary
    .listenOpenFile((path) => {
      void handleOpenFileEvent(path);
    })
    .catch(() => {});
  let startupPath = null;
  try {
    startupPath = await projectLibrary.consumeStartupOpenFile();
  } catch {
    startupPath = null;
  }
  if (typeof startupPath === 'string' && startupPath) {
    try {
      if (await openLibraryPath(startupPath)) return true;
    } catch (error) {
      notify(managerErrorMessage(error), true);
    }
  }
  startupRecoveryPending = false;
  if (documents.dirty) {
    documents.saved = documents.observe();
    documents.savedRevision = documents.revision;
    updateDocumentStatus();
  }
  showProjectManager();
  return true;
}
async function openCompositionImportDialog() {
  if (variableAction) throw Error('Finish or cancel variable font preparation first');
  if (documents.hasPendingEdits()) throw Error('Finish or cancel the active edit first');
  const owner = session,
    envelope = session.state,
    projectRevision = session.projectRevision,
    generation = documents.generation;
  const opened = desktop
    ? await openFile()
    : await new Promise((resolve, reject) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,application/json';
        input.hidden = true;
        let claimed = false;
        const claim = () => {
          if (claimed) return false;
          claimed = true;
          input.onchange = null;
          input.oncancel = null;
          input.remove();
          return true;
        };
        input.oncancel = () => {
          if (claim()) resolve(null);
        };
        input.onchange = async () => {
          if (!claim()) return;
          try {
            const file = input.files?.[0];
            if (file && file.size > MAX_PROJECT_BYTES) throw Error('Project exceeds 50 MB');
            resolve(file ? { name: file.name, contents: await file.text() } : null);
          } catch (error) {
            reject(error);
          }
        };
        try {
          document.body.append(input);
          input.click();
        } catch (error) {
          if (claim()) reject(error);
        }
      });
  if (!opened) return;
  let source;
  try {
    if (new TextEncoder().encode(opened.contents).byteLength > MAX_PROJECT_BYTES)
      throw Error('Project exceeds 50 MB');
    source = deserializeProject(opened.contents);
  } catch (error) {
    notify('Composition import rejected; current document preserved: ' + error.message, true);
    return;
  } finally {
    await documents.releaseUnused(opened.binding);
  }
  const assertImportCurrent = () => {
    if (
      session !== owner ||
      session.state.sessionId !== envelope.sessionId ||
      session.state.expectedRevision !== envelope.expectedRevision ||
      session.projectRevision !== projectRevision ||
      documents.generation !== generation ||
      documents.hasPendingEdits()
    )
      throw Error('Project changed while reading; import the file again');
  };
  assertImportCurrent();
  const dialog = document.createElement('dialog');
  dialog.className = 'composition-import-dialog';
  dialog.innerHTML =
    '<form method="dialog"><h3>Project compositions</h3><fieldset><legend>Compositions to add</legend><div class="composition-import-choices" data-composition-choice></div><div class="composition-import-selection"><button type="button" data-composition-select-all>Select all</button><button type="button" data-composition-select-none>Clear</button></div></fieldset><output role="status"></output><footer><button type="button" value="cancel">Cancel</button><button type="button" data-composition-capture hidden>Capture Key colors &amp; import</button><button value="import">Import</button></footer></form>';
  const choices = dialog.querySelector('[data-composition-choice]');
  const status = dialog.querySelector('output');
  const importButton = dialog.querySelector('button[value="import"]');
  const captureButton = dialog.querySelector('[data-composition-capture]');
  const destination = session.projectSnapshot(),
    destinationHasKeyColors = Object.hasOwn(destination, 'keyColorRecipe'),
    remaining = MAX_COMPOSITIONS - destination.compositions.length;
  dialog
    .querySelector('button[value="cancel"]')
    .addEventListener('click', () => dialog.close('cancel'));
  for (const [index, composition] of source.compositions.entries()) {
    const label = document.createElement('label'),
      input = document.createElement('input'),
      text = document.createElement('span');
    input.type = 'checkbox';
    input.value = composition.id;
    input.checked = true;
    text.textContent = `${index + 1}. ${composition.name} · ${composition.width} × ${composition.height}`;
    label.append(input, text);
    choices.append(label);
  }
  const selectedCompositions = () => {
    const selectedIds = new Set(
      [...choices.querySelectorAll('input:checked')].map((input) => input.value),
    );
    return source.compositions.filter((composition) => selectedIds.has(composition.id));
  };
  function updateImportStatus() {
    const selected = selectedCompositions();
    const linked = importsLiveKeyColors(
      source,
      selected.flatMap((composition) => composition.layers),
    );
    const validSelection = selected.length > 0 && selected.length <= remaining;
    captureButton.hidden = !(linked && destinationHasKeyColors);
    captureButton.disabled = !validSelection;
    importButton.disabled = !validSelection || (linked && destinationHasKeyColors);
    status.textContent =
      remaining === 0
        ? `This project has the maximum of ${MAX_COMPOSITIONS} Compositions.`
        : !selected.length
          ? 'Choose at least one Composition.'
          : selected.length > remaining
            ? `Choose at most ${remaining} ${remaining === 1 ? 'Composition' : 'Compositions'}.`
            : linked && destinationHasKeyColors
              ? 'This project already has Key colors. Capture imports the selected linked Key colors as local values; the source stays unchanged.'
              : linked
                ? 'Adds the full linked palette. Older Nect versions cannot open the result.'
                : '';
  }
  choices.addEventListener('change', updateImportStatus);
  captureButton.addEventListener('click', () => dialog.close('capture'));
  for (const [selector, checked] of [
    ['[data-composition-select-all]', true],
    ['[data-composition-select-none]', false],
  ])
    dialog.querySelector(selector).addEventListener('click', () => {
      for (const input of choices.querySelectorAll('input')) input.checked = checked;
      updateImportStatus();
    });
  updateImportStatus();
  dialog.addEventListener('close', () => {
    const value = dialog.returnValue,
      selected = selectedCompositions();
    dialog.remove();
    if (!['import', 'capture'].includes(value) || !selected.length) return;
    try {
      assertImportCurrent();
      if (
        value === 'capture' &&
        !importsLiveKeyColors(
          source,
          selected.flatMap((composition) => composition.layers),
        )
      )
        throw Error('No linked colors to capture');
      saveCompositionViewState();
      const imported = session.dispatch({
        ...session.state,
        type: 'import-project-compositions',
        payload: {
          sourceProject: source,
          compositionIds: selected.map((composition) => composition.id),
          ...(value === 'capture' ? { captureLiveColors: true } : {}),
        },
      });
      resetTransient();
      for (const compositionId of imported.importedCompositionIds)
        compositionViewStates.forget(compositionId);
      pruneCompositionViews(session.projectSnapshot().compositions);
      const graphScroll = restoreCompositionViewState();
      render(false, null, graphScroll);
      updateDocumentStatus();
      notify(selected.length === 1 ? 'Composition imported' : 'Compositions imported');
    } catch (error) {
      notify('Composition import rejected; current document preserved: ' + error.message, true);
    }
  });
  document.body.append(dialog);
  dialog.showModal();
  choices.querySelector('input')?.focus();
}
function openAssetLibrary(focus = true) {
  mountAssetLibrary({
    focus,
    initiallyHidden: true,
    onDragState: (dragging) => workspacePanels.setRetreat(dragging),
    resolveDrop: (event) => {
      const target = event.target;
      if (
        !app.contains(target) ||
        documents.hasDraft() ||
        drag ||
        wiring ||
        penDraft ||
        document.querySelector('dialog[open]')
      )
        return null;
      if (target.closest('.graph-scroll'))
        return {
          route: 'graph',
          nodePosition: graphPoint(event.clientX, event.clientY),
          at: [history.doc.width / 2, history.doc.height / 2],
          anchor: 'center',
        };
      if (target.closest('.canvas-stage'))
        return {
          route: 'layer',
          at: canvasPoint(event),
          anchor: 'center',
        };
      return null;
    },
    onClose: () => {
      workspacePanels.close('assets', true, { animate: false });
    },
    capture: () => ({
      owner: session,
      before: readDocument(),
      generation: documents.generation,
      envelope: session.state,
      layerId: current().id,
    }),
    insert: (request, payload) => {
      const state = session.state;
      if (
        session !== request.owner ||
        request.generation !== documents.generation ||
        state.sessionId !== request.envelope.sessionId ||
        state.expectedRevision !== request.envelope.expectedRevision ||
        documents.hasDraft() ||
        readDocument() !== request.before ||
        (payload.route === 'graph' && current().id !== request.layerId)
      )
        throw Error('Document changed; choose the placement again');
      const result = commandChange(
        payload.asset ? 'adopt-image' : 'insert-svg-asset',
        payload.asset
          ? {
              name: payload.name,
              png: payload.asset.data,
              provenance: payload.provenance,
              route: payload.route,
              layerId: request.layerId,
              at: payload.at,
              anchor: payload.anchor,
              nodePosition: payload.nodePosition,
            }
          : { ...payload, layerId: request.layerId },
        'Asset added',
        true,
        request.envelope,
      );
      if (!result)
        throw Error(document.querySelector('.message')?.textContent || 'Asset insertion rejected');
      activeLayer = result.layerId;
      selected = result.nodeId;
      selection = new Set([selected]);
      artworkTarget = payload.route === 'layer' ? result.layerId : null;
      artworkSelection = new Set(artworkTarget ? [artworkTarget] : []);
      pointSelection = { nodeId: null, ids: new Set() };
      pointFocus = null;
      tool = 'select';
      render();
      revealNode(selected);
      return result;
    },
  });
  workspacePanels.refresh();
}
function adoptSVGPart(text, name, request) {
  if (request.id !== svgPartRequest) return;
  if (
    request.generation !== documents.generation ||
    documents.hasPendingEdits() ||
    readDocument() !== request.before
  )
    throw Error('Document changed while reading; add the SVG again');
  const source = readSVGSource(text);
  const result = commandChange(
    'add-svg-part',
    { layerId: request.layerId, source, name },
    'SVG node added; vector source is stored in this document',
    true,
    request.envelope,
  );
  if (!result) return;
  activeLayer = result.layerId;
  selected = result.nodeId;
  selection = new Set([selected]);
  artworkTarget = null;
  artworkSelection = new Set();
  pointSelection = { nodeId: null, ids: new Set() };
  pointFocus = null;
  tool = 'select';
  render();
  revealNode(selected);
}
async function importDesktopSVG() {
  const request = ++openRequest,
    before = readDocument(),
    generation = documents.generation,
    envelope = session.state;
  notify('Choose an SVG file…');
  const opened = await openSVGSource();
  if (request !== openRequest || generation !== documents.generation) return;
  if (!opened) {
    notify('SVG selection cancelled');
    return;
  }
  if (documents.hasPendingEdits() || readDocument() !== before)
    throw Error('Document changed while reading; import the SVG again');
  const source = readSVGSource(opened.contents);
  const result = session.dispatch({ ...envelope, type: 'import-svg', payload: { source } });
  resetTransient();
  documents.replace();
  activeLayer = result.layerId;
  selected = result.nodeId;
  artworkTarget = null;
  artworkSelection = new Set();
  selection = new Set([selected]);
  notify(`SVG document imported: ${opened.name}`);
  render(true);
}
function updateDocumentStatus() {
  const dirty = documents.dirty,
    name = documents.binding?.path || history.doc.name;
  document.title = `${dirty ? '* ' : ''}${name} — Nect`;
  const status = document.querySelector('[data-document-status]');
  if (status) status.textContent = documents.saving ? 'Saving…' : dirty ? 'Unsaved' : 'Saved';
  recovery?.observe({
    generation: documents.generation,
    contents: readDocument(),
    name: history.doc.name || 'Untitled',
    dirty,
    revision: session.projectRevision,
  });
  updateRecoveryStatus();
}
function updateRecoveryStatus() {
  const el = document.querySelector('[data-recovery-status]');
  if (!el || !recovery) return;
  const state = recovery.state;
  const saved = state.savedRevision === null ? 'none' : `r${state.savedRevision}`;
  el.textContent = {
    ready: 'Recovery ready',
    pending: `Recovery queued r${state.requestedRevision} · saved ${saved}`,
    saving: `Saving recovery r${state.savingRevision} · saved ${saved}`,
    saved: `Recovery saved ${saved}`,
    failed: `Recovery failed r${state.failedRevision ?? state.requestedRevision} · Retry`,
  }[state.phase];
  el.title = state.error || (state.savedAt ? new Date(state.savedAt).toLocaleString() : '');
  el.classList.toggle('error', state.phase === 'failed');
  const group = document.querySelector('[data-recovery-failures]'),
    select = group?.querySelector('[data-recovery-failed-target]'),
    retry = group?.querySelector('[data-recovery-retry-target]');
  if (!group || !select || !retry) return;
  const failures = recovery.failedDocuments,
    previous = select.value;
  group.hidden = !failures.length;
  const summary = group.querySelector('summary');
  if (summary) summary.textContent = 'Recovery failed (' + failures.length + ')';
  select.innerHTML = failures
    .map(
      (item) =>
        '<option value="' +
        esc(item.id) +
        '">' +
        esc(item.name) +
        ' (document ' +
        item.generation +
        ') r' +
        item.failedRevision +
        ' (saved ' +
        (item.savedRevision === null ? 'none' : 'r' + item.savedRevision) +
        ')</option>',
    )
    .join('');
  if (failures.some((item) => item.id === previous)) select.value = previous;
  const target = failures.find((item) => item.id === select.value);
  retry.disabled = !target || target.phase !== 'failed';
  retry.textContent =
    target?.phase === 'saving' || target?.phase === 'pending'
      ? 'Retrying ' + target.name
      : target
        ? 'Retry ' + target.name
        : 'Retry document';
  if (target) {
    retry.dataset.recoveryRetryId = target.id;
    retry.dataset.recoveryRetryRevision = String(target.failedRevision);
  } else {
    delete retry.dataset.recoveryRetryId;
    delete retry.dataset.recoveryRetryRevision;
  }
  select.title = target?.error || '';
  retry.title = target?.error || '';
}
async function showRecoveryCopies(startup = false) {
  const before = readDocument(),
    generation = documents.generation;
  const copies = await listRecovery();
  if (!copies.length) {
    if (!startup) notify('No recovery copies');
    return;
  }
  if (
    generation !== documents.generation ||
    before !== readDocument() ||
    documents.hasPendingEdits()
  )
    return;
  const dialog = document.createElement('dialog');
  dialog.dataset.recoveryDialog = '';
  dialog.innerHTML = `<form method="dialog"><h3>Recover editing</h3><select aria-label="Recovery copy">${copies.map((item, i) => `<option value="${i}">${esc(item.name)} · ${esc(new Date(item.savedAt).toLocaleString())}${item.previous ? ' · Previous copy' : ''}</option>`).join('')}</select><p>Recovery opens as an unsaved document.</p><button value="restore">Restore copy</button> <button value="later">Later</button></form>`;
  document.body.append(dialog);
  const chosen = await new Promise((resolve) => {
    dialog.addEventListener(
      'close',
      () => {
        resolve(
          dialog.returnValue === 'restore'
            ? copies[Number(dialog.querySelector('select').value)]
            : null,
        );
        dialog.remove();
      },
      { once: true },
    );
    dialog.showModal();
  });
  if (!chosen) return;
  if (
    generation !== documents.generation ||
    before !== readDocument() ||
    documents.hasPendingEdits()
  )
    throw Error('Document changed; choose the recovery copy again');
  if (!startup && !(await confirmReplace('restoring a recovery copy'))) return;
  const contents = await readRecovery(chosen.id),
    next = deserializeProject(contents);
  await preflightImages(next);
  if (
    generation !== documents.generation ||
    before !== readDocument() ||
    documents.hasPendingEdits()
  )
    throw Error('Document changed; current document preserved');
  await prepareOpenDocument(next);
  render(true);
  const protectedCopy = await recovery.preserve(chosen.id);
  notify(
    protectedCopy
      ? 'Recovery restored · Save As to keep a project file'
      : 'Recovery restored; recovery write failed',
    !protectedCopy,
  );
  return true;
}
function replaceDocument(
  next,
  { binding = null, saved = false, preparedBridge = null, activeCompositionId = null } = {},
) {
  if (closeInputBlocked()) throw Error('Close protection is not ready');
  const project = asCompositionProject(next);
  activeCompositionId ??= project.compositions[0].id;
  // Validate every Composition before retiring the current document's view state.
  const replacement = createCompositionSessionOwner(project, {
    ...sessionOptions,
    activeCompositionId,
    fonts: preparedBridge ? () => fontsFromBridge(preparedBridge) : sessionOptions.fonts,
  });
  const previousBridge = variableBridge;
  // A reopened project must explicitly reattach a matching file in this document.
  privateFontFiles = [];
  sourceEpoch++;
  sourcePicker = null;
  sourceReturn = null;
  cancelVariableAction();
  resetTransient();
  compositionViewStates.clear();
  collapsedLayerFolders.clear();
  detailsState.clear();
  contextMenuScroll.clear();
  viewerState = createViewerState();
  session = replacement;
  history = session.historyView;
  layerClipboard.clear();
  variableBridge = preparedBridge;
  documents.replace({ binding, saved });
  if (previousBridge && previousBridge !== preparedBridge) previousBridge.dispose();
  zoom = 1;
  canvasFit = true;
  pan = [0, 0];
  graphZoom = 1;
  graphFitInset = 0;
  tool = 'select';
  selectedGuide = null;
  activeLayer = initialLayerId(history.doc);
  selected = current().nodes[0]?.id;
  artworkTarget = null;
  artworkSelection = new Set();
  selection = new Set();
}
function compositionViewDefaults(doc) {
  const layerId = initialLayerId(doc),
    layer = doc.layers.find((item) => item.id === layerId),
    selectedNode = layer?.nodes[0]?.id || null;
  return {
    activeLayer: layerId,
    selected: selectedNode,
    selection: selectedNode ? [selectedNode] : [],
    artworkTarget: null,
    artworkSelection: [],
    pointSelection: { nodeId: null, ids: [] },
    pointFocus: null,
    selectedGuide: null,
    zoom: 1,
    canvasFit: true,
    pan: [0, 0],
    graphZoom: 1,
    graphFitInset: 0,
    graphScroll: [0, 0],
    tool: 'select',
    guideIds: guideSettings(doc).guides.map((guide) => guide.id),
    viewerState: createViewerState(),
  };
}
function saveCompositionViewState() {
  const graph = app.querySelector('.graph-scroll');
  const state = {
    activeLayer,
    selected,
    selection: [...selection],
    artworkTarget,
    artworkSelection: [...artworkSelection],
    pointSelection: { nodeId: pointSelection.nodeId, ids: [...pointSelection.ids] },
    pointFocus: pointFocus ? { ...pointFocus } : null,
    selectedGuide,
    zoom,
    canvasFit,
    pan: [...pan],
    graphZoom,
    graphFitInset,
    graphScroll: graph ? [graph.scrollLeft, graph.scrollTop] : [0, 0],
    tool,
    viewerState,
  };
  compositionViewStates.save(session.activeCompositionId, state);
  return state;
}
function restoreCompositionViewState() {
  const state = compositionViewStates.restore(
    session.activeCompositionId,
    history.doc,
    compositionViewDefaults(history.doc),
  );
  activeLayer = state.activeLayer;
  selected = state.selected;
  selection = new Set(state.selection);
  artworkTarget = state.artworkTarget;
  artworkSelection = new Set(state.artworkSelection);
  if (artworkTarget && artworkSelection.has(artworkTarget)) activeLayer = artworkTarget;
  pointSelection = {
    nodeId: state.pointSelection.nodeId,
    ids: new Set(state.pointSelection.ids),
  };
  pointFocus = state.pointFocus ? { ...state.pointFocus } : null;
  selectedGuide = state.selectedGuide;
  zoom = state.zoom;
  canvasFit = state.canvasFit;
  pan = [...state.pan];
  graphZoom = state.graphZoom;
  graphFitInset = state.graphFitInset ?? 0;
  tool = state.tool;
  viewerState = state.viewerState;
  return state.graphScroll;
}
function finishCompositionSwitch(project) {
  pruneCompositionViews(project.compositions);
  const graphScroll = restoreCompositionViewState();
  render(false, null, graphScroll);
  updateDocumentStatus();
  return true;
}
function beforeCompositionSwitch() {
  saveCompositionViewState();
  resetTransient();
}
let compositionInteractionEpoch = 0;
for (const type of ['pointerdown', 'click', 'keydown', 'input', 'focusin'])
  document.addEventListener(type, () => compositionInteractionEpoch++, true);

function compositionSwitchBusy(allowedDialog = null, allowedAction = null) {
  return !!(
    compositionActionBusy(allowedDialog, allowedAction, true) ||
    colorUseNavigationBusy(allowedDialog, allowedAction, true) ||
    editorPicker ||
    fontRequest ||
    documents.saving ||
    documents.transitioning
  );
}
function switchActiveComposition(
  compositionId,
  { allowedDialog = null, isCurrent = () => true } = {},
) {
  if (compositionSwitchBusy(allowedDialog))
    throw Error('Finish or cancel the current edit before changing compositions');
  if (compositionId === session.activeCompositionId) return false;
  const project = session.projectSnapshot();
  if (!project.compositions.some((composition) => composition.id === compositionId))
    throw Error('Unknown active Composition ID');
  let switched;
  try {
    switched = session.switchComposition(compositionId, { beforeCommit: beforeCompositionSwitch });
  } catch (error) {
    if (error.code !== 'PREPARATION_REQUIRED') throw error;
    return prepareCompositionSwitch(compositionId, project, { allowedDialog, isCurrent });
  }
  return switched ? finishCompositionSwitch(project) : false;
}
async function prepareCompositionSwitch(compositionId, project, { allowedDialog, isCurrent }) {
  const owner = session,
    bridge = variableBridge || createVariableDocumentPreparer(),
    action = {
      owner,
      bridge,
      switching: true,
      ownedBridge: !variableBridge,
      revision: owner.state.expectedRevision,
      projectRevision: owner.projectRevision,
      sourceId: owner.activeCompositionId,
      generation: documents.generation,
      operation: documents.operation,
      interactionEpoch: compositionInteractionEpoch,
      controller: createVariablePreparationController(),
    };
  variableAction = action;
  notify('Preparing variable text… Escape cancels');
  try {
    const token = await owner.prepareCompositionSwitch(compositionId, bridge, {
      signal: action.controller.signal,
    });
    if (variableAction !== action) return false;
    if (
      session !== owner ||
      owner.state.expectedRevision !== action.revision ||
      owner.projectRevision !== action.projectRevision ||
      owner.activeCompositionId !== action.sourceId ||
      documents.generation !== action.generation ||
      documents.operation !== action.operation ||
      compositionInteractionEpoch !== action.interactionEpoch ||
      !isCurrent() ||
      compositionSwitchBusy(allowedDialog, action)
    )
      throw Error('Document changed while preparing; select the Composition again');
    owner.commitPreparedCompositionSwitch(token, { beforeCommit: beforeCompositionSwitch });
    variableBridge = bridge;
    variableAction = null;
    notify('');
    return finishCompositionSwitch(project);
  } catch (error) {
    if (variableAction !== action) return false;
    cancelVariableAction();
    throw Error(variableError(error));
  }
}
function renderCompositionTablist() {
  const compositions = session.projectSnapshot().compositions,
    activeId = session.activeCompositionId,
    select = app.querySelector('[data-active-composition]')?.closest('label'),
    workspace = app.querySelector('.workspace');
  if (tabRenderSession !== session || tabRenderCompositionId !== activeId) {
    focusedCompositionTabId = activeId;
    tabRenderSession = session;
    tabRenderCompositionId = activeId;
  }
  if (compositions.length < 2) return;
  focusedCompositionTabId ??= activeId;
  if (!compositions.some((composition) => composition.id === focusedCompositionTabId))
    focusedCompositionTabId = activeId;
  const tablist = document.createElement('div');
  tablist.className = 'composition-tabs';
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-label', 'Compositions');
  tablist.setAttribute('aria-orientation', 'horizontal');
  for (const composition of compositions) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'composition-tab';
    tab.id = `composition-tab-${composition.id}`;
    tab.dataset.activeComposition = composition.id;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', 'composition-panel');
    tab.setAttribute('aria-selected', String(composition.id === activeId));
    tab.tabIndex = composition.id === focusedCompositionTabId ? 0 : -1;
    tab.title = composition.name;
    tab.setAttribute('aria-keyshortcuts', 'F2');
    tab.textContent = composition.name;
    tablist.append(tab);
  }
  select?.replaceWith(tablist);
  if (workspace) {
    workspace.id = 'composition-panel';
    workspace.setAttribute('role', 'tabpanel');
    workspace.setAttribute('aria-labelledby', `composition-tab-${activeId}`);
  }
}
function focusCompositionTab(compositionId) {
  const tabs = [...app.querySelectorAll('[role="tab"][data-active-composition]')],
    tab = tabs.find((item) => item.dataset.activeComposition === compositionId);
  if (!tab) return;
  focusedCompositionTabId = compositionId;
  for (const item of tabs) item.tabIndex = item === tab ? 0 : -1;
  tab.focus();
}
async function activateCompositionTab(compositionId) {
  const initialFocus = document.activeElement,
    initialInteractionEpoch = compositionInteractionEpoch;
  const focusWasTab = initialFocus?.matches?.('[role="tab"][data-active-composition]');
  try {
    if (!(await switchActiveComposition(compositionId))) return;
    if (
      focusWasTab &&
      compositionInteractionEpoch === initialInteractionEpoch &&
      (document.activeElement === initialFocus || document.activeElement === document.body)
    )
      focusCompositionTab(session.activeCompositionId);
  } catch (error) {
    notify(error.message, true);
  }
}
for (const type of ['pointerdown', 'click'])
  app.addEventListener(
    type,
    (event) => {
      if (!event.target.closest?.('[role="tab"][data-active-composition]')) return;
      if (!compositionSwitchBusy()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      notify('Finish or cancel the current edit before changing compositions', true);
    },
    true,
  );
app.addEventListener('keydown', (event) => {
  const tab = event.target.closest?.('[role="tab"][data-active-composition]');
  if (!tab || event.altKey || event.ctrlKey || event.metaKey) return;
  const tabs = [...app.querySelectorAll('[role="tab"][data-active-composition]')],
    index = tabs.indexOf(tab);
  if (index < 0) return;
  let target = null;
  switch (event.key) {
    case 'ArrowRight':
      target = tabs[(index + 1) % tabs.length];
      break;
    case 'ArrowLeft':
      target = tabs[(index + tabs.length - 1) % tabs.length];
      break;
    case 'Home':
      target = tabs[0];
      break;
    case 'End':
      target = tabs.at(-1);
      break;
    case 'Enter':
    case ' ':
    case 'Space':
      event.preventDefault();
      activateCompositionTab(tab.dataset.activeComposition);
      return;
    case 'F2':
      event.preventDefault();
      try {
        renameCompositionDialog(tab.dataset.activeComposition);
      } catch (error) {
        notify(error.message, true);
      }
      return;
    default:
      return;
  }
  event.preventDefault();
  focusCompositionTab(target.dataset.activeComposition);
});
function addComposition() {
  if (variableAction) throw Error('Finish or cancel variable font preparation first');
  if (documents.hasDraft()) throw Error('Finish or cancel the active edit first');
  saveCompositionViewState();
  resetTransient();
  const compositionId = session.createComposition();
  compositionViewStates.forget(compositionId);
  pruneCompositionViews(session.projectSnapshot().compositions);
  const graphScroll = restoreCompositionViewState();
  render(false, null, graphScroll);
  updateDocumentStatus();
}
function compositionActionBusy(
  allowedDialog = null,
  allowedAction = null,
  allowCleanControl = false,
) {
  const pointNode =
      pointDeltaDraft && current().nodes.find((item) => item.id === pointDeltaDraft.nodeId),
    selectedPoints = pointNode ? selectedPointIds(pointNode) : [];
  return !!(
    sourceNavigationBusy(allowedDialog, allowedAction, allowCleanControl) ||
    documents.hasDraft() ||
    sharedColors.editing ||
    (selectedPoints.length &&
      (selected === pointNode.id || !pointNode.collapsed) &&
      pointDeltaMatches(pointNode.id, selectedPoints)) ||
    session.hasTextDrafts
  );
}

function moveSelectionForFolder(folderId, out = false, direction = null) {
  if (compositionActionBusy())
    throw Error('Finish or cancel the current edit before moving Layers');
  const ordering = direction !== null,
    owner = session,
    envelope = owner.state,
    projectRevision = owner.projectRevision,
    generation = documents.generation,
    compositionId = owner.activeCompositionId,
    selectedIds = [...artworkSelection],
    activeTarget = artworkTarget,
    payload = ordering ? { folderId, direction } : { folderId, layerIds: selectedIds },
    plan = ordering ? planLayerFolderOrder : out ? planLayerFolderRemoval : planLayerFolderMove,
    initial = plan(history.doc, payload);
  const assertCurrent = () => {
    if (
      session !== owner ||
      documents.generation !== generation ||
      owner.activeCompositionId !== compositionId ||
      owner.state.sessionId !== envelope.sessionId ||
      owner.state.expectedRevision !== envelope.expectedRevision ||
      owner.projectRevision !== projectRevision ||
      artworkTarget !== activeTarget ||
      artworkSelection.size !== selectedIds.length ||
      selectedIds.some((id) => !artworkSelection.has(id))
    )
      throw Error('Project or selection changed. Start the move again.');
  };
  const commit = (dialog = null) => {
    assertCurrent();
    if (compositionActionBusy(dialog)) throw Error('Finish or cancel the current edit first.');
    assertCurrent();
    const currentPlan = plan(history.doc, payload);
    if (
      currentPlan.orderChanged !== initial.orderChanged ||
      currentPlan.paintOrder.some((id, index) => id !== initial.paintOrder[index])
    )
      throw Error('Layer order changed. Start the move again.');
    assertCurrent();
    const before = history.entryToken;
    const result = owner.dispatch({
      ...envelope,
      type: ordering
        ? 'order-layer-folder'
        : out
          ? 'remove-layers-from-folder'
          : 'move-layers-to-folder',
      payload: { ...payload, expectedPaintOrder: initial.paintOrder },
    });
    if (result.changed) rememberViewNeutralHistory(before, history.entryToken);
    return result;
  };
  if (!initial.orderChanged) {
    const result = commit();
    if (result.changed) {
      render();
      updateDocumentStatus();
      notify(
        ordering ? 'Folder moved' : out ? 'Layers moved out of Folder' : 'Layers moved to Folder',
      );
    }
    return;
  }

  const target = history.doc.editor.layerFolders.find((folder) => folder.id === folderId),
    byId = new Map(history.doc.layers.map((layer) => [layer.id, layer])),
    selected = new Set(ordering ? initial.layerIds : selectedIds),
    names = new Map(),
    positions = new Map(),
    namePositions = new Map();
  for (const layer of history.doc.layers) {
    const name = layer.name || '(unnamed)';
    names.set(name, (names.get(name) || 0) + 1);
  }
  for (const layer of [...history.doc.layers].reverse()) {
    const name = layer.name || '(unnamed)',
      position = (namePositions.get(name) || 0) + 1;
    namePositions.set(name, position);
    positions.set(layer.id, position);
  }
  const dialog = document.createElement('dialog');
  dialog.className = 'layer-folder-move-dialog';
  dialog.setAttribute('aria-labelledby', 'layer-folder-move-heading');
  dialog.innerHTML =
    '<form><h3 id="layer-folder-move-heading"></h3><p>Overlapping artwork may look different.</p><div class="layer-folder-orders"><section><h4>Current order</h4><ol aria-label="Current Layer order, front to back" data-current-order></ol></section><section><h4>New order</h4><ol aria-label="New Layer order, front to back" data-new-order></ol></section></div><small>Front to back</small><output role="alert"></output><footer><button type="button" data-cancel>Cancel</button><button type="submit">Move Layers</button></footer></form>';
  dialog.querySelector('h3').textContent = ordering
    ? `Move ${target.name} ${direction}?`
    : out
      ? `Move Layers out of ${target.name}?`
      : `Move to ${target.name}?`;
  if (ordering) dialog.querySelector('button[type="submit"]').textContent = 'Move Folder';
  const appendOrder = (list, ids) => {
    for (const id of [...ids].reverse()) {
      const layer = byId.get(id),
        name = layer.name || '(unnamed)',
        item = document.createElement('li'),
        row = document.createElement('div'),
        label = document.createElement('span'),
        displayName = names.get(name) > 1 ? `${name} · ${positions.get(id)}` : name;
      label.className = 'layer-folder-order-name';
      label.textContent = name;
      label.title = displayName;
      item.dataset.layerId = id;
      item.setAttribute(
        'aria-label',
        `${displayName}${selected.has(id) ? (ordering ? ', moving' : ', selected') : ''}`,
      );
      item.classList.toggle('selected', selected.has(id));
      row.append(label);
      if (names.get(name) > 1) {
        const number = document.createElement('span');
        number.className = 'layer-folder-order-number';
        number.textContent = ` · ${positions.get(id)}`;
        row.append(number);
      }
      item.append(row);
      list.append(item);
    }
  };
  appendOrder(
    dialog.querySelector('[data-current-order]'),
    history.doc.layers.map(({ id }) => id),
  );
  appendOrder(dialog.querySelector('[data-new-order]'), initial.paintOrder);
  let committed = false,
    settled = false;
  function finishDialog() {
    if (settled) return;
    settled = true;
    dialog.remove();
    if (committed) {
      render();
      updateDocumentStatus();
      notify(
        ordering ? 'Folder moved' : out ? 'Layers moved out of Folder' : 'Layers moved to Folder',
      );
    } else refreshLayerFolderActions();
    if (session !== owner || documents.generation !== generation) return;
    if (!committed) {
      try {
        assertCurrent();
      } catch {
        return;
      }
    }
    const folder = [...app.querySelectorAll('[data-layer-folder]')].find(
      (item) => item.dataset.layerFolder === folderId,
    );
    (committed
      ? folder?.querySelector('[data-folder-name]')
      : folder?.querySelector(
          ordering
            ? `[data-folder-order][data-folder-direction="${direction}"]`
            : out
              ? '[data-folder-out]'
              : '[data-folder-add]',
        )
    )?.focus({ preventScroll: true });
  }
  function closeDialog() {
    dialog.close();
    finishDialog();
  }
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    if (!composing) closeDialog();
  });
  dialog.addEventListener('keydown', (event) => {
    if (
      (composing || event.isComposing || event.keyCode === 229) &&
      ['Enter', 'Escape'].includes(event.key)
    )
      event.preventDefault();
  });
  dialog.addEventListener('close', finishDialog);
  dialog.querySelector('[data-cancel]').addEventListener('click', () => {
    if (!composing) closeDialog();
  });
  dialog.querySelector('form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (event.isComposing || composing) return;
    try {
      committed = commit(dialog).changed;
      closeDialog();
    } catch (error) {
      dialog.querySelector('[role="alert"]').textContent = error.message;
    }
  });
  document.body.append(dialog);
  dialog.showModal();
  dialog.querySelector('[data-cancel]').focus();
}

// Preserve a focused draft while the Project menu is opened, then refuse this
// specific action before pointer focus or the generic Pen auto-finish handler.
document.addEventListener(
  'pointerdown',
  (event) => {
    if (!app.contains(event.target)) return;
    if (
      event.target.closest?.('[data-folder-add], [data-folder-out], [data-folder-order]') &&
      compositionActionBusy()
    ) {
      event.preventDefault();
      event.stopPropagation();
      notify('Finish or cancel the current edit before moving Layers', true);
      return;
    }
    const action = event.target.closest?.(
      '[data-action="rename-composition"], [data-action="delete-composition"]',
    );
    if (action && compositionActionBusy()) {
      event.preventDefault();
      event.stopPropagation();
      notify('Finish or cancel the current edit before changing compositions', true);
      return;
    }
    const summary = event.target.closest?.('summary');
    if (
      summary?.parentElement?.querySelector('[data-action="rename-composition"]') &&
      (editingControl(document.activeElement) || sharedColors.editing) &&
      compositionActionBusy()
    ) {
      event.preventDefault();
      event.stopPropagation();
    }
  },
  true,
);
app.addEventListener(
  'click',
  (event) => {
    if (
      !event.target.closest?.(
        '[data-action="rename-composition"], [data-action="delete-composition"]',
      ) ||
      !compositionActionBusy()
    )
      return;
    event.preventDefault();
    event.stopImmediatePropagation();
    notify('Finish or cancel the current edit before changing compositions', true);
  },
  true,
);

function renameCompositionDialog(compositionId = session.activeCompositionId) {
  if (compositionActionBusy()) throw Error('Finish or cancel the current edit before renaming');
  const owner = session,
    envelope = session.state,
    projectRevision = session.projectRevision,
    generation = documents.generation,
    target = session.projectSnapshot().compositions.find((item) => item.id === compositionId);
  if (!target) throw Error('Composition is unavailable');
  const dialog = document.createElement('dialog');
  dialog.className = 'composition-rename-dialog';
  dialog.setAttribute('aria-labelledby', 'composition-rename-heading');
  dialog.innerHTML =
    '<form><h3 id="composition-rename-heading">Rename composition</h3><label>Name<input data-composition-name maxlength="100000" spellcheck="false"></label><output role="alert"></output><footer><button type="button" data-cancel>Cancel</button><button type="submit">Rename</button></footer></form>';
  const input = dialog.querySelector('input'),
    status = dialog.querySelector('output');
  input.value = target.name;
  const initialInputValue = input.value;
  let composingName = false,
    committed = false,
    settled = false;
  const resetComposingName = () => {
    composingName = false;
  };
  const onWindowBlur = () => resetComposingName();
  dialog.addEventListener('compositionstart', () => {
    composingName = true;
  });
  dialog.addEventListener('compositionend', () => {
    composingName = false;
  });
  dialog.addEventListener('focusout', resetComposingName);
  window.addEventListener('blur', onWindowBlur);
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    if (!composingName) closeDialog();
  });
  dialog.addEventListener('keydown', (event) => {
    if (
      (composingName || event.isComposing || event.keyCode === 229) &&
      ['Enter', 'Escape'].includes(event.key)
    )
      event.preventDefault();
  });
  input.addEventListener('input', () => {
    status.textContent = '';
  });
  dialog.querySelector('[data-cancel]').addEventListener('click', () => {
    if (!composingName) closeDialog();
  });
  dialog.querySelector('form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (composingName || event.isComposing) return;
    const name = input.value;
    if (name !== initialInputValue && !name.trim()) {
      status.textContent = 'Name cannot be empty.';
      input.focus();
      return;
    }
    try {
      if (
        session !== owner ||
        documents.generation !== generation ||
        session.projectRevision !== projectRevision ||
        session.state.sessionId !== envelope.sessionId ||
        session.state.expectedRevision !== envelope.expectedRevision ||
        compositionActionBusy(dialog)
      )
        throw Error('Project changed. Close and reopen rename.');
      // Text inputs can sanitize an existing CR/LF name for display. Treat the
      // unchanged displayed value as a no-op without rewriting the saved name.
      if (name === initialInputValue) {
        closeDialog();
        return;
      }
      const priorUI = selectionSnapshot(true);
      const result = session.dispatch({
        ...envelope,
        type: 'rename-composition',
        payload: {
          compositionId,
          name,
          expectedName: target.name,
          expectedProjectRevision: projectRevision,
        },
      });
      committed = result.changed;
      if (committed) {
        selectionHistory.set(history.past.at(-1), priorUI);
        selectionHistory.set(history.doc, selectionSnapshot(true));
      }
      closeDialog();
    } catch (error) {
      status.textContent = error.message;
    }
  });
  function finishDialog() {
    if (settled) return;
    settled = true;
    resetComposingName();
    window.removeEventListener('blur', onWindowBlur);
    dialog.remove();
    if (committed) {
      render();
      updateDocumentStatus();
      notify('Composition renamed');
    }
    if (
      session !== owner ||
      documents.generation !== generation ||
      (!committed &&
        (session.projectRevision !== projectRevision ||
          session.state.sessionId !== envelope.sessionId ||
          session.state.expectedRevision !== envelope.expectedRevision))
    )
      return;
    const tab = [...app.querySelectorAll('[role="tab"][data-active-composition]')].find(
      (item) => item.dataset.activeComposition === compositionId,
    );
    if (tab) focusCompositionTab(compositionId);
    else app.querySelector('header .command-menu > summary')?.focus({ preventScroll: true });
  }
  function closeDialog() {
    dialog.close();
    // Native close events are queued. Finish now so a later close task cannot
    // rerender or restore focus over the user's next keyboard/pointer action.
    finishDialog();
  }
  dialog.addEventListener('close', finishDialog);
  document.body.append(dialog);
  dialog.showModal();
  input.focus();
  input.select();
}
function compositionHasExternalReferences(project, compositionId) {
  const other = {
    ...project,
    compositions: project.compositions.filter((item) => item.id !== compositionId),
  };
  const references = [
    ...(project.schemaVersion >= COMPOSITION_PROPERTY_REFERENCE_SCHEMA_VERSION
      ? compositionPropertyReferencesInProject(other)
      : []),
    ...(project.schemaVersion >= QUALIFIED_COLOR_REFERENCE_SCHEMA_VERSION
      ? qualifiedColorReferencesInProject(other)
      : []),
    ...(project.schemaVersion >= COMPONENT_COMPOSITION_REFERENCE_SCHEMA_VERSION
      ? componentCompositionReferencesInProject(other)
      : []),
  ];
  return references.some((ref) => ref.compositionId === compositionId);
}
function captureCompositionDeletionAuthority() {
  return {
    owner: session,
    generation: documents.generation,
    activeId: session.activeCompositionId,
    projectRevision: session.projectRevision,
    envelope: session.state,
  };
}
function assertCompositionDeletionAuthority(authority) {
  const { owner, generation, activeId, projectRevision, envelope } = authority;
  if (
    session !== owner ||
    documents.generation !== generation ||
    owner.activeCompositionId !== activeId ||
    owner.state.sessionId !== envelope.sessionId
  )
    throw Error('STALE_SESSION: document changed');
  if (
    owner.projectRevision !== projectRevision ||
    owner.state.expectedRevision !== envelope.expectedRevision
  )
    throw Error('STALE_REVISION: document changed');
}
function dispatchCompositionDeletion(
  command,
  allowedDialog = null,
  authority = captureCompositionDeletionAuthority(),
) {
  const { owner, generation, projectRevision } = authority;
  const assertReady = () => {
    assertCompositionDeletionAuthority(authority);
    if (compositionActionBusy(allowedDialog))
      throw Error('Finish or cancel the current edit before deleting a composition');
    assertCompositionDeletionAuthority(authority);
  };
  assertReady();
  const payload = command.payload;
  if (!payload || typeof payload !== 'object' || Array.isArray(payload))
    throw Error('Invalid command payload');
  const request = {
    type: 'delete-composition',
    sessionId: command.sessionId,
    expectedRevision: command.expectedRevision,
    payload: {
      compositionId: payload?.compositionId,
      expectedName: payload?.expectedName,
      expectedProjectRevision: payload?.expectedProjectRevision,
    },
  };
  assertReady();
  const previousActive = owner.activeCompositionId,
    before = history.entryToken,
    currentView = saveCompositionViewState();
  const result = owner.dispatch(request);
  if (
    session !== owner ||
    documents.generation !== generation ||
    owner.projectRevision !== projectRevision + (result.changed ? 1 : 0) ||
    owner.state.sessionId !== result.sessionId
  )
    throw Error('STALE_SESSION: document changed');
  let graphScroll = null;
  if (result.changed) {
    const id = result.deletedCompositionId;
    const view = id === previousActive ? currentView : compositionViewStates.snapshot(id);
    rememberDeletedComposition(before, history.entryToken, id, view);
    if (owner.activeCompositionId !== previousActive) {
      resetTransient();
      pruneCompositionViews(owner.projectSnapshot().compositions);
      graphScroll = restoreCompositionViewState();
    } else pruneCompositionViews(owner.projectSnapshot().compositions);
  }
  return { result, graphScroll };
}
function dispatchDeletedCompositionHistory(command, type, authority, deleted) {
  const { owner, generation, projectRevision, activeId } = authority;
  assertCompositionDeletionAuthority(authority);
  if (compositionActionBusy()) throw Error('Finish or cancel the current edit before Undo/Redo');
  assertCompositionDeletionAuthority(authority);
  const request = {
    type,
    sessionId: command.sessionId,
    expectedRevision: command.expectedRevision,
    payload: command.payload,
  };
  assertCompositionDeletionAuthority(authority);
  if (compositionActionBusy()) throw Error('Finish or cancel the current edit before Undo/Redo');
  assertCompositionDeletionAuthority(authority);
  const entryToken = history.entryToken;
  saveCompositionViewState();
  const deletedView =
    entryToken === deleted.before ? compositionViewStates.snapshot(deleted.compositionId) : null;
  const result = owner.dispatch(request);
  if (
    session !== owner ||
    documents.generation !== generation ||
    owner.projectRevision !== projectRevision + (result.changed ? 1 : 0) ||
    owner.state.sessionId !== result.sessionId
  )
    throw Error('STALE_SESSION: document changed');
  let graphScroll = null;
  if (result.changed) {
    if (deletedView) deleted.view = deletedView;
    const compositionChanged = owner.activeCompositionId !== activeId;
    if (compositionChanged) resetTransient();
    restoreDeletedCompositionView(deleted);
    if (compositionChanged) graphScroll = restoreCompositionViewState();
  }
  return { result, graphScroll };
}
function deleteCompositionDialog() {
  if (compositionActionBusy())
    throw Error('Finish or cancel the current edit before deleting a composition');
  const owner = session,
    envelope = owner.state,
    projectRevision = owner.projectRevision,
    generation = documents.generation,
    project = owner.projectSnapshot(),
    compositionId = owner.activeCompositionId,
    target = project.compositions.find((item) => item.id === compositionId);
  if (!target) throw Error('Composition is unavailable');
  if (project.compositions.length < 2) throw Error('Cannot delete the last Composition');
  const dialog = document.createElement('dialog');
  dialog.className = 'composition-delete-dialog';
  dialog.setAttribute('aria-labelledby', 'composition-delete-heading');
  dialog.innerHTML =
    '<form><h3 id="composition-delete-heading">Delete composition?</h3><p data-composition-name></p><p data-composition-identity hidden></p><p data-composition-references hidden>References in other compositions may become unavailable.</p><output role="alert"></output><footer><button type="button" data-cancel>Cancel</button><button type="submit">Delete</button></footer></form>';
  const name = dialog.querySelector('[data-composition-name]'),
    identity = dialog.querySelector('[data-composition-identity]'),
    status = dialog.querySelector('[role="alert"]');
  name.textContent = target.name || '(unnamed)';
  name.title = target.name;
  identity.hidden = project.compositions.filter((item) => item.name === target.name).length < 2;
  identity.textContent = `ID · ${target.id}`;
  dialog.querySelector('[data-composition-references]').hidden = !compositionHasExternalReferences(
    project,
    compositionId,
  );
  let committed = false,
    graphScroll = null;
  dialog.querySelector('[data-cancel]').addEventListener('click', () => dialog.close());
  dialog.querySelector('form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (event.isComposing || composing) return;
    try {
      if (
        session !== owner ||
        documents.generation !== generation ||
        owner.projectRevision !== projectRevision ||
        owner.state.sessionId !== envelope.sessionId ||
        owner.state.expectedRevision !== envelope.expectedRevision ||
        compositionActionBusy(dialog)
      )
        throw Error('Project changed. Close and reopen delete.');
      const outcome = dispatchCompositionDeletion(
        {
          ...envelope,
          type: 'delete-composition',
          payload: {
            compositionId,
            expectedName: target.name,
            expectedProjectRevision: projectRevision,
          },
        },
        dialog,
      );
      committed = outcome.result.changed;
      graphScroll = outcome.graphScroll;
      dialog.close();
    } catch (error) {
      status.textContent = error.message;
    }
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (committed) {
      render(false, null, graphScroll);
      updateDocumentStatus();
      notify('Composition deleted');
    }
    if (
      session !== owner ||
      documents.generation !== generation ||
      (!committed &&
        (owner.projectRevision !== projectRevision ||
          owner.state.sessionId !== envelope.sessionId ||
          owner.state.expectedRevision !== envelope.expectedRevision))
    )
      return;
    const tab = [...app.querySelectorAll('[role="tab"][data-active-composition]')].find(
      (item) => item.dataset.activeComposition === owner.activeCompositionId,
    );
    if (tab) focusCompositionTab(owner.activeCompositionId);
    else app.querySelector('header .command-menu > summary')?.focus({ preventScroll: true });
  });
  document.body.append(dialog);
  dialog.showModal();
  dialog.querySelector('[data-cancel]').focus();
}
function download(text, name, type) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(new Blob([text], { type }));
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
textTools = textToolGroup({
  root: app,
  active: () => tool === 'Text',
  available: (canvas = false) => {
    const field = document.activeElement;
    const pendingField = field?.matches?.('input,textarea') && field.value !== field.defaultValue;
    return (
      !navigationBusy() &&
      !documents.hasDraft() &&
      !variableAction &&
      !sourcePicker &&
      !canvasTextEdit &&
      !nameEdit &&
      !pendingField &&
      !document.querySelector('dialog[open]') &&
      (!canvas || !space)
    );
  },
  activate: () => {
    tool = 'Text';
    characterEdit = null;
    render();
    document.querySelector('[data-tool="Text"]')?.focus({ preventScroll: true });
  },
  create: (at, writingMode) => createArtwork('Text', { at, writingMode }),
  point: canvasPoint,
});
app.addEventListener('click', async (e) => {
  let b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.keyerPick) {
    if (!b.disabled) pickKeyerInputColor(d.keyerPick);
    return;
  }
  if (d.pointSetSpacing) {
    if (!b.disabled) {
      const input = b.closest('[data-point-spacing-panel]')?.querySelector('[data-point-spacing]');
      b.blur();
      alignSelectedPoints(
        d.pointAlignNode,
        d.pointAlignToken,
        d.pointSetSpacing,
        'space-points',
        input?.value,
      );
    }
    return;
  }
  if (d.pointDistribute) {
    if (!b.disabled) {
      b.blur();
      alignSelectedPoints(
        d.pointAlignNode,
        d.pointAlignToken,
        d.pointDistribute,
        'distribute-points',
      );
    }
    return;
  }
  if (d.pointAlign) {
    if (!b.disabled) {
      b.blur();
      alignSelectedPoints(d.pointAlignNode, d.pointAlignToken, d.pointAlign);
    }
    return;
  }
  if (d.nodeGroupAction) {
    if (!b.disabled) nodeGroupAction(b);
    return;
  }
  if (d.pointScopeAction) {
    if (!b.disabled) {
      b.blur();
      selectPointScope(d.pointScopeNode, d.pointScopeToken, d.pointScopeAction);
    }
    return;
  }
  if (d.applyPointDelta || d.cancelPointDelta) {
    if (d.cancelPointDelta) cancelPointDelta();
    else if (!b.disabled) applyPointDelta(d.applyPointDelta);
    return;
  }
  if (d.activeComposition !== undefined) {
    activateCompositionTab(d.activeComposition);
    return;
  }
  if (Object.hasOwn(d, 'sourceNav')) {
    sourceNavigationAction(b);
    return;
  }
  if (d.pointPanelMode || d.pointPanelPage) {
    const id = d.pointPanelMode || d.pointPanelPage;
    const view = pointPanelViews.get(id) || { all: false, page: 0 };
    pointPanelViews.set(
      id,
      d.pointPanelMode
        ? { ...view, all: !view.all, page: 0 }
        : { ...view, page: Math.max(0, Number(d.page)) },
    );
    b.blur();
    refreshPointPanels();
    return;
  }
  if (d.selectPanelPoint) {
    const n = current().nodes.find((n) => n.id === d.node);
    if (!n) return;
    selected = n.id;
    selection = new Set([n.id]);
    artworkTarget = null;
    artworkSelection = new Set();
    pointFocus = { nodeId: n.id, pointId: d.selectPanelPoint };
    b.blur();
    selectPointTarget(n, { pointId: d.selectPanelPoint, key: 'position' }, e);
    render();
    return;
  }
  if (d.anchorPreset !== undefined) {
    if (!b.disabled)
      commandChange(
        'reposition-transform-anchor',
        { nodeId: d.anchorNode, preset: Number(d.anchorPreset) },
        'Anchor repositioned; artwork preserved',
      );
    return;
  }
  if (d.arrangementApply || d.arrangementClear) {
    if (b.disabled) return;
    const nodeId = d.arrangementApply || d.arrangementClear,
      gap = Number(
        b.closest('.character-arrangement')?.querySelector('[data-arrangement-gap]')?.value,
      );
    if (!flushArrangementText(nodeId, b.closest('.text-controls'))) return;
    commandChange(
      d.arrangementClear ? 'clear-character-arrangement' : 'set-character-arrangement',
      { nodeId, ...(d.arrangementApply ? { mode: 'equal-ink-gap', gap } : {}) },
      d.arrangementClear ? 'Authored character positions restored' : 'Maintained ink gaps applied',
    );
    return;
  }
  if (d.action === 'align-panel') {
    if (b.closest('.workspace-drawer')) workspacePanels.close('align');
    else workspacePanels.select('align');
    return;
  }
  if (d.distributeArtwork !== undefined || d.distributeGap !== undefined) {
    distributeArtwork(b);
    return;
  }
  if (d.alignArtwork !== undefined) {
    alignArtwork(b);
    return;
  }
  if (d.action === 'add-layer-folder') {
    syncLayerFolderSelection();
    if (deletionBusy() || variableAction) {
      notify('Finish the active edit before creating a Folder', true);
      return;
    }
    commandChange(
      'create-layer-folder',
      {
        name: 'Folder',
        layerIds: artworkTarget ? [...artworkSelection] : [],
        folderIds: [...selectedLayerFolders],
      },
      'Folder created',
    );
    return;
  }
  if (d.folderName !== undefined) return;
  if (d.folderSelect !== undefined) {
    selectLayerFolder(d.folderSelect, e.shiftKey);
    render();
    [...app.querySelectorAll('[data-folder-select]')]
      .find((item) => item.dataset.folderSelect === d.folderSelect)
      ?.focus({ preventScroll: true });
    return;
  }
  if (d.folderToggle !== undefined) {
    const id = d.folderToggle;
    const collapsed = collapsedLayerFolders.get(session.activeCompositionId) || new Set();
    if (collapsed.has(id)) collapsed.delete(id);
    else collapsed.add(id);
    collapsedLayerFolders.set(session.activeCompositionId, collapsed);
    render();
    [...app.querySelectorAll('[data-folder-toggle]')]
      .find((item) => item.dataset.folderToggle === id)
      ?.focus({ preventScroll: true });
    return;
  }
  if (
    d.folderAdd !== undefined ||
    d.folderOut !== undefined ||
    d.folderOrder !== undefined ||
    d.folderDissolve !== undefined
  ) {
    if (b.disabled || deletionBusy() || variableAction) return;
    if (d.folderAdd !== undefined || d.folderOut !== undefined || d.folderOrder !== undefined) {
      try {
        moveSelectionForFolder(
          d.folderAdd ?? d.folderOut ?? d.folderOrder,
          d.folderOut !== undefined,
          d.folderOrder !== undefined ? d.folderDirection : null,
        );
      } catch (error) {
        notify(error.message, true);
      }
      return;
    }
    const folderId = d.folderDissolve;
    const type = 'dissolve-layer-folder';
    commandChange(
      type,
      { folderId, layerIds: [...artworkSelection] },
      type === 'dissolve-layer-folder' ? 'Folder ungrouped' : 'Folder updated',
    );
    return;
  }
  if (d.orderLayer !== undefined) {
    orderArtwork(d.orderLayer, d.orderDirection);
    return;
  }
  if (d.duplicateArtwork !== undefined) {
    if (app.contains(b)) duplicateArtwork(d.duplicateArtwork, d.duplicateSelection);
    return;
  }
  if (d.selectArtworkNode !== undefined) {
    selectArtworkGraphNode(d.selectArtworkNode, d.quickLayer, b);
    return;
  }
  // Layer deletion must never auto-finish a Pen draft or cancel a live gesture.
  if (d.deleteLayer !== undefined) {
    deleteArtwork(d.deleteLayer);
    return;
  }
  if (d.action === 'rename-composition') {
    try {
      renameCompositionDialog();
    } catch (error) {
      notify(error.message, true);
    }
    return;
  }
  if (d.action === 'delete-composition') {
    if (b.disabled) return;
    try {
      deleteCompositionDialog();
    } catch (error) {
      notify(error.message, true);
    }
    return;
  }
  if (
    /^(new|open|import-svg|add-svg-part|save|save-as)$/.test(d.action || '') &&
    documents.hasPendingEdits()
  ) {
    notify('Finish or cancel the active edit before changing documents.', true);
    return;
  }
  if (d.penCancel !== undefined) {
    discardPenDraft();
    tool = 'select';
    notify('Draft path cancelled');
    render();
    document.querySelector('.canvas-stage').focus({ preventScroll: true });
    return;
  }
  if (d.penFinish !== undefined) {
    finishPenDraft();
    return;
  }
  if (penDraft && d.action === 'undo') {
    discardPenDraft();
    notify('Draft path cancelled');
    render();
    document.querySelector('.canvas-stage').focus({ preventScroll: true });
    return;
  }
  const viewAction = /^(zoom-|graph-|fit$|actual-size$|help$)/.test(d.action || '');
  if (penDraft && !viewAction && !b.closest('[inert]') && !finishPenDraft()) return;
  if (b.closest('[inert]')) return;
  const n = selectedNode();
  if (d.bypass) {
    cancelInteraction();
    const target = current().nodes.find((n) => n.id === d.bypass);
    commandChange(
      'set-node-bypassed',
      { nodeId: d.bypass, bypassed: !target?.bypassed },
      'Node bypass updated; settings and connections retained',
    );
    return;
  }
  if (d.styleTextRange || d.kernTextCursor) {
    const id = d.styleTextRange || d.kernTextCursor,
      el = b.closest('.text-controls')?.querySelector(`[data-text="${id}"]`),
      sourceNode = current().nodes.find((node) => node.id === id);
    const range =
      (el && textRanges.get(textRangeKey(el))) ||
      (el && { raw: el.value, start: el.selectionStart, end: el.selectionEnd });
    if (!el || !range || !sourceNode || current().locked) return;
    if (textDrafts.get(id)?.composition) {
      notify('Finish or cancel text composition first', true);
      return;
    }
    const draft = textDrafts.get(id);
    if (el.value !== sourceNode.text || draft?.state.changed)
      el.dispatchEvent(new Event('change', { bubbles: true }));
    try {
      const target = current().nodes.find((node) => node.id === id);
      if (range.raw !== target.text) throw Error('Text changed; select the range again');
      const ids = d.kernTextCursor
        ? characterPairInRange(
            target.text,
            target.characterPositions,
            range.start,
            range.end,
          ).split(':')
        : characterIdsInRange(target.text, target.characterPositions, range.start, range.end);
      if (d.kernTextCursor) {
        const layout = evaluate(current(), fonts, history.doc.imageAssets).textLayout(target.id);
        if (layout.reason) throw Error(layout.reason);
      }
      if (!ids.length) throw Error('Highlight one or more complete characters in Text first');
      artworkTarget = null;
      artworkSelection = new Set();
      selected = target.id;
      selection = new Set([target.id]);
      characterEdit = {
        node: target.id,
        layer: current().id,
        selected: new Set(ids),
        route: null,
        hover: null,
      };
      tool = 'select';
      render();
      document
        .querySelector(
          d.kernTextCursor ? '[data-character-kerning]' : '[data-character-style="font"]',
        )
        ?.focus({ preventScroll: true });
    } catch (error) {
      notify(error.message, true);
    }
    return;
  }
  if (d.characterKerningInherit !== undefined) {
    const context = characterContext(),
      pair = pairContext(context);
    if (pair)
      commandChange(
        'set-character-kerning',
        { nodeId: context.n.id, changes: { [pair.key]: null } },
        'Pair kerning inherited',
      );
    return;
  }
  if (d.characterStyleReset !== undefined || d.characterStyleInherit !== undefined) {
    const context = characterContext();
    if (!context?.typographySelected.length || context.typographyReason) return;
    const patch = d.characterStyleInherit
      ? { [d.characterStyleInherit]: null }
      : Object.fromEntries(CHARACTER_STYLE_KEYS.map((key) => [key, null]));
    commandChange(
      'set-character-style',
      { nodeId: selectedNode().id, characterIds: [...characterEdit.selected], patch },
      'Selected typography reset',
    );
    return;
  }
  if (d.characterMode) {
    cancelInteraction();
    artworkTarget = null;
    artworkSelection = new Set();
    selected = d.characterMode;
    selection = new Set([selected]);
    if (characterEdit?.node === d.characterMode) characterEdit = null;
    else if (!current().locked) {
      characterEdit = {
        node: d.characterMode,
        layer: current().id,
        selected: new Set(),
        route: null,
        hover: null,
      };
      tool = 'select';
    }
    render();
    document.querySelector('.canvas-stage').focus({ preventScroll: true });
    return;
  }
  if (d.editText) {
    artworkTarget = null;
    artworkSelection = new Set();
    selected = d.editText;
    selection = new Set([selected]);
    characterEdit = null;
    render();
    document
      .querySelector(`.inspector-body [data-text="${d.editText}"]`)
      ?.focus({ preventScroll: true });
    return;
  }
  if (d.characterShapeReset !== undefined) {
    const context = characterContext();
    if (!context?.selected.length || context.layout.reason) return;
    commandChange(
      'reset-character-adjustments',
      { nodeId: context.n.id, mode: 'transforms', characterIds: [...characterEdit.selected] },
      'Character shapes reset',
    );
    return;
  }
  if (d.characterReset) {
    commandChange(
      'reset-character-adjustments',
      {
        nodeId: selectedNode()?.id,
        mode: d.characterReset === 'all' ? 'all' : 'offsets',
        ...(d.characterReset === 'all' ? {} : { characterIds: [...characterEdit.selected] }),
      },
      d.characterReset === 'all' ? 'All character adjustments reset' : 'Character XY offsets reset',
    );
    return;
  }
  if (d.layoutCancel !== undefined) {
    layoutDraft = null;
    layoutPreview = false;
    render();
    return;
  }
  if (d.layoutApply !== undefined || d.layoutRemove !== undefined) {
    try {
      session.dispatch({
        ...session.state,
        type: 'set-layout-grid',
        payload: { config: d.layoutRemove !== undefined ? null : layoutConfig() },
      });
      layoutDraft = null;
      layoutPreview = false;
      selectedGuide = null;
      snapMatches = [];
      notify(
        d.layoutRemove !== undefined
          ? 'Layout guides removed; manual guides kept'
          : 'Layout guides generated',
      );
    } catch (e) {
      notify(e.message, true);
    }
    render();
    return;
  }
  if (d.layerGuide) {
    const l = history.doc.layers.find((x) => x.id === d.layerGuide);
    commandChange(
      'set-layer-state',
      { layerId: d.layerGuide, key: 'guide', value: !l.guide },
      !l.guide ? 'Guide layer: visible in editor, excluded from SVG' : 'Layer restored to artwork',
    );
    return;
  }
  if (d.addGuide) {
    const result = editGuides('create-guide', { axis: d.addGuide });
    if (result) {
      selectedGuide = result.guideId;
      render();
    }
    return;
  }
  if (d.selectGuide) {
    selectedGuide = d.selectGuide;
    render();
    return;
  }
  if (d.lockGuide || d.deleteGuide) {
    const guideId = d.lockGuide || d.deleteGuide,
      guide = guideSettings(history.doc).guides.find((g) => g.id === guideId);
    const result = d.lockGuide
      ? editGuides('set-guide', { guideId, key: 'locked', value: !guide?.locked })
      : editGuides('delete-guide', { guideId });
    if (result && d.deleteGuide && selectedGuide === guideId) {
      selectedGuide = null;
      render();
    }
    return;
  }
  if (d.action) {
    try {
      switch (d.action) {
        case 'undo': {
          const graphScroll = stepHistory();
          render(false, null, graphScroll);
          break;
        }
        case 'redo': {
          const graphScroll = stepHistory(true);
          render(false, null, graphScroll);
          break;
        }
        case 'save':
        case 'save-as': {
          try {
            const pending = documents.save(d.action === 'save-as');
            updateDocumentStatus();
            if (await pending) notify(desktop ? 'Project saved' : 'Project download started');
          } finally {
            updateDocumentStatus();
          }
          break;
        }
        case 'save-svg-export-preset':
        case 'save-png-export-preset': {
          const format = d.action === 'save-svg-export-preset' ? 'svg' : 'png';
          try {
            saveCurrentExportPreset(format);
          } catch (reason) {
            notify(reason?.message || 'Export preset could not be saved', true);
          }
          break;
        }
        case 'export':
        case 'export-png': {
          if (exportInFlight) break;
          exportInFlight = true;
          try {
            if (d.action === 'export') {
              const svg = exportSVG(history.doc, fonts, {
                unit: svgExportUnit,
                responsive: svgExportSizing === 'responsive',
                ...(svgExportPrecision === 'default'
                  ? {}
                  : { precision: Number(svgExportPrecision) }),
              });
              if (await saveFile(svg, 'nect-artwork.svg', 'svg'))
                notify('SVG exported · transparent artboard; guides excluded');
            } else {
              const size = pngDimensions(history.doc, pngExportSettings());
              const svg = exportSVG(history.doc, fonts);
              const ppi = pngExportMode === 'ppi' ? pngPpi : null,
                blob = await rasterizeSVG(svg, size, ppi);
              if (await saveFile(blob, 'nect-artwork.png', 'png'))
                notify(`PNG exported · ${size.width} × ${size.height} · transparent background`);
            }
          } finally {
            exportInFlight = false;
          }
          break;
        }
        case 'clear-layer-solo':
          commandChange('clear-layer-solo', {}, 'Solo cleared');
          break;
        case 'import-image':
          imagePick = {
            id: ++imageRequest,
            before: readDocument(),
            doc: history.doc,
            commandState: session.state,
          };
          document.querySelector('#image-file').value = '';
          document.querySelector('#image-file').click();
          break;
        case 'import-composition':
          try {
            await openCompositionImportDialog();
          } catch (error) {
            notify(
              `Composition import rejected; current document preserved: ${error.message}`,
              true,
            );
          }
          break;
        case 'asset-library':
          if (viewerState.mode === 'viewers') {
            // Assets belong to Artwork, not the read-only Viewer surfaces. Use
            // the real tab so its busy guard and mode refresh remain authoritative.
            app.querySelector('.viewer-tabs [data-viewer-mode="artwork"]')?.click();
            if (viewerState.mode === 'viewers') break;
            if (workspacePanels.active.left === 'assets') {
              workspacePanels.refresh();
              getAssetLibraryPanel()
                ?.querySelector('[data-asset-search]')
                ?.focus({ preventScroll: true });
              break;
            }
          }
          workspacePanels.select('assets');
          break;
        case 'add-svg-part':
          svgPartTarget(history.doc, current().id);
          svgPartPick = {
            id: ++svgPartRequest,
            before: readDocument(),
            generation: documents.generation,
            envelope: session.state,
            layerId: current().id,
          };
          if (desktop) {
            const request = svgPartPick;
            svgPartPick = null;
            notify('Choose an SVG file…');
            try {
              const opened = await openSVGSource();
              if (request.id !== svgPartRequest) break;
              if (opened) adoptSVGPart(opened.contents, opened.name, request);
              else notify('SVG selection cancelled');
            } catch (err) {
              notify(`SVG node rejected; current document preserved: ${err.message}`, true);
            }
          } else {
            document.querySelector('#svg-part-file').value = '';
            document.querySelector('#svg-part-file').click();
          }
          break;
        case 'import-svg':
          if (
            !(await confirmReplace(
              'replacing the active Composition with SVG (other Compositions are kept)',
            ))
          )
            break;
          if (desktop) {
            try {
              await importDesktopSVG();
            } catch (err) {
              notify(`SVG import rejected; current document preserved: ${err.message}`, true);
            }
          } else {
            document.querySelector('#import-svg-file').value = '';
            document.querySelector('#import-svg-file').click();
          }
          break;
        case 'open':
          await openProjectFileFlow();
          break;
        case 'project-manager':
        case 'project-manager-menu':
          await enterProjectManager();
          break;
        case 'add-composition':
          addComposition();
          notify('Composition added');
          break;
        case 'new': {
          await runNewProjectFlow();
          break;
        }
        case 'add-blank-layer': {
          // Changing layer scope must not retain an old layer's drag/wire target.
          cancelInteraction();
          const priorUI = selectionSnapshot();
          const created = session.dispatch({ ...session.state, type: 'create-blank-layer' });
          activeLayer = created.layerId;
          selected = null;
          artworkTarget = null;
          artworkSelection = new Set();
          selection = new Set();
          tool = 'select';
          selectionHistory.set(history.past.at(-1), priorUI);
          selectionHistory.set(history.doc, selectionSnapshot());
          notify('Added blank layer · Output is empty');
          render(true);
          document.querySelector('.canvas-stage').focus({ preventScroll: true });
          break;
        }
        case 'zoom-in':
        case 'zoom-out':
        case 'actual-size':
          if (!navigationBusy())
            zoomCanvas(
              d.action === 'actual-size' ? 1 : zoom * (d.action === 'zoom-in' ? 1.2 : 1 / 1.2),
            );
          break;
        case 'snap':
          editGuides('set-guide-setting', { key: 'snap', value: !guideSettings(history.doc).snap });
          break;
        case 'grid-panel':
          if (!gridOpen) closeTransientPanels('grid');
          gridOpen = !gridOpen;
          render();
          break;
        case 'layout-panel':
          if (!layoutOpen) closeTransientPanels('layout');
          layoutOpen = !layoutOpen;
          render();
          break;
        case 'guides-panel':
          if (!guidesOpen) closeTransientPanels('guides');
          guidesOpen = !guidesOpen;
          render();
          break;
        case 'fit':
          if (!navigationBusy()) fitArtboard();
          break;
        case 'blend-selected': {
          if (navigationBusy() || penDraft) break;
          const result = commandChange(
            'blend-selected',
            { nodeIds: [...selection], position: freePosition('Blend') },
            'Blend added; connect it to Output when ready',
            true,
          );
          if (result) {
            selected = result.nodeId;
            selection = new Set([selected]);
            artworkTarget = null;
            artworkSelection = new Set();
            render();
            revealNode(selected);
          }
          break;
        }
        case 'find-node': {
          if (navigationBusy() || penDraft) break;
          const layerId = current().id;
          const panel = openSearchPanel({
            title: 'Find node',
            action: 'Go to node',
            selectedId: selected,
            items: current().nodes.map((n) => ({
              id: n.id,
              label: nodeDisplayName(n),
              detail: `${n.type} · ${n.id}`,
            })),
            onCommit(item) {
              if (!item || current().id !== layerId) return;
              const node = current().nodes.find((n) => n.id === item.id);
              if (!node) return;
              panel.close();
              selected = node.id;
              selection = new Set([node.id]);
              artworkTarget = null;
              artworkSelection.clear();
              render();
              const viewport = document.querySelector('.graph-scroll'),
                card = document.querySelector(`.node[data-id="${node.id}"]`);
              const scroll = [
                (node.position[0] + (card?.offsetWidth || node.width || 264) / 2 + 16) * graphZoom -
                  viewport.clientWidth / 2,
                (node.position[1] + (card?.offsetHeight || 100) / 2 + 16 + graphFitInset) *
                  graphZoom -
                  viewport.clientHeight / 2,
              ].map((value) => Math.max(0, value));
              updateGraphBounds(scroll);
              viewport.scrollLeft = scroll[0];
              viewport.scrollTop = scroll[1];
              viewport.focus({ preventScroll: true });
              drawWires();
            },
          });
          break;
        }
        case 'graph-overview':
          if (!navigationBusy()) {
            graphOverviewOpen = !graphOverviewOpen;
            updateGraphOverview();
          }
          break;
        case 'save-node-preset':
        case 'update-node-preset':
        case 'apply-node-preset':
          changeNodePreset(d.action);
          break;
        case 'graph-fit':
        case 'graph-fit-selection':
          if (!navigationBusy()) fitGraph(d.action === 'graph-fit-selection');
          break;
        case 'graph-zoom-in':
        case 'graph-zoom-out':
          if (!navigationBusy())
            zoomGraph(graphZoom * (d.action === 'graph-zoom-in' ? 1.2 : 1 / 1.2));
          break;
        case 'graph-reset':
          if (!navigationBusy()) {
            graphFitInset = 0;
            zoomGraph(1);
            document.querySelector('.graph-scroll').scrollTo(0, 0);
          }
          break;
        case 'check-updates': {
          void portableUpdater.checkManually(app);
          break;
        }
        case 'review-update': {
          portableUpdater.openUpdateDialog(app);
          break;
        }
        case 'help': {
          let dialog = document.createElement('dialog');
          dialog.innerHTML =
            '<h3>Nect SVG</h3><p>The editor starts with a blank document. New creates a blank document; + Blank layer appends an empty vector Output. Each layer owns an independent node composition. Toolbar shapes and Text append independent artwork. Rectangle also exposes Corner radius and four Live Corner handles; Corner Round stays the path-based corner fillet for generated or open paths. Canvas or Layers selects final artwork; graph titles select a source node. Drag the node-stage outline/marker for source edits. Blank canvas clears selection. Shift-drag locks horizontal, vertical or 45°; release Shift to move freely. Focus the artboard for Arrow: 1 unit, Shift+Arrow: 10; unsupported artwork shows its reason. With Select, hold Alt over artwork to measure its W×H; with artwork selected, Alt-hover another artwork or blank artboard for gap and edge distances; dragging shows live ΔX/ΔY.</p><p>Pen creates independent Curve artwork without replacing existing layers. Click for corners, drag for Bézier handles, and click the first point to close. Enter, Escape or Finish path finishes an open curve. Cancel path discards the detached draft. One-point drafts are discarded on finish. Each finished path is one Undo. Add node → Curve and Use as output remain explicit graph operations.</p><p>Connect closed paths to Boolean A/B. Drag a path to Add input for C and later inputs. Save JSON retains all nodes and edits; SVG is the evaluated artwork.</p><p>Ctrl+Z / Ctrl+Shift+Z: Undo / Redo. Focus either view for +/− zoom, Ctrl/Cmd+1 actual size, Shift+1 fit; Ctrl/Cmd+0 fits the artboard. Artboard: plain wheel pans; Shift+wheel pans horizontally; Ctrl/Cmd+wheel zooms at the pointer. Space + drag or middle drag pans. Fit artboard centers the artboard; 100% is one document unit per CSS pixel.</p><p>Node graph: Ctrl/Cmd+D duplicates selected nodes beside the selection in one Undo. Middle drag, Ctrl/Cmd+Shift+drag or Space+drag pans; Alt or Ctrl/Cmd+wheel zooms (5–200%). Ctrl/Cmd+1 restores actual size while the graph is focused. Hold a dragged node near an edge to scroll; right/bottom grow automatically, left/top stop at the origin. Node edges and centers snap into alignment within 6 screen pixels; hold Ctrl/Cmd during the drag to bypass. Escape cancels a node drag. Fit all frames measured cards; Shift+2 fits selected cards. Reset view restores 100% at the origin. Fitting is limited to 5–200%.</p><p>Tools: A Direct selection, V Select, P Pen, C Circle, M or R Rectangle, L Ellipse, T Text, I Eyedropper. Ctrl/Cmd+2 locks the selected artwork or Layers; Ctrl/Cmd+Alt+2 unlocks all Layers. Ctrl/Cmd+3 hides the selection; Ctrl/Cmd+Alt+3 shows all Layers. Ctrl/Cmd+G groups selected Layers into a Folder; Ctrl/Cmd+Shift+G ungroups the selected Folder or its member Layers. These shortcuts pause while typing, composing text, or while a dialog, Project Manager or Pen draft is active; each action is one Undo.</p><button>Close</button>';
          dialog.querySelector('button').onclick = () => closeEditorDialog(dialog);
          showEditorDialog(dialog);
          break;
        }
      }
      // Pointer users can immediately hold Space and drag after clicking a view control.
      // Keyboard activation retains the button so Space keeps its native action.
      if (
        e.detail > 0 &&
        !navigationBusy() &&
        [
          'zoom-in',
          'zoom-out',
          'actual-size',
          'fit',
          'graph-zoom-in',
          'graph-zoom-out',
          'graph-fit',
          'graph-fit-selection',
          'graph-reset',
        ].includes(d.action)
      )
        document
          .querySelector(d.action.startsWith('graph-') ? '.graph-scroll' : '.canvas-stage')
          .focus({ preventScroll: true });
    } catch (err) {
      notify(err.message, true);
    }
    return;
  }
  if (d.openPrivateFont) {
    const nodeId = d.openPrivateFont;
    if (privateFontOpenPending) return;
    if (osTextDrafts.has(nodeId)) {
      notify('Apply or cancel the Text edit first', true);
      return;
    }
    const owner = session,
      envelope = owner.state,
      layerId = current().id,
      selectedAtOpen = selected,
      generation = documents.generation;
    privateFontOpenPending = true;
    try {
      const file = await openPrivateFontFile();
      if (!file) return;
      if (generation !== documents.generation || session !== owner) {
        notify('Document changed; open the font file again');
        return;
      }
      // Opening grants a process capability only; it never commits a document change.
      privateFontFiles = privateFontFiles
        .filter((entry) => entry.sha256 !== file.sha256)
        .concat(file);
      if (
        session !== owner ||
        current().id !== layerId ||
        selected !== selectedAtOpen ||
        owner.state.expectedRevision !== envelope.expectedRevision
      ) {
        notify('Font file opened; reopen Font to choose a face');
        render();
        return;
      }
      const currentNode = current().nodes.find((node) => node.id === nodeId);
      const choice = currentNode?.osFont?.source && privateFontChoice(currentNode.osFont.source);
      if (
        privateFontMissingStatus?.owner === owner &&
        privateFontMissingStatus.layerId === layerId &&
        privateFontMissingStatus.nodeId === nodeId &&
        samePrivateFontSource(privateFontMissingStatus.source, currentNode?.osFont?.source) &&
        choice &&
        sameFontFace(choice.face, currentNode.osFont.face)
      )
        notify('Font file attached for this session');
      render();
      const control = [...document.querySelectorAll('[data-change-font]')].find(
        (el) => el.dataset.changeFont === nodeId,
      );
      if (control) openFontPicker(control);
    } catch (error) {
      notify(error.message || String(error), true);
    } finally {
      privateFontOpenPending = false;
    }
    return;
  }
  if (d.changeFont) {
    openFontPicker(b);
    return;
  }
  if (d.loadFont || d.loadCharacterFont || d.loadVariableFont) {
    const target = current().nodes.find(
      (n) => n.id === (d.loadFont || d.loadCharacterFont || d.loadVariableFont),
    );
    if (d.loadVariableFont && target?.osFont) {
      notify(
        'Choose a supported static font first; variable import cannot preserve this Text',
        true,
      );
      return;
    }
    if (current().locked || target?.locked || target?.bypassed) {
      notify('Composition or Text is locked or disabled', true);
      return;
    }
    fontRequest = {
      id: ++fontRequestId,
      layer: current().id,
      node: d.loadFont || d.loadCharacterFont || d.loadVariableFont,
      variable: !!d.loadVariableFont,
      ...(d.loadCharacterFont ? { characters: [...(characterEdit?.selected || [])] } : {}),
      before: readDocument(),
      commandState: session.state,
    };
    const input = document.querySelector('#font-file');
    input.dataset.fontRequest = String(fontRequest.id);
    input.value = '';
    input.click();
    return;
  }
  if (d.tool) {
    cancelInteraction();
    characterEdit = null;
    tool = d.tool;
    if (tool === 'pen') {
      if (!['Curve', 'Multi Path', 'Path Remap'].includes(selectedNode()?.type)) {
        const route = directSelectionSource(history.doc, current().id, {
          fonts: resolveFonts(history.doc, activeFonts()),
        });
        if (route.supported) {
          selected = route.nodeId;
          selection = new Set([selected]);
          artworkTarget = null;
          artworkSelection = new Set();
        }
      }
      penId = null;
      notify(
        'Click a selected source path segment to add a point; click blank canvas for a new path. Alt-click an anchor for handles.',
      );
      render();
    } else if (tool === 'direct') {
      artworkTarget = null;
      artworkSelection = new Set();
      const route = directSelectionSource(history.doc, current().id, {
        fonts: resolveFonts(history.doc, activeFonts()),
      });
      if (route.supported) {
        selected = route.nodeId;
        selection = new Set([selected]);
        if (pointSelection.nodeId !== selected)
          pointSelection = { nodeId: selected, ids: new Set() };
      }
      notify(route.supported ? 'Drag blank canvas to select anchors; Shift adds' : route.reason);
      render();
      document.querySelector('.canvas-stage')?.focus({ preventScroll: true });
    } else if (tool === 'eyedropper') {
      notify(
        'Eyedropper: click a visible shape to pick its fill; Shift-click to pick its stroke. Esc returns to Select.',
      );
      render();
      document.querySelector('.canvas-stage')?.focus({ preventScroll: true });
    } else if (tool !== 'select') {
      createArtwork(tool);
      tool = 'select';
      render();
    } else render();
    return;
  }
  if (d.selectLayer) {
    if (
      !e.shiftKey &&
      lastNameClick?.layerId === d.selectLayer &&
      nameClicked(d.selectLayer, null, e)
    )
      return;
    resetTransient();
    selectArtwork(d.selectLayer, { toggle: e.shiftKey });
    render();
    if (!e.shiftKey) nameClicked(d.selectLayer, null, e);
    if (!nameEdit)
      (b.closest('[data-layer]')?.setAttribute('tabindex', '0'),
        b.closest('[data-layer]')?.focus({ preventScroll: true }));
    return;
  }
  if (d.visible || d.layerLock || d.layerSolo) {
    const layerId = d.visible || d.layerLock || d.layerSolo,
      key = d.visible ? 'visible' : d.layerSolo ? 'solo' : 'locked',
      l = history.doc.layers.find((x) => x.id === layerId);
    commandChange('set-layer-state', { layerId, key, value: !l[key] });
    return;
  }
  if (d.searchSource !== undefined) {
    const select = b.closest('.field').querySelector('select');
    if (select.disabled || current().locked) return;
    const panel = openSearchPanel({
      title: 'Connection nodes',
      action: 'Apply',
      selectedId: select.value,
      items: [...select.options].map((option) => ({
        id: option.value,
        label: option.textContent,
        detail: option.value,
        disabled: option.disabled,
      })),
      onCommit(item) {
        if (!item || !select.isConnected || current().locked) return;
        select.value = item.id;
        select.dispatchEvent(new window.Event('change', { bubbles: true }));
        panel.close();
      },
    });
    return;
  }
  if (d.connectMenu !== undefined) {
    let f = b.closest('.field'),
      nn = current().nodes.find((x) => x.id === f.dataset.node),
      q = parameter(nn, f.dataset.key);
    if (current().locked || q.locked) return;
    let dialog = document.createElement('dialog');
    dialog.innerHTML = `<h3>Connect ${esc(nn.name)} · ${esc(f.dataset.key)}</h3><p>Choose a ${q.type} source. Disconnect restores the saved value or expression.</p><select aria-label="Input source"><option value="">Disconnected</option>${current()
      .nodes.filter((x) => x.id !== nn.id)
      .flatMap((x) =>
        outputPorts(x)
          .filter((port) => socketCompatibleFor(x, nn, f.dataset.key, port.id))
          .map(
            (port) =>
              `<option value="${esc(port.id ? JSON.stringify([x.id, port.id]) : x.id)}" ${q.source === x.id && (q.sourcePort || 'output') === (port.id || 'output') ? 'selected' : ''}>${esc(x.name + (port.label ? ' ' + port.label : ''))} · ${esc(x.id)} · ${esc(port.id || 'output')}</option>`,
          ),
      )
      .join(
        '',
      )}</select><p><button data-confirm>Apply</button> <button data-cancel>Cancel</button></p>`;
    dialog.querySelector('[data-cancel]').onclick = () => closeEditorDialog(dialog);
    dialog.querySelector('[data-confirm]').onclick = () => {
      const source = dialog.querySelector('select').value;
      const [sourceId, sourcePort] = source.startsWith('[')
        ? JSON.parse(source)
        : [source, undefined];
      commandChange(
        source ? 'connect' : 'disconnect',
        { sourceId, sourcePort, nodeId: nn.id, key: f.dataset.key },
        'Connection updated',
      );
      closeEditorDialog(dialog);
    };
    showEditorDialog(dialog);
    searchConnectionOptions(dialog);
    return;
  }
  if (d.lock !== undefined || d.fx !== undefined) {
    let f = b.closest('.field'),
      nn = current().nodes.find((x) => x.id === f.dataset.node),
      q = parameter(nn, f.dataset.key);
    const payload = { layerId: current().id, nodeId: nn.id, key: f.dataset.key };
    if (d.lock !== undefined)
      commandChange('set-parameter-lock', { ...payload, locked: !q.locked }, 'Parameter updated');
    else {
      if (q.locked || current().locked) return;
      const dialog = document.createElement('dialog');
      const parameterLabel = starParameterLabel(nn.type, f.dataset.key);
      const hint =
        q.type === 'Boolean'
          ? 'true / false · value (Base) · ! && ||'
          : q.type === 'Vector2'
            ? 'X; Y · value reads each component’s Base.'
            : 'value reads this input’s Base.';
      dialog.innerHTML = `<h3>Expression · ${esc(nn.name)} · ${esc(parameterLabel)}</h3><p>${esc(hint)}</p><input aria-label="Parameter expression" autocomplete="off" spellcheck="false"><p><button data-insert-reference>Insert parameter reference…</button></p><p><button data-confirm>Apply</button> <button data-cancel>Cancel</button></p>`;
      if (q.type === 'Color')
        dialog.innerHTML = `<h3>Color expression</h3><input aria-label="Parameter expression" autocomplete="off" spellcheck="false" placeholder="value"><p><button data-insert-reference>Insert Color reference…</button></p><p><button data-confirm>Apply</button> <button data-cancel>Cancel</button></p>`;
      const input = dialog.querySelector('input');
      input.value = q.expression || '';
      if (q.type === 'Color')
        dialog.querySelector('[data-insert-reference]').textContent = 'Insert reference…';
      const expressionOwner = session,
        expressionEnvelope = expressionOwner.state,
        expressionRevision = expressionOwner.projectRevision,
        expressionComposition = expressionOwner.activeCompositionId,
        expressionGeneration = documents.generation,
        expressionStatus = document.createElement('p');
      let expressionProject = null,
        targetDisplay = null;
      const targetCache = new Map();
      expressionStatus.setAttribute('role', 'alert');
      expressionStatus.hidden = true;
      dialog.querySelector('[data-confirm]').parentElement.before(expressionStatus);
      const expressionIsCurrent = () =>
        session === expressionOwner &&
        documents.generation === expressionGeneration &&
        session.projectRevision === expressionRevision &&
        session.activeCompositionId === expressionComposition &&
        current().id === payload.layerId &&
        session.state.sessionId === expressionEnvelope.sessionId &&
        session.state.expectedRevision === expressionEnvelope.expectedRevision;
      const showStaleExpression = () => {
        expressionStatus.textContent = 'Document changed. Close and reopen the expression editor.';
        expressionStatus.hidden = false;
      };
      const targets = (type) => {
        if (!expressionIsCurrent()) return [];
        if (!expressionProject) {
          expressionProject = expressionOwner.projectSnapshot();
          targetDisplay = expressionTargetDisplay(history.doc, current().id, {
            project: expressionProject,
            activeCompositionId: expressionComposition,
          });
        }
        const isPenDraft = penDraft?.layer === current();
        if (!isPenDraft && targetCache.has(type)) return targetCache.get(type);
        const result = authoredExpressionTargets(
          nn.id,
          type,
          f.dataset.key,
          expressionProject,
          expressionComposition,
        );
        if (!isPenDraft) targetCache.set(type, result);
        return result;
      };
      if (q.type === 'Color') {
        const check = (event) => {
          if (!event?.isComposing) colorDraftValidity(input, nn.id, f.dataset.key);
        };
        input.addEventListener('input', check);
        input.addEventListener('compositionend', check);
        check();
      }
      const completion = attachExpressionCompletion(
        input,
        () => {
          const available = [...targets(q.type), ...(q.type === 'Color' ? targets('Scalar') : [])];
          return targetDisplay ? available.map(targetDisplay.completion) : [];
        },
        q.type,
        q.type === 'Color' ? () => colorDraftValidity(input, nn.id, f.dataset.key) : undefined,
      );
      dialog.querySelector('[data-insert-reference]').onclick = () => {
        completion.hide();
        if (!expressionIsCurrent()) {
          showStaleExpression();
          return;
        }
        const start = input.selectionStart ?? input.value.length,
          end = input.selectionEnd ?? start,
          available = targets(expressionReferenceType(input.value, start, q.type));
        const panel = openSearchPanel({
          title: 'Parameter references',
          action: 'Insert',
          maxVisible: 100,
          filterItems: targetDisplay.filter,
          rankItems: (items, query) => {
            const ordinal = /(?:^|\s)point\s+(\d+)(?=\s|$)/i.exec(query.normalize('NFKC'));
            if (!ordinal) return items;
            const exact = [],
              remaining = [];
            for (const item of items)
              (item.pointOrdinal === Number(ordinal[1]) ? exact : remaining).push(item);
            return [...exact, ...remaining];
          },
          items: available.map(targetDisplay.picker),
          onCommit(item) {
            if (!item) return;
            if (!expressionIsCurrent()) {
              panel.close();
              showStaleExpression();
              input.focus();
              return;
            }
            input.value = input.value.slice(0, start) + item.id + input.value.slice(end);
            panel.close();
            input.focus();
            input.setSelectionRange(start + item.id.length, start + item.id.length);
            if (q.type === 'Color') colorDraftValidity(input, nn.id, f.dataset.key);
          },
        });
      };
      dialog.querySelector('[data-cancel]').onclick = () => closeEditorDialog(dialog);
      // Keep completion dismissal from moving dialog buttons between pointer down/up.
      for (const button of dialog.querySelectorAll('[data-confirm], [data-cancel]'))
        button.onmousedown = (event) => event.preventDefault();
      dialog.querySelector('[data-confirm]').onclick = () => {
        if (!expressionIsCurrent()) {
          showStaleExpression();
          return;
        }
        if (q.type === 'Color' && !colorDraftValidity(input, nn.id, f.dataset.key)) {
          input.reportValidity();
          return;
        }
        if (
          commandChange(
            'set-parameter-expression',
            { ...payload, expression: input.value },
            'Parameter updated',
            false,
            expressionEnvelope,
          )
        )
          closeEditorDialog(dialog);
      };
      dialog.addEventListener('keydown', (event) => {
        if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          closeEditorDialog(dialog);
        }
        if (event.key === 'Enter' && event.target === input) {
          event.preventDefault();
          dialog.querySelector('[data-confirm]').click();
        }
      });
      showEditorDialog(dialog);
      input.focus();
    }
    return;
  }
  if (d.preview)
    commandChange(
      'preview-node',
      { nodeId: d.preview, position: freePosition('Fill') },
      'Output connected',
    );
  if (d.collapse)
    commandChange(
      'set-node-settings',
      {
        nodeId: d.collapse,
        settings: { collapsed: !current().nodes.find((n) => n.id === d.collapse)?.collapsed },
      },
      'Node display updated',
    );
  if (d.delete) {
    const result = commandChange('delete-node', { nodeId: d.delete }, 'Node deleted', true);
    if (result && selected === d.delete) {
      selected = null;
      selection.delete(d.delete);
    }
    render();
  }
  if (d.compositionJump) {
    if (history.doc.layers.some((l) => l.id === d.compositionJump)) {
      activeLayer = d.compositionJump;
      selected = null;
      selection = new Set();
      artworkTarget = null;
      artworkSelection = new Set();
      render();
    }
    return;
  }
  if (d.referenceJump) {
    const ref = current().nodes.find((n) => n.id === d.referenceJump);
    try {
      artworkTarget = null;
      artworkSelection = new Set();
      selected = referenceTarget(current(), ref).id;
      selection = new Set([selected]);
      render();
      revealNode(selected);
    } catch (e) {
      notify(e.message, true);
    }
    return;
  }
  if (d.duplicate) duplicateGraphNodes(d.duplicate);
  if (d.applyOsText) {
    const el =
      document.querySelector(`.inspector-body [data-os-text="${d.applyOsText}"]`) ||
      document.querySelector(`[data-os-text="${d.applyOsText}"]`);
    if (el) void commitOsText(d.applyOsText, el.value);
    return;
  }
  if (d.loadOsAxes) {
    void loadOsAxes(d.loadOsAxes);
    return;
  }
  if (d.resetOsAxes) {
    const n = current().nodes.find((n) => n.id === d.resetOsAxes && n.osFont?.version >= 3);
    if (n && !osTextDrafts.has(n.id))
      void commitOsText(n.id, n.text, {
        axes: Object.fromEntries(n.osFont.axes.map((a) => [a.tag, a.defaultValue])),
      });
    return;
  }
  if (d.cancelOsText) {
    osTextDrafts.delete(d.cancelOsText);
    render();
    return;
  }
  if (d.refreshOsFonts !== undefined) {
    void refreshOsFontCatalog();
    return;
  }
  if (d.expandBlend) {
    const graphMeasurements = {};
    const targetIds = new Set(current().nodes.map((node) => node.id));
    for (const el of document.querySelectorAll('.graph .node')) {
      const width = el.offsetWidth,
        height = el.offsetHeight;
      if (
        targetIds.has(el.dataset.id) &&
        width > 0 &&
        width <= 550 &&
        height > 0 &&
        height <= 65536
      )
        graphMeasurements[el.dataset.id] = { width, height };
    }
    const result = commandChange(
      'expand-blend',
      { nodeId: d.expandBlend, graphMeasurements },
      'Blend expanded to editable paths',
    );
    if (result) {
      pointSelection = { nodeId: null, ids: new Set() };
      render();
    }
    return;
  }
  if (d.bakeTextOutline) {
    if (osTextDrafts.has(d.bakeTextOutline)) {
      notify('Apply or cancel the Text edit first', true);
      return;
    }
    const result = commandChange(
      'bake-text-outline',
      { nodeId: d.bakeTextOutline },
      'Text converted to editable paths',
    );
    if (result) {
      characterEdit = null;
      pointSelection = { nodeId: null, ids: new Set() };
      render();
    }
    return;
  }
  if (d.pathUnit) {
    const n = current().nodes.find((n) => n.id === d.node),
      unit = n?.units?.find((unit) => unit.id === d.pathUnit);
    if (!unit) return;
    const ids = unitPointIds(n, unit),
      old = selectedPointIds(n),
      remove = e.shiftKey && ids.every((id) => old.includes(id));
    pointPanelViews.delete(n.id);
    pointFocus = null;
    pointSelection = { nodeId: n.id, ids: new Set(e.shiftKey ? old : []) };
    for (const id of ids) remove ? pointSelection.ids.delete(id) : pointSelection.ids.add(id);
    artworkTarget = null;
    artworkSelection = new Set();
    selected = n.id;
    selection = new Set([n.id]);
    render();
    return;
  }
  if (d.movePathUnit) {
    commandChange(
      'translate-path-units',
      { nodeId: d.node, unitIds: [d.movePathUnit], delta: d.delta.split(',').map(Number) },
      'Path unit moved',
    );
    return;
  }
  if (d.addPoint) commandChange('create-point', { nodeId: d.addPoint }, 'Point added');
  if (d.deletePoint)
    commandChange('delete-point', { nodeId: d.node, pointId: d.deletePoint }, 'Point removed');
  if (d.clearBatch) {
    remapBatch(d.clearBatch).selected.clear();
    render();
  }
  if (d.applyBatch)
    commandChange(
      'edit-remap',
      {
        nodeId: d.applyBatch,
        action: 'translate',
        pointIds: [...remapBatch(d.applyBatch).selected],
        delta: remapBatch(d.applyBatch).delta,
      },
      'Selected points moved as one edit',
    );
  if (d.rebindRemap)
    commandChange(
      'edit-remap',
      { nodeId: d.node, action: 'rebind', pointId: d.rebindRemap },
      'Retained edit explicitly rebound to the current point',
    );
  if (d.enableRemap)
    commandChange(
      'edit-remap',
      { nodeId: d.node, action: 'enable', pointId: d.enableRemap },
      'Point Value / Expression / Node Input controls enabled',
    );
  if (d.clearEdits)
    commandChange('edit-remap', { nodeId: d.clearEdits, action: 'clear' }, 'Vertex edits cleared');
});
async function commitFont(bytes, name, request) {
  if (fontRequest?.id !== request.id) return;
  if (request.isCurrent && !request.isCurrent())
    throw Error('Document or selection changed; reopen Font');
  if (readDocument() !== request.before || activeLayer !== request.layer)
    throw Error('Document changed while reading; load the font again');
  if (
    request.characters &&
    (characterEdit?.node !== request.node ||
      request.characters.join(',') !== [...(characterEdit?.selected || [])].join(','))
  )
    throw Error('Character selection changed while reading; load the font again');
  const source = current().nodes.find((n) => n.id === request.node);
  const payload = {
    layerId: request.layer,
    nodeId: request.node,
    bytes,
    fileName: name,
    ...(request.characters ? { characterIds: request.characters } : {}),
  };
  let result;
  if (source?.variation) {
    if (request.characters) throw Error('Variable fonts require whole Text');
    const asset = makeFontAsset(bytes, name, history.doc.fontAssets);
    result = await preparedChange(
      'set-variable-font',
      {
        layerId: request.layer,
        nodeId: request.node,
        fontId: asset.id,
        axes: null,
        asset,
      },
      'Static font imported',
      request.commandState,
      false,
      request.isCurrent,
      request.signal,
    );
    if (!result) return;
  } else {
    result = session.dispatch({
      ...request.commandState,
      type: source?.osFont ? 'replace-os-text-font' : 'adopt-font',
      payload,
    });
  }
  notify(`Loaded ${result.fontName || name} · saved JSON will include this font`);
  render();
  return result;
}
async function refreshOsFontCatalog() {
  if (
    !desktop ||
    osFontCatalogPending ||
    (typeof listOsOutlineFonts !== 'function' && typeof listDesktopFontFaces !== 'function')
  )
    return;
  await readCurrentOsFontCatalog();
}
async function readCurrentOsFontCatalog() {
  const request = ++osFontCatalogRequest;
  osFontCatalogPending = true;
  render();
  editorPicker?.updateFontCatalog?.();
  const catalog = await readOsFontCatalog({
    listFamilies: typeof listOsOutlineFonts === 'function' ? listOsOutlineFonts : undefined,
    listFaces: typeof listDesktopFontFaces === 'function' ? listDesktopFontFaces : undefined,
  });
  if (request === osFontCatalogRequest) {
    osFontCatalog = catalog;
    osFontCatalogPending = false;
    render();
    editorPicker?.updateFontCatalog?.();
  }
  return catalog;
}
function stageOsText(el, composing = false) {
  const n = current().nodes.find((n) => n.id === el.dataset.osText && n.osFont);
  if (!n) return;
  if (el.value === n.text && !composing) {
    osTextDrafts.delete(n.id);
    return;
  }
  const draft = osTextDrafts.get(n.id) || {};
  Object.assign(draft, { value: el.value, composing, pending: false, request: null });
  osTextDrafts.set(n.id, draft);
  updateDocumentStatus();
}
function privateFontChoice(sourceRef) {
  if (!sourceRef) return null;
  for (const file of privateFontFiles) {
    const member = file.faces.find(({ faceIndex }) =>
      samePrivateFontSource(sourceRef, {
        kind: 'file-native-v1',
        sha256: file.sha256,
        faceIndex,
      }),
    );
    if (member) return { token: file.token, sourceRef, face: member.face };
  }
  return null;
}
async function preparePrivateText(source, choice, patch = {}) {
  const same =
    source.osFont?.source &&
    samePrivateFontSource(source.osFont.source, choice.sourceRef) &&
    sameFontFace(source.osFont.face, choice.face);
  const intentSource = same ? source : { ...source, osFont: undefined };
  if (!same && patch.axes === undefined) {
    const axes = await listPrivateFontAxes(choice.token, choice.sourceRef.faceIndex);
    if (axes.length)
      patch = { ...patch, axes: Object.fromEntries(axes.map((a) => [a.tag, a.baseValue])) };
  }
  const result = await shapePrivateFontText(
    choice.token,
    choice.sourceRef.faceIndex,
    desktopTextIntent(intentSource, choice.face, patch, choice.sourceRef),
  );
  if (
    !samePrivateFontSource(result?.source, choice.sourceRef) ||
    !sameFontFace(result?.outline?.face, choice.face)
  )
    throw Error('Font file response did not match the attached face');
  return result;
}
async function prepareDesktopText(source, face, patch = {}, forceInstalled = false) {
  if (source.osFont?.source && !forceInstalled) {
    const choice = privateFontChoice(source.osFont.source);
    if (!choice || !sameFontFace(choice.face, face))
      throw Error('Font file missing; reattach the same file');
    return (await preparePrivateText(source, choice, patch)).outline;
  }
  // Switching to an installed face must not inherit a file-native source or axes.
  const intentSource =
    forceInstalled && source.osFont?.source ? { ...source, osFont: undefined } : source;
  const same = intentSource.osFont?.version >= 3 && sameFontFace(intentSource.osFont.face, face);
  if (!same && patch.axes === undefined && typeof listDesktopFontAxes === 'function') {
    const axes = await listDesktopFontAxes(face);
    if (axes.length)
      patch = { ...patch, axes: Object.fromEntries(axes.map((a) => [a.tag, a.baseValue])) };
  }
  return shapeDesktopText(desktopTextIntent(intentSource, face, patch));
}
async function loadOsAxes(nodeId) {
  const n = current().nodes.find((n) => n.id === nodeId && n.osFont?.version === 2),
    owner = session,
    envelope = session.state,
    layerId = current().id;
  if (
    !n ||
    n.locked ||
    current().locked ||
    osTextDrafts.has(nodeId) ||
    typeof listDesktopFontAxes !== 'function'
  )
    return;
  try {
    const choice = n.osFont.source && privateFontChoice(n.osFont.source);
    if (n.osFont.source && (!choice || !sameFontFace(choice.face, n.osFont.face)))
      throw Error('Font file missing; reattach the same file');
    const axes = choice
      ? await listPrivateFontAxes(choice.token, choice.sourceRef.faceIndex)
      : await listDesktopFontAxes(n.osFont.face);
    if (
      session !== owner ||
      current().id !== layerId ||
      selected !== nodeId ||
      session.state.expectedRevision !== envelope.expectedRevision
    )
      throw Error('Document or selection changed; check axes again');
    if (!axes.length) {
      notify('This face has no variable axes');
      return;
    }
    await commitOsText(nodeId, n.text, {
      axes: Object.fromEntries(axes.map((a) => [a.tag, a.baseValue])),
    });
  } catch (error) {
    notify(error.message || String(error), true);
    if (error.message === 'Font file missing; reattach the same file' && n.osFont.source)
      privateFontMissingStatus = { owner, layerId, nodeId, source: n.osFont.source };
  }
}
async function commitOsText(nodeId, value, settings = {}) {
  const n = current().nodes.find((n) => n.id === nodeId && n.osFont);
  if (!n || !desktop || n.locked || current().locked) return;
  let draft = osTextDrafts.get(nodeId);
  if (draft?.pending || draft?.composing || composing) return;
  const settingsOnly = !draft && value === n.text && Object.keys(settings).length > 0;
  if (value === n.text && !Object.keys(settings).length) {
    osTextDrafts.delete(nodeId);
    updateDocumentStatus();
    return;
  }
  if (!draft) {
    draft = { value, composing: false };
    osTextDrafts.set(nodeId, draft);
  }
  const owner = session,
    envelope = session.state,
    layerId = current().id,
    ticket = {};
  draft.pending = true;
  draft.request = ticket;
  draft.value = value;
  try {
    const modern = n.osFont.version >= 2;
    const intent = modern
      ? desktopTextIntent(n, n.osFont.face, { text: value, ...settings }, n.osFont.source)
      : osTextIntent({ ...n, text: value }, { allowEmpty: true });
    notify('Preparing OS Text…');
    const outline = modern
      ? await prepareDesktopText(n, n.osFont.face, { text: value, ...settings })
      : await outlineOsText({
          family: n.osFont.family,
          style: n.osFont.style,
          ...intent,
        });
    if (osTextDrafts.get(nodeId) !== draft || draft.request !== ticket) return;
    if (
      session !== owner ||
      current().id !== layerId ||
      selected !== nodeId ||
      session.state.expectedRevision !== envelope.expectedRevision
    )
      throw Error('Document or selection changed; apply the Text edit again');
    if (
      modern
        ? JSON.stringify(outline.face) !== JSON.stringify(n.osFont.face)
        : outline.family !== n.osFont.family || outline.style !== n.osFont.style
    )
      throw Error('Unmatched OS font response');
    const result = commandChange(
      'set-os-font-text',
      {
        nodeId,
        text: intent.text,
        outline,
        settings,
        ...(n.osFont.source ? { source: n.osFont.source } : {}),
      },
      'OS Text updated',
      false,
      envelope,
    );
    if (result) {
      osTextDrafts.delete(nodeId);
      render();
    }
  } catch (error) {
    if (osTextDrafts.get(nodeId) === draft && draft.request === ticket) {
      notify(`Text preserved: ${error.message || error}`, true);
      if (error.message === 'Font file missing; reattach the same file' && n.osFont.source)
        privateFontMissingStatus = { owner, layerId, nodeId, source: n.osFont.source };
    }
  } finally {
    if (osTextDrafts.get(nodeId) === draft && draft.request === ticket) {
      if (settingsOnly) osTextDrafts.delete(nodeId);
      else {
        draft.pending = false;
        draft.request = null;
      }
      render();
    }
  }
}
app.addEventListener('input', (event) => {
  if (event.target.dataset.osText)
    stageOsText(
      event.target,
      event.isComposing || osTextDrafts.get(event.target.dataset.osText)?.composing,
    );
});
app.addEventListener('change', (event) => {
  const el = event.target,
    nodeId = el.dataset.osWrap || el.dataset.osWrapWidth;
  if (!nodeId) return;
  const n = current().nodes.find((n) => n.id === nodeId && n.osFont?.version >= 2);
  if (!n || osTextDrafts.has(n.id)) return;
  const textWrap = el.dataset.osWrap
    ? el.value === 'basic'
      ? basicTextWrap(n.writingMode, wrapExtent(n.textWrap) ?? 320)
      : el.value === 'width'
        ? { width: wrapExtent(n.textWrap) ?? 320 }
        : null
    : withWrapExtent(n.textWrap, el.value.trim() ? Number(el.value) : NaN);
  void commitOsText(n.id, n.text, { textWrap });
});
app.addEventListener('change', (event) => {
  const el = event.target,
    key = el.dataset.osSetting;
  if (!key) return;
  const n = current().nodes.find((n) => n.id === el.dataset.osNode && n.osFont?.version >= 2);
  if (!n || osTextDrafts.has(n.id)) return;
  const value =
    el.type === 'checkbox'
      ? el.checked
      : ['alignment', 'writingMode'].includes(key)
        ? el.value
        : Number(el.value);
  void commitOsText(n.id, n.text, {
    [key]: value,
    ...(key === 'writingMode' && n.textWrap
      ? { textWrap: basicTextWrap(value, wrapExtent(n.textWrap)) }
      : {}),
  });
});
app.addEventListener('change', (event) => {
  const el = event.target,
    tag = el.dataset.osAxis;
  if (!tag) return;
  const n = current().nodes.find((n) => n.id === el.dataset.osNode && n.osFont?.version >= 3);
  if (!n || osTextDrafts.has(n.id)) return;
  if (!el.value.trim()) {
    notify('Enter an axis value', true);
    render();
    return;
  }
  const axes = Object.fromEntries(
    n.osFont.axes.map((a) => [a.tag, a.tag === tag ? Number(el.value) : a.value]),
  );
  void commitOsText(n.id, n.text, { axes });
});
app.addEventListener('compositionstart', (event) => {
  if (event.target.dataset.osText) stageOsText(event.target, true);
});
app.addEventListener('compositionend', (event) => {
  if (event.target.dataset.osText) stageOsText(event.target, false);
});
app.addEventListener('keydown', (event) => {
  const id = event.target.dataset.osText;
  if (!id || event.isComposing || event.keyCode === 229 || osTextDrafts.get(id)?.composing) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopImmediatePropagation();
    osTextDrafts.delete(id);
    render();
  } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    event.stopImmediatePropagation();
    void commitOsText(id, event.target.value);
  }
});
app.addEventListener(
  'cancel',
  (e) => {
    if (e.target.id === 'font-file' && String(fontRequest?.id) === e.target.dataset.fontRequest) {
      fontRequest = null;
      render();
    }
  },
  true,
);
function textDraft(el) {
  const n = current().nodes.find((n) => n.id === el.dataset.text);
  if (!n || n.variation) return null;
  let draft = textDrafts.get(n.id);
  if (
    draft &&
    draft.envelope.expectedRevision !== session.state.expectedRevision &&
    el.value === n.text &&
    !draft.composition
  ) {
    session.dispatch({
      ...session.state,
      type: 'cancel-text-draft',
      payload: { draftId: draft.state.draftId },
    });
    textDrafts.delete(n.id);
    draft = null;
  }
  if (!draft) {
    const envelope = session.state;
    try {
      draft = {
        saved: n.text,
        envelope,
        state: session.dispatch({
          ...envelope,
          type: 'begin-text-draft',
          payload: { layerId: current().id, nodeId: n.id },
        }),
        capture: null,
        composition: null,
      };
    } catch (error) {
      notify(error.message, true);
      return null;
    }
    textDrafts.set(n.id, draft);
  }
  return draft;
}
function beginCanvasTextEdit(layerId, event) {
  if (!graphemeEditingAvailable) {
    notify('Text editing requires grapheme segmentation support in this runtime', true);
    return false;
  }
  const layer = history.doc.layers.find((l) => l.id === layerId);
  if (!layer || layer.locked || !layerShown(layer) || session.hasTextComposition) return false;
  const result = evaluate(layer, fonts, history.doc.imageAssets);
  const occurrences = characterOccurrences(result.path).filter((o) => !o.reason);
  const point = canvasPoint(event);
  const hits = occurrences.filter((o) => {
    try {
      return result.textLayout(o.source).characters.some((g) => hitCharacter(g, o.matrix, point));
    } catch {
      return false;
    }
  });
  const sources = [...new Set((hits.length ? hits : occurrences).map((o) => o.source))];
  if (sources.length !== 1) return false;
  const node = layer.nodes.find((n) => n.id === sources[0] && n.type === 'Text');
  if (!node || node.locked || node.bypassed) return false;
  activeLayer = layerId;
  artworkTarget = null;
  artworkSelection = new Set();
  selected = node.id;
  selection = new Set([node.id]);
  characterEdit = null;
  const occurrence = (hits.length ? hits : occurrences).find((o) => o.source === node.id);
  canvasTextEdit = { layerId, nodeId: node.id, route: occurrence.route, occurrence };
  render();
  const stage = app.querySelector('.canvas-stage');
  const editor = document.createElement('textarea');
  editor.className = 'canvas-text-editor';
  editor.dataset.text = node.id;
  editor.setAttribute('aria-label', 'Edit canvas text');
  editor.title = 'Ctrl+Enter to finish; Escape to cancel';
  editor.value = node.text;
  stage.append(editor);
  let anchor;
  const selectAt = (event, extend) => {
    const context = canvasTextContext();
    if (!context) return;
    const index = nearestTextCaret(context.geometry, canvasPoint(event));
    if (!extend) anchor = index;
    else anchor ??= editor.selectionStart;
    editor.setSelectionRange(
      Math.min(anchor, index),
      Math.max(anchor, index),
      index < anchor ? 'backward' : 'forward',
    );
    updateCanvas(true);
  };
  editor.onpointerdown = (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    editor.focus({ preventScroll: true });
    selectAt(event, event.shiftKey);
    capturePointer(editor, event.pointerId);
  };
  editor.onpointermove = (event) => {
    if (!editor.hasPointerCapture(event.pointerId)) return;
    event.stopPropagation();
    selectAt(event, true);
  };
  editor.onpointerup = (event) => {
    if (editor.hasPointerCapture(event.pointerId)) editor.releasePointerCapture(event.pointerId);
    event.stopPropagation();
  };
  editor.onselect = editor.onkeyup = () => updateCanvas(true);
  editor.focus({ preventScroll: true });
  selectAt(event, false);
  positionCanvasTextEditor();
  return true;
}
function canvasTextContext(result = renderEvaluation) {
  // Geometry must read the displayed draft; current() deliberately owns committed authoring targets.
  if (!canvasTextEdit || !result?.path || displayLayer().id !== canvasTextEdit.layerId) return null;
  const n = displayLayer().nodes.find((n) => n.id === canvasTextEdit.nodeId);
  if (!n) return null;
  const occurrence =
    characterOccurrences(result.path).find((o) => o.route === canvasTextEdit.route) ||
    canvasTextEdit.occurrence;
  const defaults = {
    ...result.textDefaults(n.id),
    position: result.objectResizeState(n.id).position,
  };
  return {
    n,
    defaults,
    geometry: textEditGeometry(n, result.textLayout(n.id), occurrence, fonts, defaults),
  };
}
document.addEventListener('selectionchange', () => {
  if (document.activeElement?.matches('.canvas-text-editor')) updateCanvas();
});
function canvasTextOverlay(result) {
  const context = canvasTextContext(result),
    input = app.querySelector('.canvas-text-editor');
  if (!context || !input) return '';
  const { selectionStart: start, selectionEnd: end } = input;
  const caretIndex = input.selectionDirection === 'backward' ? start : end;
  const caret =
    context.geometry.carets.filter((c) => c.index <= caretIndex).at(-1) ||
    context.geometry.carets[0];
  const selected = context.geometry.selections.filter((g) => g.end > start && g.start < end);
  return `<g class="canvas-text-selection" aria-hidden="true">${selected.map((g) => `<polygon points="${g.points.map((p) => p.join(',')).join(' ')}"/>`).join('')}${caret ? `<path class="canvas-text-caret" data-caret-index="${caret.index}" d="M${caret.points[0].join(' ')}L${caret.points[1].join(' ')}"/>` : ''}</g>`;
}
const editorFonts = new Map();
function positionCanvasTextEditor() {
  const editor = app.querySelector('.canvas-text-editor'),
    context = editor && canvasTextContext();
  if (!context) return;
  const svg = app.querySelector('.artboard'),
    ctm = svg.getScreenCTM();
  if (!ctm) return;
  const stage = app.querySelector('.canvas-stage').getBoundingClientRect();
  const points = [
    ...context.geometry.carets.flatMap((c) => c.points),
    ...context.geometry.selections.flatMap((g) => g.points),
  ].map((p) => new DOMPoint(...p).matrixTransform(ctm));
  if (!points.length) return;
  const left = Math.min(...points.map((p) => p.x)),
    top = Math.min(...points.map((p) => p.y));
  Object.assign(editor.style, {
    left: left - stage.left - 3 + 'px',
    top: top - stage.top - 3 + 'px',
    width: Math.max(12, Math.max(...points.map((p) => p.x)) - left + 6) + 'px',
    height: Math.max(12, Math.max(...points.map((p) => p.y)) - top + 6) + 'px',
    fontSize: context.defaults.size * canvasScale() + 'px',
    lineHeight:
      (context.n.leading?.mode === 'manual'
        ? context.n.leading.value
        : context.defaults.size * context.defaults.lineSpacing) *
        canvasScale() +
      'px',
    letterSpacing: context.defaults.tracking * canvasScale() + 'px',
    writingMode: context.n.writingMode || 'horizontal-tb',
  });
  // Same local face for the native IME caret. Outlines/caret geometry remain authoritative.
  const fontId = context.n.font;
  if (typeof FontFace === 'function') {
    const asset = history.doc.fontAssets?.[fontId];
    if (!editorFonts.has(fontId) || editorFonts.get(fontId).data !== asset?.data) {
      const old = editorFonts.get(fontId);
      if (old) document.fonts.delete(old.face);
      const family = 'NectEditor_' + fontId.replace(/[^a-zA-Z0-9_]/g, '_');
      const source = asset
        ? Uint8Array.from(atob(asset.data), (c) => c.charCodeAt(0)).buffer
        : 'url(/fonts/DejaVuSans.ttf)';
      const face = new FontFace(family, source);
      editorFonts.set(fontId, {
        family,
        face,
        data: asset?.data,
        ready: face
          .load()
          .then((loaded) => {
            if (editorFonts.get(fontId)?.face === loaded) document.fonts.add(loaded);
          })
          .catch(() => {}),
      });
    }
    editor.style.fontFamily = editorFonts.get(fontId).family;
  }
}
function compactTextInspector() {
  const inspector = app.querySelector('.inspector-body');
  if (selectedNode()?.type !== 'Text' || !inspector) return;
  const icons = {
    writingMode: ['T→', 'T↓'],
    textAlignment: null,
    crossAlignment: null,
    referenceBounds: ['□', '↔'],
  };
  for (const [key, glyphs] of Object.entries(icons)) {
    const attr = key.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase());
    const select = inspector.querySelector(`select[data-${attr}]`);
    if (!select) continue;
    const field = select.closest('.field');
    field.classList.add('text-symbol-field');
    const label = field.querySelector('label');
    const axis =
      key === 'textAlignment'
        ? selectedNode().writingMode === 'vertical-rl'
          ? 'Y'
          : 'X'
        : key === 'crossAlignment'
          ? selectedNode().writingMode === 'vertical-rl'
            ? 'X'
            : 'Y'
          : null;
    label.innerHTML = `<span title="${esc(label.textContent)}">${axis || (key === 'writingMode' ? 'T' : '□')}</span>`;
    select.classList.add('visually-hidden');
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');
    const row = document.createElement('div');
    row.className = 'text-symbol-buttons';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', select.getAttribute('aria-label'));
    [...select.options].forEach((option, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.textSymbol = key;
      button.dataset.textSymbolValue = option.value;
      button.setAttribute(
        'aria-label',
        `${select.getAttribute('aria-label')}: ${option.textContent}`,
      );
      button.setAttribute('aria-pressed', String(select.value === option.value));
      button.classList.toggle('active', select.value === option.value);
      button.title = button.getAttribute('aria-label');
      button.disabled = current().locked;
      button.innerHTML = glyphs
        ? glyphs[index]
        : option.value === 'origin'
          ? '⊥'
          : alignmentIcon(
              (axis === 'Y' ? ['top', 'center-y', 'bottom'] : ['left', 'center-x', 'right'])[
                ['start', 'center', 'end'].indexOf(option.value)
              ],
            );
      button.onclick = () => {
        select.value = option.value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      };
      row.append(button);
    });
    field.append(row);
  }
  const symbols = {
    position: 'Position',
    size: 'Font size',
    letterSpacing: 'Tracking',
    lineSpacing: 'Line spacing',
  };
  for (const field of inspector.querySelectorAll('.field[data-node][data-key]')) {
    const symbol = symbols[field.dataset.key];
    if (!symbol) continue;
    const label = field.querySelector('label');
    if (!label) continue;
    label.title = label.textContent;
    label.textContent = symbol;
    field.classList.add('text-numeric-field');
  }
  arrangeTextInspector(inspector, !!characterEdit?.selected?.size);
}
function stageTextInput(el, transaction) {
  const draft = textDraft(el);
  if (!draft) return false;
  try {
    draft.state = session.dispatch({
      ...draft.envelope,
      type: 'stage-text-draft',
      payload: {
        draftId: draft.state.draftId,
        expectedDraftRevision: draft.state.draftRevision,
        action: transaction?.composition ? 'composition-end' : 'edit',
        previousRaw: transaction?.previousRaw ?? draft.state.text,
        nextRaw: el.value,
        selectionStart: transaction?.selectionStart,
        selectionEnd: transaction?.selectionEnd,
        inputType: transaction?.inputType,
      },
    });
    textPreview = session.textDraftSnapshot(draft.state.draftId).document;
    textPreviewRevision = draft.envelope.expectedRevision;
    for (const field of app.querySelectorAll('textarea[data-text]'))
      if (field !== el && field.dataset.text === el.dataset.text) field.value = el.value;
    updateCanvas(true);
    // Missing glyphs render as .notdef boxes rather than erasing the artwork;
    // keep the actionable font message visible in the always-present status bar.
    const previewError = renderEvaluation?.error;
    if (previewError) notify(previewError, true);
    else if (/^Missing glyphs in selected font/.test(message)) notify('Ready');
    return true;
  } catch (error) {
    notify(error.message, true);
    return false;
  }
}
app.addEventListener(
  'select',
  (e) => {
    const el = e.target;
    if (el.matches?.('textarea[data-text]'))
      textRanges.set(textRangeKey(el), {
        raw: el.value,
        start: el.selectionStart,
        end: el.selectionEnd,
      });
  },
  true,
);
app.addEventListener('pointerdown', (e) => {
  if (e.target.closest('[data-style-text-range], [data-kern-text-cursor]')) e.preventDefault();
});

// Pointer input only chooses a visual insertion slot; Session owns the edit.
installLayerReorder({
  app,
  getState: () => ({
    document: history.doc,
    envelope: session.state,
    busy: deletionBusy() || session.hasGesture,
  }),
  commit(payload, envelope) {
    const preview = structuredClone(history.doc);
    if (!moveArtworkLayerBefore(preview, payload.layerId, payload.beforeLayerId).moved) return;
    const priorUI = selectionSnapshot(true);
    session.dispatch({ ...envelope, type: 'reorder-layer', payload });
    selectionHistory.set(history.past.at(-1), priorUI);
    selectionHistory.set(history.doc, selectionSnapshot(true));
    lastNameClick = null;
    notify('Layer reordered');
    render();
    document
      .querySelector('.layers .layer[data-layer="' + payload.layerId + '"]')
      ?.focus({ preventScroll: true });
  },
  onError: (error) => notify(error.message, true),
});
// A refused row action must not blur/commit an inline name or another live edit.
app.addEventListener(
  'pointerdown',
  (e) => {
    if (e.target.closest('[data-order-layer]') && deletionBusy()) e.preventDefault();
  },
  true,
);
app.addEventListener('dblclick', (e) => {
  const folderTitle = e.target.closest('[data-folder-name]');
  if (folderTitle && !nameEdit) {
    beginFolderNameEdit(folderTitle.dataset.folderName);
    return;
  }
  const title = e.target.closest('[data-rename-node], [data-select-layer]');
  if (title && !nameEdit)
    beginNameEdit(title.dataset.selectLayer || current().id, title.dataset.renameNode || null);
});
app.addEventListener('focusout', (e) => {
  if (e.target.matches('[data-repeater-angle]') && drag?.type === 'repeater-angle')
    cancelInteraction();
  if (e.target.matches('[data-rename-name]') && nameEdit) {
    if (nameEdit.composing) {
      nameEdit.value = e.target.value;
      nameEdit.composing = false;
      nameEdit.pendingCommit = false;
    }
    finishNameEdit(true, true);
  }
  if (e.target.matches('.canvas-text-editor') && canvasTextEdit) {
    e.target.dispatchEvent(new Event('change', { bubbles: true }));
  }
});
app.addEventListener('beforeinput', (e) => {
  if (e.target.matches('textarea[data-text],textarea[data-os-text]')) {
    if (!graphemeEditingAvailable) {
      e.preventDefault();
      notify('Text editing requires grapheme segmentation support in this runtime', true);
      return;
    }
    const el = e.target;
    const range = graphemeDeletionRange(el.value, {
      start: el.selectionStart,
      end: el.selectionEnd,
      inputType: e.inputType,
      composing: composing || e.isComposing || !!textDrafts.get(el.dataset.text)?.composition,
    });
    // Extend only unsafe deletions; keep native input and its Undo history.
    if (
      !e.defaultPrevented &&
      range &&
      (el.selectionStart !== el.selectionEnd ||
        (range.start < el.selectionStart && el.selectionStart < range.end) ||
        [...el.value.slice(range.start, range.end)].length > 1)
    )
      el.setSelectionRange(range.start, range.end);
  }
  if (!e.target.matches('textarea[data-text]')) return;
  const el = e.target,
    draft = textDraft(el);
  if (!draft) return;
  draft.capture = {
    previousRaw: el.value,
    selectionStart: el.selectionStart,
    selectionEnd: el.selectionEnd,
    inputType: e.inputType,
    isComposing: e.isComposing,
  };
});
const nativeTextMovements = new WeakMap();
const nativeTextSelection = (el) => ({
  start: el.selectionStart,
  end: el.selectionEnd,
  selectionDirection: el.selectionDirection,
});
const nativeTextFocus = (range) =>
  range.selectionDirection === 'backward' ? range.start : range.end;
function settleNativeTextMovement(el) {
  const before = nativeTextMovements.get(el);
  nativeTextMovements.delete(el);
  if (
    !before ||
    !el.isConnected ||
    el.value !== before.raw ||
    composing ||
    textDrafts.get(el.dataset.text)?.composition
  )
    return;
  const after = nativeTextSelection(el),
    delta = nativeTextFocus(after) - nativeTextFocus(before);
  if (!delta) return;
  const correction = graphemeMovementCorrection(el.value, {
    ...after,
    logicalDirection: delta < 0 ? 'backward' : 'forward',
    extend: before.extend,
  });
  if (correction)
    el.setSelectionRange(correction.start, correction.end, correction.selectionDirection);
  if (el.matches('.canvas-text-editor')) updateCanvas(true);
}
app.addEventListener('keydown', (e) => {
  const el = e.target;
  if (!el.matches('textarea[data-text],textarea[data-os-text]')) return;
  settleNativeTextMovement(el);
  if (
    !graphemeEditingAvailable ||
    e.defaultPrevented ||
    e.isComposing ||
    e.keyCode === 229 ||
    composing ||
    textDrafts.get(el.dataset.text)?.composition ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
  )
    return;
  const before = { ...nativeTextSelection(el), raw: el.value, extend: e.shiftKey };
  nativeTextMovements.set(el, before);
  // Run after each native default action, including held-key repeats.
  setTimeout(() => {
    if (nativeTextMovements.get(el) === before) settleNativeTextMovement(el);
  }, 0);
});
app.addEventListener('keyup', (e) => {
  if (e.target.matches('textarea[data-text],textarea[data-os-text]'))
    settleNativeTextMovement(e.target);
});
app.addEventListener('input', (e) => {
  if (e.target.dataset.layoutField && drag?.behavior && drag.capture?.dataset.layoutField) {
    const raw = e.target.value;
    cancelInteraction(false);
    e.target.value = raw;
  }
  if (e.target.matches('[data-expression]') && !e.isComposing) {
    const f = e.target.closest('.field');
    if (f?.dataset.type === 'Color') colorDraftValidity(e.target, f.dataset.node, f.dataset.key);
    return;
  }
  if (e.target.matches('[data-point-delta-axis]')) {
    stagePointDelta(e.target);
    return;
  }
  if (e.target.matches('[data-point-spacing]')) {
    stagePointSpacing(e.target);
    return;
  }
  if (e.target.id === 'svg-export-preset-name') {
    svgExportPresetName = e.target.value;
    if (e.target.value.trim() !== (selectedSvgExportPreset || ''))
      clearExportPresetSelection('svg');
    updateExportPresetSaveLabel('svg');
    return;
  }
  if (e.target.id === 'png-export-preset-name') {
    pngExportPresetName = e.target.value;
    if (e.target.value.trim() !== (selectedPngExportPreset || ''))
      clearExportPresetSelection('png');
    updateExportPresetSaveLabel('png');
    return;
  }
  if (e.target.id === 'png-ppi') {
    const value = e.target.value;
    invalidatePngNumericScrub();
    e.target.value = value;
    clearExportPresetSelection('png');
    pngPpi = Number(value);
    updatePngExportPreview();
    return;
  }
  if (e.target.matches('[data-grid-opacity]')) {
    const value = e.target.value.trim() ? Number(e.target.value) / 100 : NaN;
    if (Number.isFinite(value) && value >= 0 && value <= 1)
      previewGridOpacity(value, e.target.value);
    return;
  }
  if (e.target.dataset.variableInstance) {
    void selectVariableInstance(e.target, true);
    return;
  }
  if (e.target.dataset.variableAxis) {
    const el = e.target,
      n = current().nodes.find((n) => n.id === el.dataset.variableNode);
    if (!n?.variation || !el.value.trim() || !Number.isFinite(Number(el.value))) return;
    void preparedChange(
      'set-variable-font',
      {
        nodeId: n.id,
        fontId: n.font,
        axes: { ...n.variation.axes, [el.dataset.variableAxis]: Number(el.value) },
      },
      undefined,
      session.state,
      true,
    );
    return;
  }
  if (e.target.matches('[data-align-spacing]')) {
    editAlignmentSpacing(e.target);
    return;
  }
  if (e.target.matches('[data-rename-name]')) {
    if (nameEdit) nameEdit.value = e.target.value;
    return;
  }
  if (!e.target.matches('textarea[data-text]')) return;
  const draft = textDraft(e.target);
  if (!draft || draft.composition || e.isComposing) return;
  stageTextInput(e.target, draft.capture || { inputType: e.inputType });
  draft.capture = null;
});
app.addEventListener('compositionstart', (e) => {
  if (e.target.matches('[data-point-spacing]')) {
    if (drag?.behavior && drag.capture?.dataset.pointSpacing !== undefined)
      cancelInteraction(false);
    return;
  }
  if (e.target.dataset.text && variableNode(e.target.dataset.text)) {
    composing = true;
    composingTarget = e.target;
    return;
  }
  if (e.target.matches('[data-rename-name]')) {
    if (nameEdit) nameEdit.composing = true;
    return;
  }
  if (!e.target.matches('textarea[data-text]')) return;
  const el = e.target,
    draft = textDraft(el);
  if (!draft) return;
  draft.composition = {
    previousRaw: el.value,
    selectionStart: el.selectionStart,
    selectionEnd: el.selectionEnd,
  };
  try {
    draft.state = session.dispatch({
      ...draft.envelope,
      type: 'stage-text-draft',
      payload: {
        draftId: draft.state.draftId,
        expectedDraftRevision: draft.state.draftRevision,
        action: 'composition-start',
        ...draft.composition,
      },
    });
  } catch (error) {
    notify(error.message, true);
  }
});
app.addEventListener('compositionend', (e) => {
  if (e.target.dataset.text && variableNode(e.target.dataset.text)) {
    composing = false;
    composingTarget = null;
    return;
  }
  if (e.target.matches('[data-rename-name]')) {
    if (nameEdit) {
      nameEdit.value = e.target.value;
      nameEdit.composing = false;
      if (nameEdit.pendingCommit) finishNameEdit(true, true);
      else if (needsRender) scheduleRender();
    }
    return;
  }
  if (!e.target.matches('textarea[data-text]')) return;
  const draft = textDraft(e.target);
  if (!draft) return;
  const initial = draft.composition;
  draft.composition = null;
  stageTextInput(e.target, {
    ...initial,
    inputType: 'insertCompositionText',
    composition: true,
    isComposing: false,
  });
  draft.capture = null;
  if (draft.pendingCommit) {
    draft.pendingCommit = false;
    e.target.dispatchEvent(new Event('change', { bubbles: true }));
  }
});

app.addEventListener('change', async (e) => {
  let el = e.target,
    d = el.dataset;
  if (el.closest('[data-ui-sound-settings]')) return;
  if (d.pointSpacing !== undefined) {
    stagePointSpacing(el);
    return;
  }
  if (d.pointDeltaAxis !== undefined) {
    stagePointDelta(el);
    return;
  }
  if (d.pointPanelUnit || d.pointPanelContour) {
    const id = d.pointPanelUnit || d.pointPanelContour;
    if (!current().nodes.some((n) => n.id === id)) return;
    const view = pointPanelViews.get(id) || {},
      region = el.closest('.graph') ? '.graph' : '.inspector',
      attribute = d.pointPanelUnit ? 'data-point-panel-unit' : 'data-point-panel-contour';
    pointPanelViews.set(id, {
      ...view,
      all: true,
      page: 0,
      ...(d.pointPanelUnit ? { unitId: el.value, contourId: '' } : { contourId: el.value }),
    });
    el.blur();
    refreshPointPanels();
    document.querySelector(`${region} [${attribute}="${id}"]`)?.focus({ preventScroll: true });
    return;
  }
  if (el.id === 'svg-export-preset' || el.id === 'png-export-preset') {
    const format = el.id === 'svg-export-preset' ? 'svg' : 'png';
    if (!el.value) {
      if (format === 'png') invalidatePngNumericScrub();
      clearExportPresetSelection(format);
      if (format === 'svg') svgExportPresetName = '';
      else pngExportPresetName = '';
      const nameInput = app.querySelector('#' + format + '-export-preset-name');
      if (nameInput) nameInput.value = '';
      updateExportPresetSaveLabel(format);
      return;
    }
    try {
      applySavedExportPreset(format, el.value);
    } catch (reason) {
      clearExportPresetSelection(format);
      el.value = '';
      notify(reason?.message || 'Export preset could not be applied', true);
    }
    return;
  }
  if (d.artboardUnit !== undefined) {
    if (!ARTBOARD_UNITS.includes(el.value)) return;
    artboardUnit = el.value;
    updateArtboardUnitDisplay();
    return;
  }
  if (d.svgExportUnit !== undefined) {
    if (!ARTBOARD_UNITS.includes(el.value)) return;
    clearExportPresetSelection('svg');
    svgExportUnit = el.value;
    return;
  }
  if (d.svgExportSizing !== undefined) {
    if (!['fixed', 'responsive'].includes(el.value)) return;
    clearExportPresetSelection('svg');
    svgExportSizing = el.value;
    const units = app.querySelector('#svg-export-unit');
    if (units) units.hidden = svgExportSizing !== 'fixed';
    return;
  }
  if (d.svgExportPrecision !== undefined) {
    if (el.value !== 'default' && !SVG_EXPORT_PRECISIONS.includes(Number(el.value))) return;
    clearExportPresetSelection('svg');
    svgExportPrecision = el.value;
    return;
  }
  if (d.osText) {
    if (!e.isComposing) await commitOsText(d.osText, el.value);
    return;
  }
  if (d.arrangementGap) {
    const n = current().nodes.find((n) => n.id === d.arrangementGap);
    if (!n?.characterArrangement) return;
    if (!el.value.trim() || !Number.isFinite(Number(el.value))) {
      settleNumericControl(el, null);
      el.value = String(n.characterArrangement?.gap ?? 10);
      notify('Expected a finite number', true);
      return;
    }
    if (!flushArrangementText(n.id, el.closest('.text-controls'))) return;
    commandChange(
      'set-character-arrangement',
      { nodeId: n.id, gap: Number(el.value), updateGap: true },
      'Maintained ink gap updated',
    );
    return;
  }
  if (d.alignReference !== undefined || d.alignSpacing !== undefined) {
    if (d.alignSpacing !== undefined) {
      editAlignmentSpacing(el, true);
      return;
    }
    if (d.alignReference !== undefined) {
      if (!['selection', 'artboard'].includes(el.value)) return;
      alignmentPreferences.reference = el.value;
    }
    saveAlignmentPreferences();
    render();
    return;
  }
  if (penDraft && el.closest('[inert], #add-node')) return;
  if (penDraft && !finishPenDraft()) return;
  if (d.renameName !== undefined) return;
  if (d.text && textDrafts.get(d.text)?.composition) {
    textDrafts.get(d.text).pendingCommit = true;
    return;
  }
  if (drag?.type === 'numeric' && drag.started && el === drag.capture) return;
  if (d.remapOutput !== undefined) {
    const edited = remapOutputEdited.has(el);
    try {
      if (el.disabled || !el.value.trim()) throw Error('Expected an editable finite point value');
      if (!edited && el.value === el.defaultValue) return;
      const scope = remapOutputScopes.get(el),
        pending =
          drag?.type === 'numeric' && !drag.started && drag.binding?.canHandoff?.(el) ? drag : null,
        result = commitRemapOutput(el, scope, Number(el.value)),
        snapshot = currentRemapOutput(el);
      if (snapshot) {
        el.value = String(
          Number(remapOutputValue(snapshot, scope.key, scope.component).toFixed(3)),
        );
        el.defaultValue = el.value;
        remapOutputScopes.set(el, makeRemapOutputScope(el, snapshot));
      } else remapOutputScopes.delete(el);
      if (result.changed && drag === pending) pending?.binding.acceptHandoff();
      if (result.changed) notify('Point updated');
    } catch (error) {
      el.value = el.defaultValue;
      notify(error.message, true);
    } finally {
      remapOutputEdited.delete(el);
    }
    scheduleRender();
    return;
  }
  if (d.handlePolar) {
    try {
      if (el.disabled || !el.value.trim()) throw Error('Expected an editable finite handle value');
      // Display is rounded; Enter on an untouched field must not quantize geometry.
      if (el.value === el.defaultValue) return;
      const pending =
        drag?.type === 'numeric' && !drag.started && drag.binding?.canHandoff?.(el) ? drag : null;
      const result = commitHandlePolar(
        session,
        {
          kind: 'curve-point',
          layerId: current().id,
          nodeId: d.node,
          pointId: d.point,
          key: d.handle,
        },
        d.handlePolar,
        Number(el.value),
      );
      const pt = current()
        .nodes.find((n) => n.id === d.node)
        .points.find((p) => p.id === d.point);
      el.value = String(Number(handlePolar(pt[d.handle].value)[d.handlePolar].toFixed(3)));
      el.defaultValue = el.value;
      if (result.changed && drag === pending) pending?.binding.acceptHandoff();
      if (result.changed) notify('Handle updated');
    } catch (error) {
      el.value = el.defaultValue;
      notify(error.message, true);
    }
    scheduleRender();
    return;
  }
  if (d.characterInstance !== undefined) {
    if (characterEdit) characterEdit.route = el.value || null;
    render();
    return;
  }
  if (d.characterSelection !== undefined) {
    if (characterEdit)
      characterEdit.selected = new Set([...el.selectedOptions].map((o) => o.value));
    render();
    return;
  }
  if (d.characterKerning !== undefined) {
    const context = characterContext(),
      pair = pairContext(context);
    if (!matchesPairInput(el, context, pair)) return;
    if (!el.value.trim()) {
      notify('Enter a value or choose Inherit pair', true);
      return;
    }
    commandChange(
      'set-character-kerning',
      { nodeId: context.n.id, changes: { [pair.key]: Number(el.value) } },
      'Pair kerning updated',
      true,
    );
    // A committed or rejected edit is no longer a draft. In particular, do not
    // let focus restoration carry a rejected path-overflow value into the render.
    const committed = selectedNode().characterPositions?.kerningPairs?.[pair.key];
    el.value = committed === undefined ? '' : String(committed);
    return;
  }
  if (d.characterStyle !== undefined) {
    const context = characterContext(),
      property = d.characterStyle;
    if (
      !context?.typographySelected.length ||
      context.typographyReason ||
      !CHARACTER_STYLE_KEYS.includes(property)
    )
      return;
    if (property === 'font' && el.value.startsWith('system-')) {
      notify(FONT_FILE_IMPORT_REQUIRED, true);
      return;
    }
    let value =
      property === 'font'
        ? el.value || null
        : Number(el.value) / (['width', 'height'].includes(property) ? 100 : 1);
    if (property !== 'font' && !el.value.trim()) {
      notify('Enter a value or choose Inherit', true);
      settleNumericControl(el, null);
      scheduleRender();
      return;
    }
    const result = commandChange(
      'set-character-style',
      {
        nodeId: selectedNode().id,
        characterIds: [...characterEdit.selected],
        patch: { [property]: value },
      },
      'Selected typography updated',
      true,
    );
    settleNumericControl(el, result);
    return;
  }
  if (d.characterTransform !== undefined) {
    const context = characterContext(),
      property = d.characterTransform,
      value = Number(el.value);
    if (
      !['rotation', 'scale'].includes(property) ||
      !el.value.trim() ||
      !Number.isFinite(value) ||
      (property === 'rotation' ? Math.abs(value) > 36000 : value < 0.01 || value > 100)
    ) {
      notify('Character rotation: -36000 to 36000 degrees; uniform scale: 0.01 to 100', true);
      return;
    }
    if (context?.selected.length && !context.layout.reason)
      commandChange(
        'set-character-transforms',
        {
          nodeId: context.n.id,
          characterIds: context.selected.map((g) => g.id),
          patch: { [property]: value },
        },
        'Character shapes updated',
        true,
      );
    return;
  }
  if (d.characterAxis !== undefined) {
    const context = characterContext(),
      value = Number(el.value),
      axis = Number(d.characterAxis);
    if (!el.value.trim() || !Number.isFinite(value) || Math.abs(value) > 100000) {
      notify('Character offset must be between -100000 and 100000 px', true);
      return;
    }
    if (context?.selected.length)
      commandChange(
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
    return;
  }
  if (d.batchPoint) {
    const selected = remapBatch(d.node).selected;
    if (el.checked) selected.add(d.batchPoint);
    else selected.delete(d.batchPoint);
    scheduleRender();
    return;
  }
  if (d.batchAxis !== undefined) {
    const value = Number(el.value);
    if (Number.isFinite(value)) remapBatch(d.node).delta[Number(d.batchAxis)] = value;
    else notify('Expected a finite batch delta', true);
    return;
  }
  if (el.id === 'png-export-mode') {
    if (!['scale', 'ppi'].includes(el.value)) return;
    invalidatePngNumericScrub();
    clearExportPresetSelection('png');
    pngExportMode = el.value;
    render();
    return;
  }
  if (el.id === 'png-ppi') {
    const value = el.value;
    invalidatePngNumericScrub();
    el.value = value;
    clearExportPresetSelection('png');
    pngPpi = Number(value);
    updatePngExportPreview();
    return;
  }
  if (el.id === 'png-scale') {
    invalidatePngNumericScrub();
    clearExportPresetSelection('png');
    pngScale = Number(el.value);
    render();
    return;
  }
  if (el.id === 'image-file') {
    const file = el.files[0];
    if (!file) {
      imagePick = null;
      return;
    }
    const request = imagePick || {
      id: ++imageRequest,
      before: readDocument(),
      doc: history.doc,
      commandState: session.state,
    };
    imagePick = null;
    try {
      const asset = await prepareImage(file);
      if (request.id !== imageRequest) return;
      if (history.doc !== request.doc || readDocument() !== request.before)
        throw Error('Document changed while reading; import the image again');
      const created = session.dispatch({
        ...request.commandState,
        type: 'adopt-image',
        payload: { name: asset.name, png: asset.data },
      });
      activeLayer = created.layerId;
      selected = created.nodeId;
      artworkTarget = null;
      artworkSelection = new Set();
      selection = new Set([selected]);
      notify(`Imported ${asset.name} · embedded PNG; JSON keeps the editable image`);
      render(true);
    } catch (err) {
      notify(`Image rejected; current document preserved: ${err.message}`, true);
    }
    return;
  }
  if (d.font && el.value.startsWith('system-')) {
    notify(FONT_FILE_IMPORT_REQUIRED, true);
    return;
  }
  if (el.id === 'font-file') {
    const file = el.files[0],
      request = fontRequest;
    if (!request || (el.dataset.fontRequest && el.dataset.fontRequest !== String(request.id)))
      return;
    if (!file) {
      fontRequest = null;
      render();
      return;
    }
    try {
      if (file.size > MAX_FONT_BYTES) throw Error('Font exceeds 20 MB');
      if (!/\.(ttf|otf)$/i.test(file.name)) throw Error('Choose a static .ttf or .otf font');
      const bytes = await file.arrayBuffer();
      if (request.variable) {
        if (
          fontRequest?.id !== request.id ||
          readDocument() !== request.before ||
          activeLayer !== request.layer
        )
          throw Error('Document changed while reading; load the font again');
        const asset = makeVariableFontAsset(bytes, file.name, history.doc.fontAssets);
        await preparedChange(
          'set-variable-font',
          { layerId: request.layer, nodeId: request.node, fontId: asset.id, axes: {}, asset },
          'Variable font loaded · embedded once in saved JSON',
          request.commandState,
        );
      } else await commitFont(bytes, file.name, request);
    } catch (err) {
      notify(`Font rejected; current document preserved: ${err.message}`, true);
    }
    if (fontRequest?.id === request.id) fontRequest = null;
    render();
    return;
  }
  if (el.id === 'svg-part-file') {
    const file = el.files[0],
      request = svgPartPick;
    svgPartPick = null;
    if (!file || !request) return;
    try {
      if (file.size > 10_000_000) throw Error('SVG exceeds 10 MB');
      adoptSVGPart(await file.text(), file.name, request);
    } catch (err) {
      notify(`SVG node rejected; current document preserved: ${err.message}`, true);
    }
    return;
  }
  if (el.id === 'open-file' || el.id === 'import-svg-file') {
    let file = el.files[0];
    if (!file) return;
    try {
      const request = ++openRequest,
        before = readDocument(),
        generation = documents.generation,
        envelope = session.state;
      if (file.size > (el.id === 'open-file' ? MAX_PROJECT_BYTES : 10_000_000))
        throw Error('File exceeds the supported size limit');
      const text = await file.text(),
        source = el.id === 'import-svg-file' ? readSVGSource(text) : null,
        next = source ? null : deserializeProject(text);
      if (next) await preflightImages(next);
      if (request !== openRequest || generation !== documents.generation) return;
      if (documents.hasPendingEdits() || readDocument() !== before)
        throw Error('Document changed while reading; open the file again');
      if (el.id === 'open-file') await prepareOpenDocument(next, { saved: true });
      else {
        // Import is an undoable authored replacement; it has no source-file binding.
        resetTransient();
        const result = session.dispatch({ ...envelope, type: 'import-svg', payload: { source } });
        documents.replace();
        activeLayer = result.layerId;
        selected = result.nodeId;
        artworkTarget = null;
        artworkSelection = new Set();
      }
      notify(el.id === 'import-svg-file' ? 'SVG document imported' : 'Project restored');
      render(true);
    } catch (err) {
      notify(
        `${el.id === 'import-svg-file' ? 'SVG import' : 'Open'} rejected; current document preserved: ${err.message}`,
        true,
      );
    }
    return;
  }
  if (d.gridOpacity !== undefined) {
    const value = el.value.trim() ? Number(el.value) / 100 : NaN;
    gridOpacityDraft = null;
    // An unchanged percent display must not round-trip the exact saved fraction.
    if (el.value !== el.defaultValue && value !== guideSettings(history.doc).gridOpacity)
      editGuides(
        'set-guide-setting',
        { key: 'gridOpacity', value },
        !!drag?.behavior && drag.capture === el,
      );
    return;
  }
  if (d.layoutField || d.layoutPreview !== undefined) {
    if (d.layoutField)
      layoutDraft = {
        ...layoutConfig(),
        [d.layoutField]: el.value.trim() ? Number(el.value) : NaN,
      };
    else layoutPreview = el.checked;
    if (pointerActive) scheduleRender();
    else render();
    return;
  }
  if (d.guideSetting || d.guidePosition) {
    const deferRender = !!drag?.behavior && drag.capture === el;
    if (d.guideSetting)
      editGuides(
        'set-guide-setting',
        {
          key: d.guideSetting,
          value: ['gridSize', 'gridAngle'].includes(d.guideSetting)
            ? el.value.trim()
              ? Number(el.value)
              : NaN
            : d.guideSetting === 'gridAnchor'
              ? el.value
              : el.checked,
        },
        deferRender,
      );
    else
      editGuides(
        'set-guide',
        {
          guideId: d.guidePosition,
          key: 'position',
          value: el.value.trim() ? Number(el.value) : NaN,
        },
        deferRender,
      );
    return;
  }
  if (el.id === 'add-node') {
    if (el.value) addNode(el.value);
    return;
  }
  if (d.operation) {
    commandChange('set-operation', { nodeId: d.operation, operation: el.value });
    return;
  }
  if (d.pathSource !== undefined) {
    const field = el.closest('.field');
    commandChange(el.value ? 'connect' : 'disconnect', {
      sourceId: el.value,
      nodeId: field.dataset.node,
      key: field.dataset.key,
    });
    return;
  }
  if (d.text && variableNode(d.text)) {
    if (composing || e.isComposing) return;
    await preparedChange('set-text-content', { nodeId: d.text, text: el.value }, 'Text updated');
    return;
  }
  if (d.variableInstance) {
    await selectVariableInstance(el);
    return;
  }
  if (d.variableAxis) {
    const n = current().nodes.find((n) => n.id === d.variableNode);
    if (!n?.variation || !el.value.trim() || !Number.isFinite(Number(el.value))) {
      notify('Enter a finite axis value', true);
      return;
    }
    await preparedChange(
      'set-variable-font',
      {
        nodeId: n.id,
        fontId: n.font,
        axes: { ...n.variation.axes, [d.variableAxis]: Number(el.value) },
      },
      'Variable axis updated',
    );
    return;
  }
  if (d.text) {
    const draft = textDrafts.get(d.text);
    try {
      if (draft) {
        if (draft.state.text !== el.value && !stageTextInput(el, draft.capture)) return;
        session.dispatch({
          ...draft.envelope,
          type: 'commit-text-draft',
          payload: {
            draftId: draft.state.draftId,
            expectedDraftRevision: draft.state.draftRevision,
          },
        });
      } else if (
        current()
          .nodes.find((n) => n.id === d.text)
          ?.text.replace(/\r\n?/g, '\n') !== el.value
      )
        session.dispatch({
          ...session.state,
          type: 'set-text-content',
          payload: {
            layerId: current().id,
            nodeId: d.text,
            text: el.value,
          },
        });
      textDrafts.delete(d.text);
      textPreview = null;
      if (el.classList.contains('canvas-text-editor')) canvasTextEdit = null;
      const committed = evaluate(current(), fonts, history.doc.imageAssets, history.doc);
      notify(committed.error || 'Updated', !!committed.error);
    } catch (error) {
      notify(error.message, true);
    }
    scheduleRender();
    return;
  }
  const settingEntry = [
    ['font', 'font'],
    ['referenceBounds', 'referenceBounds'],
    ['crossAlignment', 'crossAlignment'],
    ['textAlignment', 'alignment'],
    ['textKerning', 'kerning'],
    ['textLigatures', 'fontFeatures'],
    ['writingMode', 'writingMode'],
  ].find(([key]) => d[key]);
  const textSettingId =
    d.textPath ||
    d.textPathMode ||
    d.textPathStart ||
    d.textPathReversed ||
    d.textWrap ||
    d.textWrapWidth ||
    d.textLeading ||
    d.textLeadingValue ||
    (settingEntry && d[settingEntry[0]]);
  if (textSettingId) {
    try {
      const n = current().nodes.find((n) => n.id === textSettingId && n.type === 'Text');
      if (!n) throw Error('Select a Text node');
      let settings;
      if (d.textPath || d.textPathMode || d.textPathStart || d.textPathReversed) {
        let attachment = n.pathAttachment ? { ...n.pathAttachment } : null;
        if (d.textPath) {
          if (!el.value) attachment = null;
          else {
            const [nodeId, contourId] = JSON.parse(el.value);
            attachment = {
              nodeId,
              contourId,
              startMode: 'normalized',
              start: { start: 0, center: 0.5, end: 1 }[n.alignment || 'start'],
              reversed: false,
            };
          }
        } else {
          if (!attachment) throw Error('Select a path contour first');
          if (d.textPathMode) {
            const length = evaluate(current(), fonts, history.doc.imageAssets).textLayout(n.id)
              .attachment.length;
            attachment.start *= el.value === 'normalized' ? 1 / length : length;
            attachment.startMode = el.value;
          }
          if (d.textPathStart) {
            if (!el.value.trim()) throw Error('Enter a finite start anchor');
            attachment.start = Number(el.value);
          }
          if (d.textPathReversed) attachment.reversed = el.checked;
        }
        settings = { pathAttachment: attachment };
      } else if (d.textWrap || d.textWrapWidth) {
        let wrap = null;
        if (d.textWrap) {
          if (!['off', 'width', 'basic'].includes(el.value)) throw Error('Invalid wrap mode');
          if (el.value === 'width') wrap = { width: wrapExtent(n.textWrap) ?? 320 };
          if (el.value === 'basic')
            wrap = basicTextWrap(n.writingMode, wrapExtent(n.textWrap) ?? 320);
        } else {
          if (!el.value.trim()) throw Error('Enter a finite wrap width');
          wrap = withWrapExtent(n.textWrap, Number(el.value));
        }
        settings = { textWrap: wrap };
      } else if (d.textLeading || d.textLeadingValue) {
        let leading;
        if (d.textLeading) {
          if (el.value === 'legacy') leading = null;
          else if (el.value === 'auto') leading = { mode: 'auto' };
          else if (el.value === 'manual')
            leading = { mode: 'manual', value: initialManualLeading(n) };
          else throw Error('Invalid leading mode');
        } else {
          if (n.leading?.mode !== 'manual' || !el.value.trim())
            throw Error('Enter a manual leading distance');
          leading = { mode: 'manual', value: Number(el.value) };
        }
        settings = { leading };
      } else if (d.textLigatures) {
        if (!['', 'on', 'off'].includes(el.value)) throw Error('Invalid ligature setting');
        settings = { fontFeatures: el.value ? { liga: el.value === 'on' } : null };
      } else
        settings = {
          [settingEntry[1]]: settingEntry[1] === 'kerning' ? el.checked : el.value,
          ...(settingEntry[1] === 'writingMode' && n.textWrap
            ? { textWrap: basicTextWrap(el.value, wrapExtent(n.textWrap)) }
            : {}),
        };
      commandChange('set-text-settings', { nodeId: n.id, settings }, undefined, true);
    } catch (error) {
      notify(error.message, true);
      scheduleRender();
    }
    return;
  }
  if (
    d.base !== undefined ||
    d.value !== undefined ||
    d.expression !== undefined ||
    d.color !== undefined
  ) {
    const field = el.closest('.field'),
      n = current().nodes.find((node) => node.id === field?.dataset.node),
      q = n && parameter(n, field.dataset.key);
    if (!q) return;
    const payload = { nodeId: n.id, key: field.dataset.key };
    try {
      if (d.expression !== undefined) {
        if (
          field.dataset.type === 'Color' &&
          !colorDraftValidity(el, field.dataset.node, field.dataset.key)
        ) {
          el.reportValidity();
          return;
        }
        commandChange(
          'set-parameter-expression',
          { ...payload, expression: el.value },
          undefined,
          true,
        );
      } else {
        let value;
        if (
          d.base !== undefined &&
          q.type !== 'Boolean' &&
          (!el.value.trim() || !Number.isFinite(Number(el.value)))
        )
          throw Error('Expected a finite number');
        if (d.color !== undefined) {
          value = { ...(q.value || { hex: current().fill, alpha: 1 }) };
          if (d.color === 'alpha') {
            if (!el.value.trim()) throw Error('Alpha must be from 0 to 1');
            value.alpha = Number(el.value);
          } else value.hex = el.value;
        } else {
          if (el.matches('[data-mask-luminance]') && !['alpha', 'luminance'].includes(el.value))
            throw Error('Choose Alpha or Luminance');
          value =
            q.type === 'Boolean'
              ? el.matches('[data-mask-luminance]')
                ? el.value === 'luminance'
                : el.matches('[data-tangent-wrap]')
                  ? el.value === 'cw'
                  : el.checked
              : Number(el.value) / Number(el.dataset.valueFactor || 1);
          // Number("") is 0: an empty numeric draft must never overwrite the
          // authored value. Reject it for every node type before set-parameter.
          if (
            q.type !== 'Boolean' &&
            (d.value !== undefined || d.base !== undefined) &&
            (!el.value.trim() || !Number.isFinite(Number(el.value)) || !Number.isFinite(value))
          )
            throw Error('Expected a finite number');
        }
        if (
          n.osFont?.version >= 2 &&
          ['size', 'letterSpacing', 'lineSpacing'].includes(field.dataset.key) &&
          d.base === undefined
        ) {
          if (osTextDrafts.has(n.id)) throw Error('Apply or cancel the Text edit first');
          await commitOsText(n.id, n.text, {
            [field.dataset.key === 'letterSpacing' ? 'tracking' : field.dataset.key]: value,
          });
          return;
        }
        const result = commandChange(
          d.base !== undefined || d.colorBase !== undefined
            ? 'set-parameter-base'
            : isTransform(n)
              ? 'set-transform-control'
              : 'set-parameter',
          {
            ...payload,
            value,
            ...(q.type === 'Vector2' ? { axis: Number(d.axis) } : {}),
          },
          undefined,
          true,
        );
        settleNumericControl(el, result);
      }
    } catch (error) {
      settleNumericControl(el, null);
      notify(error.message, true);
      scheduleRender();
    }
    return;
  }
  if (d.strokePreset) {
    const settings = {
      solid: { strokeDash: [] },
      dashed: { strokeDash: [12, 6], strokeCap: 'butt' },
      dotted: { strokeDash: [0, 8], strokeCap: 'round' },
    }[el.value];
    if (settings)
      commandChange('set-node-settings', { nodeId: d.strokePreset, settings }, undefined, true);
    return;
  }
  if (
    d.compositionTarget ||
    d.referenceTarget ||
    d.vectorPositionHandle ||
    d.strokeCap ||
    d.strokeJoin ||
    d.strokeDash ||
    d.strokeMarkerStart ||
    d.strokeMarkerEnd ||
    d.positionReference ||
    d.layerName !== undefined ||
    d.dimension
  ) {
    try {
      if (d.compositionTarget) {
        commandChange(
          'set-composition-reference',
          { nodeId: d.compositionTarget, target: el.value ? { compositionId: el.value } : null },
          undefined,
          true,
        );
      } else if (d.referenceTarget) {
        const target = el.value ? JSON.parse(el.value) : null;
        commandChange(
          'set-reference',
          {
            nodeId: d.referenceTarget,
            target: target ? { nodeId: target[0], portId: target[1] } : null,
          },
          undefined,
          true,
        );
      } else if (d.layerName !== undefined)
        commandChange('rename', { name: el.value }, undefined, true);
      else if (d.dimension) {
        // An untouched formatted display is not a new canonical dimension edit.
        if (el.value === el.defaultValue) return;
        const result = commandChange(
          'set-document-settings',
          {
            key: d.dimension,
            value: displayLengthToDocumentUnits(el.value, d.dimensionUnit || 'px'),
          },
          undefined,
          true,
        );
        settleNumericControl(el, result);
      } else {
        const nodeId =
            d.vectorPositionHandle ||
            d.strokeCap ||
            d.strokeJoin ||
            d.strokeDash ||
            d.strokeMarkerStart ||
            d.strokeMarkerEnd ||
            d.positionReference,
          key = d.vectorPositionHandle
            ? 'canvasPositionHandle'
            : d.strokeCap
              ? 'strokeCap'
              : d.strokeJoin
                ? 'strokeJoin'
                : d.strokeDash
                  ? 'strokeDash'
                  : d.strokeMarkerStart
                    ? 'markerStart'
                    : d.strokeMarkerEnd
                      ? 'markerEnd'
                      : 'positionReference',
          value = d.vectorPositionHandle
            ? el.checked
            : d.strokeDash
              ? parseStrokeDash(el.value)
              : el.value;
        commandChange('set-node-settings', { nodeId, settings: { [key]: value } }, undefined, true);
      }
    } catch (error) {
      notify(error.message, true);
      scheduleRender();
    }
    return;
  }
  if (d.handleType)
    commandChange(
      'set-point-mode',
      { nodeId: d.node, pointId: d.handleType, mode: el.value },
      undefined,
      true,
    );
  else if (d.remap) {
    if (!el.value.trim() || !Number.isFinite(Number(el.value))) {
      notify('Expected a finite number', true);
      el.value = el.defaultValue;
      scheduleRender();
      return;
    }
    commandChange(
      'edit-remap',
      {
        nodeId: d.node,
        action: 'set',
        pointId: d.remap,
        component: d.component,
        axis: Number(d.axis),
        value: Number(el.value),
      },
      undefined,
      true,
    );
  }
});
function canvasPoint(event) {
  let svg = document.querySelector('.artboard'),
    pt = new DOMPoint(event.clientX, event.clientY);
  let r = pt.matrixTransform(svg.getScreenCTM().inverse());
  return [r.x, r.y];
}
function canvasMarqueeCurrent(d) {
  const now = session.state;
  return (
    d.canvas.isConnected &&
    d.guides.isConnected &&
    d.overlay.isConnected &&
    d.canvas === document.querySelector('.artboard') &&
    d.envelope.sessionId === now.sessionId &&
    d.envelope.expectedRevision === now.expectedRevision &&
    d.compositionId === session.activeCompositionId
  );
}
function clearCanvasMarquee(d) {
  d.overlay?.remove();
  d.guides?.remove();
}
function directMarqueeSource() {
  const n = selectedNode();
  if (
    tool !== 'direct' ||
    artworkTarget ||
    artworkSelection.size ||
    selection.size !== 1 ||
    !selection.has(n?.id) ||
    !['Curve', 'Multi Path', 'Path Remap'].includes(n?.type) ||
    !layerShown(current()) ||
    n.bypassed
  )
    return null;
  const context = directPointContext(n);
  if (!context?.supported) return null;
  const scope = pointScopeIdentity(pointPanelSource(n), {}),
    anchors = pointControlTargets(context.path, canvasScale()).filter((t) => t.key === 'position'),
    byId = new Map(anchors.map((t) => [t.pointId, t]));
  if (
    byId.size !== anchors.length ||
    scope.ids.length !== anchors.length ||
    scope.ids.some((id) => !byId.has(id)) ||
    anchors.some((t) => !t.position.every(Number.isFinite))
  )
    return null;
  return {
    nodeId: n.id,
    scope,
    targets: scope.ids.map((id) => byId.get(id)),
    fingerprint: JSON.stringify([
      current().output,
      context.route,
      context.matrix,
      context.path.fingerprint || null,
      anchors.map((t) => t.pointId),
    ]),
  };
}
function directMarqueeCurrent(d, resolve = false) {
  if (
    !canvasMarqueeCurrent(d) ||
    d.capture !== document.querySelector('.canvas-stage') ||
    d.epoch !== sourceEpoch ||
    tool !== 'direct' ||
    current().id !== d.layerId ||
    selected !== d.nodeId ||
    selection.size !== 1 ||
    !selection.has(d.nodeId) ||
    artworkTarget ||
    artworkSelection.size ||
    session.hasGesture
  )
    return false;
  if (!resolve) return true;
  try {
    const source = directMarqueeSource();
    return source && samePointScope(source.scope, d.scope) && source.fingerprint === d.fingerprint;
  } catch {
    return false;
  }
}
function beginDirectMarquee(e, reason) {
  if (
    navigationBusy() ||
    anyComposing() ||
    penDraft ||
    session.hasGesture ||
    document.querySelector('dialog[open]')
  )
    return false;
  document.querySelector('.canvas-stage').focus({ preventScroll: true });
  let source;
  try {
    source = directMarqueeSource();
  } catch {
    return false;
  }
  if (!source) return false;
  cancelPointDelta();
  const capture = document.querySelector('.canvas-stage'),
    canvas = document.querySelector('.artboard'),
    overlay = document.createElement('div'),
    label = document.createElement('span'),
    guides = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  overlay.className = 'canvas-marquee direct-anchor-marquee';
  overlay.style.pointerEvents = 'none';
  overlay.hidden = true;
  overlay.setAttribute('aria-label', 'Anchor selection');
  overlay.append(label);
  guides.classList.add('direct-anchor-marquee-guides');
  guides.setAttribute('aria-hidden', 'true');
  guides.setAttribute('pointer-events', 'none');
  for (const target of source.targets) {
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.classList.add('guide');
    circle.setAttribute('cx', target.position[0]);
    circle.setAttribute('cy', target.position[1]);
    circle.setAttribute('r', 9 / canvasScale());
    circle.style.display = 'none';
    circle.dataset.anchorMarqueeCandidate = target.pointId;
    guides.append(circle);
  }
  capture.append(overlay);
  canvas.append(guides);
  drag = {
    ...source,
    type: 'direct-marquee',
    capture,
    canvas,
    overlay,
    guides,
    label,
    start: [e.clientX, e.clientY],
    startWorld: canvasPoint(e),
    viewport: capture.getBoundingClientRect(),
    beforeUI: selectionSnapshot(true),
    beforeHover: pointHover ? { ...pointHover } : null,
    additive: e.shiftKey,
    envelope: session.state,
    compositionId: session.activeCompositionId,
    layerId: current().id,
    epoch: sourceEpoch,
    pointerId: e.pointerId,
    started: false,
    ids: [],
    reason,
  };
  if (!capturePointer(capture, e.pointerId)) {
    cancelInteraction();
    return false;
  }
  return true;
}
function moveDirectMarquee(e, d = drag) {
  if (!directMarqueeCurrent(d)) return false;
  if (!d.started && Math.hypot(e.clientX - d.start[0], e.clientY - d.start[1]) < 4) return true;
  d.started = true;
  const r = d.viewport,
    x = Math.max(r.left, Math.min(r.right, e.clientX)),
    y = Math.max(r.top, Math.min(r.bottom, e.clientY)),
    initial =
      d.additive && d.beforeUI.pointSelection.nodeId === d.nodeId
        ? [...d.beforeUI.pointSelection.ids]
        : [];
  d.ids = anchorMarqueeIds(
    d.targets,
    d.startWorld,
    canvasPoint({ clientX: x, clientY: y }),
    initial,
  );
  const chosen = new Set(d.ids);
  for (const circle of d.guides.children)
    circle.style.display = chosen.has(circle.dataset.anchorMarqueeCandidate) ? '' : 'none';
  d.overlay.hidden = false;
  Object.assign(d.overlay.style, {
    left: Math.min(d.start[0], x) - r.left + 'px',
    top: Math.min(d.start[1], y) - r.top + 'px',
    width: Math.abs(x - d.start[0]) + 'px',
    height: Math.abs(y - d.start[1]) + 'px',
  });
  d.label.textContent = `${d.ids.length} anchor${d.ids.length === 1 ? '' : 's'}`;
  return true;
}
function finishDirectMarquee(d, e) {
  const fresh = moveDirectMarquee(e, d) && directMarqueeCurrent(d, true);
  clearCanvasMarquee(d);
  if (!fresh) return;
  const ids = d.started ? d.ids : [],
    active =
      d.beforeUI.pointFocus?.nodeId === d.nodeId && ids.includes(d.beforeUI.pointFocus.pointId)
        ? d.beforeUI.pointFocus.pointId
        : ids[0];
  pointSelection = { nodeId: d.started ? d.nodeId : null, ids: new Set(ids) };
  pointFocus = active ? { nodeId: d.nodeId, pointId: active } : null;
  pointHover = null;
  if (active) followPointPanelTarget(selectedNode(), active);
  if (!d.started) notify(d.reason, true);
  render();
  document.querySelector('.canvas-stage')?.focus({ preventScroll: true });
}
function beginCanvasMarquee(e, capture) {
  const canvas = document.querySelector('.artboard'),
    targets = [],
    rendered = new Set(
      [...canvas.querySelectorAll('.shape[data-layer]')].map((el) => el.dataset.layer),
    );
  for (const layer of history.doc.layers) {
    if (!rendered.has(layer.id) || !layerShown(layer)) continue;
    const result = evaluate(layer, fonts, history.doc.imageAssets);
    if (
      result.error ||
      !result.path ||
      (result.path.kind !== 'image' && !result.path.contours?.some((c) => c.points.length))
    )
      continue;
    const bounds = pathBounds(result.path);
    if (bounds.flat().every(Number.isFinite)) targets.push({ id: layer.id, bounds });
  }
  const overlay = document.createElement('div');
  overlay.className = 'canvas-marquee';
  overlay.hidden = true;
  const label = document.createElement('span');
  overlay.append(label);
  const guides = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  guides.setAttribute('aria-hidden', 'true');
  guides.classList.add('canvas-marquee-guides');
  for (const target of targets) {
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect'),
      b = target.bounds;
    rect.setAttribute('x', b[0][0]);
    rect.setAttribute('y', b[1][0]);
    rect.setAttribute('width', b[0][2] - b[0][0]);
    rect.setAttribute('height', b[1][2] - b[1][0]);
    rect.classList.add('guide');
    rect.style.display = 'none';
    rect.dataset.marqueeCandidate = target.id;
    guides.append(rect);
    target.preview = rect;
  }
  capture.append(overlay);
  canvas.append(guides);
  drag = {
    type: 'canvas-marquee',
    capture,
    canvas,
    overlay,
    guides,
    label,
    targets,
    start: [e.clientX, e.clientY],
    startWorld: canvasPoint(e),
    beforeUI: selectionSnapshot(true),
    beforeHover: pointHover ? { ...pointHover } : null,
    additive: e.shiftKey,
    envelope: session.state,
    compositionId: session.activeCompositionId,
    pointerId: e.pointerId,
    viewport: capture.getBoundingClientRect(),
    started: false,
    ids: [],
  };
  if (!capturePointer(capture, e.pointerId)) cancelInteraction();
}
function moveCanvasMarquee(e, d = drag) {
  if (!canvasMarqueeCurrent(d)) return false;
  if (!d.started && Math.hypot(e.clientX - d.start[0], e.clientY - d.start[1]) < 4) return true;
  d.started = true;
  const r = d.viewport,
    x = Math.max(r.left, Math.min(r.right, e.clientX)),
    y = Math.max(r.top, Math.min(r.bottom, e.clientY)),
    end = canvasPoint({ clientX: x, clientY: y });
  const base = d.additive ? [...d.beforeUI.artworkSelection] : [];
  d.ids = artworkMarqueeIds(d.targets, d.startWorld, end, base);
  const hits = new Set(artworkMarqueeIds(d.targets, d.startWorld, end));
  for (const target of d.targets) target.preview.style.display = hits.has(target.id) ? '' : 'none';
  d.overlay.hidden = false;
  Object.assign(d.overlay.style, {
    left: Math.min(d.start[0], x) - r.left + 'px',
    top: Math.min(d.start[1], y) - r.top + 'px',
    width: Math.abs(x - d.start[0]) + 'px',
    height: Math.abs(y - d.start[1]) + 'px',
  });
  d.label.textContent = `Bounds overlap · ${d.ids.length} artwork${d.ids.length === 1 ? '' : 's'}`;
  return true;
}
function finishCanvasMarquee(d, e) {
  const fresh = moveCanvasMarquee(e, d);
  clearCanvasMarquee(d);
  if (!fresh) return;
  // A threshold click retains the established blank-click clear, including Shift.
  const ids = d.started ? d.ids : [];
  if (ids.length) {
    const active = ids.includes(d.beforeUI.artworkTarget) ? d.beforeUI.artworkTarget : ids.at(-1);
    selectArtwork(active);
    artworkSelection = new Set(ids);
    artworkTarget = activeLayer = active;
  } else {
    artworkTarget = null;
    artworkSelection = new Set();
    selected = null;
    selection = new Set();
    characterEdit = null;
    selectedGuide = null;
    pointSelection = { nodeId: null, ids: new Set() };
    pointFocus = pointHover = null;
  }
  render();
  document.querySelector('.canvas-stage')?.focus({ preventScroll: true });
}
let space = false;
const editingControl = (target) =>
  target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])');
function navigationExcluded(target) {
  return editingControl(target) || target.closest?.('.character-floating,.guides-panel,dialog');
}
function navigationBusy(includeJoystick = true) {
  return !!(
    (includeJoystick && graphPanJoystick?.active) ||
    keyerInputPicker ||
    drag ||
    wiring ||
    anyComposing() ||
    nameEdit?.composing ||
    [...textDrafts.values()].some((d) => d.composition)
  );
}
app.addEventListener(
  'compositionstart',
  (event) => {
    if (numericCompositionTarget(event.target)) {
      numericComposingInputs.add(event.target);
      updateNavigation();
      return;
    }
    composing = true;
    composingTarget = event.target;
    space = false;
    updateNavigation();
  },
  true,
);
app.addEventListener(
  'input',
  (event) => {
    if (event.target.matches?.('[data-batch-axis]'))
      remapBatchInputVersions.set(
        event.target,
        (remapBatchInputVersions.get(event.target) || 0) + 1,
      );
  },
  true,
);
app.addEventListener(
  'compositionstart',
  (event) => {
    if (
      event.target.matches?.('[data-batch-axis]') &&
      drag?.behavior &&
      drag.capture?.dataset.batchAxis !== undefined
    )
      cancelInteraction(false);
  },
  true,
);
app.addEventListener(
  'compositionend',
  (event) => {
    if (numericCompositionTarget(event.target) || numericComposingInputs.delete(event.target)) {
      numericComposingInputs.delete(event.target);
      updateNavigation();
      if (needsRender) scheduleRender();
      return;
    }
    composing = false;
    composingTarget = null;
    updateLayerDeletionControls();
    if (needsRender) scheduleRender();
  },
  true,
);
// Graph navigation stays in screen pixels; document positions remain world coordinates.
let graphFrame = null;
function stopGraphDrag() {
  if (graphFrame !== null) window.cancelAnimationFrame(graphFrame);
  graphFrame = null;
  if (drag?.capture?.hasPointerCapture?.(drag.pointerId))
    drag.capture.releasePointerCapture(drag.pointerId);
}
function captureGraphPointer(e) {
  drag.pointerId = e.pointerId;
  drag.capture = document.querySelector('.graph-scroll');
  drag.capture.focus({ preventScroll: true });
  if (!capturePointer(drag.capture, e.pointerId)) {
    cancelInteraction();
    return false;
  }
  return true;
}
function captureWirePointer(e) {
  const viewport = document.querySelector('.graph-scroll');
  if (capturePointer(viewport, e.pointerId) && viewport.hasPointerCapture?.(e.pointerId))
    wiring.capture = viewport;
}
function releaseWirePointer(wire) {
  if (wire?.capture?.hasPointerCapture?.(wire.pointerId))
    wire.capture.releasePointerCapture(wire.pointerId);
}
function restoreMarqueeSelection(state) {
  restorePenSelection(state);
  characterEdit = state.characterEdit ? structuredClone(state.characterEdit) : null;
  selectedGuide = state.selectedGuide;
}
function moveGraphMarquee(e) {
  const d = drag;
  if (!d.started && Math.hypot(e.clientX - d.start[0], e.clientY - d.start[1]) < 4) return;
  d.started = true;
  const viewport = document.querySelector('.graph-scroll'),
    bounds = viewport.getBoundingClientRect();
  const end = graphPoint(
    Math.max(bounds.left, Math.min(bounds.left + viewport.clientWidth, e.clientX)),
    Math.max(bounds.top, Math.min(bounds.top + viewport.clientHeight, e.clientY)),
  );
  const min = d.startWorld.map((value, i) => Math.min(value, end[i]));
  const max = d.startWorld.map((value, i) => Math.max(value, end[i]));
  let overlay = document.querySelector('.graph-marquee');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'graph-marquee';
    overlay.setAttribute('aria-hidden', 'true');
    document.querySelector('.graph').append(overlay);
  }
  Object.assign(overlay.style, {
    left: min[0] + 'px',
    top: min[1] + 'px',
    width: max[0] - min[0] + 'px',
    height: max[1] - min[1] + 'px',
  });
  const hits = [...document.querySelectorAll('.graph .node')]
    .filter((card) => {
      const r = card.getBoundingClientRect(),
        low = graphPoint(r.left, r.top),
        high = graphPoint(r.right, r.bottom);
      return high[0] >= min[0] && low[0] <= max[0] && high[1] >= min[1] && low[1] <= max[1];
    })
    .map((card) => card.dataset.id);
  selection = new Set([...(d.additive ? d.beforeUI.selection : []), ...hits]);
  selected = selection.has(d.beforeUI.selected)
    ? d.beforeUI.selected
    : [...selection].at(-1) || null;
  artworkTarget = null;
  artworkSelection = new Set();
  characterEdit = null;
  selectedGuide = null;
  for (const card of document.querySelectorAll('.graph .node'))
    card.classList.toggle('selected', selection.has(card.dataset.id));
  updateNavigation();
}
function graphPoint(x, y) {
  const r = document.querySelector('.graph').getBoundingClientRect();
  return [(x - r.x) / graphZoom, (y - r.y) / graphZoom];
}
function beginGraphGesture(target) {
  try {
    return session.dispatch({ ...session.state, type: 'begin-gesture', payload: { target } });
  } catch (error) {
    notify(error.message, true);
    return null;
  }
}
function updateGraphGesture(update) {
  try {
    drag.gesture = session.dispatch({
      ...session.state,
      type: 'update-gesture',
      payload: { ...drag.gesture, update },
    });
    drag.preview = session.previewSnapshot(drag.gesture.gestureId).document;
    return drag.preview.layers.find((layer) => layer.id === current().id);
  } catch (error) {
    notify(error.message, true);
    cancelInteraction();
    return null;
  }
}
function updateCanvasGesture(target, update) {
  if (!drag.gesture) {
    // Point edits must restore their own source/anchor context, not an older
    // whole-artwork selection saved when this document snapshot was created.
    if (['point', 'remap', 'point-handles'].includes(drag.type))
      drag.pointUIBefore = selectionSnapshot(true);
    drag.reservingGesture = true;
    drag.gesture = beginGraphGesture(target);
    delete drag.reservingGesture;
    if (!drag.gesture) {
      cancelInteraction();
      return false;
    }
  }
  return !!updateGraphGesture(update);
}
function moveGraphNodes() {
  if (drag?.type !== 'node' || current().locked) return;
  const point = graphPoint(...drag.pointer);
  const { delta, guides } = snapGraphDirection(
    drag.boxes.filter((box) => drag.originals.some((node) => node.id === box.id)),
    drag.boxes,
    point.map((value, axis) => value - drag.startWorld[axis]),
    graphZoom,
    drag.snapBypass,
    6,
    { state: drag, shift: drag.shiftKey },
  );
  const preview = updateGraphGesture({ delta });
  if (!preview) return;
  for (const original of drag.originals) {
    const n = preview.nodes.find((x) => x.id === original.id);
    const el = document.querySelector(`.node[data-id="${n.id}"]`);
    el.style.left = n.position[0] + 'px';
    el.style.top = n.position[1] + 'px';
  }
  updateGraphBounds();
  drawWires();
  const overlay = document.querySelector('.graph-snap-guides');
  overlay.innerHTML = guides
    .map((guide) => {
      if (guide.kind === 'direction')
        return `<line data-snap-kind="direction" x1="${guide.start[0]}" y1="${guide.start[1]}" x2="${guide.end[0]}" y2="${guide.end[1]}"/>`;
      const { axis, coordinate, start, end } = guide;
      return axis === 0
        ? `<line x1="${coordinate}" y1="${start - 12 / graphZoom}" x2="${coordinate}" y2="${end + 12 / graphZoom}"/>`
        : `<line x1="${start - 12 / graphZoom}" y1="${coordinate}" x2="${end + 12 / graphZoom}" y2="${coordinate}"/>`;
    })
    .join('');
}
function edgeVelocity(value, low, high) {
  const band = Math.min(64, (high - low) / 3);
  if (band <= 0) return 0;
  if (value < low + band) return -720 * Math.min(1, (low + band - value) / band) ** 2;
  if (value > high - band) return 720 * Math.min(1, (value - high + band) / band) ** 2;
  return 0;
}
function graphAutoPan(time) {
  graphFrame = null;
  const motion = drag?.type === 'node' ? drag : wiring;
  if (!motion) return;
  if (current().locked) {
    cancelInteraction();
    return;
  }
  const dt = Math.min(0.05, Math.max(0, (time - (motion.frameTime ?? time)) / 1000));
  motion.frameTime = time;
  const viewport = document.querySelector('.graph-scroll'),
    r = viewport.getBoundingClientRect();
  const vx = edgeVelocity(motion.pointer[0], r.left, r.left + viewport.clientWidth),
    vy = edgeVelocity(motion.pointer[1], r.top, r.top + viewport.clientHeight);
  // Grow ahead of the pointer, including when the node itself is beyond the viewport.
  const graph = document.querySelector('.graph');
  if (vx > 0)
    graph.style.width =
      Math.max(graph.offsetWidth, (viewport.scrollLeft + viewport.clientWidth + 160) / graphZoom) +
      'px';
  if (vy > 0)
    graph.style.height =
      Math.max(graph.offsetHeight, (viewport.scrollTop + viewport.clientHeight + 160) / graphZoom) +
      'px';
  const left = viewport.scrollLeft,
    top = viewport.scrollTop;
  viewport.scrollLeft += vx * dt;
  viewport.scrollTop += vy * dt;
  // Pointer moves update synchronously; a frame needs another preview only after
  // actual scrolling, including browsers clamping motion at the top/left edge.
  if (viewport.scrollLeft !== left || viewport.scrollTop !== top) {
    if (wiring) drawWires();
    else moveGraphNodes();
  }
  if (wiring || drag?.type === 'node') graphFrame = requestAnimationFrame(graphAutoPan);
}
function cancelInteraction(renderView = true) {
  clearMeasureDrag();
  clearMeasureHover();
  if (drag?.type === 'pen') {
    let discarded;
    try {
      discarded = penCommand('cancel-pen-point').discarded;
    } catch (error) {
      // A stale baseline can always release its exact token without restoring over new work.
      discardPenDraft();
      notify(error.message, true);
      render();
      return;
    }
    releasePenPointer();
    if (discarded) {
      const prior = penDraft.priorUI;
      penDraft = null;
      penId = null;
      restorePenSelection(prior);
    }
    notify(
      penDraft
        ? 'Point cancelled; draft retained. Finish or Cancel path.'
        : 'First point cancelled',
    );
    render();
    document.querySelector('.canvas-stage').focus({ preventScroll: true });
    return;
  }
  if (!drag && !wiring) {
    resetPointerActive();
    return;
  }
  if (drag?.type === 'graph-overview') {
    const old = drag;
    drag = null;
    pointerActive = false;
    const viewport = document.querySelector('.graph-scroll');
    viewport.scrollLeft = old.scroll[0];
    viewport.scrollTop = old.scroll[1];
    if (old.capture.hasPointerCapture?.(old.pointerId))
      old.capture.releasePointerCapture(old.pointerId);
    updateNavigation();
    return;
  }
  const old = drag;
  const wire = wiring;
  if (old?.type === 'text-wrap-resize' && old.wrapFrame !== null)
    window.cancelAnimationFrame(old.wrapFrame);
  drag = null;
  wiring = null;
  releaseWirePointer(wire);
  if (old?.type === 'canvas-marquee') {
    if (canvasMarqueeCurrent(old)) {
      restoreMarqueeSelection(old.beforeUI);
      pointHover = old.beforeHover;
    }
    clearCanvasMarquee(old);
  }
  if (old?.type === 'direct-marquee') {
    if (directMarqueeCurrent(old, true)) {
      restoreMarqueeSelection(old.beforeUI);
      pointHover = old.beforeHover;
    }
    clearCanvasMarquee(old);
  }
  if (old?.type === 'graph-marquee') restoreMarqueeSelection(old.beforeUI);
  if (graphFrame !== null) window.cancelAnimationFrame(graphFrame);
  graphFrame = null;
  if (old?.capture?.hasPointerCapture?.(old.pointerId))
    old.capture.releasePointerCapture(old.pointerId);
  if (old?.gesture)
    session.dispatch({
      ...session.state,
      type: 'cancel-gesture',
      payload: { gestureId: old.gesture.gestureId },
    });
  if (old?.behavior) old.behavior.cancel();
  old?.capture?.classList.remove('scrubbing');
  if (old?.localNumeric && old.started) {
    old.capture.value = old.originalInput;
    const original = Number(old.originalInput);
    setLocalNumeric(
      old.capture,
      old.originalInput?.trim() && Number.isFinite(original) ? original : old.original,
    );
  }
  // Do not let focus restoration retain the cancelled scrub preview as a typed draft.
  if (old?.type === 'numeric' && old.started && !old.behavior)
    old.capture.value = old.originalInput ?? String(old.original);
  pointerActive = false;
  snapMatches = [];
  wiring = null;
  if (renderView) render();
}
function zoomGraph(next, clientX, clientY) {
  const viewport = document.querySelector('.graph-scroll'),
    r = viewport.getBoundingClientRect();
  next = Math.max(GRAPH_LIMITS[0], Math.min(GRAPH_LIMITS[1], next));
  const anchor = [
    clientX === undefined ? viewport.clientWidth / 2 : clientX - r.left,
    clientY === undefined ? viewport.clientHeight / 2 : clientY - r.top,
  ];
  const scroll = anchoredScroll(
    [viewport.scrollLeft, viewport.scrollTop],
    anchor,
    next / graphZoom,
  );
  graphZoom = next;
  updateGraphBounds(scroll);
  viewport.scrollLeft = scroll[0];
  viewport.scrollTop = scroll[1];
  updateNavigation();
  drawWires();
}
// Overview is transient view state. Coordinates include the graph's zoomed 16px margin.
function graphOverviewGeometry(remeasure = true) {
  const viewport = document.querySelector('.graph-scroll');
  if (!viewport || !viewport.clientWidth || !viewport.clientHeight) return null;
  const view = {
    x: viewport.scrollLeft / graphZoom,
    y: viewport.scrollTop / graphZoom,
    width: viewport.clientWidth / graphZoom,
    height: viewport.clientHeight / graphZoom,
  };
  if (remeasure || !graphOverviewNodes)
    graphOverviewNodes = [...document.querySelectorAll('.graph .node')].map((el) => ({
      x: el.offsetLeft + 16,
      y: el.offsetTop + 16 + graphFitInset,
      width: el.offsetWidth,
      height: el.offsetHeight,
    }));
  const nodes = graphOverviewNodes;
  const bounds = unionBounds([{ x: 0, y: 0, width: 1, height: 1 }, view, ...nodes]);
  // Preserve aspect ratio in world units while keeping the small window a fixed 2:1 shape.
  const width = Math.max(bounds.width + 64, (bounds.height + 64) * 2);
  const height = width / 2;
  return { nodes, viewport: view, bounds: { x: -32, y: -32, width, height } };
}
function updateGraphOverview(remeasure = true) {
  const panel = document.querySelector('.graph-overview');
  const toggle = document.querySelector('[data-action="graph-overview"]');
  if (!panel || !toggle) return;
  panel.hidden = !graphOverviewOpen;
  toggle.setAttribute('aria-expanded', String(graphOverviewOpen));
  if (!graphOverviewOpen) return;
  const viewport = document.querySelector('.graph-scroll');
  const width = Math.max(
    0,
    Math.min(240, viewport.clientWidth - 32, (viewport.clientHeight - 18) * 2),
  );
  panel.style.width = width + 'px';
  const geometry = graphOverviewGeometry(remeasure);
  const map = panel.querySelector('svg');
  if (!geometry) {
    map.innerHTML = '';
    return;
  }
  const bounds = drag?.type === 'graph-overview' ? drag.bounds : geometry.bounds;
  map.setAttribute('viewBox', `${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`);
  const rect = (r, cls) =>
    `<rect class="${cls}" x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}" vector-effect="non-scaling-stroke"/>`;
  if (remeasure || !map.querySelector('.overview-viewport'))
    map.innerHTML =
      geometry.nodes.map((r) => rect(r, 'overview-node')).join('') +
      rect(geometry.viewport, 'overview-viewport');
  else {
    const frame = map.querySelector('.overview-viewport');
    for (const [key, value] of Object.entries(geometry.viewport)) frame.setAttribute(key, value);
  }
}
function observeGraphOverview() {
  if (!window.ResizeObserver) return;
  graphOverviewObserver ||= new window.ResizeObserver(() => {
    updateGraphOverview();
    // Disclosure, content and font reflow can resize a card without a render.
    scheduleWireDraw();
  });
  for (const element of document.querySelectorAll('.graph-scroll,.graph .node'))
    graphOverviewObserver.observe(element);
}
function graphOverviewPoint(event, map, bounds) {
  const rect = map.getBoundingClientRect();
  return [
    bounds.x + ((event.clientX - rect.left) / Math.max(1, rect.width)) * bounds.width,
    bounds.y + ((event.clientY - rect.top) / Math.max(1, rect.height)) * bounds.height,
  ];
}
function moveGraphOverview(event) {
  const point = graphOverviewPoint(event, drag.capture, drag.bounds);
  const scroll = point.map((value, axis) => Math.max(0, (value - drag.offset[axis]) * graphZoom));
  updateGraphBounds(scroll);
  const viewport = document.querySelector('.graph-scroll');
  viewport.scrollLeft = scroll[0];
  viewport.scrollTop = scroll[1];
  updateGraphOverview(false);
}
app.addEventListener('keydown', (event) => {
  if (!event.target.closest('.graph-overview-map') || event.isComposing || anyComposing()) return;
  if (event.key === 'Escape' && !drag) {
    event.preventDefault();
    event.stopPropagation();
    graphOverviewOpen = false;
    updateGraphOverview();
    document.querySelector('[data-action="graph-overview"]').focus({ preventScroll: true });
  }
  const axis = { ArrowLeft: [-80, 0], ArrowRight: [80, 0], ArrowUp: [0, -80], ArrowDown: [0, 80] }[
    event.key
  ];
  if (!axis) return;
  event.preventDefault();
  event.stopPropagation();
  if (navigationBusy() || penDraft || nameEdit) return;
  const viewport = document.querySelector('.graph-scroll');
  const scroll = [
    Math.max(0, viewport.scrollLeft + axis[0]),
    Math.max(0, viewport.scrollTop + axis[1]),
  ];
  updateGraphBounds(scroll);
  viewport.scrollLeft = scroll[0];
  viewport.scrollTop = scroll[1];
  updateGraphOverview(false);
});
function fitGraph(selectedOnly = false) {
  const viewport = document.querySelector('.graph-scroll');
  const cards = [...document.querySelectorAll('.graph .node')].filter(
    (el) => !selectedOnly || selection.has(el.dataset.id),
  );
  // Port sockets protrude beyond the card edge; reserve their visible extent too.
  const bounds = unionBounds(
    cards.map((el) => ({
      x: el.offsetLeft - 8,
      y: el.offsetTop - 8,
      width: el.offsetWidth + 16,
      height: el.offsetHeight + 16,
    })),
  );
  if (!bounds) return;
  // The curved graph toolbar floats over the viewport. Reserve the screen-space
  // band it actually covers, plus breathing room, so Fit never hides the
  // top-left card title. Express it in graph units for zoom/overview anchoring.
  const toolbar = document.querySelector('.graph-panel > .graph-toolbar');
  const toolbarBottom = toolbar
    ? Math.max(0, toolbar.getBoundingClientRect().bottom - viewport.getBoundingClientRect().top)
    : 0;
  const safeTop = Math.min(Math.ceil(toolbarBottom + 6), Math.max(0, viewport.clientHeight - 1));
  const fit = fitScale(
    bounds,
    [viewport.clientWidth, viewport.clientHeight - safeTop],
    32,
    GRAPH_LIMITS,
  );
  graphZoom = fit.scale;
  graphFitInset = safeTop / graphZoom;
  // Scroll space includes the graph's 16px margin and this view-only inset.
  const scroll = [
    (bounds.x + bounds.width / 2 + 16) * graphZoom - viewport.clientWidth / 2,
    (bounds.y + bounds.height / 2 + 16 + graphFitInset) * graphZoom -
      (viewport.clientHeight + safeTop) / 2,
  ];
  updateGraphBounds(scroll);
  viewport.scrollLeft = Math.max(0, scroll[0]);
  viewport.scrollTop = Math.max(0, scroll[1]);
  updateNavigation();
  drawWires();
  if (fit.limited) notify('Fit limited to 5%: some nodes may remain outside the view');
}
app.addEventListener(
  'wheel',
  (e) => {
    const viewport = e.target.closest('.canvas-stage,.graph-scroll');
    if (!viewport) return;
    // Do not move the view beneath a live edit, including native graph scrolling.
    if (navigationBusy()) {
      e.preventDefault();
      return;
    }
    if (navigationExcluded(e.target)) return;
    const delta = wheelPixels(e, [viewport.clientWidth, viewport.clientHeight]);
    if (e.ctrlKey || e.metaKey || e.altKey) {
      e.preventDefault();
      const factor = Math.exp(-Math.max(-1000, Math.min(1000, delta[1] || delta[0])) * 0.002);
      if (viewport.matches('.canvas-stage')) zoomCanvas(zoom * factor, e.clientX, e.clientY);
      else zoomGraph(graphZoom * factor, e.clientX, e.clientY);
    } else if (viewport.matches('.canvas-stage')) {
      e.preventDefault();
      canvasFit = false;
      pan = pan.map((value, axis) => value - delta[axis]);
      fitCanvas();
    }
  },
  { passive: false },
);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (drag?.type === 'graph-overview') cancelInteraction();
  resetPointerActive();
});
window.addEventListener('blur', () => {
  lastNameClick = null;
  space = false;
  cancelInteraction();
  resetPointerActive();
  numericComposingInputs.clear();
  resetComposingAfterBlur(document.activeElement, true);
  updateNavigation();
});
app.addEventListener('lostpointercapture', (e) => {
  if (drag?.pointerId === e.pointerId || wiring?.pointerId === e.pointerId) cancelInteraction();
});
app.addEventListener('dragstart', (event) => {
  // A claimed numeric gesture must not turn selected digits into a native text drop.
  if (drag?.behavior && event.target.closest?.('input') === drag.capture) event.preventDefault();
});

app.addEventListener('pointerdown', (e) => {
  if (drag) return;
  const viewport = e.target.closest('.graph-scroll'),
    control = editingControl(e.target),
    graphPan =
      viewport &&
      !control &&
      !navigationBusy() &&
      (e.button === 1 || (e.button === 0 && (space || (e.shiftKey && (e.ctrlKey || e.metaKey)))));
  const bodyNode = e.target.closest('.node-body')?.closest('.node');
  if (
    bodyNode &&
    e.button === 0 &&
    !graphPan &&
    !navigationBusy() &&
    !penDraft &&
    !nameEdit?.composing
  ) {
    artworkTarget = null;
    artworkSelection = new Set();
    selectedGuide = null;
    const id = bodyNode.dataset.id,
      nodeControl = e.target.closest(
        'button,input,textarea,select,label,summary,a,[contenteditable]:not([contenteditable="false"])',
      );
    if (e.shiftKey && !nodeControl) {
      if (selection.has(id)) selection.delete(id);
      else selection.add(id);
      selected = selection.has(id) ? id : [...selection][0] || null;
    } else {
      if (!selection.has(id)) selection = new Set([id]);
      selected = id;
    }
    document
      .querySelectorAll('.node')
      .forEach((node) => node.classList.toggle('selected', selection.has(node.dataset.id)));
    if (!nodeControl) {
      render();
      e.preventDefault();
      return;
    }
    refreshNodeControlInspector();
  }
  const angleDial = e.target.closest('[data-repeater-angle]');
  if (angleDial) {
    e.preventDefault();
    if (e.button === 0) startRepeaterAngle(angleDial, e);
    return;
  }
  const overview = e.target.closest('.graph-overview-map');
  if (overview) {
    e.preventDefault();
    if (
      e.button !== 0 ||
      navigationBusy() ||
      penDraft ||
      nameEdit ||
      document.querySelector('dialog[open]')
    )
      return;
    const viewport = document.querySelector('.graph-scroll');
    const geometry = graphOverviewGeometry();
    if (!geometry) return;
    const point = graphOverviewPoint(e, overview, geometry.bounds);
    const v = geometry.viewport;
    const inside =
      point[0] >= v.x && point[0] <= v.x + v.width && point[1] >= v.y && point[1] <= v.y + v.height;
    drag = {
      type: 'graph-overview',
      capture: overview,
      pointerId: e.pointerId,
      bounds: geometry.bounds,
      scroll: [viewport.scrollLeft, viewport.scrollTop],
      offset: inside ? [point[0] - v.x, point[1] - v.y] : [v.width / 2, v.height / 2],
    };
    overview.focus({ preventScroll: true });
    if (!capturePointer(overview, e.pointerId)) {
      drag = null;
      return;
    }
    moveGraphOverview(e);
    return;
  }
  if (penDraft && e.target.closest('[inert]')) return;
  if (control && e.target.closest('.canvas-text-editor')) return;
  const numeric = e.target.closest('input[type="number"][data-scrub-step]');
  if (numeric && e.button === 0 && !numeric.disabled && !numeric.readOnly) {
    const binding = numericBehaviorBinding(numeric),
      hitRect = numeric.getBoundingClientRect();
    if (binding && !binding.valid()) return;
    if (binding?.valid() && (!hitRect.width || e.clientX < hitRect.right - 18)) {
      drag = {
        type: 'numeric',
        binding,
        behavior: createNumericControlBehavior(binding),
        behaviorMode: binding.mode,
        capture: numeric,
        pointerId: e.pointerId,
        startX: e.clientX,
        started: false,
      };
      return;
    }
    const field = numeric.closest('.field[data-node]'),
      n = field && current().nodes.find((n) => n.id === field.dataset.node),
      q = n && parameter(n, field.dataset.key),
      textTarget = !q && textNumericTarget(numeric),
      otherTarget = !q && !textTarget && numericControlTarget(numeric),
      rect = numeric.getBoundingClientRect();
    // Leave the native spinner hit area alone. A click elsewhere still focuses/selects text.
    if (
      (!current().locked || otherTarget?.localNumeric) &&
      ((q && !q.locked && (numeric.dataset.base !== undefined || (!q.source && !q.expression))) ||
        textTarget ||
        otherTarget) &&
      (!rect.width || e.clientX < rect.right - 18)
    ) {
      drag = {
        type: 'numeric',
        ...(textTarget ||
          otherTarget || {
            nodeId: n.id,
            key: field.dataset.key,
            axis: Number(numeric.dataset.axis || 0),
            alpha: numeric.dataset.color === 'alpha',
            factor: Number(numeric.dataset.valueFactor || 1),
            authoredBase: numeric.dataset.base !== undefined,
          }),
        layerId: current().id,
        startX: e.clientX,
        pointerId: e.pointerId,
        capture: numeric,
        started: false,
      };
      return;
    }
  }

  if (graphPan) {
    drag = {
      type: 'graph-pan',
      start: [e.clientX, e.clientY],
      scroll: [viewport.scrollLeft, viewport.scrollTop],
    };
    viewport.focus({ preventScroll: true });
    if (!captureGraphPointer(e)) return;
    updateNavigation();
    e.preventDefault();
    return;
  }
  if (
    viewport &&
    e.button === 0 &&
    !control &&
    !e.target.closest('.node') &&
    !navigationBusy() &&
    !penDraft
  ) {
    viewport.focus({ preventScroll: true });
    drag = {
      type: 'graph-marquee',
      start: [e.clientX, e.clientY],
      startWorld: graphPoint(e.clientX, e.clientY),
      additive: e.shiftKey,
      beforeUI: selectionSnapshot(true),
      started: false,
    };
    if (!captureGraphPointer(e)) return;
    e.preventDefault();
    return;
  }
  const stage = e.target.closest('.canvas-stage');
  // Floating fields/buttons are UI, never canvas hit targets or navigation gestures.
  if (stage && e.target.closest('.character-floating')) return;
  if (stage && !control && !navigationBusy() && (e.button === 1 || (e.button === 0 && space))) {
    // View navigation takes priority over guides, shapes and Pen, including after zoom.
    canvasFit = false;
    drag = {
      type: 'pan',
      start: [e.clientX, e.clientY],
      original: [...pan],
      pointerId: e.pointerId,
      capture: stage,
    };
    stage.focus({ preventScroll: true });
    if (!capturePointer(stage, e.pointerId)) {
      cancelInteraction();
      updateNavigation();
      return;
    }
    updateNavigation();
    e.preventDefault();
    return;
  }
  if (
    stage &&
    tool === 'eyedropper' &&
    e.button === 0 &&
    !control &&
    !penDraft &&
    !navigationBusy() &&
    !document.querySelector('dialog[open]')
  ) {
    pendingCanvasTextClick = null;
    e.preventDefault();
    pickEyedropper(e);
    return;
  }
  if (
    stage &&
    characterEdit &&
    !control &&
    !e.target.closest('.character-floating, .canvas-text-editor, [contenteditable]') &&
    e.button === 0
  ) {
    e.preventDefault();
    if (current().locked || !layerShown(current())) return;
    if ([...textDrafts.values()].some((draft) => draft.composition)) {
      notify('Finish or cancel text composition before selecting characters');
      return;
    }
    // Blur the original control before any structural render so its change commits its draft.
    stage.focus({ preventScroll: true });
    const result = evaluate(current(), fonts, history.doc.imageAssets),
      context = characterContext(result),
      pos = canvasPoint(e);
    if (!context) return;
    const hits = context.editable.flatMap((occurrence, instance) =>
      context.layout.characters
        .filter((g) => hitCharacter(g, occurrence.matrix, pos))
        .map((glyph) => ({ occurrence, glyph, instance })),
    );
    if (!hits.length) {
      characterEdit.selected.clear();
      render();
      document.querySelector('.canvas-stage').focus({ preventScroll: true });
      return;
    }
    const already = hits.filter(
      (h) => h.occurrence.route === characterEdit.route && characterEdit.selected.has(h.glyph.id),
    );
    if (hits.length > 1 && (e.shiftKey || already.length !== 1)) {
      selectOverlappingCharacters(hits, e.shiftKey);
      return;
    }
    const hit = hits.length === 1 ? hits[0] : already[0];
    // A Shift-click still toggles membership. Delay removing a selected character
    // until release, so Shift-drag can move the current selection instead.
    const toggleOnClick = e.shiftKey && characterEdit.selected.has(hit.glyph.id);
    characterEdit.route = hit.occurrence.route;
    if (!toggleOnClick) chooseCharacter(hit, e.shiftKey);
    render();
    const capture = document.querySelector('.canvas-stage');
    capture.focus({ preventScroll: true });
    if (!characterEdit.selected.size) return;
    const next = characterContext(),
      snapGeometry = collectCharacterSnapGeometry({
        characters: next.layout.characters,
        selectedIds: next.selected.map((g) => g.id),
        occurrence: hit.occurrence,
        lines: next.layout.lines,
        writingMode: next.n.writingMode,
      });
    drag = {
      type: 'character',
      toggleOnClick: toggleOnClick ? hit : null,
      nodeId: next.n.id,
      route: hit.occurrence.route,
      matrix: hit.occurrence.matrix,
      start: pos,
      startClient: [e.clientX, e.clientY],
      originals: next.selected.map((g) => ({ id: g.id, offset: [...g.offset] })),
      anchors: snapGeometry.sources,
      snapCandidates: snapGeometry.candidates,
      before: cloneDocument(history.doc),
      pointerId: e.pointerId,
      capture,
    };
    if (!capturePointer(capture, e.pointerId)) {
      cancelInteraction();
      return;
    }
    return;
  }
  if (e.button !== 0) {
    if (viewport && control && e.button === 1) e.preventDefault();
    return;
  }
  if (e.target.closest('.output')) {
    const socket = e.target.closest('.output');
    let id = socket.dataset.source,
      port = socket.dataset.sourcePort;
    if (current().locked) return;
    document.querySelector('.graph-scroll').focus({ preventScroll: true });
    wiring = {
      source: id,
      port,
      pointer: [e.clientX, e.clientY],
      pointerId: e.pointerId,
      envelope: session.state,
      layerId: current().id,
    };
    document.querySelectorAll('.graph .field').forEach((f) =>
      f.classList.toggle(
        'compatible',
        socketCompatibleFor(
          current().nodes.find((n) => n.id === id),
          current().nodes.find((n) => n.id === f.dataset.node),
          f.dataset.key,
          port,
        ) &&
          f.dataset.node !== id &&
          !parameter(
            current().nodes.find((n) => n.id === f.dataset.node),
            f.dataset.key,
          )?.locked,
      ),
    );
    updateGraphBounds();
    drawWires();
    captureWirePointer(e);
    e.preventDefault();
    graphFrame = requestAnimationFrame(graphAutoPan);
    return;
  }
  if (e.target.closest('.input')) {
    let f = e.target.closest('.field');
    const q = parameter(
      current().nodes.find((n) => n.id === f.dataset.node),
      f.dataset.key,
    );
    if (current().locked || q.locked) return;
    document.querySelector('.graph-scroll').focus({ preventScroll: true });
    wiring = {
      disconnect: true,
      envelope: session.state,
      layerId: current().id,
      node: f.dataset.node,
      key: f.dataset.key,
      pointer: [e.clientX, e.clientY],
      pointerId: e.pointerId,
    };
    drawWires();
    captureWirePointer(e);
    graphFrame = requestAnimationFrame(graphAutoPan);
    e.preventDefault();
    return;
  }
  if (e.target.closest('.splitter')) {
    drag = { type: 'split', startY: e.clientY, height: graphHeight };
    e.preventDefault();
    return;
  }
  let head = e.target.closest('.node-head');
  if (head && !e.target.closest('button') && !control) {
    artworkTarget = null;
    artworkSelection = new Set();
    selectedGuide = null;
    let id = head.closest('.node').dataset.id;
    if (e.shiftKey) {
      if (selection.has(id)) selection.delete(id);
      else selection.add(id);
      selected = selection.has(id) ? id : [...selection][0] || null;
      render();
      return;
    }
    if (!selection.has(id)) selection = new Set([id]);
    selected = id;
    if (current().locked) {
      render();
      return;
    }
    // Commit a focused field before taking the gesture rollback snapshot.
    document.querySelector('.graph-scroll').focus({ preventScroll: true });
    const gesture = beginGraphGesture({
      kind: 'graph-translate',
      layerId: current().id,
      nodeIds: [...selection],
    });
    if (!gesture) return;
    drag = {
      type: 'node',
      snapBypass: e.ctrlKey || e.metaKey,
      shiftKey: e.shiftKey,
      boxes: current().nodes.map((node) => {
        const el = document.querySelector(`.node[data-id="${node.id}"]`);
        return {
          id: node.id,
          x: node.position[0],
          y: node.position[1],
          width: el.offsetWidth || node.width || 264,
          height: el.offsetHeight || 260,
        };
      }),
      nameTarget: e.target.closest('[data-rename-node]') ? id : null,
      started: false,
      pointer: [e.clientX, e.clientY],
      startWorld: graphPoint(e.clientX, e.clientY),
      id,
      start: [e.clientX, e.clientY],
      originals: [...selection].map((id) => ({
        id,
        position: [...current().nodes.find((n) => n.id === id).position],
      })),
      gesture,
    };
    if (!captureGraphPointer(e)) return;
    document
      .querySelectorAll('.node')
      .forEach((x) => x.classList.toggle('selected', selection.has(x.dataset.id)));
    e.preventDefault();
    return;
  }
  const resized = e.target.closest('.node-resize')?.closest('.node');
  if (resized) {
    if (current().locked) return;
    document.querySelector('.graph-scroll').focus({ preventScroll: true });
    const gesture = beginGraphGesture({
      kind: 'graph-width',
      layerId: current().id,
      nodeId: resized.dataset.id,
    });
    if (!gesture) return;
    drag = {
      type: 'resize',
      id: resized.dataset.id,
      startX: e.clientX,
      width: resized.offsetWidth,
      gesture,
    };
    if (!captureGraphPointer(e)) return;
    e.preventDefault();
    return;
  }
  if (!stage || wiring) return;
  const gradientHandleElement = e.target.closest('[data-gradient-handle]');
  if (gradientHandleElement && e.button === 0 && !control) {
    e.preventDefault();
    if (!['select', 'direct'].includes(tool) || session.hasGesture) return;
    const resolved = gradientHandleContext(),
      kind = gradientHandleElement.dataset.gradientHandle,
      handle = resolved?.handles.find((entry) => entry.kind === kind);
    if (
      !resolved ||
      !handle ||
      resolved.nodeId !== gradientHandleElement.dataset.gradientNode ||
      resolved.layerId !== gradientHandleElement.dataset.gradientLayer
    ) {
      render();
      return;
    }
    stage.focus({ preventScroll: true });
    if (!handle.editable) {
      notify(handle.reason || `${handle.label} is read-only`, true);
      return;
    }
    const matrix = stage.querySelector('.artboard')?.getScreenCTM?.(),
      screen = matrix
        ? new DOMPoint(handle.position[0], handle.position[1]).matrixTransform(matrix)
        : null,
      grabOffset =
        screen && Number.isFinite(screen.x) && Number.isFinite(screen.y)
          ? [e.clientX - screen.x, e.clientY - screen.y]
          : [0, 0];
    drag = {
      type: 'gradient-handle',
      kind: handle.kind,
      key: handle.key,
      nodeId: resolved.nodeId,
      nodeType: resolved.type,
      layerId: resolved.layerId,
      resolved,
      grabOffset,
      start: canvasPoint(e),
      startClient: [e.clientX, e.clientY],
      selectionIdentity: JSON.stringify([
        activeLayer,
        selected,
        artworkTarget,
        [...selection].sort(),
        [...artworkSelection].sort(),
      ]),
      pointerId: e.pointerId,
      capture: stage,
      started: false,
    };
    if (!capturePointer(stage, e.pointerId)) {
      cancelInteraction();
      return;
    }
    return;
  }
  const cornerHandleElement = e.target.closest('[data-corner-handle]');
  if (cornerHandleElement && e.button === 0 && !control) {
    e.preventDefault();
    if (!['select', 'direct'].includes(tool) || session.hasGesture) return;
    const resolved = cornerHandleContext(),
      cornerId = cornerHandleElement.dataset.cornerHandle,
      handle = resolved?.handles?.find((entry) => entry.id === cornerId);
    if (
      !resolved ||
      !handle ||
      resolved.nodeId !== cornerHandleElement.dataset.cornerNode ||
      resolved.layerId !== cornerHandleElement.dataset.cornerLayer
    ) {
      render();
      return;
    }
    stage.focus({ preventScroll: true });
    if (resolved.editable !== true || handle.editable !== true) {
      notify(handle.reason || resolved.reason || 'Corner radius is read-only', true);
      return;
    }
    drag = {
      type: 'corner-handle',
      corner: cornerId,
      nodeId: resolved.nodeId,
      layerId: resolved.layerId,
      resolved,
      start: canvasPoint(e),
      startClient: [e.clientX, e.clientY],
      selectionIdentity: JSON.stringify([
        activeLayer,
        selected,
        artworkTarget,
        [...selection].sort(),
        [...artworkSelection].sort(),
      ]),
      pointerId: e.pointerId,
      capture: stage,
      started: false,
    };
    if (!capturePointer(stage, e.pointerId)) {
      cancelInteraction();
      return;
    }
    return;
  }
  const tangentHandle = e.target.closest('[data-tangent-handle]');
  if (tool !== 'pen' && tangentHandle && e.button === 0) {
    e.preventDefault();
    beginTangentCircleDrag(e, tangentHandle, stage);
    return;
  }
  if (
    tool === 'direct' &&
    e.button === 0 &&
    !e.target.closest(
      '[data-guide],[data-text-wrap-resize],[data-object-resize],[data-transform-handle],[data-position-handle],[data-point],[data-path-unit-move],[data-node-stage-move],[data-corner-handle]',
    )
  ) {
    const doc = displayDocument(),
      point = canvasPoint(e),
      hitLayer = e.target.closest('[data-layer]')?.dataset.layer;
    const layers = doc.layers
      .filter((l) => layerIsVisible(history.doc, l) && !l.guide && (!hitLayer || l.id === hitLayer))
      .reverse();
    let picked = null,
      reason = 'Select an editable path';
    for (const layer of layers) {
      const route = directSelectionSource(doc, layer.id, {
        fonts: resolveFonts(doc, activeFonts()),
      });
      if (!route.supported) {
        reason = route.reason;
        continue;
      }
      const focused = pointSelection.nodeId === route.nodeId ? [...pointSelection.ids] : [];
      const hit = hitPointControl(route.path, point, canvasScale(), focused),
        segment = !hit && hitPathSegment(route.path, point, canvasScale());
      if (hit?.ambiguous || segment?.ambiguous) {
        notify('Overlapping points or segments: select the source in the graph', true);
        e.preventDefault();
        return;
      }
      if (hit || segment || hitLayer) {
        picked = { ...route, layer };
        break;
      }
    }
    if (!picked) {
      if (!hitLayer && !control && beginDirectMarquee(e, reason)) {
        e.preventDefault();
        return;
      }
      pointSelection = { nodeId: null, ids: new Set() };
      pointFocus = null;
      notify(reason, true);
      updateCanvas(true);
      e.preventDefault();
      return;
    }
    activeLayer = picked.layerId;
    selected = picked.nodeId;
    selection = new Set([selected]);
    artworkTarget = null;
    artworkSelection = new Set();
    if (pointSelection.nodeId !== selected) pointSelection = { nodeId: selected, ids: new Set() };
    updateCanvas(true);
    queueMicrotask(() => {
      if (!drag) render();
    });
  }
  pendingCanvasTextClick = null;
  if (
    tool === 'select' &&
    !control &&
    e.button === 0 &&
    !e.shiftKey &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey
  ) {
    const layerId =
      e.target.closest('[data-node-stage-layer]')?.dataset.nodeStageLayer ||
      e.target.closest('[data-layer]')?.dataset.layer;
    if (layerId)
      pendingCanvasTextClick = {
        layerId,
        sessionId: session.id,
        revision: session.state.expectedRevision,
        pointerId: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        moved: false,
      };
    else lastCanvasTextClick = null;
  }
  const guideId = e.target.dataset.guide;
  if (guideId && tool !== 'pen') {
    selectedGuide = guideId;
    const a = guideSettings(history.doc),
      g = a.guides.find((g) => g.id === guideId);
    if (a.locked || g.locked) {
      notify('Guide is locked');
      render();
      return;
    }
    drag = {
      type: 'guide',
      id: guideId,
      axis: g.axis === 'x' ? 0 : 1,
      original: g.position,
      start: canvasPoint(e),
      before: cloneDocument(history.doc),
    };
    e.preventDefault();
    updateCanvas();
    return;
  }
  const dedicated = e.target.closest(
    '[data-text-wrap-resize],[data-object-resize],[data-transform-handle],[data-position-handle],[data-point],[data-path-unit-move],[data-node-stage-move],[data-corner-handle]',
  );
  if (tool === 'select' && !dedicated) {
    if (document.querySelector('dialog[open]')) return;
    const layerId = e.target.closest('[data-layer]')?.dataset.layer,
      // The event belongs to this artboard. Selection/render replaces its SVG
      // and may expose different layout geometry before the next pointer move.
      start = layerId ? canvasPoint(e) : null;
    stage.focus({ preventScroll: true });
    if (!layerId) {
      if (control || navigationBusy() || penDraft || session.hasGesture) return;
      beginCanvasMarquee(e, document.querySelector('.canvas-stage'));
      e.preventDefault();
      return;
    }
    selectedGuide = null;
    const toggleOnClick = e.shiftKey && artworkTarget && artworkSelection.has(layerId);
    selectArtwork(layerId, { toggle: e.shiftKey && !toggleOnClick, preserve: true });
    const resolved = artworkMove();
    render(false, resolved);
    const capture = document.querySelector('.canvas-stage');
    capture.focus({ preventScroll: true });
    if (!resolved.supported) {
      if (toggleOnClick) {
        selectArtwork(layerId, { toggle: true });
        render();
        document.querySelector('.canvas-stage').focus({ preventScroll: true });
      } else notify(resolved.reason, true);
      return;
    }
    const target = resolved.target,
      bounds = [...artworkSelection].map((id) =>
        pathBounds(
          evaluate(
            history.doc.layers.find((l) => l.id === id),
            fonts,
            history.doc.imageAssets,
          ).path,
        ),
      ),
      b = [0, 1].map((axis) => {
        const min = Math.min(...bounds.map((b) => b[axis][0])),
          max = Math.max(...bounds.map((b) => b[axis][2]));
        return [min, (min + max) / 2, max];
      });
    drag = {
      type: 'artwork',
      target,
      selectionBefore: selectionSnapshot(),
      toggleOnClick: toggleOnClick ? layerId : null,
      start,
      started: false,
      anchors: b.map((axis) => [...axis]),
      before: cloneDocument(history.doc),
    };
    captureArtworkPointer(e, capture);
    e.preventDefault();
    return;
  }
  selectedGuide = null;
  let penAltAnchor = false;
  if (tool === 'pen' && !penDraft && selectedNode() && !artworkTarget) {
    const n = selectedNode();
    // Only the explicitly selected source stage is an editable target. Never
    // infer an owner from the painted final output or a generated point ID.
    if (selection.size === 1 && selection.has(n.id) && outputType(n) === 'Path') {
      if (document.querySelector('dialog[open]') || composing) return;
      try {
        stage.focus({ preventScroll: true });
        const path =
            directPointContext(n)?.path ||
            evaluate(current(), fonts, history.doc.imageAssets).run(n.id),
          pos = canvasPoint(e),
          anchor = hitPointControl(path, pos, canvasScale()),
          segment = !anchor && hitPathSegment(path, pos, canvasScale());
        if (anchor || segment) {
          e.preventDefault();
          if (!layerShown(current()) || current().locked || n.locked || n.bypassed)
            throw Error('Show and unlock the source path before editing');
          if (!['Curve', 'Multi Path'].includes(n.type))
            throw Error(
              'Generated path: select the original Curve or Multi Path. Local point insertion is not supported here.',
            );
          if (anchor?.ambiguous || segment?.ambiguous)
            throw Error(
              'Overlapping path targets: point insertion is ambiguous. Choose an unambiguous segment.',
            );
          stage.focus({ preventScroll: true });
          if (anchor) {
            if (e.altKey) penAltAnchor = true;
            else {
              const contour =
                  n.type === 'Multi Path'
                    ? n.contours.find((c) => c.points.includes(anchor.pointId))
                    : null,
                ids = contour?.points || n.points.map((p) => p.id),
                open = contour ? !contour.closed : !n.params.closed.value;
              if (!e.shiftKey && open && [ids[0], ids.at(-1)].includes(anchor.pointId)) {
                startPenContinuation(n, anchor.pointId, contour?.id);
                e.preventDefault();
                return;
              }
              pointFocus = { nodeId: n.id, pointId: anchor.pointId };
              selectPointTarget(n, anchor, e);
              return;
            }
          } else {
            if (e.altKey || e.shiftKey)
              throw Error(
                'Click a segment without Alt or Shift to add a point; Alt edits anchor handles.',
              );
            if (insertionRemapDependents(current(), n.id).length)
              throw Error(
                'Point insertion is unavailable because this source feeds retained Path Remap edits: topology changes can suspend or alter them. No edits were rebound.',
              );
            drag = {
              type: 'path-insert',
              payload: {
                layerId: current().id,
                nodeId: n.id,
                contourId: segment.contourId,
                startPointId: segment.startPointId,
                endPointId: segment.endPointId,
                t: segment.t,
              },
              envelope: { ...session.state },
              startClient: [e.clientX, e.clientY],
              position: segment.position,
              cancelled: false,
            };
            if (!captureArtworkPointer(e, stage)) return;
            updateCanvas(true);
            notify(
              'Release to add one point. Drag or Escape cancels. Downstream point-count effects may change.',
            );
            return;
          }
        }
      } catch (error) {
        notify(error.message, true);
        return;
      }
    }
  }
  if (tool === 'pen' && !penAltAnchor) {
    let pos = canvasPoint(e);
    // A new independent layer must include the old active layer as a snap target.
    if (!penDraft)
      snapLayerBounds = collectSnapLayerBounds(
        history.doc,
        canvasLayers().map((l) => [l, evaluate(l, fonts, history.doc.imageAssets)]),
        null,
        pathBounds,
      );
    const previous = penDraft && penSource().points.find((p) => p.id === penDraft.token.pointId);
    const penOrigin =
      previous &&
      (penDraft.matrix
        ? transformCharacterPoint(penDraft.matrix, previous.position.value)
        : previous.position.value);
    if (penOrigin) {
      const delta = pos.map((v, i) => v - penOrigin[i]);
      const constraint = constrainDirectionDrag(
        {},
        delta,
        delta.map((v) => v * canvasScale()),
        e.shiftKey,
      );
      pos = snapped(
        [[penOrigin[0]], [penOrigin[1]]],
        constraint.delta,
        e,
        null,
        constraint.direction,
        penOrigin,
        [0, 0],
      ).map((v, i) => v + penOrigin[i]);
    } else pos = snapped([[pos[0]], [pos[1]]], [0, 0], e).map((v, i) => v + pos[i]);
    if (!pos.every(Number.isFinite)) return;
    if (
      penDraft &&
      e.target.dataset.point === (penDraft.closingPointId || penSource().points[0]?.id) &&
      !e.target.dataset.handle
    ) {
      // The clicked vertex is replaced on finish. Cancel native pointer focus
      // so the newly focused artboard keeps the following keyboard action.
      e.preventDefault();
      finishPenDraft(true);
      return;
    }
    if (
      penDraft?.resuming &&
      e.target.dataset.point === penDraft.token.pointId &&
      !e.target.dataset.handle
    ) {
      e.preventDefault();
      return;
    }
    try {
      const authored = penDraft?.matrix ? inverseAffinePoint(penDraft.matrix, pos) : pos;
      let token;
      if (!penDraft) {
        const priorUI = selectionSnapshot(),
          result = session.dispatch({
            ...session.state,
            type: 'begin-gesture',
            payload: { target: { kind: 'pen' }, position: pos },
          }),
          layer = session
            .previewSnapshot(result.gestureId)
            .document.layers.find((l) => l.id === result.layerId);
        penDraft = { layer, priorUI, token: result };
        token = result;
        penId = layer.nodes[0].id;
        activeLayer = layer.id;
        artworkTarget = null;
        artworkSelection = new Set();
        selected = penId;
        selection = new Set([selected]);
      } else {
        token = penCommand('append-pen-point', { position: authored });
      }
      drag = {
        type: 'pen',
        pointId: token.pointId,
        nodeId: penId,
        start: canvasPoint(e),
        anchor: pos,
        directionOrigin: pos,
        startClient: [e.clientX, e.clientY],
        pointerId: e.pointerId,
      };
      render();
      const capture = document.querySelector('.canvas-stage');
      drag.capture = capture;
      capture.focus({ preventScroll: true });
      if (!capturePointer(capture, e.pointerId)) {
        cancelInteraction();
        return;
      }
      e.preventDefault();
      if (penSource().points.length === 1) revealNode(penId);
      notify('Draft path · Enter / Escape: finish · Cancel path: discard');
    } catch (error) {
      notify(error.message, true);
    }
    return;
  }
  if (!layerShown(current())) {
    notify('Show the active layer before editing it on the canvas', true);
    return;
  }
  if (current().locked) {
    notify('Composition is locked', true);
    return;
  }
  let pos = canvasPoint(e),
    n = selectedNode();
  const pathUnit = e.target.closest('[data-path-unit-move]')?.dataset.pathUnitMove;
  if (pathUnit && n?.type === 'Multi Path') {
    drag = {
      type: 'path-unit',
      matrix: directPointContext(n)?.matrix,
      nodeId: n.id,
      unitId: pathUnit,
      start: pos,
      before: cloneDocument(history.doc),
      started: false,
    };
    if (!captureArtworkPointer(e, stage)) return;
    e.preventDefault();
    return;
  }
  const wrapHandle = e.target.closest('[data-text-wrap-resize]');
  if (wrapHandle) {
    e.preventDefault();
    stage.focus({ preventScroll: true });
    const context = wrapResizeContext(),
      capture = document.querySelector('.canvas-stage');
    if (
      !context ||
      context.nodeId !== wrapHandle.dataset.textWrapResize ||
      context.layerId !== wrapHandle.dataset.wrapLayer ||
      document.querySelector('dialog[open]') ||
      session.hasGesture
    )
      return;
    const source = current().nodes.find((n) => n.id === context.nodeId);
    drag = {
      type: 'text-wrap-resize',
      nodeId: source.id,
      layerId: context.layerId,
      sourceText: source.text,
      originalWidth: context.width,
      lastWidth: context.width,
      matrix: context.matrix,
      wrapReference: context.reference,
      wrapCrossReference: context.crossReference,
      start: canvasPoint(e),
      startClient: [e.clientX, e.clientY],
      epoch: sourceEpoch,
      envelope: session.state,
      selectionIdentity: wrapResizeSelection(),
      pendingWidth: null,
      wrapFrame: null,
      started: false,
    };
    captureArtworkPointer(e, capture);
    return;
  }
  const resizeHandle = e.target.closest('[data-object-resize]');
  if (resizeHandle) {
    e.preventDefault();
    stage.focus({ preventScroll: true });
    n = selectedNode();
    if (resizeHandle.dataset.objectNode !== n?.id) return;
    const handles = objectResizeContext(n, evaluate(current(), fonts, history.doc.imageAssets)),
      handle = handles[Number(resizeHandle.dataset.objectResize)],
      q = n.params[handle?.key];
    if (!handle || !q || q.locked || q.source || q.expression) {
      notify('Dimension is locked or driven by an input', true);
      return;
    }
    drag = {
      type: 'object-resize',
      nodeId: n.id,
      handle,
      key: handle.key,
      original: structuredClone(q.value),
      start: canvasPoint(e),
      startClient: [e.clientX, e.clientY],
      before: cloneDocument(history.doc),
      pointerId: e.pointerId,
      capture: stage,
      started: false,
    };
    if (!capturePointer(stage, e.pointerId)) {
      cancelInteraction();
      return;
    }
    return;
  }
  const transformHandle = e.target.closest('[data-transform-handle]');
  if (transformHandle && n?.type === 'Transform') {
    e.preventDefault();
    if (
      selection.size !== 1 ||
      !selection.has(n.id) ||
      transformHandle.dataset.transformNode !== n.id
    )
      return;
    // Commit any focused numeric draft before capturing the gesture state.
    stage.focus({ preventScroll: true });
    n = selectedNode();
    const key = transformHandle.dataset.transformHandle,
      q = n?.params[key];
    if (
      !['anchor', 'scale', 'rotation'].includes(key) ||
      !q ||
      q.locked ||
      q.source ||
      q.expression
    ) {
      notify(`${key} is locked or driven by an input`, true);
      return;
    }
    try {
      const context = transformContext(n, evaluate(current(), fonts, history.doc.imageAssets));
      if (!context) return;
      if (key === 'anchor') {
        const position = n.params.position;
        if (position && (position.locked || position.source || position.expression))
          throw Error('Anchor and Position must be unlocked and undriven');
        anchorFromOutputDelta(context.state, [0, 0]);
      }
      const start = canvasPoint(e);
      drag = {
        type: 'transform',
        key,
        nodeId: n.id,
        geometry: context.geometry,
        start,
        startClient: [e.clientX, e.clientY],
        original: q.value,
        angle: rotationHandleAngle(context.geometry.pivot, start),
        angleDelta: 0,
        before: cloneDocument(history.doc),
        pointerId: e.pointerId,
        capture: stage,
        started: false,
      };
      if (!capturePointer(stage, e.pointerId)) {
        cancelInteraction();
        return;
      }
    } catch (err) {
      notify(err.message, true);
    }
    return;
  }
  const controller = positionController(n);
  if (controller) {
    // A dedicated point target never turns a click elsewhere into a controller move.
    if (e.target.closest('[data-position-handle]')?.dataset.positionHandle !== n.id) return;
    const q = n.params[controller.key];
    if (q.locked || q.source || q.expression) {
      notify(`${controller.label} is locked or driven by an input`, true);
      return;
    }
    stage.focus({ preventScroll: true });
    n = selectedNode();
    drag = {
      type: 'position-controller',
      key: controller.key,
      nodeId: n.id,
      start: canvasPoint(e),
      startClient: [e.clientX, e.clientY],
      original: [...n.params[controller.key].value],
      before: cloneDocument(history.doc),
      pointerId: e.pointerId,
      capture: stage,
      started: false,
    };
    if (!capturePointer(stage, e.pointerId)) {
      cancelInteraction();
      return;
    }
    e.preventDefault();
    return;
  }
  stage.focus({ preventScroll: true });
  n = selectedNode();
  const directContext = directPointContext(n);
  if (directContext && (!directContext.supported || directContext.locked)) {
    notify(directContext.reason || 'Source path is locked', true);
    return;
  }
  let pointTarget = e.target.dataset.point
    ? { pointId: e.target.dataset.point, key: e.target.dataset.handle || 'position' }
    : null;
  if (
    ['Curve', 'Multi Path', 'Path Remap'].includes(n?.type) &&
    document.querySelector('.artboard')?.getScreenCTM
  ) {
    const path =
      directContext?.path || evaluate(current(), fonts, history.doc.imageAssets).run(n.id);
    pointTarget = hitPointControl(
      path,
      pos,
      canvasScale(),
      [pointFocus, pointHover].filter((t) => t?.nodeId === n.id).map((t) => t.pointId),
    );
    if (pointTarget?.ambiguous) {
      notify('Overlapping points: choose a point in the graph.', true);
      return;
    }
  }
  if (pointTarget) {
    pointFocus = { nodeId: n.id, pointId: pointTarget.pointId };
    if (!selectPointTarget(n, pointTarget, e)) return;
  }
  if (pointTarget?.key === 'position' && e.altKey) {
    drag = {
      type: 'point-handles',
      matrix: directContext?.matrix,
      nodeId: n.id,
      pointId: pointTarget.pointId,
      start: pos,
      before: cloneDocument(history.doc),
      started: false,
    };
    if (!captureArtworkPointer(e, stage)) return;
    e.preventDefault();
    if (
      updateCanvasGesture(
        {
          kind: 'point-handles',
          layerId: current().id,
          nodeId: n.id,
          pointId: pointTarget.pointId,
        },
        {},
      )
    )
      updateCanvas(true);
    return;
  }
  if (pointTarget && n?.type === 'Path Remap') {
    const input = evaluate(current(), fonts, history.doc.imageAssets).run(n.params.path.source),
      pointId = pointTarget.pointId,
      key = pointTarget.key,
      existing = n.edits.find((e) => e.pointId === pointId);
    if (existing && input.unstable && !remapFingerprintMatches(input, existing.fingerprint)) {
      notify(
        'This edit is suspended. Use Rebind retained edit to this point before dragging.',
        true,
      );
      return;
    }
    if (
      existing?.params?.[key] &&
      (existing.params[key].locked ||
        existing.params[key].source ||
        existing.params[key].expression)
    ) {
      notify(`${key} is locked or driven`, true);
      return;
    }
    const before = cloneDocument(history.doc);
    drag = {
      pointIds: key === 'position' ? selectedPointIds(n) : undefined,
      type: 'remap',
      matrix: directContext?.matrix,
      independent: pointTarget.key !== 'position' && e.altKey,
      nodeId: n.id,
      pointId,
      key,
      start: pos,
      original: clone(existing?.params?.[key]?.value ?? existing?.[key] ?? [0, 0]),
      anchor: (() => {
        const p = (
          directContext?.path || evaluate(current(), fonts, history.doc.imageAssets).run(n.id)
        ).contours
          .flatMap((c) => c.points)
          .find((p) => p.id === pointId);
        return key === 'position' ? p.position : p.position.map((v, i) => v + p[key][i]);
      })(),
      before,
    };
    if (!captureArtworkPointer(e, stage)) return;
    const contour = input.contours.find((c) => c.points.some((p) => p.id === pointId));
    for (const key of [`contour-${contour.id}`, `remap-${pointId}`]) {
      const detail = document.querySelector(
        `.node[data-id="${n.id}"] details[data-detail="${key}"]`,
      );
      if (detail) detail.open = true;
    }
    return;
  }
  if (pointTarget && ['Curve', 'Multi Path'].includes(n?.type)) {
    let pt = n.points.find((p) => p.id === pointTarget.pointId),
      key = pointTarget.key,
      q = pt[key];
    if (q.locked || q.source || q.expression) {
      notify(`${key} is locked or driven by an input`, true);
      return;
    }
    drag = {
      pointIds: key === 'position' ? selectedPointIds(n) : undefined,
      type: 'point',
      matrix: directContext?.matrix,
      independent: pointTarget.key !== 'position' && e.altKey,
      nodeId: n.id,
      pointId: pt.id,
      key,
      start: pos,
      original: clone(q.value),
      anchor: (() => {
        const p = (
          directContext?.path || evaluate(current(), fonts, history.doc.imageAssets).run(n.id)
        ).contours
          .flatMap((c) => c.points)
          .find((p) => p.id === pt.id);
        return key === 'position' ? p.position : p.position.map((v, i) => v + p[key][i]);
      })(),
      before: cloneDocument(history.doc),
    };
    captureArtworkPointer(e, stage);
    return;
  }
  const stageMove = e.target.closest('[data-node-stage-move]');
  if (
    stageMove?.dataset.nodeStageMove !== selected ||
    stageMove?.dataset.nodeStageLayer !== current().id
  )
    return;
  const generators = current().nodes.filter((n) => selection.has(n.id));
  if (generators.some((n) => n.pathAttachment)) {
    notify(
      'Move the source path, change the start anchor, or use a downstream Transform for attached Text',
      true,
    );
    return;
  }
  if (
    generators.length &&
    !generators.some((n) => n.bypassed) &&
    ((generators.length === 1 && generators[0].type === 'Transform') ||
      generators.every((n) =>
        [
          'Circle',
          'Ellipse',
          'Rectangle',
          'Polygon',
          'Star',
          'Text',
          'Curve',
          'Multi Path',
          'Image',
          'Composition Reference',
          'SVG',
        ].includes(n.type),
      ))
  ) {
    const targets = generators.map((n) => {
      const keys = ['Curve', 'Multi Path'].includes(n.type)
        ? n.points.map((p) => `${p.id}.position`)
        : [
            n.type === 'Transform'
              ? 'offset'
              : ['Text', 'Image', 'Composition Reference', 'SVG'].includes(n.type)
                ? 'position'
                : 'center',
          ];
      return { nodeId: n.id, keys, original: keys.map((k) => clone(parameter(n, k).value)) };
    });
    if (
      targets.some((t) =>
        t.keys.some((k) => {
          const q = parameter(
            current().nodes.find((n) => n.id === t.nodeId),
            k,
          );
          return q.locked || q.source || q.expression;
        }),
      )
    ) {
      notify('A selected position is locked or driven by an input', true);
      return;
    }
    const bounds = generators.map((g) =>
      pathBounds(evaluate(current(), fonts, history.doc.imageAssets).run(g.id)),
    );
    const anchors = [0, 1].map((axis) => {
      const low = Math.min(...bounds.map((b) => b[axis][0])),
        high = Math.max(...bounds.map((b) => b[axis][2]));
      return [low, (low + high) / 2, high];
    });
    drag = { type: 'shape', targets, anchors, start: pos, before: cloneDocument(history.doc) };
    captureArtworkPointer(e, stage);
  } else notify('Select generators, or one Transform to move its whole group');
});
function movePointer(e) {
  if (!drag && penSegmentHover && !e.target.closest?.('.canvas-stage')) {
    penSegmentHover = null;
    updateCanvas();
  }
  if (!drag && !wiring && pointHover && !e.target.closest?.('.canvas-stage')) {
    pointHover = null;
    updateCanvas();
  }
  if (
    !drag &&
    !wiring &&
    ['Curve', 'Multi Path', 'Path Remap'].includes(selectedNode()?.type) &&
    e.target.closest?.('.canvas-stage')
  ) {
    const n = selectedNode(),
      path = renderEvaluation?.run(n.id);
    const hit = hitPointControl(
      path,
      canvasPoint(e),
      canvasScale(),
      [pointFocus, pointHover].filter((t) => t?.nodeId === n.id).map((t) => t.pointId),
    );
    if (tool === 'pen' && !penDraft && !artworkTarget && selection.size === 1) {
      const segment = !hit && hitPathSegment(path, canvasPoint(e), canvasScale());
      const nextSegment =
        segment && !segment.ambiguous && ['Curve', 'Multi Path'].includes(n.type)
          ? { ...segment, nodeId: n.id, revision: session.state.expectedRevision }
          : null;
      if (penSegmentHover || nextSegment) {
        penSegmentHover = nextSegment;
        updateCanvas();
      }
    } else penSegmentHover = null;
    const next = hit && !hit.ambiguous ? { nodeId: n.id, pointId: hit.pointId } : null;
    if (pointHover?.nodeId !== next?.nodeId || pointHover?.pointId !== next?.pointId) {
      pointHover = next;
      updateCanvas();
    }
  }
  if (characterEdit && !drag && !wiring) {
    const target = e.target.closest?.('[data-character]');
    const route = target?.closest('[data-character-route]')?.dataset.characterRoute;
    characterEdit.hover = target ? `${route}:${target.dataset.character}` : null;
    document
      .querySelectorAll('.character-hit.hovered')
      .forEach((el) => el.classList.remove('hovered'));
    target?.classList.add('hovered');
  }
  if (wiring) {
    if (wiring.pointerId !== undefined && wiring.pointerId !== e.pointerId) return;
    wiring.pointer = [e.clientX, e.clientY];
    drawWires();
    return;
  }
  if (!drag || (drag.pointerId !== undefined && drag.pointerId !== e.pointerId)) return;
  if (drag.type === 'corner-handle') {
    const layer = current(),
      node = layer?.nodes?.find((entry) => entry.id === drag.nodeId),
      q = node?.params?.cornerRadius,
      identity = JSON.stringify([
        activeLayer,
        selected,
        artworkTarget,
        [...selection].sort(),
        [...artworkSelection].sort(),
      ]);
    if (
      current().id !== drag.layerId ||
      node?.id !== drag.nodeId ||
      node.bypassed ||
      current().locked ||
      node.locked === true ||
      !layerShown(current()) ||
      (q && (q.locked || q.source || q.expression)) ||
      drag.resolved?.editable !== true ||
      identity !== drag.selectionIdentity
    ) {
      cancelInteraction();
      return;
    }
    if (
      !drag.started &&
      Math.hypot(e.clientX - drag.startClient[0], e.clientY - drag.startClient[1]) < 3
    )
      return;
    const pointer = canvasPoint(e),
      next = rectangleCornerDragRadius(drag.resolved, drag.corner, drag.start, pointer);
    if (next === null || !Number.isFinite(next)) return;
    if (
      !updateCanvasGesture(
        { kind: 'parameter', layerId: drag.layerId, nodeId: drag.nodeId, key: 'cornerRadius' },
        { value: next },
      )
    )
      return;
    drag.started = true;
    drag.lastValue = next;
    drag.lastPointer = { clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId };
    syncCornerRadiusControls(drag.nodeId, next);
    updateCanvas();
    return;
  }
  if (drag.type === 'gradient-handle') {
    const layer = current(),
      node = layer?.nodes?.find((entry) => entry.id === drag.nodeId),
      q = node?.params?.[drag.key],
      handle = drag.resolved?.handles.find((entry) => entry.kind === drag.kind),
      identity = JSON.stringify([
        activeLayer,
        selected,
        artworkTarget,
        [...selection].sort(),
        [...artworkSelection].sort(),
      ]);
    if (
      current().id !== drag.layerId ||
      node?.id !== drag.nodeId ||
      node.bypassed ||
      current().locked ||
      node.locked === true ||
      !layerShown(current()) ||
      !q ||
      q.locked ||
      q.source ||
      q.expression ||
      !handle?.editable ||
      identity !== drag.selectionIdentity
    ) {
      cancelInteraction();
      return;
    }
    if (
      !drag.started &&
      Math.hypot(e.clientX - drag.startClient[0], e.clientY - drag.startClient[1]) < 3
    )
      return;
    const pointer = canvasPoint({
        clientX: e.clientX - (drag.grabOffset?.[0] || 0),
        clientY: e.clientY - (drag.grabOffset?.[1] || 0),
      }),
      next = dragGradientHandle(drag.resolved, drag.kind, pointer, {
        shiftKey: e.shiftKey,
        altKey: e.altKey,
      });
    if (!next) return;
    if (
      !updateCanvasGesture(
        { kind: 'parameter', layerId: drag.layerId, nodeId: drag.nodeId, key: drag.key },
        { value: next.value },
      )
    )
      return;
    drag.started = true;
    drag.lastValue = next.value;
    drag.lastPointer = {
      clientX: e.clientX,
      clientY: e.clientY,
      pointerId: e.pointerId,
      shiftKey: e.shiftKey,
      altKey: e.altKey,
    };
    syncGradientParameterControls(drag.nodeId, drag.key, next.value, drag.nodeType);
    updateCanvas();
    return;
  }
  if (drag.type === 'tangent-circle') {
    moveTangentCircle(e);
    return;
  }
  if (drag.type === 'repeater-angle') {
    moveRepeaterAngle(e);
    return;
  }
  if (drag.type === 'text-wrap-resize') {
    queueWrapResize(e);
    return;
  }
  if (drag.type === 'path-insert') {
    if (Math.hypot(e.clientX - drag.startClient[0], e.clientY - drag.startClient[1]) >= 4) {
      drag.cancelled = true;
      updateCanvas(true);
    }
    return;
  }
  if (drag.type === 'graph-marquee') {
    moveGraphMarquee(e);
    return;
  }
  if (drag.type === 'canvas-marquee') {
    if (!moveCanvasMarquee(e)) cancelInteraction();
    return;
  }
  if (drag.type === 'direct-marquee') {
    if (!moveDirectMarquee(e)) cancelInteraction();
    return;
  }
  if (directionDrag())
    drag.lastPointer = {
      clientX: e.clientX,
      clientY: e.clientY,
      pointerId: e.pointerId,
      altKey: e.altKey,
      shiftKey: e.shiftKey,
    };
  if (drag.type === 'artwork') {
    const resolved = artworkMove();
    if (!resolved.supported || !sameArtworkMove(resolved.target, drag.target)) {
      cancelInteraction();
      notify(resolved.reason || 'Artwork target changed', true);
      return;
    }
    if (
      !drag.started &&
      Math.hypot(e.clientX - drag.startClient[0], e.clientY - drag.startClient[1]) < 3
    )
      return;
    const pos = canvasPoint(e),
      delta = artworkDelta(
        drag.anchors,
        pos.map((v, i) => v - drag.start[i]),
        e,
      );
    if (!delta.every(Number.isFinite)) return;
    try {
      if (
        !updateCanvasGesture(
          { kind: 'artwork-translate', layerIds: [...artworkSelection] },
          { delta },
        )
      )
        return;
    } catch (error) {
      cancelInteraction();
      notify(error.message, true);
      return;
    }
    drag.started = true;
    drag.lastDelta = delta;
    updateCanvas();
    return;
  }
  if (['transform', 'object-resize'].includes(drag.type)) {
    const n = selectedNode(),
      q = n?.params[drag.key];
    if (
      n?.id !== drag.nodeId ||
      n?.bypassed ||
      selection.size !== 1 ||
      current().locked ||
      !layerShown(current()) ||
      !q ||
      q.locked ||
      q.source ||
      q.expression
    ) {
      cancelInteraction();
      return;
    }
    if (
      !drag.started &&
      Math.hypot(e.clientX - drag.startClient[0], e.clientY - drag.startClient[1]) < 3
    )
      return;
    const pos = canvasPoint(e);
    if (drag.key === 'anchor') {
      const delta = artworkDelta(
        [[drag.geometry.pivot[0]], [drag.geometry.pivot[1]]],
        pos.map((v, i) => v - drag.start[i]),
        e,
      );
      if (
        !updateCanvasGesture(
          { kind: 'transform-anchor', layerId: current().id, nodeId: drag.nodeId },
          { delta },
        )
      )
        return;
      drag.started = true;
      drag.lastDelta = delta;
      updateCanvas();
      return;
    }
    let next;
    if (drag.type === 'object-resize')
      next = resizedObjectValue(
        drag.original,
        drag.handle,
        pos.map((v, i) => v - drag.start[i]),
      );
    else if (drag.key === 'scale')
      next = scaleFromHandle(
        drag.original,
        drag.geometry,
        pos.map((v, i) => v - drag.start[i]),
      );
    else {
      const angle = rotationHandleAngle(drag.geometry.pivot, pos, 4 / canvasScale());
      if (angle === null) return;
      if (drag.angle !== null) drag.angleDelta += rotationHandleDelta(drag.angle, angle);
      drag.angle = angle;
      next = rotationFromHandle(drag.original, drag.angleDelta, e.shiftKey);
    }
    if (!(Array.isArray(next) ? next.every(Number.isFinite) : Number.isFinite(next))) return;
    if (
      !updateCanvasGesture(
        { kind: 'parameter', layerId: current().id, nodeId: drag.nodeId, key: drag.key },
        { value: next },
      )
    )
      return;
    drag.started = true;
    updateCanvas();
    return;
  }
  if (drag.type === 'position-controller') {
    const n = selectedNode(),
      q = n?.params[drag.key];
    if (
      n?.id !== drag.nodeId ||
      positionController(n)?.key !== drag.key ||
      current().locked ||
      !layerShown(current()) ||
      !q ||
      q.locked ||
      q.source ||
      q.expression
    ) {
      cancelInteraction();
      return;
    }
    if (
      !drag.started &&
      Math.hypot(e.clientX - drag.startClient[0], e.clientY - drag.startClient[1]) < 3
    )
      return;
    const pos = canvasPoint(e),
      delta = artworkDelta(
        [[drag.original[0]], [drag.original[1]]],
        pos.map((v, i) => v - drag.start[i]),
        e,
      ),
      next = drag.original.map((v, i) => v + delta[i]);
    if (!next.every(Number.isFinite)) return;
    if (
      !updateCanvasGesture(
        { kind: 'parameter', layerId: current().id, nodeId: drag.nodeId, key: drag.key },
        { value: next },
      )
    )
      return;
    drag.started = true;
    drag.lastDelta = delta;
    updateCanvas();
    return;
  }
  if (drag.type === 'character') {
    if (
      current().locked ||
      !layerShown(current()) ||
      characterEdit?.node !== drag.nodeId ||
      selected !== drag.nodeId ||
      characterEdit?.route !== drag.route ||
      characterEdit.selected.size !== drag.originals.length ||
      drag.originals.some((g) => !characterEdit.selected.has(g.id)) ||
      !characterOccurrences(renderEvaluation?.path).some(
        (o) =>
          o.source === drag.nodeId &&
          o.route === drag.route &&
          !o.reason &&
          !o.suspended &&
          o.matrix.every((v, i) => v === drag.matrix[i]),
      )
    ) {
      cancelInteraction();
      return;
    }
    if (
      Math.hypot(e.clientX - drag.startClient[0], e.clientY - drag.startClient[1]) < 3 &&
      !drag.started
    )
      return;
    try {
      const pos = canvasPoint(e),
        displayed = artworkDelta(
          drag.anchors,
          pos.map((v, i) => v - drag.start[i]),
          e,
        ),
        local = inverseCharacterDelta(drag.matrix, displayed);
      const controlledAxis = maintainedAxis(current().nodes.find((n) => n.id === drag.nodeId));
      if (controlledAxis !== null && (!e.shiftKey || Math.abs(local[controlledAxis]) > 1e-8)) {
        cancelInteraction();
        notify(
          'Maintained ink gaps control spacing; use cross-axis Shift-drag or disable to edit.',
          true,
        );
        return;
      }
      if (controlledAxis !== null) local[controlledAxis] = 0;
      if (
        !updateCanvasGesture(
          {
            kind: 'character-translate',
            layerId: current().id,
            nodeId: drag.nodeId,
            ids: drag.originals.map((g) => g.id),
          },
          { delta: local },
        )
      )
        return;
      drag.started = true;
      drag.lastDelta = displayed;
      updateCanvas();
    } catch (error) {
      cancelInteraction();
      notify(error.message, true);
    }
    return;
  }
  if (drag.type === 'numeric') {
    const d = drag,
      dx = e.clientX - d.startX;
    if (d.behavior) {
      try {
        if (d.behavior.move(dx).cancelled) {
          cancelInteraction();
          return;
        }
      } catch (error) {
        notify(error.message, true);
      }
      if (d.behavior.active) {
        e.preventDefault();
        if (!d.started) {
          d.started = true;
          if (!capturePointer(d.capture, e.pointerId)) {
            cancelInteraction();
            return;
          }
          d.capture.classList.add('scrubbing');
        }
      }
      return;
    }
    if (!d.started && Math.abs(dx) < 4) return;
    if (
      current().id !== d.layerId ||
      (current().locked && !d.localNumeric) ||
      !d.capture.isConnected ||
      d.capture.disabled ||
      d.capture.readOnly
    ) {
      cancelInteraction();
      return;
    }
    if (d.commandTarget || d.localNumeric) {
      moveOtherNumeric(d, e, dx);
      return;
    }
    if (d.textKind) {
      moveTextNumeric(d, e, dx);
      return;
    }
    // Finish any typed draft before taking the drag snapshot. It remains its own edit.
    if (!d.started && d.capture.value !== d.capture.defaultValue) {
      const text = d.capture.value,
        expected = Number(text) / (d.factor || 1);
      // Validate before dispatching change: Number("") is 0 and would otherwise
      // overwrite the authored value before the cancelled scrub returns.
      if (!text.trim() || !Number.isFinite(expected)) {
        d.capture.value = d.capture.defaultValue;
        notify('Expected a finite number', true);
        cancelInteraction();
        return;
      }
      d.capture.dispatchEvent(new window.Event('change', { bubbles: true }));
      const node = current().nodes.find((n) => n.id === d.nodeId),
        q = parameter(node, d.key),
        actual = q
          ? d.alpha
            ? q.value.alpha
            : q.type === 'Vector2'
              ? q.value[d.axis]
              : q.value
          : NaN;
      if (!q || actual !== expected) {
        cancelInteraction();
        return;
      }
    }
    const n = current().nodes.find((n) => n.id === d.nodeId),
      q = n && parameter(n, d.key);
    if (!q || current().locked || q.locked || (!d.authoredBase && (q.source || q.expression))) {
      cancelInteraction();
      return;
    }
    if (!d.started) {
      d.original = d.alpha ? q.value.alpha : q.type === 'Vector2' ? q.value[d.axis] : q.value;
      if (isTransform(n) && !n.params[d.key] && ['position', 'scaleWidth'].includes(d.key)) {
        try {
          const evaluated = renderEvaluation.parameterValue(n.id, d.key);
          d.original = q.type === 'Vector2' ? evaluated[d.axis] : evaluated;
        } catch {
          cancelInteraction();
          return;
        }
      }
      d.gesture = beginGraphGesture({
        kind: 'parameter',
        layerId: d.layerId,
        nodeId: d.nodeId,
        key: d.key,
        transformControl: isTransform(n),
        authoredBase: d.authoredBase,
        ...(q.type === 'Vector2' ? { axis: d.axis } : {}),
        ...(d.alpha ? { alpha: true } : {}),
      });
      if (!d.gesture) {
        cancelInteraction();
        return;
      }
      d.started = true;
      if (!capturePointer(d.capture, e.pointerId)) {
        cancelInteraction();
        return;
      }
      d.capture.classList.add('scrubbing');
    }
    e.preventDefault();
    const [min, max] = d.alpha ? [0, 1] : numericLimits(n, d.key),
      step = Number(d.capture.dataset.scrubStep),
      // Subtract the activation threshold so a click with slight jitter never jumps.
      distance = Math.sign(dx) * Math.max(0, Math.abs(dx) - 4),
      adjusted = d.original + (Math.trunc(distance) * step) / (d.factor || 1),
      value =
        Math.trunc(distance) === 0
          ? d.original
          : Math.max(
              min,
              Math.min(
                max,
                n.type === 'Geometry Repeater' && d.key === 'rotation'
                  ? adjusted
                  : Number(adjusted.toPrecision(15)),
              ),
            );
    if (!Number.isFinite(value)) return;
    try {
      d.gesture = session.dispatch({
        ...session.state,
        type: 'update-gesture',
        payload: { ...d.gesture, update: { value } },
      });
      d.preview = session.previewSnapshot(d.gesture.gestureId).document;
    } catch (error) {
      notify(error.message, true);
      cancelInteraction();
      return;
    }
    d.capture.value = String(value * (d.factor || 1));
    updateCanvas();
    return;
  }
  if (drag.type === 'graph-overview') {
    moveGraphOverview(e);
    return;
  }
  if (drag.type === 'graph-pan') {
    const viewport = document.querySelector('.graph-scroll');
    viewport.scrollLeft = drag.scroll[0] - e.clientX + drag.start[0];
    viewport.scrollTop = drag.scroll[1] - e.clientY + drag.start[1];
    return;
  }
  if (drag.type === 'resize') {
    const width = Math.max(220, Math.min(550, drag.width + (e.clientX - drag.startX) / graphZoom));
    const preview = updateGraphGesture({ width });
    if (!preview) return;
    document.querySelector(`.node[data-id="${drag.id}"]`).style.width =
      (preview.nodes.find((node) => node.id === drag.id).width ?? 264) + 'px';
    updateGraphBounds();
    drawWires();
    return;
  }
  if (drag.type === 'split') {
    graphHeight = Math.max(
      18,
      Math.min(
        75,
        drag.height +
          ((drag.startY - e.clientY) / document.querySelector('.middle').clientHeight) * 100,
      ),
    );
    document.querySelector('.graph-panel').style.height = graphHeight + '%';
    fitCanvas();
    return;
  }
  if (drag.type === 'pan') {
    pan = drag.original.map(
      (v, i) => v + [e.clientX - drag.start[0], e.clientY - drag.start[1]][i],
    );
    fitCanvas();
    return;
  }
  if (drag.type === 'node') {
    if (!drag.started && Math.hypot(e.clientX - drag.start[0], e.clientY - drag.start[1]) < 4)
      return;
    if (!drag.started) {
      drag.started = true;
      lastNameClick = null;
      graphFrame = requestAnimationFrame(graphAutoPan);
    }
    drag.pointer = [e.clientX, e.clientY];
    drag.snapBypass = e.ctrlKey || e.metaKey;
    drag.shiftKey = e.shiftKey;
    moveGraphNodes();
    return;
  }
  let pos = canvasPoint(e),
    delta = pos.map((v, i) => v - drag.start[i]),
    n = current().nodes.find((x) => x.id === drag.nodeId);
  if (drag.type === 'path-unit') {
    if (
      !drag.started &&
      Math.hypot(e.clientX - drag.startClient[0], e.clientY - drag.startClient[1]) < 3
    )
      return;
    drag.started = true;
    delta = artworkDelta([[drag.start[0]], [drag.start[1]]], delta, e);
    drag.lastDelta = delta;
    if (
      updateCanvasGesture(
        {
          kind: 'path-units-translate',
          layerId: current().id,
          nodeId: drag.nodeId,
          unitIds: [drag.unitId],
        },
        { delta: drag.matrix ? inverseAffineDelta(drag.matrix, delta) : delta },
      )
    )
      updateCanvas();
    return;
  }
  if (drag.type === 'point-handles') {
    if (
      !drag.started &&
      Math.hypot(e.clientX - drag.startClient[0], e.clientY - drag.startClient[1]) < 3
    )
      return;
    drag.started = true;
    delta = artworkDelta([[drag.start[0]], [drag.start[1]]], delta, e);
    drag.lastDelta = delta;
    if (
      updateCanvasGesture(
        {
          kind: 'point-handles',
          layerId: current().id,
          nodeId: drag.nodeId,
          pointId: drag.pointId,
        },
        { delta: drag.matrix ? inverseAffineDelta(drag.matrix, delta) : delta },
      )
    )
      updateCanvas();
    return;
  }
  if (drag.type === 'guide') {
    const sources = [[], []];
    sources[drag.axis] = [drag.original];
    delta = snapped(sources, delta, e, drag.id);
    const value = Math.max(-100000, Math.min(100000, drag.original + delta[drag.axis]));
    if (!updateCanvasGesture({ kind: 'guide-position', guideId: drag.id }, { value })) return;
    updateCanvas();
    return;
  }
  const anchor = drag.anchor || drag.start;
  if (artworkDrag()) {
    const targets =
      drag.type === 'shape'
        ? drag.targets
        : [
            {
              nodeId: drag.nodeId,
              keys: (drag.pointIds || [drag.pointId]).map(
                (id) => `${drag.type === 'remap' ? 'remap.' : ''}${id}.${drag.key}`,
              ),
            },
          ];
    const editable = targets.every((target) => {
      const node = current().nodes.find((n) => n.id === target.nodeId);
      return (
        node &&
        !node.pathAttachment &&
        target.keys.every((key) => {
          const q = parameter(node, key);
          if (drag.type === 'remap' && !q) return true;
          return q && !q.locked && !q.source && !q.expression;
        })
      );
    });
    if (current().locked || !layerShown(current()) || !editable) {
      cancelInteraction();
      return;
    }
    if (
      e.shiftKey &&
      !drag.started &&
      Math.hypot(e.clientX - drag.startClient[0], e.clientY - drag.startClient[1]) < 3
    )
      return;
    delta = artworkDelta(drag.anchors || [[anchor[0]], [anchor[1]]], delta, e);
    drag.started = true;
    drag.lastDelta = delta;
  } else if (drag.type === 'pen') delta = artworkDelta([[anchor[0]], [anchor[1]]], delta, e);
  else delta = snapped(drag.anchors || [[anchor[0]], [anchor[1]]], delta, e);
  if (['remap', 'shape', 'point'].includes(drag.type)) {
    const target =
      drag.type === 'shape'
        ? {
            kind: 'nodes-translate',
            layerId: current().id,
            nodeIds: drag.targets.map((t) => t.nodeId),
          }
        : {
            kind: drag.type === 'remap' ? 'remap-point' : 'curve-point',
            layerId: current().id,
            nodeId: drag.nodeId,
            pointId: drag.pointId,
            ...(drag.pointIds?.length > 1 ? { pointIds: drag.pointIds } : {}),
            key: drag.key,
          };
    if (drag.type === 'point' && drag.key !== 'position') drag.independent ||= e.altKey;
    const localDelta = drag.matrix ? inverseAffineDelta(drag.matrix, delta) : delta;
    if (
      !updateCanvasGesture(target, {
        delta: localDelta,
        ...(drag.type === 'point' && drag.key !== 'position'
          ? { independent: !!drag.independent }
          : {}),
      })
    )
      return;
  } else if (drag.type === 'pen') {
    try {
      penCommand('update-pen-point', {
        delta: penDraft.matrix ? inverseAffineDelta(penDraft.matrix, delta) : delta,
      });
    } catch (error) {
      notify(error.message, true);
    }
  }
  updateCanvas();
}
document.addEventListener('pointermove', movePointer);
document.addEventListener('pointermove', (e) => {
  const pending = pendingCanvasTextClick;
  if (
    pending?.pointerId === e.pointerId &&
    Math.hypot(e.clientX - pending.x, e.clientY - pending.y) >= 3
  ) {
    pending.moved = true;
    lastCanvasTextClick = null;
  }
});
document.addEventListener('pointercancel', (e) => {
  pendingCanvasTextClick = null;
  lastCanvasTextClick = null;
  lastNameClick = null;
  const pointerId = wiring?.pointerId ?? drag?.pointerId;
  if (pointerId !== undefined && pointerId !== e.pointerId) {
    // A secondary pointer cancel must not interrupt the primary drag. A primary
    // mismatch means the owning pointer release was missed, so cancel safely.
    if (drag && (drag.type === 'numeric' || (drag.started && e.isPrimary !== false)))
      cancelInteraction();
    return;
  }
  cancelInteraction();
});
document.addEventListener('pointerup', (e) => {
  if (drag?.pointerId !== undefined && drag.pointerId !== e.pointerId) {
    // A missed primary release must not leave a started drag blocking every key.
    // Secondary multi-touch releases still leave the primary drag intact.
    if (drag.type === 'numeric' || (drag.started && e.isPrimary !== false)) cancelInteraction();
    return;
  }
  if (drag?.type === 'text-wrap-resize' && !flushWrapResize(drag)) return;
  if (drag?.type === 'repeater-angle' && !repeaterAngleContext(drag.capture)) {
    cancelInteraction();
    return;
  }
  if (drag?.type === 'numeric' && drag.started && !drag.behavior) {
    const n = current().nodes.find((n) => n.id === drag.nodeId),
      q = !drag.textKind && n && parameter(n, drag.key);
    if (
      current().id !== drag.layerId ||
      (current().locked && !drag.localNumeric) ||
      !drag.capture.isConnected ||
      drag.capture.disabled ||
      drag.capture.readOnly ||
      (drag.commandTarget || drag.localNumeric
        ? false
        : drag.textKind
          ? !textNumericState(drag)
          : !q || q.locked || (!drag.authoredBase && (q.source || q.expression)))
    ) {
      cancelInteraction();
      return;
    }
  }
  let artworkResolution = null;
  if (drag?.type === 'artwork') {
    artworkResolution = artworkMove();
    if (!artworkResolution.supported || !sameArtworkMove(artworkResolution.target, drag.target)) {
      cancelInteraction();
      notify(artworkResolution.reason || 'Artwork target changed', true);
      return;
    }
  }
  if (wiring) {
    if (wiring.pointerId !== undefined && wiring.pointerId !== e.pointerId) return;
    let w = wiring;
    wiring = null;
    const drop = w.capture
      ? document.elementFromPoint?.(e.clientX, e.clientY) || e.target
      : e.target;
    releaseWirePointer(w);
    if (graphFrame !== null) window.cancelAnimationFrame(graphFrame);
    graphFrame = null;
    document.querySelectorAll('.compatible').forEach((x) => x.classList.remove('compatible'));
    updateGraphBounds();
    drawWires();
    let f = drop?.closest('.graph .field');
    if (w.disconnect) {
      if (!f)
        commandChange(
          'disconnect',
          { layerId: w.layerId, nodeId: w.node, key: w.key },
          'Disconnected; fallback restored',
          false,
          w.envelope,
        );
    } else if (f)
      commandChange(
        'connect',
        {
          layerId: w.layerId,
          sourceId: w.source,
          sourcePort: w.port,
          nodeId: f.dataset.node,
          key: f.dataset.key,
        },
        'Connected',
        false,
        w.envelope,
      );
    return;
  }
  if (drag) {
    let d = drag;
    drag = null;
    if (graphFrame !== null) window.cancelAnimationFrame(graphFrame);
    graphFrame = null;
    if (d.capture?.hasPointerCapture?.(d.pointerId)) d.capture.releasePointerCapture(d.pointerId);
    if (d.behavior) {
      try {
        d.behavior.finish();
      } catch (error) {
        notify(error.message, true);
      }
      d.capture.classList.remove('scrubbing');
      if (d.started && d.behaviorMode === 'live') render();
      return;
    }
    if (d.type === 'canvas-marquee') {
      finishCanvasMarquee(d, e);
      return;
    }
    if (d.type === 'direct-marquee') {
      finishDirectMarquee(d, e);
      return;
    }
    if (d.type === 'path-insert') {
      if (
        !d.cancelled &&
        Math.hypot(e.clientX - d.startClient[0], e.clientY - d.startClient[1]) < 4 &&
        current().id === d.payload.layerId &&
        selectedNode()?.id === d.payload.nodeId
      ) {
        const result = commandChange(
          'insert-path-point',
          d.payload,
          'Added one source-path point; downstream point-count effects may change',
          false,
          d.envelope,
        );
        if (result?.changed) {
          const n = selectedNode();
          pointSelection = { nodeId: n.id, ids: new Set() };
          pointFocus = { nodeId: n.id, pointId: result.pointId };
          selectPointTarget(n, { pointId: result.pointId, key: 'position' }, { shiftKey: false });
        }
      } else {
        notify('Point insertion cancelled');
        render();
      }
      return;
    }
    if (d.type === 'graph-overview') {
      updateNavigation();
      return;
    }
    if (d.type === 'graph-marquee') {
      if (!d.started && !d.additive) {
        selected = null;
        selection = new Set();
        artworkTarget = null;
        artworkSelection = new Set();
        characterEdit = null;
        selectedGuide = null;
      }
      render();
      return;
    }
    snapMatches = [];
    if (d.gesture) {
      try {
        const result = session.dispatch({
          ...session.state,
          type: 'commit-gesture',
          payload: d.gesture,
        });
        if (result.changed && (d.type === 'artwork' || d.pointUIBefore)) {
          selectionHistory.set(history.past.at(-1), d.pointUIBefore || d.selectionBefore);
          selectionHistory.set(history.doc, selectionSnapshot(!!d.pointUIBefore));
        }
      } catch (error) {
        session.dispatch({
          ...session.state,
          type: 'cancel-gesture',
          payload: { gestureId: d.gesture.gestureId },
        });
        notify(error.message, true);
      }
      if (
        d.type === 'node' &&
        !d.started &&
        d.nameTarget &&
        nameClicked(current().id, d.nameTarget, e)
      )
        return;
      if (d.type === 'character' && d.toggleOnClick && !d.started)
        chooseCharacter(d.toggleOnClick, true);
      if (d.type === 'artwork' && d.toggleOnClick && !d.started)
        selectArtwork(d.toggleOnClick, { toggle: true });
      render(
        false,
        d.type === 'artwork' && !(d.toggleOnClick && !d.started) ? artworkResolution : null,
      );
      return;
    }
    if (d.type === 'pen') {
      try {
        penCommand('accept-pen-point');
      } catch (error) {
        discardPenDraft();
        notify(error.message, true);
        render();
        return;
      }
      notify('Draft path · Enter / Escape: finish · Cancel path: discard');
      render();
      document.querySelector('.canvas-stage').focus({ preventScroll: true });
      return;
    }
    if (d.type === 'numeric' && !d.started) return;
    if (d.type === 'node' && !d.started && d.nameTarget) {
      if (nameClicked(current().id, d.nameTarget, e)) return;
    }
    if (d.type === 'character' && d.toggleOnClick && !d.started)
      chooseCharacter(d.toggleOnClick, true);
    const toggledArtwork = d.type === 'artwork' && d.toggleOnClick && !d.started;
    if (toggledArtwork) selectArtwork(d.toggleOnClick, { toggle: true });
    render(false, d.type === 'artwork' && !toggledArtwork ? artworkResolution : null);
  }
});
// A second press may become a drag. Only completed stationary clicks may enter
// text editing, after the normal move gesture has released its ownership.
document.addEventListener('pointerup', (e) => {
  const pending = pendingCanvasTextClick;
  if (!pending || pending.pointerId !== e.pointerId) return;
  pendingCanvasTextClick = null;
  if (
    pending.moved ||
    Math.hypot(e.clientX - pending.x, e.clientY - pending.y) >= 3 ||
    pending.sessionId !== session.id ||
    pending.revision !== session.state.expectedRevision ||
    tool !== 'select' ||
    composing ||
    session.hasTextComposition
  ) {
    lastCanvasTextClick = null;
    return;
  }
  const prior = lastCanvasTextClick,
    now = performance.now();
  lastCanvasTextClick = { layerId: pending.layerId, time: now, x: e.clientX, y: e.clientY };
  if (
    prior?.layerId === pending.layerId &&
    now - prior.time < 500 &&
    Math.hypot(e.clientX - prior.x, e.clientY - prior.y) < 5 &&
    beginCanvasTextEdit(pending.layerId, e)
  ) {
    lastCanvasTextClick = null;
    e.preventDefault();
  }
});
// Read-only measurement overlay (Alt-hover sizes/gaps/edges and drag ΔX/ΔY).
// It lives outside .artboard so SVG/PNG export and authored state never see it.
let measureBoundsByLayer = new Map(),
  measurePointer = null,
  measureLastClient = null,
  altMeasureHeld = false,
  measureEscapeSuppressed = false,
  measureHoverModel = null,
  measureHoverKey = '',
  measureDragModel = null,
  measureDragKey = '';

function measureOverlayAllowed() {
  const active = document.activeElement;
  return (
    tool === 'select' &&
    !drag &&
    !wiring &&
    !penDraft &&
    !characterEdit &&
    !canvasTextEdit &&
    !projectManagerActive &&
    !composing &&
    !document.hidden &&
    !document.querySelector('dialog[open]') &&
    !(active && editingControl(active))
  );
}

function measurePointerInfoFromEvent(event) {
  const target = event?.target,
    el = target?.closest ? target : null;
  const base = { clientX: event?.clientX ?? 0, clientY: event?.clientY ?? 0 };
  if (!el) return { ...base, insideCanvas: false, inArtboard: false, layerId: null, blank: false };
  if (!el.closest('.canvas-stage'))
    return { ...base, insideCanvas: false, inArtboard: false, layerId: null, blank: false };
  if (el.closest('.character-floating,.canvas-text-editor'))
    return { ...base, insideCanvas: true, inArtboard: false, layerId: null, blank: false };
  if (!el.closest('.artboard'))
    return { ...base, insideCanvas: true, inArtboard: false, layerId: null, blank: false };
  const layerId = el.closest('.artboard [data-layer]')?.dataset.layer || null;
  return {
    ...base,
    insideCanvas: true,
    inArtboard: true,
    layerId,
    blank: !layerId,
  };
}

function measureSelectionRect() {
  if (!artworkTarget || !artworkSelection.size) return null;
  const rects = [...artworkSelection].map(measureLayerRect).filter(Boolean);
  return unionMeasureBounds(rects);
}

function measureLayerRect(layerId) {
  const layer = history.doc.layers.find((entry) => entry.id === layerId);
  if (!layer || layer.guide || !layerShown(layer)) return null;
  const cached = measureBoundsByLayer.get(layerId);
  if (cached) return cached;
  try {
    const evaluated = evaluate(layer, fonts, history.doc.imageAssets);
    if (
      !evaluated.path ||
      (evaluated.path.kind !== 'image' &&
        !evaluated.path.contours.some((contour) => contour.points.length))
    )
      return null;
    const rect = boundsFromPathBounds(pathBounds(evaluated.path));
    if (![rect.x, rect.y, rect.width, rect.height].every(Number.isFinite)) return null;
    measureBoundsByLayer.set(layerId, rect);
    return rect;
  } catch {
    return null;
  }
}

function buildMeasureHoverModel(info) {
  if (!info?.insideCanvas || !info.inArtboard) return null;
  const targetRect = info.layerId ? measureLayerRect(info.layerId) : null,
    selectionRect = measureSelectionRect(),
    unit = artboardUnit;
  if (targetRect) {
    if (selectionRect && !artworkSelection.has(info.layerId))
      return measureBetweenBounds(selectionRect, targetRect, unit);
    return measureHoverSize(targetRect, unit);
  }
  if (info.blank && selectionRect) {
    const doc = displayDocument();
    return measureArtboardEdges(selectionRect, { width: doc.width, height: doc.height }, unit);
  }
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
  const dragModel = measureDragModel,
    hoverModel = measureHoverModel,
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

function clearMeasureHover() {
  if (!measureHoverModel && !measureHoverKey) return;
  measureHoverModel = null;
  measureHoverKey = '';
  paintMeasureOverlay();
}

function clearMeasureDrag() {
  if (!measureDragModel && !measureDragKey) return;
  measureDragModel = null;
  measureDragKey = '';
  paintMeasureOverlay();
}

function syncMeasureHover(altActive = altMeasureHeld) {
  if (!altActive || measureEscapeSuppressed || drag || wiring || !measureOverlayAllowed()) {
    clearMeasureHover();
    return;
  }
  let info = measurePointer;
  if ((!info || !info.insideCanvas) && measureLastClient) {
    const hit = document.elementFromPoint?.(measureLastClient.clientX, measureLastClient.clientY);
    if (hit)
      info = measurePointerInfoFromEvent({
        target: hit,
        clientX: measureLastClient.clientX,
        clientY: measureLastClient.clientY,
      });
  }
  const model = info ? buildMeasureHoverModel(info) : null,
    geometry = model ? measureScreenGeometry() : null,
    view = geometry
      ? [
          geometry.ctm.a,
          geometry.ctm.b,
          geometry.ctm.c,
          geometry.ctm.d,
          geometry.ctm.e,
          geometry.ctm.f,
          geometry.stageRect.left,
          geometry.stageRect.top,
          geometry.stageRect.width,
          geometry.stageRect.height,
        ].join(',')
      : '',
    key = model
      ? `${model.kind}|${model.chips.map((chip) => `${chip.id}:${chip.text}`).join('~')}|${model.guides
          .map((guide) => `${guide.id}:${guide.from.join('/')}:${guide.to.join('/')}`)
          .join(
            ';',
          )}|${model.outlines.map((outline) => `${outline.role}:${outline.rect.x}/${outline.rect.y}/${outline.rect.width}/${outline.rect.height}`).join(';')}|${view}|${artboardUnit}|${artworkTarget || ''}|${[...artworkSelection].join(',')}|${session.state.expectedRevision}`
      : '';
  if (key === measureHoverKey && document.querySelector('[data-measure-overlay]')) return;
  measureHoverKey = key;
  measureHoverModel = model;
  if (model && measureDragModel) {
    measureDragModel = null;
    measureDragKey = '';
  }
  paintMeasureOverlay();
}

function computeDragMeasureModel(d, event) {
  if (!d || d.cancelled || !event) return null;
  let delta = null;
  if (
    [
      'artwork',
      'shape',
      'point',
      'remap',
      'point-handles',
      'path-unit',
      'position-controller',
      'character',
    ].includes(d.type)
  ) {
    if (!d.started) return null;
    delta = d.lastDelta;
  } else if (d.type === 'transform') {
    if (d.key !== 'anchor' || !d.started) return null;
    delta = d.lastDelta;
  } else if (['object-resize', 'corner-handle'].includes(d.type)) {
    if (!d.started || !d.start) return null;
    const pos = canvasPoint(event);
    delta = pos.map((value, index) => value - d.start[index]);
  } else if (d.type === 'gradient-handle') {
    if (!d.started || !d.start) return null;
    const pos = canvasPoint({
      clientX: event.clientX - (d.grabOffset?.[0] || 0),
      clientY: event.clientY - (d.grabOffset?.[1] || 0),
    });
    delta = pos.map((value, index) => value - d.start[index]);
  } else return null;
  if (!Array.isArray(delta) || delta.length !== 2 || !delta.every(Number.isFinite)) return null;
  return {
    text: formatDragDelta(delta, artboardUnit),
    clientX: event.clientX,
    clientY: event.clientY,
  };
}

function updateMeasureDrag(event) {
  if (!drag) {
    clearMeasureDrag();
    return;
  }
  const model = computeDragMeasureModel(drag, event);
  if (!model) {
    clearMeasureDrag();
    return;
  }
  const key = `${model.text}|${event.clientX}|${event.clientY}`;
  if (key === measureDragKey && document.querySelector('[data-measure-overlay]')) return;
  measureDragKey = key;
  measureDragModel = model;
  if (measureHoverModel) {
    measureHoverModel = null;
    measureHoverKey = '';
  }
  paintMeasureOverlay();
}

document.addEventListener('pointermove', (event) => {
  measureLastClient = { clientX: event.clientX, clientY: event.clientY };
  const info = measurePointerInfoFromEvent(event);
  measurePointer = info;
  if (drag || wiring) {
    if (measureHoverModel) {
      measureHoverModel = null;
      measureHoverKey = '';
    }
    if (drag) updateMeasureDrag(event);
    else {
      clearMeasureDrag();
      paintMeasureOverlay();
    }
    return;
  }
  clearMeasureDrag();
  if ((event.altKey || altMeasureHeld) && !measureEscapeSuppressed)
    syncMeasureHover(!!event.altKey || altMeasureHeld);
  else clearMeasureHover();
});

document.addEventListener(
  'pointerdown',
  () => {
    if (measureHoverModel || measureHoverKey) {
      measureHoverModel = null;
      measureHoverKey = '';
      paintMeasureOverlay();
    }
  },
  true,
);

document.addEventListener('pointerup', (event) => {
  if (drag?.pointerId !== undefined && drag.pointerId !== event.pointerId) return;
  clearMeasureDrag();
  clearMeasureHover();
});

document.addEventListener('pointercancel', (event) => {
  if (drag?.pointerId !== undefined && drag.pointerId !== event.pointerId) return;
  clearMeasureDrag();
  clearMeasureHover();
});

function clearMeasurePointerState() {
  measurePointer = null;
  measureLastClient = null;
  measureHoverModel = null;
  measureHoverKey = '';
  measureDragModel = null;
  measureDragKey = '';
  document.querySelector('[data-measure-overlay]')?.remove();
}

app.addEventListener('pointerout', (event) => {
  const fromCanvas = event.target?.closest?.('.canvas-stage');
  const toCanvas = event.relatedTarget?.closest?.('.canvas-stage');
  if (fromCanvas && !toCanvas) {
    measurePointer = null;
    clearMeasureHover();
  }
});
document.addEventListener('pointerleave', () => {
  measurePointer = null;
  clearMeasureHover();
});
window.addEventListener('blur', () => {
  altMeasureHeld = false;
  measureEscapeSuppressed = false;
  clearMeasurePointerState();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    altMeasureHeld = false;
    clearMeasurePointerState();
  }
});
document.addEventListener(
  'keydown',
  (event) => {
    if (event.key === 'Alt') {
      if (!event.repeat) {
        altMeasureHeld = true;
        measureEscapeSuppressed = false;
      }
      if (!drag && !wiring && altMeasureHeld) syncMeasureHover();
      return;
    }
    if (event.key === 'Escape') {
      if (altMeasureHeld) measureEscapeSuppressed = true;
      clearMeasureHover();
      clearMeasureDrag();
    }
  },
  true,
);
document.addEventListener('keyup', (event) => {
  if (event.key === 'Alt') {
    altMeasureHeld = false;
    measureEscapeSuppressed = false;
    clearMeasureHover();
  }
});

function duplicateGraphNodes(nodeId) {
  if (deletionBusy() || variableAction) return;
  const ids = selection.has(nodeId) && selection.size > 1 ? [...selection] : [nodeId];
  if (!ids.length || ids.some((id) => !current().nodes.some((n) => n.id === id))) return;
  const measurements = {};
  for (const el of document.querySelectorAll('.graph .node'))
    measurements[el.dataset.id] = { width: el.offsetWidth, height: el.offsetHeight };
  const result = commandChange(
    'duplicate-nodes',
    { nodeIds: ids, offset: adjacentNodeOffset(current().nodes, ids, measurements) },
    'Nodes duplicated',
    true,
  );
  if (result) {
    artworkTarget = null;
    artworkSelection = new Set();
    selected = result.nodeIds[0];
    selection = new Set(result.nodeIds);
    render();
    document.querySelector('.graph-scroll')?.focus({ preventScroll: true });
    revealNode(selected);
  }
}
function nodeGroupControls() {
  const layer = current(),
    groups = layer.nodeGroups || [];
  if (nodeGroupView.layerId !== layer.id) {
    nodeGroupView.layerId = layer.id;
    nodeGroupView.groupId = '';
  }
  const group = groups.find((g) => g.id === nodeGroupView.groupId);
  if (!group) nodeGroupView.groupId = '';
  const ids = [...selection],
    blocked = layer.locked || deletionBusy() || variableAction || osTextDrafts.size,
    assignedElsewhere = ids.some(
      (id) => renderNodeGroups.has(id) && renderNodeGroups.get(id) !== group,
    ),
    hasMembers = group?.nodeIds.some((id) => selection.has(id));
  const token = String(++nodeGroupView.serial);
  nodeGroupView.scope = {
    token,
    layerId: layer.id,
    groupId: group?.id,
    nodeIds: ids,
    envelope: session.state,
  };
  const button = (action, label, disabled) =>
    `<button class="mini" data-node-group-action="${action}" data-node-group-token="${token}" ${blocked || disabled ? 'disabled' : ''}>${label}</button>`;
  return `<details class="node-group-controls" data-node-groups ${nodeGroupView.open ? 'open' : ''}><summary>Groups (${groups.length})</summary><div class="node-group-fields"><select data-node-group-select aria-label="Node group"><option value="">Choose group</option>${groups.map((g) => `<option value="${g.id}" ${g === group ? 'selected' : ''}>${esc(g.name)} (${g.nodeIds.length})</option>`).join('')}</select><input data-node-group-name aria-label="Group name" placeholder="Group name" maxlength="100" value="${esc(group?.name || '')}" ${blocked ? 'disabled' : ''}><output>${ids.length} selected</output></div><div class="node-group-actions">${button('create', 'Create group', !ids.length || ids.some((id) => renderNodeGroups.has(id)))}${button('rename', 'Rename', !group)}${button('add', 'Add selected', !group || !ids.length || assignedElsewhere)}${button('move', 'Move into group', !group || !ids.length)}${button('remove', 'Remove from group', !hasMembers)}${button('ungroup', 'Ungroup', !group)}${button('cancel', 'Cancel name', false)}</div></details>`;
}
function nodeGroupAction(button) {
  const scope = nodeGroupView.scope,
    action = button.dataset.nodeGroupAction;
  try {
    const now = session.state;
    if (
      !scope ||
      button.dataset.nodeGroupToken !== scope.token ||
      scope.layerId !== current().id ||
      scope.envelope.sessionId !== now.sessionId ||
      scope.envelope.expectedRevision !== now.expectedRevision ||
      scope.nodeIds.length !== selection.size ||
      scope.nodeIds.some((id) => !selection.has(id))
    )
      throw Error('Group action cancelled: selection or document changed');
    if (
      nodeGroupView.composing ||
      composing ||
      deletionBusy() ||
      variableAction ||
      osTextDrafts.size
    )
      throw Error('Finish the current edit before changing groups');
    const input = document.querySelector('[data-node-group-name]');
    if (action === 'cancel') {
      input.value = current().nodeGroups?.find((g) => g.id === scope.groupId)?.name || '';
      input.blur();
      return;
    }
    const type = {
      create: 'create-node-group',
      rename: 'rename-node-group',
      add: 'add-to-node-group',
      move: 'move-to-node-group',
      remove: 'remove-from-node-group',
      ungroup: 'ungroup-nodes',
    }[action];
    if (!type) throw Error('Invalid group action');
    const result = commandChange(
      type,
      {
        layerId: scope.layerId,
        groupId: scope.groupId,
        nodeIds: scope.nodeIds,
        name: input.value,
      },
      'Groups updated',
      true,
      scope.envelope,
    );
    if (result) nodeGroupView.groupId = action === 'ungroup' ? '' : result.groupId;
    render();
  } catch (error) {
    notify(error.message, true);
  }
}
document.addEventListener(
  'toggle',
  (event) => {
    if (event.target.matches?.('[data-node-groups]') && event.target.isConnected)
      nodeGroupView.open = event.target.open;
  },
  true,
);
document.addEventListener('change', (event) => {
  if (!event.target.matches?.('[data-node-group-select]')) return;
  nodeGroupView.groupId = event.target.value;
  nodeGroupView.open = true;
  render();
});
for (const type of ['compositionstart', 'compositionend'])
  document.addEventListener(type, (event) => {
    if (event.target.matches?.('[data-node-group-name]'))
      nodeGroupView.composing = type === 'compositionstart';
  });
document.addEventListener(
  'keydown',
  (event) => {
    if (
      !event.target.matches?.('[data-node-group-name]') ||
      event.isComposing ||
      nodeGroupView.composing
    )
      return;
    if (!['Enter', 'Escape'].includes(event.key)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat) return;
    const action = event.key === 'Escape' ? 'cancel' : nodeGroupView.groupId ? 'rename' : 'create';
    const button = document.querySelector(`[data-node-group-action="${action}"]`);
    if (button && !button.disabled) nodeGroupAction(button);
  },
  true,
);
function nodePresetControls() {
  const presets = history.doc.nodePresets || [];
  const chosen = presets.find((p) => p.id === selectedNodePreset);
  const blocked = current().locked || deletionBusy() || variableAction || osTextDrafts.size;
  return `<div class="node-preset-controls" role="group" aria-label="Node presets">
    <select id="node-preset" aria-label="Node preset"><option value="">Presets</option>${presets.map((p) => `<option value="${esc(p.id)}" ${p === chosen ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
    <input id="node-preset-name" aria-label="Preset name" placeholder="Preset name" maxlength="100" value="${esc(chosen?.name || '')}">
    <button data-action="save-node-preset" ${blocked || !selection.size ? 'disabled' : ''}>Save preset</button>
    <button data-action="apply-node-preset" ${blocked || !chosen ? 'disabled' : ''}>Apply preset</button>
    <button data-action="update-node-preset" ${blocked || !chosen || !selection.size ? 'disabled' : ''}>Update preset</button>
  </div>`;
}
document.addEventListener('change', (event) => {
  if (event.target.id !== 'node-preset') return;
  selectedNodePreset = event.target.value || null;
  const chosen = history.doc.nodePresets?.find((p) => p.id === selectedNodePreset);
  const input = document.querySelector('#node-preset-name');
  if (input) input.value = chosen?.name || '';
  const blocked = current().locked || deletionBusy() || variableAction || osTextDrafts.size;
  for (const type of ['apply', 'update']) {
    const button = document.querySelector(`[data-action="${type}-node-preset"]`);
    if (button) button.disabled = !!(blocked || !chosen || (type === 'update' && !selection.size));
  }
});
function changeNodePreset(type) {
  if (deletionBusy() || variableAction || osTextDrafts.size) return;
  const payload =
    type === 'apply-node-preset'
      ? { presetId: selectedNodePreset }
      : {
          nodeIds: [...selection],
          name: document.querySelector('#node-preset-name').value,
          ...(type === 'update-node-preset' ? { presetId: selectedNodePreset } : {}),
        };
  const result = commandChange(
    type,
    payload,
    type === 'apply-node-preset'
      ? 'Preset applied'
      : type === 'update-node-preset'
        ? 'Preset updated'
        : 'Preset saved',
    true,
  );
  if (!result) return;
  selectedNodePreset = result.presetId;
  if (result.nodeIds) {
    artworkTarget = null;
    artworkSelection = new Set();
    pointSelection = { nodeId: null, ids: new Set() };
    selected = result.nodeIds[0];
    selection = new Set(result.nodeIds);
  }
  render();
  if (result.nodeIds) revealNode(selected);
}
function copyGraphNodes() {
  if (deletionBusy() || variableAction) return;
  if (osTextDrafts.size) {
    notify('Apply or cancel the Text edit before copying nodes', true);
    return;
  }
  try {
    const result = session.dispatch({
      ...session.state,
      type: 'copy-nodes',
      payload: { layerId: current().id, nodeIds: [...selection] },
    });
    notify(
      `${result.copiedCount} nodes copied · this Document only${result.externalInputCount ? ` · ${result.externalInputCount} external input(s) need the original Composition` : ''}${result.skippedOutputs ? ` · ${result.skippedOutputs} Output skipped` : ''}`,
    );
  } catch (error) {
    notify(error.message, true);
  }
}
function pasteGraphNodes() {
  if (deletionBusy() || variableAction) return;
  if (osTextDrafts.size) {
    notify('Apply or cancel the Text edit before pasting nodes', true);
    return;
  }
  const result = commandChange('paste-nodes', {}, 'Nodes pasted', true);
  if (!result) return;
  artworkTarget = null;
  artworkSelection = new Set();
  pointSelection = { nodeId: null, ids: new Set() };
  selected = result.nodeIds[0];
  selection = new Set(result.nodeIds);
  render();
  notify(
    `${result.nodeIds.length} nodes pasted${result.externalInputCount ? ' · external inputs still use original nodes' : ''}`,
  );
  document.querySelector('.graph-scroll')?.focus({ preventScroll: true });
  revealNode(selected);
}
function closeNodeContextMenu(restore = false) {
  if (!nodeContextMenu) return;
  const focus = nodeContextMenu.dataset.restoreFocus || '.graph-scroll';
  nodeContextMenu.remove();
  nodeContextMenu = null;
  contextMenuScroll.clear();
  if (restore) document.querySelector(focus)?.focus({ preventScroll: true });
}
function graphPanJoystickMenuItem() {
  return `<button type="button" role="menuitem" data-node-context-action="toggle-pan-joystick" aria-controls="graph-pan-joystick">${graphPanJoystickVisible ? 'Hide' : 'Show'} pan joystick</button>`;
}
function toggleGraphPanJoystick() {
  graphPanJoystickVisible = !graphPanJoystickVisible;
  graphPanJoystick?.setVisible(graphPanJoystickVisible);
}
function openNodeContextMenu(nodeId, x, y) {
  closeNodeContextMenu();
  if (deletionBusy() || variableAction) {
    notify('Finish or cancel the current edit before using node actions', true);
    return;
  }
  const n = current().nodes.find((n) => n.id === nodeId);
  if (!n) return;
  if (!selection.has(nodeId)) selection = new Set([nodeId]);
  selected = nodeId;
  artworkTarget = null;
  artworkSelection = new Set();
  selectedGuide = null;
  render();
  const owner = session,
    revision = session.state.expectedRevision,
    layerId = current().id;
  const nodes = current().nodes.filter((n) => selection.has(n.id));
  const deletable = nodes.filter(
    (n) => !n.locked && n.id !== current().output && !['Output', 'Image Output'].includes(n.type),
  );
  const output = current().nodes.find((n) => n.id === current().output);
  const locked = current().locked ? 'Composition is locked' : '';
  const outputReason =
    locked ||
    (['Output', 'Image Output'].includes(n.type) || n.id === current().output
      ? 'This is already an Output node'
      : !['Path', 'PaintedPath', 'Image'].includes(outputType(n))
        ? 'This node has no artwork output'
        : !output ||
            (!socketCompatibleFor(n, output, 'path') &&
              !(n.type === 'Mask' && output.type === 'Image Output'))
          ? 'Incompatible with this composition’s Output'
          : output.locked || output.params.path.locked
            ? 'Output input is locked'
            : '');
  const duplicateReason =
    locked ||
    (current().nodes.length + nodes.length > 2000
      ? 'Too many nodes'
      : nodes.some(
            (n) => n.type === 'Path Remap' && n.edits.length && selection.has(n.params.path.source),
          )
        ? 'Duplicate an edited Path Remap separately from its source'
        : '');
  const actions = [
    ['output', 'Use as output', outputReason, 'Connect only this node to the composition Output'],
    [
      'duplicate',
      nodes.length > 1 ? `Duplicate ${nodes.length} nodes` : 'Duplicate',
      duplicateReason,
      'Duplicate the selected nodes (one Undo)',
    ],
    [
      'delete',
      deletable.length > 1 ? `Delete ${deletable.length} nodes` : 'Delete',
      locked || (!deletable.length ? 'Locked and Output nodes cannot be deleted' : ''),
      nodes.length !== deletable.length
        ? 'Delete selected nodes; Output nodes are retained; locked nodes are retained'
        : 'Delete the selected nodes (one Undo)',
    ],
    ['copy', 'Copy nodes · Ctrl+C', '', 'Copy selected source/effect nodes in this Document'],
    ['paste', 'Paste nodes · Ctrl+V', locked, 'Paste copied nodes into this Composition'],
  ];
  const menu = document.createElement('div');
  menu.className = 'node-context-menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', `Node actions: ${nodeDisplayName(n)}`);
  menu.tabIndex = -1;
  menu.innerHTML =
    actions
      .map(
        ([id, label, reason, hint]) =>
          `<button type="button" role="menuitem" data-node-context-action="${id}" ${reason ? 'disabled' : ''} title="${esc(reason || hint)}">${esc(label)}${reason ? `<small>${esc(reason)}</small>` : ''}</button>`,
      )
      .join('') + graphPanJoystickMenuItem();
  menu.addEventListener('click', (event) => {
    if (nodeContextMenu !== menu) return;
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const action = button.dataset.nodeContextAction;
    closeNodeContextMenu(true);
    if (
      session !== owner ||
      session.state.expectedRevision !== revision ||
      current().id !== layerId ||
      deletionBusy() ||
      variableAction
    )
      return;
    if (action === 'toggle-pan-joystick') toggleGraphPanJoystick();
    else if (action === 'copy') copyGraphNodes();
    else if (action === 'paste') pasteGraphNodes();
    else if (action === 'output')
      commandChange('preview-node', { nodeId, position: freePosition('Fill') }, 'Output connected');
    if (action === 'duplicate') duplicateGraphNodes(nodeId);
    if (action === 'delete') {
      const result = commandChange(
        'delete-nodes',
        { nodeIds: nodes.map((n) => n.id) },
        'Selected nodes deleted',
        true,
      );
      if (result) {
        selection = new Set(result.retainedNodeIds);
        selected = result.retainedNodeIds[0] || null;
        pointSelection = { nodeId: null, ids: new Set() };
        render();
      }
    }
    document.querySelector('.graph-scroll')?.focus({ preventScroll: true });
  });
  placeContextMenu(menu, x, y);
}
function placeContextMenu(menu, x, y, focus = '.graph-scroll') {
  menu.dataset.restoreFocus = focus;
  document.body.append(menu);
  nodeContextMenu = menu;
  const rect = menu.getBoundingClientRect();
  menu.style.left = `${Math.max(4, Math.min(x, window.innerWidth - rect.width - 4))}px`;
  menu.style.top = `${Math.max(4, Math.min(y, window.innerHeight - rect.height - 4))}px`;
  (menu.querySelector('button:not(:disabled)') || menu).focus({ preventScroll: true });
  // render() restores these scroll owners synchronously; their queued scroll
  // events must not dismiss the menu that was just opened at those positions.
  contextMenuScroll = new Map(
    [
      document,
      document.documentElement,
      document.body,
      ...app.querySelectorAll('.graph-scroll,.inspector,.layers,.guides-panel,.guide-list'),
    ].map((el) => {
      const owner = el === document ? document.scrollingElement || document.documentElement : el;
      return [el, [owner.scrollLeft || 0, owner.scrollTop || 0]];
    }),
  );
}
function openArtworkContextMenu(layerId, x, y) {
  closeNodeContextMenu();
  if (deletionBusy() || variableAction) return;
  const layer = history.doc.layers.find((layer) => layer.id === layerId);
  if (!layer) return;
  // Unlike a plain click, an intentionally empty Layer remains an exact target.
  if (!artworkTarget || !artworkSelection.has(layerId)) artworkSelection = new Set([layerId]);
  activeLayer = artworkTarget = layerId;
  selected = null;
  selection = new Set();
  selectedGuide = null;
  characterEdit = null;
  pointSelection = { nodeId: null, ids: new Set() };
  render();
  const owner = session,
    revision = session.state.expectedRevision,
    ids = [...artworkSelection],
    selectionKey = JSON.stringify(ids),
    layers = history.doc.layers.filter((layer) => artworkSelection.has(layer.id)),
    locked = layers.some((layer) => layer.locked) ? 'Unlock selected layers first' : '',
    duplication =
      ids.length > 1
        ? resolveArtworkDuplicateSelection(history.doc, artworkSelection, { fonts })
        : {
            supported: history.doc.layers.length < 100,
            reason: 'Duplicate requires fewer than 100 layers.',
          };
  const menu = document.createElement('div');
  menu.className = 'node-context-menu artwork-context-menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', `Artwork actions: ${layer.name}`);
  menu.tabIndex = -1;
  menu.innerHTML = [
    [
      'duplicate',
      ids.length > 1 ? `Duplicate ${ids.length} layers` : 'Duplicate layer',
      locked || (!duplication.supported ? duplication.reason : ''),
    ],
    ['delete', ids.length > 1 ? `Delete ${ids.length} layers` : 'Delete layer', locked],
  ]
    .map(
      ([action, label, reason]) =>
        `<button type="button" role="menuitem" data-artwork-context-action="${action}" ${reason ? 'disabled' : ''} title="${esc(reason || label)}">${esc(label)}${reason ? `<small>${esc(reason)}</small>` : ''}</button>`,
    )
    .join('');
  menu.addEventListener('click', (event) => {
    if (nodeContextMenu !== menu) return;
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const action = button.dataset.artworkContextAction;
    closeNodeContextMenu(true);
    if (
      session !== owner ||
      session.state.expectedRevision !== revision ||
      artworkTarget !== layerId ||
      JSON.stringify([...artworkSelection]) !== selectionKey ||
      deletionBusy() ||
      variableAction
    )
      return;
    if (action === 'duplicate') {
      if (ids.length === 1) duplicateFocusedLayer(layerId);
      else duplicateArtwork(layerId, selectionKey);
    } else if (action === 'delete') deleteArtworkSelection(ids);
  });
  placeContextMenu(menu, x, y, '.canvas-stage');
}
function deleteArtworkSelection(layerIds) {
  if (deletionBusy() || variableAction) return;
  const priorUI = selectionSnapshot(true);
  const result = commandChange('delete-layers', { layerIds }, 'Layers deleted', true);
  if (!result) return;
  resetTransient();
  activeLayer = result.nextLayerId;
  selected = artworkTarget = null;
  selection = new Set();
  artworkSelection = new Set();
  tool = 'select';
  selectionHistory.set(history.past.at(-1), priorUI);
  selectionHistory.set(history.doc, selectionSnapshot(true));
  render();
  document.querySelector('.canvas-stage')?.focus({ preventScroll: true });
}
function openGraphBackgroundMenu(x, y) {
  closeNodeContextMenu();
  if (deletionBusy() || variableAction) return;
  const owner = session,
    revision = session.state.expectedRevision,
    layerId = current().id;
  const menu = document.createElement('div');
  menu.className = 'node-context-menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', 'Graph actions');
  menu.tabIndex = -1;
  menu.innerHTML = `<button type="button" role="menuitem" data-node-context-action="paste" ${current().locked ? 'disabled' : ''}>Paste nodes · Ctrl+V</button>${graphPanJoystickMenuItem()}`;
  menu.addEventListener('click', (event) => {
    if (nodeContextMenu !== menu) return;
    const button = event.target.closest('button:not(:disabled)');
    if (!button) return;
    closeNodeContextMenu(true);
    if (
      session === owner &&
      session.state.expectedRevision === revision &&
      current().id === layerId
    ) {
      if (button.dataset.nodeContextAction === 'toggle-pan-joystick') toggleGraphPanJoystick();
      else pasteGraphNodes();
    }
  });
  placeContextMenu(menu, x, y);
}
// One document-wide guard also covers portals, menus, dialogs and body margins.
// Text fields keep the platform's ordinary selection/Cut/Copy/Paste menu.
document.addEventListener(
  'contextmenu',
  (event) => {
    if (!editingControl(event.target)) event.preventDefault();
    if (!app.contains(event.target) || editingControl(event.target)) closeNodeContextMenu();
  },
  true,
);
document.addEventListener(
  'pointerdown',
  (event) => {
    if (nodeContextMenu && !nodeContextMenu.contains(event.target)) closeNodeContextMenu();
  },
  true,
);
document.addEventListener(
  'keydown',
  (event) => {
    if (!nodeContextMenu) return;
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeNodeContextMenu(true);
      return;
    }
    if (!nodeContextMenu.contains(event.target)) return;
    // A menu owns its keyboard input; do not trigger graph/global shortcuts.
    event.stopImmediatePropagation();
    const buttons = [...nodeContextMenu.querySelectorAll('button:not(:disabled)')];
    const index = buttons.indexOf(document.activeElement);
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? buttons.length - 1
            : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
      buttons[next]?.focus();
    } else if (['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      if (!event.repeat) buttons[index]?.click();
    }
  },
  true,
);
window.addEventListener('resize', () => closeNodeContextMenu());
document.addEventListener(
  'scroll',
  (event) => {
    if (!nodeContextMenu || nodeContextMenu.contains(event.target)) return;
    const prior = contextMenuScroll.get(event.target);
    const owner =
      event.target === document
        ? document.scrollingElement || document.documentElement
        : event.target;
    if (prior && prior[0] === (owner.scrollLeft || 0) && prior[1] === (owner.scrollTop || 0))
      return;
    closeNodeContextMenu();
  },
  true,
);
app.addEventListener('contextmenu', (e) => {
  if (editingControl(e.target)) return;
  closeNodeContextMenu();
  const input = e.target.closest('.input');
  if (input) {
    if (!deletionBusy() && !variableAction) {
      const f = input.closest('.field');
      commandChange('disconnect', { nodeId: f.dataset.node, key: f.dataset.key }, 'Disconnected');
    }
    return;
  }
  const card = e.target.closest('.graph .node');
  if (card) return openNodeContextMenu(card.dataset.id, e.clientX, e.clientY);
  const layer = e.target.closest(
    '.layer[data-layer],.artboard [data-layer],[data-artwork-selection]',
  );
  if (layer)
    return openArtworkContextMenu(
      layer.dataset.layer || layer.dataset.artworkSelection,
      e.clientX,
      e.clientY,
    );
  if (e.target.closest('.graph-scroll')) openGraphBackgroundMenu(e.clientX, e.clientY);
});
// Do not rely on a WebView synthesizing a contextmenu event for these keys.
// Keep this route graph-only; editable fields retain their native text menus.
app.addEventListener('keydown', (event) => {
  if (
    nodeContextMenu ||
    document.querySelector('dialog[open], .command-menu[open]') ||
    event.isComposing ||
    event.keyCode === 229 ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    editingControl(event.target) ||
    !(event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey))
  )
    return;
  const target = event.target.closest?.('.graph-scroll,.graph-pan-joystick');
  if (!target) return;
  event.preventDefault();
  event.stopPropagation();
  if (event.repeat) return;
  // Entering the menu ends this view control's hold before the shared busy
  // guard runs. Never relax guards for authoring gestures or editable drafts.
  graphPanJoystick?.stop();
  const card = event.target.closest('.graph .node'),
    rect = (card || target).getBoundingClientRect();
  if (card) openNodeContextMenu(card.dataset.id, rect.left + 8, rect.top + 8);
  else openGraphBackgroundMenu(rect.left + 8, rect.top + 8);
});
app.addEventListener(
  'toggle',
  () =>
    requestAnimationFrame(() => {
      updateGraphBounds();
      drawWires();
    }),
  true,
);
// Own selection and clipboard shortcuts only inside the graph.
document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (
    event.defaultPrevented ||
    !(event.ctrlKey || event.metaKey) ||
    event.shiftKey ||
    event.altKey ||
    !['a', 'c', 'v'].includes(key) ||
    navigationExcluded(event.target) ||
    !event.target.closest?.('.graph-scroll,.graph-toolbar,.graph-pan-joystick') ||
    event.isComposing ||
    event.keyCode === 229 ||
    anyComposing()
  )
    return;
  // Keep ordinary text Copy, including a native selected text range.
  if (key === 'c' && window.getSelection()?.toString()) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (event.repeat) return;
  if (key === 'a') {
    if (deletionBusy() || variableAction) return;
    selection = new Set(current().nodes.map((n) => n.id));
    if (!selection.has(selected)) selected = current().nodes[0]?.id || null;
    artworkTarget = null;
    artworkSelection = new Set();
    characterEdit = null;
    selectedGuide = null;
    pointSelection = { nodeId: null, ids: new Set() };
    window.getSelection()?.removeAllRanges();
    render();
    document.querySelector('.graph-scroll')?.focus({ preventScroll: true });
  } else if (key === 'c') copyGraphNodes();
  else pasteGraphNodes();
});
document.addEventListener('keydown', (event) => {
  if (
    event.defaultPrevented ||
    !(event.ctrlKey || event.metaKey) ||
    event.shiftKey ||
    event.altKey ||
    event.key.toLowerCase() !== 'd' ||
    navigationExcluded(event.target) ||
    !event.target.closest?.('.graph-scroll,.graph-toolbar,.graph-pan-joystick')
  )
    return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (
    event.repeat ||
    event.isComposing ||
    event.keyCode === 229 ||
    deletionBusy() ||
    variableAction
  )
    return;
  if (selected && selection.has(selected)) duplicateGraphNodes(selected);
});
document.addEventListener('keydown', (e) => {
  if (navigationExcluded(e.target) || e.isComposing || e.keyCode === 229 || anyComposing()) return;
  const viewport = e.target.closest(
    '.canvas-stage,.canvas-toolbar,.graph-scroll,.graph-toolbar,.graph-pan-joystick',
  );
  if (!viewport) return;
  const graph = viewport.matches('.graph-scroll,.graph-toolbar,.graph-pan-joystick');
  const modifier = e.ctrlKey || e.metaKey;
  const fit = !modifier && e.shiftKey && (e.code === 'Digit1' || e.key === '1' || e.key === '!');
  const fitSelection =
    graph && !modifier && e.shiftKey && (e.code === 'Digit2' || e.key === '2' || e.key === '@');
  const actual = modifier && !e.shiftKey && e.key === '1';
  const zoomStep = !modifier && !e.altKey && ['+', '=', '-', '_'].includes(e.key);
  if (!fit && !fitSelection && !actual && !zoomStep) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (navigationBusy()) return;
  if (fit) graph ? fitGraph() : fitArtboard();
  else if (fitSelection) fitGraph(true);
  else if (graph) zoomGraph(actual ? 1 : graphZoom * (['+', '='].includes(e.key) ? 1.2 : 1 / 1.2));
  else zoomCanvas(actual ? 1 : zoom * (['+', '='].includes(e.key) ? 1.2 : 1 / 1.2));
});
for (const type of ['keydown', 'keyup'])
  document.addEventListener(type, (e) => {
    if (drag?.type !== 'node' || !['Control', 'Meta'].includes(e.key)) return;
    drag.snapBypass = e.ctrlKey || e.metaKey;
    if (drag.started) moveGraphNodes();
  });
for (const type of ['keydown', 'keyup'])
  document.addEventListener(type, (e) => {
    if (drag?.type !== 'gradient-handle' || !['Shift', 'Alt'].includes(e.key)) return;
    if (drag.lastPointer) {
      drag.lastPointer.shiftKey = e.shiftKey;
      drag.lastPointer.altKey = e.altKey;
      movePointer({ ...drag.lastPointer, shiftKey: e.shiftKey, altKey: e.altKey });
    }
  });
document.addEventListener('keydown', (e) => {
  if (drag?.behavior && e.key === 'Escape' && !e.isComposing && e.keyCode !== 229) {
    e.preventDefault();
    cancelInteraction();
    return;
  }
  if (drag?.behavior && drag.started) {
    e.preventDefault();
    return;
  }
  if (drag?.type === 'guide' && e.key === 'Escape' && editingControl(e.target)) {
    e.preventDefault();
    cancelInteraction();
    return;
  }
  if (e.target.matches?.('[data-point-spacing]') && !e.isComposing && e.keyCode !== 229) {
    if (e.key === 'Escape') {
      e.preventDefault();
      cancelPointSpacing();
    }
    if (e.key === 'Enter') e.preventDefault();
    return;
  }
  if (e.target.matches?.('[data-point-delta-axis]') && !e.isComposing && e.keyCode !== 229) {
    if (e.key === 'Escape') {
      e.preventDefault();
      cancelPointDelta();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      stagePointDelta(e.target);
      applyPointDelta(e.target.dataset.node);
      return;
    }
  }
  const numericExpressionInput =
    !(drag?.type === 'numeric' && drag.started) &&
    !e.target.closest?.('.new-project-dialog') &&
    !e.target.matches?.('[data-point-delta-axis]') &&
    !e.target.matches?.('[data-point-spacing]') &&
    e.target.matches?.('input[type="number"], input[data-numeric-expression]');
  if (
    numericExpressionInput &&
    !e.isComposing &&
    e.key.length === 1 &&
    /[+\-*\/%().]/.test(e.key) &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey
  ) {
    // Native number controls reject operators before the draft can reach the
    // shared change/command path. Keep the control's number semantics until a
    // draft actually needs expression syntax.
    e.preventDefault();
    const value = e.target.value;
    e.target.dataset.numericExpression = 'true';
    numericInputDrafts.add(e.target);
    e.target.type = 'text';
    e.target.inputMode = 'decimal';
    e.target.value = `${value}${e.key}`;
    e.target.setSelectionRange(e.target.value.length, e.target.value.length);
  }
  if (numericExpressionInput && e.key === 'Escape' && !e.isComposing && e.keyCode !== 229) {
    e.preventDefault();
    e.target.value = e.target.defaultValue;
    e.target.type = 'number';
    delete e.target.dataset.numericExpression;
    numericInputDrafts.delete(e.target);
    remapOutputEdited.delete(e.target);
    if (needsRender) scheduleRender();
    return;
  }
  if (numericExpressionInput && e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
    const input = e.target;
    const source = input.value.trim();
    if (source && /[+\-*\/%()]/.test(source)) {
      e.preventDefault();
      try {
        input.value = String(expression(source, undefined, false, Number(input.defaultValue)));
        input.type = 'number';
        delete input.dataset.numericExpression;
        input.dispatchEvent(new window.Event('change', { bubbles: true }));
      } catch (error) {
        input.value = input.defaultValue;
        input.type = 'number';
        delete input.dataset.numericExpression;
        numericInputDrafts.delete(input);
        remapOutputEdited.delete(input);
        if (needsRender) scheduleRender();
        notify('Invalid calculation', true);
      }
      return;
    }
    if (input.dataset.handlePolar || input.dataset.remapOutput !== undefined) {
      e.preventDefault();
      input.dispatchEvent(new window.Event('change', { bubbles: true }));
      return;
    }
    if (input.dataset.value !== undefined) {
      e.preventDefault();
      if (input.type !== 'number' || input.dataset.numericExpression !== undefined) {
        const raw = input.value;
        delete input.dataset.numericExpression;
        input.type = 'number';
        input.inputMode = '';
        if (raw.trim() && Number.isFinite(Number(raw))) input.value = String(Number(raw));
      }
      input.dispatchEvent(new window.Event('change', { bubbles: true }));
      return;
    }
  }
  if (e.target.matches?.('[data-rename-name]')) {
    if (e.isComposing || e.keyCode === 229 || nameEdit?.composing) return;
    if (e.key === 'Enter' || e.key === 'Escape') {
      e.preventDefault();
      if (nameEdit) nameEdit.value = e.target.value;
      finishNameEdit(e.key === 'Enter');
    }
    return;
  }
  if (e.key === 'F2' && artworkTarget && e.target.matches?.('.canvas-stage')) {
    e.preventDefault();
    if (artworkSelection.size > 1) notify('Select one artwork to rename.', true);
    else beginNameEdit(artworkTarget);
    return;
  }
  if (e.key === 'F2' && e.target.closest?.('[data-folder-name]')) {
    e.preventDefault();
    beginFolderNameEdit(e.target.closest('[data-folder-name]').dataset.folderName);
    return;
  }
  if (e.key === 'F2' || (e.key === 'Enter' && e.target.matches?.('[data-rename-node]'))) {
    const title = e.target.closest?.('[data-rename-node], [data-select-layer]');
    if (title) {
      e.preventDefault();
      beginNameEdit(title.dataset.selectLayer || current().id, title.dataset.renameNode || null);
      return;
    }
  }
  if (directionDrag() && e.key === 'Shift') {
    if (drag.lastPointer) movePointer({ ...drag.lastPointer, shiftKey: true, altKey: e.altKey });
    return;
  }
  if (drag?.type === 'node' && e.key === 'Shift') {
    drag.shiftKey = true;
    moveGraphNodes();
    return;
  }
  if (drag?.type === 'path-insert' && e.key === 'Escape') {
    e.preventDefault();
    cancelInteraction();
    return;
  }
  if (drag?.type === 'text-wrap-resize' && e.key === 'Escape') {
    e.preventDefault();
    cancelInteraction();
    return;
  }
  if (['numeric', 'repeater-angle'].includes(drag?.type) && e.key === 'Escape') {
    e.preventDefault();
    cancelInteraction();
    return;
  }
  if ((drag?.type === 'numeric' && drag.started) || drag?.type === 'repeater-angle') {
    e.preventDefault();
    return;
  }
  if (e.target.matches?.('[data-base], [data-color-base]') && !e.isComposing && e.keyCode !== 229) {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.target.value = e.target.defaultValue;
      e.target.blur();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      e.target.dispatchEvent(new window.Event('change', { bubbles: true }));
      return;
    }
  }
  if (
    [
      'pan',
      'graph-pan',
      'graph-marquee',
      'canvas-marquee',
      'direct-marquee',
      'graph-overview',
    ].includes(drag?.type) &&
    e.key === 'Escape'
  ) {
    // Navigation is view-only: stop at the current offset without undo or selection changes.
    e.preventDefault();
    cancelInteraction();
    return;
  }
  if (
    [
      'character',
      'artwork',
      'position-controller',
      'shape',
      'point',
      'remap',
      'transform',
      'object-resize',
      'gradient-handle',
      'corner-handle',
      'point-handles',
      'path-unit',
    ].includes(drag?.type) &&
    e.key === 'Escape'
  ) {
    e.preventDefault();
    cancelInteraction();
    return;
  }
  if (
    (artworkDrag() && e.key === 'Delete') ||
    [
      'transform',
      'object-resize',
      'gradient-handle',
      'corner-handle',
      'point-handles',
      'path-unit',
    ].includes(drag?.type)
  ) {
    // A pending direct manipulation owns its document snapshot. Do not let
    // Delete interleave a second document action. Transform handles also block
    // history/tool shortcuts; artwork tools keep their existing cancel-and-switch behavior.
    e.preventDefault();
    e.stopImmediatePropagation();
    return;
  }
  if (e.key === 'Escape' && e.target.dataset?.arrangementGap) {
    const n = current().nodes.find((n) => n.id === e.target.dataset.arrangementGap);
    e.target.value = String(n?.characterArrangement?.gap ?? 10);
    e.preventDefault();
    return;
  }
  if (e.key === 'Escape' && e.target.dataset?.textWrapWidth) {
    const n = current().nodes.find((n) => n.id === e.target.dataset.textWrapWidth);
    e.target.value = String(wrapExtent(n.textWrap));
    e.preventDefault();
    return;
  }
  if (e.key === 'Escape' && e.target.dataset?.characterKerning !== undefined) {
    const pair = pairContext();
    e.target.value = pair?.manual ? String(pair.value) : '';
    e.preventDefault();
    return;
  }
  if (e.key === 'Escape' && e.target.dataset?.textLeadingValue) {
    const n = current().nodes.find((n) => n.id === e.target.dataset.textLeadingValue);
    e.target.value = String(n.leading.value);
    e.preventDefault();
    return;
  }
  if (
    e.key === 'Escape' &&
    e.target.matches?.('[data-character-transform], [data-character-axis], [data-character-style]')
  ) {
    const input = e.target,
      context = characterContext();
    if (context) {
      const property = input.dataset.characterTransform || input.dataset.characterStyle,
        axis = Number(input.dataset.characterAxis);
      const values = (
        input.dataset.characterStyle ? context.typographySelected : context.selected
      ).map((g) => (property ? g[property] : g.offset[axis]));
      input.value = values.some((v) => v !== values[0])
        ? ''
        : String(
            (values[0] ?? (property === 'scale' ? 1 : 0)) *
              (['width', 'height'].includes(input.dataset.characterStyle) ? 100 : 1),
          );
      if (input.dataset.characterStyle === 'font')
        input.value = values.some((v) => v !== values[0]) ? '__mixed' : values[0];
    }
    e.preventDefault();
    return;
  }
  if (
    e.target.matches?.('textarea[data-text]') &&
    !e.isComposing &&
    !composing &&
    !textDrafts.get(e.target.dataset.text)?.composition
  ) {
    if (e.key === 'Escape') {
      const draft = textDrafts.get(e.target.dataset.text);
      if (draft)
        session.dispatch({
          ...session.state,
          type: 'cancel-text-draft',
          payload: { draftId: draft.state.draftId },
        });
      textDrafts.delete(e.target.dataset.text);
      textPreview = null;
      canvasTextEdit = null;
      e.target.value = current().nodes.find((n) => n.id === e.target.dataset.text)?.text || '';
      e.preventDefault();
      e.stopImmediatePropagation();
      render();
      if (/^Missing glyphs in selected font/.test(message)) notify('Ready');
      return;
    }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      e.target.dispatchEvent(new Event('change', { bubbles: true }));
      document.querySelector('.canvas-stage').focus({ preventScroll: true });
      return;
    }
  }
  if (
    editingControl(e.target) ||
    e.target.closest('dialog') ||
    e.isComposing ||
    e.keyCode === 229 ||
    composing
  )
    return;
  if (
    penDraft &&
    (e.key === 'Escape' ||
      (e.key === 'Enter' && !e.target.closest('button,[role="button"],a,summary')))
  ) {
    e.preventDefault();
    finishPenDraft();
    return;
  }
  if (penDraft && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    if (e.shiftKey) {
      notify('Finish or cancel the draft path before Redo');
      return;
    }
    discardPenDraft();
    notify('Draft path cancelled');
    render();
    document.querySelector('.canvas-stage').focus({ preventScroll: true });
    return;
  }
  if (['Delete', 'Backspace'].includes(e.key) && e.target.matches?.('.canvas-stage') && e.repeat) {
    e.preventDefault();
    return;
  }
  if (
    ['Delete', 'Backspace'].includes(e.key) &&
    e.target.matches?.('.canvas-stage') &&
    pointSelection.ids.size
  ) {
    // Point selection owns both delete keys, including rejected/generated
    // targets. Never let these keys cascade into whole-node/artwork deletion.
    e.preventDefault();
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || deletionBusy()) return;
    const n = current().nodes.find((node) => node.id === pointSelection.nodeId);
    if (!n || !['Curve', 'Multi Path'].includes(n.type)) {
      notify('Select an editable source path to delete points', true);
      return;
    }
    commandChange(
      'delete-point',
      { nodeId: n.id, pointIds: [...pointSelection.ids] },
      'Selected points removed',
    );
    document.querySelector('.canvas-stage')?.focus({ preventScroll: true });
    return;
  }
  if (
    tool === 'direct' &&
    ['Delete', 'Backspace'].includes(e.key) &&
    !e.target.closest('.graph-scroll')
  ) {
    e.preventDefault();
    notify('Select points to delete');
    return;
  }
  if (
    e.target.matches?.('.canvas-stage') &&
    pointSelection.ids.size &&
    ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
  ) {
    e.preventDefault();
    if (drag || penDraft || e.ctrlKey || e.metaKey || e.altKey || deletionBusy()) return;
    const n = current().nodes.find((n) => n.id === pointSelection.nodeId),
      context = directPointContext(n);
    if (!n || (context && (!context.supported || context.locked))) {
      notify(context?.reason || 'Select an editable source path', true);
      return;
    }
    const step = e.shiftKey ? 10 : 1,
      world = [
        e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0,
        e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0,
      ];
    try {
      const delta = context?.matrix ? inverseAffineDelta(context.matrix, world) : world;
      commandChange(
        'translate-points',
        { nodeId: n.id, pointIds: [...pointSelection.ids], delta },
        'Selected points moved',
      );
      document.querySelector('.canvas-stage')?.focus({ preventScroll: true });
    } catch (error) {
      notify(error.message, true);
    }
    return;
  }
  if (
    tool === 'direct' &&
    e.target.matches?.('.canvas-stage') &&
    ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
  ) {
    e.preventDefault();
    return;
  }
  if (['Delete', 'Backspace'].includes(e.key) && deletionBusy()) {
    e.preventDefault();
    return;
  }
  if (
    characterEdit &&
    e.target.closest('.canvas-stage') &&
    ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
  ) {
    e.preventDefault();
    if (drag) return;
    const context = characterContext();
    if (!context?.occurrence || !context.selected.length) return;
    try {
      const step = e.shiftKey ? 10 : 1,
        delta = inverseCharacterDelta(context.occurrence.matrix, [
          e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0,
          e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0,
        ]);
      commandChange(
        'set-character-offsets',
        {
          nodeId: context.n.id,
          changes: Object.fromEntries(
            context.selected.map((g) => [g.id, g.offset.map((v, i) => v + delta[i])]),
          ),
        },
        'Character positions updated',
      );
      document.querySelector('.canvas-stage').focus({ preventScroll: true });
    } catch (err) {
      notify(err.message, true);
    }
    return;
  }
  if (
    e.target.matches?.('.canvas-stage') &&
    ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !characterEdit &&
    !document.querySelector('dialog[open]') &&
    !navigationBusy()
  ) {
    if (!artworkTarget) return;
    e.preventDefault();
    const resolved = artworkMove();
    if (!resolved.supported) {
      notify(resolved.reason, true);
      return;
    }
    const step = e.shiftKey ? 10 : 1,
      delta = [
        e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0,
        e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0,
      ];
    // No asynchronous work or document mutation intervenes before this write.
    // The next preview/key/commit still resolves independently from live state.
    const priorUI = selectionSnapshot();
    const oldPast = history.past.at(-1);
    commandChange(
      'translate-artworks',
      { layerIds: [...artworkSelection], delta },
      'Artwork position updated',
    );
    if (history.past.at(-1) !== oldPast) {
      selectionHistory.set(history.past.at(-1), priorUI);
      selectionHistory.set(history.doc, selectionSnapshot());
    }
    document.querySelector('.canvas-stage').focus({ preventScroll: true });
    return;
  }
  if (e.code === 'Space' && !e.target.closest('button,[role="button"]')) {
    // A busy surface must not fall through to the browser's Space-to-scroll action.
    if (e.target.closest('.canvas-stage,.graph-scroll')) e.preventDefault();
    if (!navigationBusy()) space = true;
    updateNavigation();
  }
  if (e.key === 'Escape') {
    // Let the drawer's bubble handler dismiss its own surface. Rendering here
    // detaches focus and rebinds that handler before the event can reach it.
    if (!drag && !wiring && e.target.closest('[data-drawer-side], .workspace-panel-bar')) return;
    characterEdit = null;
    // Node cancellation renders once below, after the common Escape cleanup.
    cancelInteraction(drag?.type !== 'node');
    layoutDraft = null;
    layoutPreview = false;
    drag = null;
    snapMatches = [];
    selectedGuide = null;
    wiring = null;
    tool = 'select';
    penId = null;
    render();
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    const graphScroll = stepHistory(e.shiftKey);
    render(false, null, graphScroll);
  }
  if (e.key === 'Delete' && selectedGuide) {
    const result = editGuides('delete-guide', { guideId: selectedGuide });
    if (result) {
      selectedGuide = null;
      render();
    }
    return;
  }
  if (e.key === 'Delete' && artworkTarget) {
    // Whole-artwork deletion is explicit, focused and independent of move support.
    // Clearing selection after success prevents a held/repeated Delete cascading.
    if (e.target.matches?.('.canvas-stage') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (artworkSelection.size > 1)
        notify('Select one artwork to delete, or use an explicit Delete layer row action.', true);
      else if (!e.repeat) deleteArtwork(artworkTarget);
    }
    return;
  }
  if (['Delete', 'Backspace'].includes(e.key) && e.target.closest?.('.graph-scroll')) {
    e.preventDefault();
    if (e.repeat || current().locked || deletionBusy()) return;
    const nodeIds = current()
      .nodes.filter((n) => selection.has(n.id) && !['Output', 'Image Output'].includes(n.type))
      .map((n) => n.id);
    if (!nodeIds.length) {
      notify('Select a node other than Output to delete');
      return;
    }
    if (
      nodeIds.length &&
      commandChange('delete-nodes', { nodeIds }, 'Selected nodes deleted', true)
    ) {
      selection.clear();
      selected = null;
      pointSelection = { nodeId: null, ids: new Set() };
      render();
    }
    return;
  }
  if (e.key === 'Delete' && !['Output', 'Image Output'].includes(selectedNode()?.type))
    document.querySelector(`[data-delete="${selected}"]`)?.click();
});
document.addEventListener('keydown', (e) => {
  if (
    editingControl(e.target) ||
    e.target.closest('dialog') ||
    document.querySelector('dialog[open]') ||
    e.isComposing ||
    e.keyCode === 229 ||
    composing ||
    e.repeat
  )
    return;
  if (e.ctrlKey || e.metaKey) {
    if (e.key.toLowerCase() === 'n' && !e.shiftKey && !e.altKey) {
      if (document.querySelector('dialog[open]')) return;
      e.preventDefault();
      if (projectManagerActive) void runNewProjectFlow({ fromManager: true });
      else document.querySelector('[data-action="new"]')?.click();
      return;
    }
    if (projectManagerActive) return;
    if (e.key.toLowerCase() === 's') {
      e.preventDefault();
      document.querySelector(`[data-action="${e.shiftKey ? 'save-as' : 'save'}"]`)?.click();
    }
    if (e.key.toLowerCase() === 'o') {
      e.preventDefault();
      document.querySelector('[data-action="open"]')?.click();
    }
    if (!penDraft && !drag && !wiring) {
      const shortcut = commandShortcutForEvent(e);
      if (shortcut) {
        e.preventDefault();
        runShortcutCommand(shortcut);
      }
    }
    return;
  }
  if (projectManagerActive) return;
  if (e.altKey) return;
  const toolKey = e.key.toLowerCase();
  if (penDraft && ['i', 'm', 'l'].includes(toolKey)) return;
  const target = toolShortcutTarget(toolKey);
  if (target) document.querySelector(`[data-tool="${target}"]`)?.click();
});
app.addEventListener('keydown', (e) => {
  if (e.target.matches('.splitter') && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
    e.preventDefault();
    graphHeight = Math.max(18, Math.min(75, graphHeight + (e.key === 'ArrowUp' ? 5 : -5)));
    document.querySelector('.graph-panel').style.height = graphHeight + '%';
    fitCanvas();
  }
});
document.addEventListener('keyup', (e) => {
  if (directionDrag() && e.key === 'Shift') {
    drag.axis = null;
    drag.direction = null;
    if (drag.lastPointer) movePointer({ ...drag.lastPointer, shiftKey: false, altKey: e.altKey });
  }
  if (drag?.type === 'node' && e.key === 'Shift') {
    drag.shiftKey = false;
    drag.direction = null;
    moveGraphNodes();
  }
  if (e.code === 'Space') {
    space = false;
    updateNavigation();
  }
});
window.addEventListener('resize', fitCanvas);
// Reconcile the initial fit after UI font metrics settle; manual navigation wins.
void document.fonts?.ready?.then(() => {
  if (canvasFit && !navigationBusy()) fitCanvas();
});
window.addEventListener('beforeunload', (e) => {
  const pendingName = nameEdit && (nameEdit.composing || nameEdit.value !== nameEdit.original);
  if (
    !desktop &&
    (documents.hasPendingEdits() || pendingName || documents.dirty || documents.saving)
  ) {
    e.preventDefault();
    e.returnValue = '';
  }
});
render();
function closeHasPendingEdits() {
  const pointNode = pointDeltaDraft && current().nodes.find((n) => n.id === pointDeltaDraft.nodeId),
    points = pointNode ? selectedPointIds(pointNode) : [],
    input = document.activeElement;
  return !!(
    documents.hasDraft() ||
    // The portable update dialog owns its unsaved guard; counting itself as an
    // active editor dialog blocked its own Update & Restart button.
    document.querySelector('dialog[open]:not(.portable-update-dialog)') ||
    hslPicker.element ||
    sharedColors.editing ||
    variableAction ||
    nameEdit ||
    layoutDraft ||
    gridOpacityDraft ||
    (points.length &&
      (selected === pointNode.id || !pointNode.collapsed) &&
      pointDeltaMatches(pointNode.id, points)) ||
    (input?.matches?.(
      'input[type="number"], input[data-numeric-expression], input[data-expression], .shared-colors-panel [data-shared-color-edit]',
    ) &&
      input.value !== input.defaultValue)
  );
}
let startupRecoveryPending = desktop;
let startupRecoveryAcceptancePending = true;
function startRecoveryWhenReady() {
  if (!startupRecoveryPending || !closeGuardReady || closeFinalizing) return;
  startupRecoveryPending = false;
  showRecoveryCopies(true).catch((error) => {
    recovery.report(recovery.current, { phase: 'failed', error: error.message || String(error) });
  });
}
function startRecoveryAcceptanceWhenReady() {
  if (
    typeof __NECT_RECOVERY_ACCEPTANCE_BUILD__ === 'undefined' ||
    !__NECT_RECOVERY_ACCEPTANCE_BUILD__ ||
    !startupRecoveryAcceptancePending ||
    closeInputBlocked() ||
    !window.nect
  )
    return;
  startupRecoveryAcceptancePending = false;
  void import('./recovery-acceptance-test.js').then(({ runRecoveryAcceptance }) => {
    if (closeInputBlocked()) {
      startupRecoveryAcceptancePending = true;
      return;
    }
    return runRecoveryAcceptance(recovery, window.nect);
  });
}
async function finishProtectedClose(finishClose) {
  const startup = !closeGuardReady,
    wasInert = document.body.inert,
    previousFocus = document.activeElement,
    previousViewFocus = captureFocus(app),
    dialogs = [...document.querySelectorAll('dialog[open]')].map((dialog) => [
      dialog,
      dialog.inert,
    ]);
  closeFinalizing = true;
  document.body.inert = true;
  for (const [dialog] of dialogs) dialog.inert = true;
  let completed = false;
  try {
    await finishClose();
    completed = true;
  } finally {
    if (!completed) {
      for (const [dialog, wasDialogInert] of dialogs) dialog.inert = wasDialogInert;
      document.body.inert = startup ? !closeGuardReady || startupBodyInert : wasInert;
      closeFinalizing = false;
      if (!document.body.inert) {
        if (previousFocus?.isConnected && previousFocus !== document.body)
          previousFocus.focus({ preventScroll: true });
        else restoreFocus(app, previousViewFocus);
      }
      if (needsRender) scheduleRender();
      startRecoveryWhenReady();
      startRecoveryAcceptanceWhenReady();
    }
  }
  return true;
}
registerClose(async (finishClose) => {
  try {
    // Until registration completes, no editing or recovery selection is possible.
    // A native Close delivered during that interval can safely finish directly.
    if (!closeGuardReady) return await finishProtectedClose(finishClose);
    if (
      projectManagerActive &&
      !documents.dirty &&
      !documents.hasPendingEdits() &&
      !closeHasPendingEdits()
    )
      return await finishProtectedClose(finishClose);
    let approved;
    if (closeHasPendingEdits()) throw Error('Finish or cancel the active edit before closing.');
    const canClose = await documents.guard('closing Nect', {
      onApproved: () => {
        if (closeHasPendingEdits()) throw Error('Finish or cancel the active edit before closing.');
        approved = {
          owner: session,
          generation: documents.generation,
          operation: documents.operation,
          projectRevision: session.projectRevision,
          envelope: session.state,
        };
      },
    });
    updateDocumentStatus();
    if (!canClose) return false;
    await recovery?.flush();
    const state = session.state,
      pendingEdit = closeHasPendingEdits();
    if (
      session !== approved.owner ||
      documents.generation !== approved.generation ||
      documents.operation !== approved.operation ||
      documents.saving ||
      documents.transitioning ||
      session.projectRevision !== approved.projectRevision ||
      state.sessionId !== approved.envelope.sessionId ||
      state.expectedRevision !== approved.envelope.expectedRevision ||
      pendingEdit
    ) {
      notify(
        pendingEdit
          ? 'Finish or cancel the active edit before closing.'
          : 'Document changed. Close again.',
        true,
      );
      return false;
    }
    // Keep the UI and public command entry points closed until the native
    // destroy request completes or fails. A failed request releases them.
    return await finishProtectedClose(finishClose);
  } catch (error) {
    notify(error.message, true);
    return false;
  }
})
  .then(() => {
    closeGuardReady = true;
    if (!closeFinalizing) document.body.inert = startupBodyInert;
    if (libraryEnabled) {
      void initializeProjectLibraryStartup()
        .catch(() => false)
        .finally(() => {
          if (!projectManagerActive) startRecoveryWhenReady();
          startRecoveryAcceptanceWhenReady();
        });
    } else {
      startRecoveryWhenReady();
      startRecoveryAcceptanceWhenReady();
    }
  })
  .catch(() => {
    closeGuardFailed = true;
    notify('Close protection unavailable. Restart Nect.', true);
  });
new window.MutationObserver(updateDocumentStatus).observe(app, { childList: true });
if (
  desktop &&
  (typeof listOsOutlineFonts === 'function' || typeof listDesktopFontFaces === 'function')
)
  void refreshOsFontCatalog();
updateDocumentStatus();
if (desktop)
  listSystemFonts()
    .then((items) => {
      systemFonts = items;
      editorPicker?.updateFontCatalog?.();
      systemFontStatus = items.length
        ? ''
        : 'No installed file candidates found. Use Advanced to import a file you may embed.';
      render();
    })
    .catch(() => {
      systemFontStatus =
        'Installed font discovery unavailable. Use Advanced for explicit file import.';
      render();
    });
fetch('/fonts/DejaVuSans.ttf')
  .then((r) => {
    if (!r.ok) throw Error('Bundled font unavailable');
    return r.arrayBuffer();
  })
  .then((b) => {
    bundledFont = parseFont(b);
    render();
  })
  .catch((e) => notify(e.message, true));
// Refresh actual disabled state after gesture handlers have established/released ownership.
app.addEventListener('pointerdown', updateLayerDeletionControls);
// Bubble after text/rename handlers have cleared their own composition state.
app.addEventListener('compositionend', updateLayerDeletionControls);
document.addEventListener('pointerup', updateLayerDeletionControls);
document.addEventListener('pointercancel', updateLayerDeletionControls);
// Explicit test/debug API; same model and mutations as the UI.
window.nect = {
  get recoveryState() {
    return recovery && { ...recovery.state, failedDocuments: recovery.failedDocuments };
  },
  get gestureState() {
    return session.gestureState;
  },
  colorPreviewSnapshot: () =>
    sharedColors.previewDocument ? structuredClone(sharedColors.previewDocument) : null,
  colorPreviewMetrics: () => sharedColors.metrics(),
  previewSnapshot: (gestureId) => session.previewSnapshot(gestureId),
  get commandState() {
    return session.state;
  },
  get projectRevision() {
    return session.projectRevision;
  },
  dispatch(command) {
    if (closeInputBlocked()) throw Error('Close protection is not ready');
    const authority = captureCompositionDeletionAuthority();
    const type = command.type;
    if (type === 'delete-composition') {
      const { result, graphScroll } = dispatchCompositionDeletion(command, null, authority);
      render(false, null, graphScroll);
      return result;
    }
    if (type === 'undo' || type === 'redo') {
      assertCompositionDeletionAuthority(authority);
      const targetToken = type === 'redo' ? history.redoToken : history.undoToken,
        deleted =
          targetToken && deletedCompositionHistory.get(history.entryToken)?.get(targetToken);
      if (deleted) {
        const { result, graphScroll } = dispatchDeletedCompositionHistory(
          command,
          type,
          authority,
          deleted,
        );
        render(false, null, graphScroll);
        return result;
      }
    }
    const result = session.dispatch(command);
    if (!['begin-text-draft', 'stage-text-draft', 'cancel-text-draft'].includes(command.type))
      render();
    return result;
  },
  snapshot: () => session.snapshot(),
  get document() {
    return session.snapshot();
  },
  get fileState() {
    return {
      dirty: documents.dirty,
      revision: documents.revision,
      savedRevision: documents.savedRevision,
      binding: documents.binding && { ...documents.binding },
      saving: documents.saving,
    };
  },
  evaluate: () => {
    const doc = session.snapshot();
    return evaluate(
      doc.layers.find((l) => l.id === activeLayer) || doc.layers[0],
      fonts,
      doc.imageAssets,
      doc,
    );
  },
  get activeCompositionId() {
    return session.activeCompositionId;
  },
  get compositions() {
    return session.projectSnapshot().compositions.map(({ id, name, width, height }) => ({
      id,
      name,
      width,
      height,
    }));
  },
  projectSnapshot: () => session.projectSnapshot(),
  load(text) {
    if (closeInputBlocked()) throw Error('Close protection is not ready');
    const project = deserializeProject(text),
      activeDocument = activeCompositionDocument(project, project.compositions[0].id);
    if (hasVariableFonts(activeDocument))
      return prepareOpenDocument(project).then(() => {
        leaveProjectManager();
        render(true);
      });
    leaveProjectManager();
    replaceDocument(project);
    render(true);
  },
  export: (options) => exportSVG(history.doc, fonts, options),
};

app.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && event.target.matches('[data-grid-opacity]')) cancelGridOpacity();
});
document.addEventListener('pointercancel', cancelGridOpacity);

app.addEventListener('change', (event) => {
  if (event.target.matches('[data-recovery-failed-target]')) updateRecoveryStatus();
});
app.addEventListener('click', async (event) => {
  const button = event.target.closest(
    '[data-recovery-open], [data-recovery-retry], [data-recovery-retry-target]',
  );
  if (!button || !recovery) return;
  try {
    if (button.hasAttribute('data-recovery-open')) await showRecoveryCopies();
    else if (button.hasAttribute('data-recovery-retry-target')) {
      const id = button.dataset.recoveryRetryId,
        revision = Number(button.dataset.recoveryRetryRevision);
      if (!(await recovery.retry(id, revision)))
        notify('Recovery not saved; select a failed document', true);
    } else if (recovery.state.phase === 'failed') {
      await recovery.retry(recovery.current.retryId, recovery.current.failedRevision ?? undefined);
    }
  } catch (error) {
    notify(error.message || String(error), true);
  }
});

// Keep the command surface compact without changing command ownership.
const commandMenuObserver = new MutationObserver(() => {
  ensureCommandMenus(app, document, uiSound);
  ensureBuildInfo(app, document);
  portableUpdater.sync(app);
});
commandMenuObserver.observe(app, { childList: true });
app.append(document.createComment('command-menu-init'));
document.addEventListener('keydown', (event) => {
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.isComposing || event.repeat)
    return;
  if (event.target.closest?.('input, textarea, select, [contenteditable="true"], dialog')) return;
  const row = event.target.closest?.('[data-layer]');
  if (!row || !app.contains(row)) return;
  const layerId = row.dataset.layer;
  if (event.key.toLowerCase() === 'c') {
    if (!session.hasLayer(session.activeCompositionId, layerId)) return;
    event.preventDefault();
    try {
      if (compositionActionBusy()) throw Error('Finish or cancel the current edit before copying');
      layerClipboard.copy({
        owner: session,
        generation: documents.generation,
        compositionId: session.activeCompositionId,
        layerId,
      });
      notify('Layer copied');
    } catch (error) {
      notify(error.message, true);
    }
  } else if (event.key.toLowerCase() === 'v' && layerClipboard.hasCopy) {
    event.preventDefault();
    const context = {
      owner: session,
      generation: documents.generation,
      compositionId: session.activeCompositionId,
    };
    const sourceId = layerClipboard.source(context),
      token = layerClipboard.token(context);
    if (!sourceId || !token) {
      notify('Copied Layer is unavailable in this Composition', true);
      return;
    }
    duplicateFocusedLayer(sourceId, token);
  } else if (event.key.toLowerCase() === 'd') {
    event.preventDefault();
    duplicateFocusedLayer(layerId);
  }
});
render();
if (desktop) {
  Promise.resolve().then(() => void portableUpdater.startAutomaticCheck(app));
}
document.addEventListener('click', (event) => {
  // Keep the live file input attached until the font chooser returns.
  if (
    event.target.closest(
      '#font-file,[data-load-font],[data-load-character-font],[data-load-variable-font]',
    )
  )
    return;
  if (event.target.closest('.command-menu')) return;
  document.querySelectorAll('.command-menu[open]').forEach((menu) => {
    const ownedFocus = menu.contains(document.activeElement);
    menu.open = false;
    if (ownedFocus && menu.contains(document.activeElement))
      menu.querySelector('summary')?.focus({ preventScroll: true });
  });
  if (
    event.target.closest(
      '.canvas-toolbar,.guides-panel,.alignment-panel,.workspace-panel-bar,.workspace-drawer,.asset-library,.shared-colors-panel',
    )
  )
    return;
  if (gridOpen || layoutOpen || guidesOpen) {
    closeTransientPanels();
    if (canvasTextEdit) {
      // Closing view-only panels must not detach the focused native text editor.
      for (const panel of app.querySelectorAll('.guides-panel')) panel.remove();
      for (const button of app.querySelectorAll(
        '.canvas-toolbar [data-action="grid-panel"], .canvas-toolbar [data-action="layout-panel"], .canvas-toolbar [data-action="guides-panel"]',
      ))
        button.setAttribute('aria-expanded', 'false');
      updateCanvas(true);
    } else render();
  }
});
document.addEventListener('keydown', (event) => {
  // Modal dialogs own Escape. An open File menu underneath an unsaved-changes
  // dialog must not cancel the browser's native dialog close action.
  if (
    event.key !== 'Escape' ||
    event.defaultPrevented ||
    event.isComposing ||
    composing ||
    event.keyCode === 229 ||
    editingControl(event.target) ||
    event.target.closest?.('dialog[open]')
  )
    return;
  const open = [...document.querySelectorAll('.command-menu[open]')];
  if (!open.length && !gridOpen && !layoutOpen && !guidesOpen) return;
  event.preventDefault();
  open.forEach((menu) => (menu.open = false));
  if (open.length) open[0].querySelector('summary')?.focus();
  if (gridOpen || layoutOpen || guidesOpen) {
    closeTransientPanels();
    render();
  }
});

// Compile-time only. Vite removes this branch and module from ordinary builds.
startRecoveryAcceptanceWhenReady();
