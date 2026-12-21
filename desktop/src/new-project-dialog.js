import { MAX_COMPOSITION_DIMENSION } from './composition-project-model.js';
import { createNumericControlBehavior } from './numeric-control-behavior.js';
import {
  ARTBOARD_UNITS,
  displayLengthToDocumentUnits,
  documentUnitsToDisplayLength,
  formatDocumentLength,
} from './artboard-units.js';
import {
  PROJECT_PRESET_CATEGORIES,
  addCustomPreset,
  formatPresetDimensions,
  formatPresetLength,
  loadProjectPresetState,
  presetDocumentDimensions,
  presetsForCategory,
  recordRecentPreset,
  removeCustomPreset,
} from './project-presets.js';

const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character],
  );

function locationOptionsMarkup(locations, selectedId) {
  return [
    `<option value="" ${selectedId === null ? 'selected' : ''}>Save later</option>`,
    ...locations.map(
      (location) =>
        `<option value="${esc(location.id)}" ${location.id === selectedId ? 'selected' : ''}>${esc(location.name)}</option>`,
    ),
  ].join('');
}

// The fields are a temporary proposal, not an edit to the open Project.
export function chooseNewProjectSize({
  width,
  height,
  isCurrent = () => true,
  unit: requestedUnit = 'px',
  desktop = false,
  locations = null,
  defaultLocationId = null,
  selectedLocationId: initialSelectedLocationId = null,
  subpath = '',
  storage = undefined,
  onAddLocation = null,
}) {
  const previousFocus = document.activeElement;
  const dialog = document.createElement('dialog');
  dialog.className = 'new-project-dialog';
  dialog.setAttribute('aria-labelledby', 'new-project-heading');

  const showLocation = desktop && Array.isArray(locations);
  const locationList = showLocation ? [...locations] : [];
  const initialSubpath = typeof subpath === 'string' ? subpath : '';
  let unit = ARTBOARD_UNITS.includes(requestedUnit) ? requestedUnit : 'px';
  let currentSubpath = initialSubpath;
  let activeCategory = 'web';
  let presetState = loadProjectPresetState(storage);
  let selectedPreset = null;
  let selectedLocationId = null;
  let defaultLocation = defaultLocationId;
  if (showLocation) {
    const has = (id) => id && locationList.some((location) => location.id === id);
    selectedLocationId = has(initialSelectedLocationId)
      ? initialSelectedLocationId
      : has(defaultLocationId)
        ? defaultLocationId
        : locationList[0]?.id || null;
  }
  let initialLocationId = selectedLocationId;
  let addingLocation = false;

  const categoryTabs = PROJECT_PRESET_CATEGORIES.map(
    (category) =>
      `<button type="button" role="tab" data-preset-tab="${category.id}" aria-selected="${category.id === activeCategory}">${esc(category.label)}</button>`,
  ).join('');

  const locationMarkup = showLocation
    ? `<div class="new-project-location"><label>Save location<select name="locationId">${locationOptionsMarkup(locationList, selectedLocationId)}</select></label><div class="new-project-location-actions"><button type="button" data-add-location>+ Add folder</button><span class="new-project-subpath" data-selected-subpath></span></div><span class="new-project-location-status" data-location-status role="status"></span></div>`
    : '';

  dialog.innerHTML = `<form novalidate><div class="new-project-body"><aside class="new-project-presets" aria-label="Project presets"><div class="new-project-tabs" role="tablist" aria-label="Preset categories">${categoryTabs}</div><div class="new-project-preset-panel" id="new-project-preset-panel" role="tabpanel" aria-label="Presets" data-preset-panel></div></aside><section class="new-project-settings" aria-label="Project settings"><h3 id="new-project-heading">New project</h3><label class="new-project-field">Project name<input name="projectName" type="text" maxlength="100" autocomplete="off" spellcheck="false" placeholder="Untitled" value=""></label>${locationMarkup}<div class="new-project-dimensions"><label>Width<input name="width" type="number" min="0" max="${MAX_COMPOSITION_DIMENSION}" step="any" required title="Drag horizontally to adjust; click to type"></label><label>Height<input name="height" type="number" min="0" max="${MAX_COMPOSITION_DIMENSION}" step="any" required title="Drag horizontally to adjust; click to type"></label></div><label class="new-project-unit">Units<select name="unit">${ARTBOARD_UNITS.map((value) => `<option value="${value}" ${value === unit ? 'selected' : ''}>${value}</option>`).join('')}</select></label><div class="new-project-orientation" role="group" aria-label="Orientation"><button type="button" data-orientation="landscape">Landscape</button><button type="button" data-orientation="portrait">Portrait</button></div><button type="button" class="new-project-save-preset" data-save-preset>Save preset</button></section></div><output role="alert"></output><footer><button type="button" value="cancel" data-cancel>Cancel</button><button type="submit">Create project</button></footer></form>`;

  const form = dialog.querySelector('form');
  const widthInput = dialog.querySelector('[name="width"]');
  const heightInput = dialog.querySelector('[name="height"]');
  const unitSelect = dialog.querySelector('[name="unit"]');
  const nameInput = dialog.querySelector('[name="projectName"]');
  const locationSelect = dialog.querySelector('[name="locationId"]');
  if (locationSelect) locationSelect.value = selectedLocationId ?? '';
  const selectedSubpath = dialog.querySelector('[data-selected-subpath]');
  const locationStatus = dialog.querySelector('[data-location-status]');
  const addLocationButton = dialog.querySelector('[data-add-location]');
  const presetPanel = dialog.querySelector('[data-preset-panel]');
  const savePresetButton = dialog.querySelector('[data-save-preset]');
  const submit = dialog.querySelector('button[type="submit"]');
  const status = dialog.querySelector('form > output');
  const numericInputs = [widthInput, heightInput];
  const composing = new Set();
  let touched = false,
    scrub = null,
    settled = false;

  let lastDocument = {
    width: displayLengthToDocumentUnits(Number(width) || MAX_COMPOSITION_DIMENSION, unit),
    height: displayLengthToDocumentUnits(Number(height) || MAX_COMPOSITION_DIMENSION, unit),
  };
  widthInput.value = String(width);
  heightInput.value = String(height);

  const parseDimension = (input) => {
    if (input.value === '') return null;
    const display = input.valueAsNumber;
    if (!Number.isFinite(display) || display <= 0 || input.validity?.badInput) return null;
    let documentValue;
    try {
      documentValue = displayLengthToDocumentUnits(display, unit);
    } catch {
      return null;
    }
    if (!(documentValue > 0 && documentValue <= MAX_COMPOSITION_DIMENSION)) return null;
    return { display, document: documentValue };
  };
  const validInput = (input) => parseDimension(input) !== null;
  const currentDocumentDimensions = () => {
    const parsedWidth = parseDimension(widthInput),
      parsedHeight = parseDimension(heightInput);
    if (parsedWidth && parsedHeight)
      return { width: parsedWidth.document, height: parsedHeight.document };
    return lastDocument;
  };
  const syncLastDocument = () => {
    const parsedWidth = parseDimension(widthInput),
      parsedHeight = parseDimension(heightInput);
    if (parsedWidth && parsedHeight)
      lastDocument = { width: parsedWidth.document, height: parsedHeight.document };
  };
  const displayText = (documentValue) => formatDocumentLength(documentValue, unit);
  const maxDisplayValue = () =>
    unit === 'px'
      ? MAX_COMPOSITION_DIMENSION
      : documentUnitsToDisplayLength(MAX_COMPOSITION_DIMENSION, unit);
  const clearPresetSelection = () => {
    selectedPreset = null;
  };
  const updateOrientation = () => {
    const { width: currentWidth, height: currentHeight } = currentDocumentDimensions();
    const landscape = currentWidth >= currentHeight;
    for (const button of dialog.querySelectorAll('[data-orientation]')) {
      const pressed = button.dataset.orientation === 'landscape' ? landscape : !landscape;
      button.setAttribute('aria-pressed', String(pressed));
    }
  };
  const updatePresetCards = () => {
    for (const card of presetPanel.querySelectorAll('[data-preset-card]')) {
      const selected = card.dataset.presetCard === selectedPreset?.id;
      card.classList.toggle('selected', selected);
      card.querySelector('[data-preset-select]')?.setAttribute('aria-pressed', String(selected));
    }
  };
  const update = () => {
    const valid = numericInputs.every(validInput);
    for (const input of numericInputs)
      input.setAttribute('aria-invalid', String(!validInput(input)));
    submit.disabled = !valid || composing.size > 0 || !!scrub?.behavior.active;
    status.textContent =
      !valid && touched
        ? `Enter dimensions greater than 0 and at most ${MAX_COMPOSITION_DIMENSION} px.`
        : '';
    updateOrientation();
    updatePresetCards();
  };
  const clearComposing = () => {
    if (!composing.size) return;
    composing.clear();
    update();
  };

  const renderTabs = () => {
    for (const tab of dialog.querySelectorAll('[data-preset-tab]'))
      tab.setAttribute('aria-selected', String(tab.dataset.presetTab === activeCategory));
  };
  const renderPresetPanel = () => {
    if (activeCategory === 'recent' || activeCategory === 'custom') {
      const supported = presetsForCategory(activeCategory, presetState);
      if (!supported.length) {
        presetPanel.innerHTML = `<p class="new-project-presets-empty muted">${activeCategory === 'recent' ? 'No recent presets' : 'No custom presets'}</p>`;
        return;
      }
    }
    const presets = presetsForCategory(activeCategory, presetState);
    if (!presets.length) {
      presetPanel.innerHTML = '<p class="new-project-presets-empty muted">No presets</p>';
      return;
    }
    presetPanel.innerHTML = presets
      .map((preset) => {
        const selected = preset.id === selectedPreset?.id;
        return `<div class="new-project-preset ${selected ? 'selected' : ''}" data-preset-card="${esc(preset.id)}"><button type="button" class="new-project-preset-select" data-preset-select="${esc(preset.id)}" aria-pressed="${selected}" title="${esc(preset.name)} · ${esc(formatPresetDimensions(preset))}"><span class="new-project-preset-preview" aria-hidden="true" style="aspect-ratio:${Number(preset.width)} / ${Number(preset.height)}"></span><strong>${esc(preset.name)}</strong><small>${esc(formatPresetDimensions(preset))}</small></button>${
          activeCategory === 'custom'
            ? `<button type="button" class="new-project-preset-delete" data-preset-delete="${esc(preset.id)}" aria-label="Delete preset ${esc(preset.name)}" title="Delete preset">×</button>`
            : ''
        }</div>`;
      })
      .join('');
  };
  renderPresetPanel();

  const updateLocationDisplay = () => {
    if (!selectedSubpath) return;
    const location = locationList.find((entry) => entry.id === selectedLocationId);
    selectedSubpath.textContent = location
      ? `${location.name}${currentSubpath ? ' / ' + currentSubpath : ''}`
      : 'Not saved yet';
  };
  updateLocationDisplay();

  const cancelScrub = () => {
    if (!scrub) return false;
    const active = scrub.behavior.active;
    scrub.behavior.cancel();
    scrub.input.classList.remove('scrubbing');
    scrub = null;
    update();
    return active;
  };
  const onMove = (event) => {
    if (!scrub || event.pointerId !== scrub.id) return;
    const current = scrub;
    try {
      if (current.behavior.move(event.clientX - current.x).cancelled) {
        cancelScrub();
        return;
      }
      if (current.behavior.active) {
        event.preventDefault();
        current.input.classList.add('scrubbing');
        update();
        try {
          current.input.setPointerCapture?.(event.pointerId);
        } catch {}
      }
    } catch {
      cancelScrub();
    }
  };
  const onEnd = (event) => {
    if (!scrub || event.pointerId !== scrub.id) return;
    const current = scrub;
    scrub = null;
    if (event.type === 'pointercancel') current.behavior.cancel();
    else current.behavior.finish();
    current.input.classList.remove('scrubbing');
    update();
  };

  for (const input of numericInputs) {
    input.addEventListener('input', () => {
      if (scrub) {
        scrub.behavior.finish();
        scrub.input.classList.remove('scrubbing');
        scrub = null;
      }
      touched = true;
      clearPresetSelection();
      syncLastDocument();
      update();
    });
    input.addEventListener('compositionstart', () => {
      // Numeric dimensions have no text-composition lock; only an active scrub ends.
      cancelScrub();
    });
    input.addEventListener('pointerdown', (event) => {
      const rect = input.getBoundingClientRect();
      if (
        event.button !== 0 ||
        event.isPrimary === false ||
        composing.size ||
        !validInput(input) ||
        (rect.width && event.clientX >= rect.right - 18)
      )
        return;
      cancelScrub();
      let original;
      const behavior = createNumericControlBehavior({
        valid: () =>
          input.isConnected && !composing.size && (!!scrub?.behavior.active || validInput(input)),
        read: () => {
          original = input.value;
          return [input.valueAsNumber];
        },
        step: () => 1,
        bounds: () => [0, maxDisplayValue()],
        begin() {},
        preview: ([value]) => {
          input.value = String(value);
          touched = true;
          clearPresetSelection();
          syncLastDocument();
          update();
        },
        commit() {},
        cancel: () => {
          input.value = original;
          syncLastDocument();
          update();
        },
      });
      scrub = { input, id: event.pointerId, x: event.clientX, behavior };
    });
  }
  nameInput.addEventListener('compositionstart', () => {
    composing.add(nameInput);
    update();
  });
  nameInput.addEventListener('compositionend', () => {
    composing.delete(nameInput);
    update();
  });
  unitSelect.addEventListener('change', () => {
    const nextUnit = unitSelect.value;
    if (!ARTBOARD_UNITS.includes(nextUnit) || nextUnit === unit) return;
    const dimensions = currentDocumentDimensions();
    unit = nextUnit;
    lastDocument = dimensions;
    widthInput.value = displayText(dimensions.width);
    heightInput.value = displayText(dimensions.height);
    touched = true;
    clearPresetSelection();
    update();
  });
  for (const button of dialog.querySelectorAll('[data-orientation]')) {
    button.addEventListener('click', () => {
      const dimensions = { ...currentDocumentDimensions() };
      if (button.dataset.orientation === 'landscape') {
        if (dimensions.width < dimensions.height)
          [dimensions.width, dimensions.height] = [dimensions.height, dimensions.width];
      } else if (dimensions.width > dimensions.height)
        [dimensions.width, dimensions.height] = [dimensions.height, dimensions.width];
      lastDocument = dimensions;
      widthInput.value = displayText(dimensions.width);
      heightInput.value = displayText(dimensions.height);
      touched = true;
      clearPresetSelection();
      update();
    });
  }
  dialog.querySelector('.new-project-tabs').addEventListener('click', (event) => {
    const tab = event.target.closest('[data-preset-tab]');
    if (!tab || !dialog.contains(tab)) return;
    activeCategory = tab.dataset.presetTab;
    renderTabs();
    renderPresetPanel();
  });
  presetPanel.addEventListener('click', (event) => {
    const deleteButton = event.target.closest('[data-preset-delete]');
    if (deleteButton) {
      event.preventDefault();
      event.stopPropagation();
      presetState = removeCustomPreset(deleteButton.dataset.presetDelete, storage);
      if (selectedPreset?.id === deleteButton.dataset.presetDelete) clearPresetSelection();
      renderPresetPanel();
      return;
    }
    const select = event.target.closest('[data-preset-select]');
    if (!select) return;
    const preset = presetsForCategory(activeCategory, presetState).find(
      (entry) => entry.id === select.dataset.presetSelect,
    );
    if (!preset) return;
    selectedPreset = preset;
    unit = preset.unit;
    unitSelect.value = unit;
    lastDocument = presetDocumentDimensions(preset);
    widthInput.value = formatPresetLength(preset.width, preset.unit);
    heightInput.value = formatPresetLength(preset.height, preset.unit);
    touched = true;
    update();
  });
  savePresetButton.addEventListener('click', () => {
    if (!numericInputs.every(validInput)) {
      touched = true;
      update();
      status.textContent = 'Enter valid dimensions before saving a preset.';
      return;
    }
    const displayWidth = widthInput.valueAsNumber,
      displayHeight = heightInput.valueAsNumber;
    const presetName =
      nameInput.value.trim() ||
      `Custom ${formatPresetLength(displayWidth, unit)} × ${formatPresetLength(displayHeight, unit)} ${unit}`;
    try {
      const { preset, state } = addCustomPreset(
        { name: presetName, width: displayWidth, height: displayHeight, unit },
        storage,
      );
      presetState = state;
      selectedPreset = preset;
      activeCategory = 'custom';
      renderTabs();
      renderPresetPanel();
    } catch (error) {
      status.textContent = error?.message || 'Could not save preset';
    }
  });
  if (locationSelect) {
    locationSelect.addEventListener('change', () => {
      const next = locationSelect.value || null;
      if (next === selectedLocationId) return;
      selectedLocationId = next;
      currentSubpath = next && next === initialLocationId ? initialSubpath : '';
      updateLocationDisplay();
    });
  }
  if (addLocationButton) {
    addLocationButton.addEventListener('click', async () => {
      if (addingLocation || typeof onAddLocation !== 'function') return;
      addingLocation = true;
      addLocationButton.disabled = true;
      if (locationStatus) locationStatus.textContent = '';
      const previousIds = new Set(locationList.map((location) => location.id));
      try {
        const result = await onAddLocation();
        if (result) {
          const nextLocations = Array.isArray(result.locations)
            ? result.locations
            : Array.isArray(result)
              ? result
              : locationList;
          locationList.splice(0, locationList.length, ...nextLocations);
          if (result.defaultLocationId !== undefined) defaultLocation = result.defaultLocationId;
          const added =
            result.addedId ||
            result.id ||
            locationList.find((location) => !previousIds.has(location.id))?.id;
          if (added) {
            selectedLocationId = added;
            currentSubpath = '';
          } else if (!locationList.some((location) => location.id === selectedLocationId)) {
            selectedLocationId = defaultLocation || locationList[0]?.id || null;
            currentSubpath = '';
          }
          if (locationSelect) {
            locationSelect.innerHTML = locationOptionsMarkup(locationList, selectedLocationId);
            locationSelect.value = selectedLocationId ?? '';
          }
          updateLocationDisplay();
        }
      } catch (error) {
        if (locationStatus) locationStatus.textContent = error?.message || 'Could not add folder';
      } finally {
        addingLocation = false;
        addLocationButton.disabled = false;
      }
    });
  }

  dialog.addEventListener('dragstart', (event) => {
    if (scrub?.behavior.active) event.preventDefault();
  });
  dialog.addEventListener('focusout', (event) => {
    if (composing.delete(event.target)) update();
  });
  const onWindowBlur = () => {
    cancelScrub();
    clearComposing();
  };
  document.addEventListener('pointermove', onMove);
  document.addEventListener('pointerup', onEnd);
  document.addEventListener('pointercancel', onEnd);
  window.addEventListener('blur', onWindowBlur);
  update();

  return new Promise((resolve, reject) => {
    let closeResult = null;
    const finish = (result, error = null) => {
      if (settled) return;
      settled = true;
      cancelScrub();
      composing.clear();
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onEnd);
      document.removeEventListener('pointercancel', onEnd);
      window.removeEventListener('blur', onWindowBlur);
      dialog.remove();
      if (!result && isCurrent() && previousFocus?.isConnected)
        previousFocus.focus({ preventScroll: true });
      if (error) reject(error);
      else resolve(result);
    };
    const close = (result = null) => {
      closeResult = result;
      if (dialog.open) dialog.close();
      finish(result);
    };
    dialog.addEventListener('close', () => finish(closeResult));
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      if (!composing.size) close();
    });
    dialog.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && scrub?.behavior.active) {
        event.preventDefault();
        event.stopPropagation();
        cancelScrub();
      } else if (
        (composing.size || event.isComposing || event.keyCode === 229) &&
        ['Enter', 'Escape'].includes(event.key)
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    });
    dialog.querySelector('[data-cancel]').addEventListener('click', () => {
      if (!composing.size) close();
    });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (
        composing.size ||
        scrub?.behavior.active ||
        event.isComposing ||
        !numericInputs.every(validInput)
      )
        return;
      if (!isCurrent()) {
        status.textContent = 'Project changed. Cancel and start again.';
        return;
      }
      const displayWidth = widthInput.valueAsNumber,
        displayHeight = heightInput.valueAsNumber;
      let documentWidth, documentHeight;
      try {
        documentWidth = displayLengthToDocumentUnits(displayWidth, unit);
        documentHeight = displayLengthToDocumentUnits(displayHeight, unit);
      } catch {
        return;
      }
      if (
        !(documentWidth > 0 && documentWidth <= MAX_COMPOSITION_DIMENSION) ||
        !(documentHeight > 0 && documentHeight <= MAX_COMPOSITION_DIMENSION)
      )
        return;
      const projectName = nameInput.value.trim() || 'Untitled';
      const locationId = showLocation && selectedLocationId ? selectedLocationId : null;
      const recentName =
        nameInput.value.trim() ||
        selectedPreset?.name ||
        `Custom ${formatPresetLength(displayWidth, unit)} × ${formatPresetLength(displayHeight, unit)} ${unit}`;
      try {
        recordRecentPreset(
          {
            ...(selectedPreset ? { id: selectedPreset.id } : { name: recentName }),
            name: recentName,
            width: displayWidth,
            height: displayHeight,
            unit,
          },
          storage,
        );
      } catch {}
      close({
        width: documentWidth,
        height: documentHeight,
        unit,
        name: projectName,
        locationId,
        subpath: showLocation && locationId ? currentSubpath : '',
      });
    });
    try {
      document.body.append(dialog);
      dialog.showModal();
      widthInput.focus();
      widthInput.select();
    } catch (error) {
      finish(null, error);
    }
  });
}
