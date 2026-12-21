import { createAutoChromaPanel } from './auto-chroma-panel.js';
import { createColorDraftScrub } from './color-draft-scrub.js';
import { hexToHsl, renderHslFields, updateHexHsl } from './hsl-color-picker.js';
import { displayColorLabels } from './color-display-labels.js';
import { liveKeyColorSlotIds } from './key-color-recipe-document.js';
// View state only; all authored edits go through the current typed Session.
const esc = (v) =>
  String(v).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export function createSharedColorsPanel({
  app,
  getSession,
  getDocument,
  getProjectIdentity = () => getSession(),
  getCoverageSnapshot,
  dispatch,
  render,
  notify,
  live = false,
  onPreview = () => {},
  onClose = () => {},
  onOpenKeyColorRecipe = () => {},
  onFindUses = () => {},
  externalVisibility = false,
}) {
  let copiedColor = null,
    activeColorPointer = null,
    nameTabTarget = null,
    rendering = false,
    orderProject,
    orderInitialized = false,
    sortNames = false,
    filterOpen = false,
    filterText = '',
    filterQuery = '';
  // An achromatic RGB literal cannot store hue. Retain committed editing intent
  // per stable slot in this project only; never add it to the authored model.
  const neutralHues = new Map();
  const neutralHue = (id, hex) => {
    const remembered = neutralHues.get(id);
    return remembered?.hex === hex.toLowerCase() ? remembered.hue : undefined;
  };
  const nameOrder = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const normalizeSearch = (value) => value.trim().normalize('NFC').toLocaleLowerCase();
  const setFilterText = (value) => {
    filterText = value;
    filterQuery = normalizeSearch(value);
  };
  const matchesSearch = (name) => normalizeSearch(name).includes(filterQuery);
  function syncOrderProject() {
    const project = getProjectIdentity();
    if (!orderInitialized || project !== orderProject) {
      orderInitialized = true;
      orderProject = project;
      neutralHues.clear();
      sortNames = false;
      filterOpen = false;
      setFilterText('');
    }
  }
  const composingInputs = new Set();
  const hasActiveComposition = () => {
    const active = app.ownerDocument.activeElement;
    return !!active && app.contains(active) && composingInputs.has(active);
  };
  function keepActiveEditFocused(event) {
    const active = app.ownerDocument.activeElement;
    const otherColorTarget =
      event.target.closest?.('.shared-colors-panel') && event.target !== active;
    if (
      (!hasActiveComposition() && activeColorPointer === null) ||
      (!otherColorTarget &&
        !event.target.closest?.(
          '[data-workspace-panel],[data-shared-color-paste],[data-viewer-mode="viewers"],[data-action="align-panel"],[data-action="asset-library"]',
        ))
    )
      return false;
    event.preventDefault();
    event.stopImmediatePropagation();
    return true;
  }
  function invalidName(input) {
    return (
      input?.matches?.('.shared-colors-panel [data-shared-color-edit="name"]') &&
      (!input.value.trim() || input.value.length > 128)
    );
  }
  function reportInvalidName() {
    const message = 'Enter a shared color name first';
    notify(message, true);
    const status = app.querySelector('[data-shared-color-action-status]');
    if (status) status.textContent = message;
  }
  function discardInvalidName() {
    const input = app.ownerDocument.activeElement;
    if (invalidName(input)) input.value = input.defaultValue;
  }
  function keepInvalidNameFocused(event) {
    const active = app.ownerDocument.activeElement;
    const otherColorTarget =
      event.target.closest?.('.shared-colors-panel') && event.target !== active;
    if (
      !invalidName(active) ||
      event.target.closest?.('[data-shared-color-close],[data-workspace-panel="colors"]') ||
      (!otherColorTarget &&
        !event.target.closest?.(
          '[data-workspace-panel],[data-shared-color-paste],[data-viewer-mode="viewers"],[data-action="align-panel"],[data-action="asset-library"]',
        ))
    )
      return false;
    event.preventDefault();
    event.stopImmediatePropagation();
    reportInvalidName();
    return true;
  }
  app.addEventListener(
    'compositionstart',
    (event) => {
      if (event.target.closest?.('.shared-colors-panel')) composingInputs.add(event.target);
    },
    true,
  );
  app.addEventListener(
    'compositionend',
    (event) => {
      composingInputs.delete(event.target);
    },
    true,
  );
  // A missed compositionend must not leave a local latch blocking later transitions.
  app.addEventListener(
    'focusout',
    (event) => {
      composingInputs.delete(event.target);
    },
    true,
  );
  app.ownerDocument.defaultView?.addEventListener('blur', () => composingInputs.clear());
  for (const type of ['input', 'change'])
    app.addEventListener(
      type,
      (event) => {
        // Removing a changed, focused number can emit native change. A render is
        // reconciliation, not a new authoring action after Escape/rollback.
        if (
          live &&
          event.target.closest?.('.shared-colors-panel') &&
          (rendering || event.isComposing || composingInputs.has(event.target))
        )
          event.stopImmediatePropagation();
      },
      true,
    );
  // Keep both bounded scrollports stable across draft renders and selection.
  const renderApp = render;
  render = () => {
    if (live && chroma.editing) return; // A queued frame patches only the color controls/canvas.
    const selectors = ['.chroma-settings-scroll', '.harmony-palette-swatches'];
    const positions = selectors.map((selector) => {
      const el = app.querySelector(selector);
      return [el?.scrollTop || 0, el?.scrollLeft || 0];
    });
    rendering = true;
    try {
      renderApp();
    } finally {
      rendering = false;
    }
    if (live)
      for (const input of app.querySelectorAll(
        '.shared-colors-panel input:is([type="number"],[type="range"])',
      ))
        input.value = input.defaultValue;
    selectors.forEach((selector, index) => {
      const el = app.querySelector(selector);
      if (el) {
        el.scrollTop = positions[index][0];
        el.scrollLeft = positions[index][1];
      }
    });
  };
  let open = externalVisibility;
  const stamp = () => {
    const s = getSession().state;
    return `data-shared-color-session="${esc(s.sessionId)}" data-shared-color-revision="${s.expectedRevision}"`;
  };
  function envelope(el) {
    const host = el.closest('[data-shared-color-session]'),
      state = getSession().state;
    if (
      !host?.isConnected ||
      !app.contains(host) ||
      host.dataset.sharedColorSession !== state.sessionId ||
      Number(host.dataset.sharedColorRevision) !== state.expectedRevision
    )
      throw Error('Color control is stale; use the current document');
    return { ...state };
  }
  const chroma = createAutoChromaPanel({
    app,
    getSession,
    getDocument,
    getCoverageSnapshot,
    dispatch,
    render,
    notify,
    envelope,
    live,
    renderPreview: patchPreview,
  });
  function rebaseControls(rebaseFrom) {
    const state = getSession().state;
    if (
      rebaseFrom &&
      rebaseFrom.sessionId === state.sessionId &&
      state.expectedRevision === rebaseFrom.expectedRevision + 1
    ) {
      for (const control of app.querySelectorAll('[data-shared-color-session]')) {
        if (
          control.dataset.sharedColorSession === rebaseFrom.sessionId &&
          Number(control.dataset.sharedColorRevision) === rebaseFrom.expectedRevision
        )
          control.dataset.sharedColorRevision = String(state.expectedRevision);
      }
    }
  }
  function patchPreview(rebaseFrom = null) {
    const host = app.querySelector('.shared-colors-panel');
    if (!host) return;
    const next = controller.createView();
    rebaseControls(rebaseFrom);
    host.dataset.sharedColorSession = next.dataset.sharedColorSession;
    host.dataset.sharedColorRevision = next.dataset.sharedColorRevision;
    const replaceContents = (selector) => {
      const old = host.querySelector(selector),
        fresh = next.querySelector(selector);
      if (old && fresh && old.innerHTML !== fresh.innerHTML) old.innerHTML = fresh.innerHTML;
    };
    replaceContents('.harmony-wheel-grid');
    replaceContents('.harmony-wheel-spokes');
    const markers = new Map(
      [...next.querySelectorAll('[data-wheel-marker]')].map((el) => [el.dataset.wheelMarker, el]),
    );
    for (const old of host.querySelectorAll('[data-wheel-marker]')) {
      const fresh = markers.get(old.dataset.wheelMarker);
      if (!fresh) continue;
      for (const key of ['transform', 'aria-pressed'])
        old.setAttribute(key, fresh.getAttribute(key));
      old.querySelector('title').textContent = fresh.querySelector('title').textContent;
      const markerColor = old.querySelector('[data-wheel-marker-color]'),
        freshColor = fresh.querySelector('[data-wheel-marker-color]'),
        text = old.querySelector('text');
      markerColor.setAttribute('style', freshColor.getAttribute('style'));
      text.setAttribute('style', fresh.querySelector('text').getAttribute('style'));
    }
    const swatches = new Map(
      [...next.querySelectorAll('[data-wheel-select]')].map((el) => [el.dataset.wheelSelect, el]),
    );
    for (const old of host.querySelectorAll('[data-wheel-select]')) {
      const fresh = swatches.get(old.dataset.wheelSelect);
      if (!fresh) continue;
      old.setAttribute('aria-pressed', fresh.getAttribute('aria-pressed'));
      old.title = fresh.title;
      old
        .querySelector('.harmony-palette-chip')
        .setAttribute('style', fresh.querySelector('.harmony-palette-chip').getAttribute('style'));
    }
    const neutrals = new Map(
      [...next.querySelectorAll('[data-wheel-neutral]')].map((el) => [el.dataset.wheelNeutral, el]),
    );
    for (const old of host.querySelectorAll('[data-wheel-neutral]')) {
      const fresh = neutrals.get(old.dataset.wheelNeutral);
      if (!fresh) continue;
      for (const key of ['style', 'aria-valuenow', 'data-selected'])
        old.setAttribute(key, fresh.getAttribute(key));
    }
    replaceContents('[data-wheel-selection-info]');
    const group = host.querySelector('.harmony-palette-swatches');
    if (group)
      group.setAttribute(
        'aria-label',
        next.querySelector('.harmony-palette-swatches').getAttribute('aria-label'),
      );
    const identity = (el) =>
      JSON.stringify([
        el.tagName,
        el.getAttribute('aria-label'),
        el.dataset.wheelId,
        el.dataset.sharedColorId,
        el.dataset.chromaLock,
      ]);
    const controls = new Map(
      [...next.querySelectorAll('input, select')].map((el) => [identity(el), el]),
    );
    for (const old of host.querySelectorAll('input, select')) {
      const fresh = controls.get(identity(old));
      if (!fresh) continue;
      for (const key of ['min', 'max'])
        if (fresh.hasAttribute(key)) old.setAttribute(key, fresh.getAttribute(key));
      if (old !== app.ownerDocument.activeElement || !chroma.editing) {
        if (old.tagName === 'SELECT' && old.innerHTML !== fresh.innerHTML)
          old.innerHTML = fresh.innerHTML;
        old.value = fresh.value;
        if (old.type === 'checkbox') old.checked = fresh.checked;
        if (!chroma.editing && old.tagName === 'INPUT') old.defaultValue = fresh.defaultValue;
      }
    }
    const status = host.querySelector('[data-chroma-state]'),
      nextStatus = next.querySelector('[data-chroma-state]');
    if (status && nextStatus) {
      status.dataset.chromaState = nextStatus.dataset.chromaState;
      status.textContent = nextStatus.textContent;
    }
    const report = host.querySelector('[data-palette-contrast="preview"]'),
      freshReport = next.querySelector('[data-palette-contrast="preview"]');
    if (report) {
      if (freshReport) report.replaceWith(freshReport);
      else report.remove();
    } else if (freshReport)
      host.querySelector('[data-palette-contrast="current"]')?.after(freshReport);
    const heading = host.querySelector('.shared-colors-heading');
    if (heading) heading.textContent = next.querySelector('.shared-colors-heading').textContent;
    onPreview();
  }
  let literalScrubBaseline = null;
  const literalScrub = createColorDraftScrub({
    app,
    selector: live
      ? 'input[data-shared-color-edit="alpha"],input[data-shared-color-edit^="hsl-"][data-color-scrub-step]'
      : 'input[data-unused-live-alpha]',
    envelope,
    getState: () => getSession().state,
    render,
    snapshot: (el) => {
      const id = el.dataset.sharedColorId;
      literalScrubBaseline = {
        id,
        value: { ...getDocument().colorSlots.find((slot) => slot.id === id).value },
        initial: Number(el.value),
        neutralHue: neutralHues.get(id),
      };
      return literalScrubBaseline;
    },
    restore: (before) => {
      if (before.neutralHue) neutralHues.set(before.id, before.neutralHue);
      else neutralHues.delete(before.id);
      chroma.stageLiteral(before.id, before.value);
    },
    update: (el, number) => {
      const { id, value, initial } = literalScrubBaseline,
        kind = el.dataset.sharedColorEdit;
      if (kind === 'alpha') chroma.stageLiteral(id, { ...value, alpha: number });
      else {
        const hex =
          number === initial
            ? value.hex
            : updateHexHsl(value.hex, kind.slice(4), String(number), neutralHue(id, value.hex));
        if (kind === 'hsl-h' && hexToHsl(value.hex).s === 0)
          neutralHues.set(id, { hex: value.hex.toLowerCase(), hue: number });
        chroma.stageLiteral(id, {
          ...value,
          hex: hex.toLowerCase() === value.hex.toLowerCase() ? value.hex : hex,
        });
      }
    },
    onEdit: () => {},
    onCommit: () => chroma.finishEdit(),
    onCancel: () => chroma.cancelEdit(),
  });
  app.addEventListener(
    'pointerdown',
    (event) => {
      if (keepActiveEditFocused(event) || keepInvalidNameFocused(event)) return;
      if (event.target.closest?.('[data-shared-color-close],[data-workspace-panel="colors"]'))
        discardInvalidName();
      // Opening the separate experimental draft must not finish a legacy live
      // gesture. Prevent native blur/change before it can commit the old field.
      if (event.target.closest?.('[data-key-color-recipe-open]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        controller.cancelEdit();
        return;
      }
      if (event.target.closest?.('[data-shared-color-uses]') && chroma.editing) {
        event.preventDefault();
        event.stopImmediatePropagation();
        notify('Finish or cancel the color edit before finding uses', true);
        return;
      }
      if (activeColorPointer !== null) {
        if (event.pointerId !== activeColorPointer) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
        return;
      }
      const hsl = event.target.closest?.('input[data-shared-color-edit^="hsl-"]');
      if (
        hsl &&
        (composingInputs.has(hsl) || composingInputs.has(app.ownerDocument.activeElement))
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      if (live && chroma.editing && event.isPrimary !== false) {
        const before = getSession().state,
          focused = app.ownerDocument.activeElement;
        if (
          focused?.matches('input[type="number"]') &&
          (!focused.value.trim() || !focused.validity.valid || composingInputs.has(focused))
        )
          chroma.cancelEdit();
        else chroma.finishEdit();
        patchPreview(before);
      }
      if (
        live &&
        event.button === 0 &&
        event.isPrimary !== false &&
        event.target.closest?.(
          '.shared-colors-panel input[data-color-scrub-step],.shared-colors-panel input[type="range"],[data-wheel-marker],[data-wheel-neutral]',
        )
      )
        activeColorPointer = event.pointerId;
    },
    true,
  );
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    app.ownerDocument.addEventListener(
      type,
      (event) => {
        if (event.pointerId === activeColorPointer) activeColorPointer = null;
      },
      true,
    );
  app.addEventListener('focusout', (event) => {
    const input = event.target;
    if (
      !live ||
      rendering ||
      !chroma.editing ||
      !input.isConnected ||
      !input.closest?.('.shared-colors-panel')
    )
      return;
    queueMicrotask(() => {
      if (
        rendering ||
        !chroma.editing ||
        !input.isConnected ||
        app.ownerDocument.activeElement === input
      )
        return;
      if (
        input.matches('input[type="number"]') &&
        (!input.value.trim() || !input.validity.valid || composingInputs.has(input))
      )
        chroma.cancelEdit();
      else chroma.finishEdit();
      render();
    });
  });
  app.ownerDocument.defaultView?.addEventListener('blur', () => {
    activeColorPointer = null;
    if (!live || !chroma.editing) return;
    chroma.cancelEdit();
    render();
  });
  function close() {
    if (hasActiveComposition()) return;
    discardInvalidName();
    literalScrub.stop();
    chroma.reset();
    if (externalVisibility) {
      onPreview();
      onClose();
      return;
    }
    open = false;
    render();
    onClose();
    app.querySelector('[data-workspace-panel="colors"]')?.focus({ preventScroll: true });
  }
  function perform(action) {
    try {
      action();
    } catch (error) {
      notify(error.message, true);
      render();
    }
  }
  app.addEventListener(
    'click',
    (event) => {
      if (keepActiveEditFocused(event)) return;
      if (event.target.closest?.('[data-shared-color-close],[data-workspace-panel="colors"]'))
        discardInvalidName();
      keepInvalidNameFocused(event);
    },
    true,
  );
  function closeCopyMenu(row) {
    const actions = row?.querySelector('[data-shared-color-copy-actions]'),
      trigger = row?.querySelector('[data-shared-color-copy-toggle]');
    if (actions) actions.hidden = true;
    trigger?.setAttribute('aria-expanded', 'false');
  }
  function filterRows(host) {
    const rows = [...host.querySelectorAll('[data-shared-color-row]')];
    let shown = 0;
    for (const row of rows) {
      const name = row.querySelector('[data-shared-color-edit="name"]')?.value || '';
      row.hidden = !matchesSearch(name);
      if (!row.hidden) shown++;
    }
    const empty = host.querySelector('[data-shared-color-filter-empty]');
    if (empty) empty.hidden = rows.length === 0 || shown !== 0;
    const status = host.querySelector('[data-shared-color-filter-status]');
    if (status) status.textContent = `${shown} of ${rows.length} colors`;
  }
  app.addEventListener(
    'click',
    (event) => {
      if (event.target.closest?.('[data-shared-color-copy-menu],[data-shared-color-copy-actions]'))
        return;
      for (const row of app.querySelectorAll('[data-shared-color-row]')) closeCopyMenu(row);
    },
    true,
  );
  app.addEventListener('click', (event) => {
    const button = event.target.closest?.(
      '[data-shared-color-add],[data-shared-color-close],[data-key-color-recipe-open],[data-shared-color-copy-toggle],[data-shared-color-copy],[data-shared-color-paste],[data-shared-color-uses],[data-shared-color-sort],[data-shared-color-find],[data-shared-color-delete]',
    );
    if (!button) return;
    event.stopImmediatePropagation();
    if (button.hasAttribute('data-shared-color-find')) {
      return perform(() => {
        envelope(button);
        if (chroma.editing || hasActiveComposition()) throw Error('Finish the color edit first');
        if (getProjectIdentity() !== orderProject)
          throw Error('Color view is stale; use the current project');
        const host = button.closest('.shared-color-list');
        const input = host.querySelector('[data-shared-color-filter]');
        filterOpen = !filterOpen;
        button.setAttribute('aria-expanded', String(filterOpen));
        input.hidden = !filterOpen;
        if (filterOpen) input.focus({ preventScroll: true });
        else {
          setFilterText('');
          input.value = '';
          filterRows(host);
          button.focus({ preventScroll: true });
        }
      });
    }
    if (button.hasAttribute('data-shared-color-sort')) {
      return perform(() => {
        envelope(button);
        if (chroma.editing || hasActiveComposition()) throw Error('Finish the color edit first');
        if (getProjectIdentity() !== orderProject)
          throw Error('Color view is stale; use the current project');
        sortNames = !sortNames;
        render();
        app.querySelector('[data-shared-color-sort]')?.focus({ preventScroll: true });
      });
    }
    if (button.hasAttribute('data-shared-color-copy-toggle')) {
      return perform(() => {
        envelope(button);
        if (chroma.editing || hasActiveComposition()) throw Error('Finish the color edit first');
        const row = button.closest('[data-shared-color-row]');
        const actions = row?.querySelector('[data-shared-color-copy-actions]');
        if (!actions) throw Error('Shared color is no longer available');
        const open = actions.hidden;
        for (const other of app.querySelectorAll('[data-shared-color-row]')) closeCopyMenu(other);
        actions.hidden = !open;
        button.setAttribute('aria-expanded', String(open));
      });
    }
    if (button.hasAttribute('data-shared-color-copy')) {
      return perform(() => {
        envelope(button);
        if (chroma.editing || hasActiveComposition()) throw Error('Finish the color edit first');
        const slotId = button.closest('[data-shared-color-row]')?.dataset.sharedColorRow;
        const slot = getDocument().colorSlots?.find((entry) => entry.id === slotId);
        if (!slot) throw Error('Shared color is no longer available');
        const kind = button.dataset.sharedColorCopy;
        if (kind === 'value') copiedColor = { kind, value: { ...slot.value } };
        else if (kind === 'reference')
          copiedColor = { kind, slotId, project: getProjectIdentity() };
        else throw Error('Unknown color copy action');
        render();
        [...app.querySelectorAll('[data-shared-color-copy-menu]')]
          .find((menu) => menu.dataset.sharedColorCopyMenu === slotId)
          ?.querySelector('[data-shared-color-copy-toggle]')
          ?.focus({ preventScroll: true });
        notify(kind === 'value' ? 'Color value copied in Nect' : 'Color reference copied in Nect');
      });
    }
    if (button.hasAttribute('data-shared-color-uses')) {
      return perform(() => {
        envelope(button);
        if (chroma.editing || hasActiveComposition()) throw Error('Finish the color edit first');
        const slotId = button.closest('[data-shared-color-row]')?.dataset.sharedColorRow;
        if (!getDocument().colorSlots?.some((entry) => entry.id === slotId))
          throw Error('Shared color is no longer available');
        onFindUses(slotId, button);
      });
    }
    if (button.hasAttribute('data-shared-color-delete')) {
      return perform(() => {
        const state = envelope(button);
        if (chroma.editing || hasActiveComposition()) throw Error('Finish the color edit first');
        const slotId = button.closest('[data-shared-color-row]')?.dataset.sharedColorRow;
        dispatch('delete-color-slot', { slotId }, state);
        const row = [...app.querySelectorAll('[data-shared-color-row]')].find(
          (element) => element.dataset.sharedColorRow === slotId,
        );
        const status = app.querySelector('[data-shared-color-action-status]');
        if (row) {
          row.querySelector('[data-shared-color-copy-toggle]')?.focus({ preventScroll: true });
          if (status) status.textContent = app.querySelector('.status .message')?.textContent || '';
        } else {
          app.querySelector('[data-shared-color-add]')?.focus({ preventScroll: true });
          notify('Color deleted');
          if (status) status.textContent = 'Color deleted';
        }
      });
    }
    if (button.hasAttribute('data-shared-color-paste')) {
      return perform(() => {
        const state = envelope(button);
        if (!copiedColor) throw Error('Copy a color in Nect first');
        const payload = {
          layerId: button.dataset.sharedColorLayer,
          nodeId: button.dataset.sharedColorNode,
          key: button.dataset.sharedColorKey,
        };
        if (copiedColor.kind === 'reference') {
          if (
            copiedColor.expired ||
            copiedColor.project !== getProjectIdentity() ||
            !getDocument().colorSlots?.some((slot) => slot.id === copiedColor.slotId)
          )
            throw Error('Copied color reference is no longer available in this project');
          dispatch('paste-color-reference', { ...payload, slotId: copiedColor.slotId }, state);
        } else
          dispatch('paste-color-value', { ...payload, value: { ...copiedColor.value } }, state);
      });
    }
    if (button.hasAttribute('data-key-color-recipe-open')) {
      controller.cancelEdit();
      render();
      onOpenKeyColorRecipe(app.querySelector('[data-key-color-recipe-open]'));
      return;
    }
    if (button.hasAttribute('data-shared-color-close')) return close();
    perform(() =>
      dispatch(
        'create-color-slot',
        {
          name: `Color ${(getDocument().colorSlots || []).length + 1}`,
          value: { hex: '#808080', alpha: 1 },
        },
        envelope(button),
      ),
    );
  });
  function literalInput(event) {
    const el = event.target;
    if (
      !live ||
      event.isComposing ||
      !el.matches?.(
        '[data-shared-color-edit="hex"],[data-shared-color-edit="alpha"],[data-shared-color-edit^="hsl-"]',
      )
    )
      return;
    event.stopImmediatePropagation();
    try {
      envelope(el);
      const id = el.dataset.sharedColorId,
        slot = getDocument().colorSlots.find((slot) => slot.id === id);
      const value = { ...slot.value };
      if (el.dataset.sharedColorEdit === 'hex') value.hex = el.value;
      else if (el.dataset.sharedColorEdit.startsWith('hsl-')) {
        if (!el.value.trim()) return;
        try {
          value.hex = updateHexHsl(
            value.hex,
            el.dataset.sharedColorEdit.slice(4),
            el.value,
            neutralHue(id, value.hex),
          );
          // Hue alone on gray is a local field edit, not an authored preview.
          if (el.dataset.sharedColorEdit === 'hsl-h' && hexToHsl(slot.value.hex).s === 0) return;
        } catch {
          return;
        }
      } else {
        if (
          !el.value.trim() ||
          !Number.isFinite(Number(el.value)) ||
          Number(el.value) < 0 ||
          Number(el.value) > 1
        )
          return;
        value.alpha = Number(el.value);
      }
      chroma.stageLiteral(id, value);
    } catch {
      /* Incomplete input stays local. */
    }
  }
  function filterInput(event) {
    const input = event.target;
    if (!input.matches?.('[data-shared-color-filter]') || event.isComposing) return;
    if (getProjectIdentity() !== orderProject) return;
    try {
      envelope(input);
      setFilterText(input.value);
      filterRows(input.closest('.shared-color-list'));
    } catch {
      // A detached or stale view cannot change the current project's filter.
    }
  }
  app.addEventListener('input', filterInput);
  app.addEventListener('compositionend', filterInput);
  app.addEventListener('input', literalInput);
  app.addEventListener('compositionend', literalInput);
  app.addEventListener('change', (event) => {
    const el = event.target;
    if (el.matches?.('[data-shared-color-binding]')) {
      event.stopImmediatePropagation();
      perform(() => {
        const state = envelope(el),
          payload = {
            layerId: el.dataset.sharedColorLayer,
            nodeId: el.dataset.sharedColorNode,
            key: el.dataset.sharedColorKey,
          };
        if (el.value) {
          payload.slotId = el.value;
          dispatch('bind-color-slot', payload, state);
        } else dispatch('unbind-color-slot', payload, state);
      });
      return;
    }
    const kind = el.dataset?.sharedColorEdit;
    if (!kind) return;
    event.stopImmediatePropagation();
    perform(() => {
      const state = envelope(el),
        slotId = el.closest('[data-shared-color-row]')?.dataset.sharedColorRow;
      const slot = getDocument().colorSlots?.find((s) => s.id === slotId);
      if (!slot) throw Error('Shared color is no longer available');
      if (kind === 'name') {
        const owner = getSession();
        const deferRender = nameTabTarget === el;
        if (deferRender) nameTabTarget = null;
        const result = dispatch('rename-color-slot', { slotId, name: el.value }, state, {
          deferRender,
        });
        if (result?.changed && owner === getSession()) rebaseControls(state);
      } else {
        const value = { ...slot.value };
        if (kind === 'hex') value.hex = el.value;
        else if (kind.startsWith('hsl-'))
          value.hex = updateHexHsl(
            value.hex,
            kind.slice(4),
            el.value,
            neutralHue(slotId, value.hex),
          );
        else if (kind === 'alpha') {
          if (!el.value.trim()) throw Error('Enter an alpha between zero and one');
          value.alpha = Number(el.value);
        } else throw Error('Unknown Color control');
        if (kind === 'hsl-h' && hexToHsl(slot.value.hex).s === 0) {
          neutralHues.set(slotId, { hex: slot.value.hex.toLowerCase(), hue: Number(el.value) });
          el.defaultValue = el.value;
          return;
        }
        if (live) {
          if (!chroma.editing && value.hex === slot.value.hex && value.alpha === slot.value.alpha)
            return;
          chroma.stageLiteral(slotId, value);
          chroma.finishEdit();
          render();
        } else dispatch('set-color-slot', { slotId, value }, state);
      }
    });
  });
  app.addEventListener('keydown', (event) => {
    // Leave an active IME editor or pointer gesture in place if Tab was not
    // consumed by the focused input's own keyboard handlers.
    if (
      event.key === 'Tab' &&
      !event.defaultPrevented &&
      (hasActiveComposition() || activeColorPointer !== null)
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    if (
      event.key === 'Tab' &&
      !event.defaultPrevented &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !event.isComposing &&
      event.keyCode !== 229 &&
      invalidName(event.target)
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      reportInvalidName();
      return;
    }
    if (
      event.key === 'Tab' &&
      !event.defaultPrevented &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !event.isComposing &&
      event.keyCode !== 229 &&
      event.target.matches?.('.shared-colors-panel [data-shared-color-edit="name"]')
    ) {
      const target = event.target;
      nameTabTarget = target;
      setTimeout(() => {
        if (nameTabTarget === target) nameTabTarget = null;
      }, 0);
    }
    if (
      event.key === 'Escape' &&
      !event.isComposing &&
      event.keyCode !== 229 &&
      !hasActiveComposition() &&
      !event.defaultPrevented &&
      event.target.matches?.('[data-shared-color-filter]')
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const input = event.target;
      const host = input.closest('.shared-color-list');
      if (input.value) {
        input.value = '';
        setFilterText('');
        filterRows(host);
      } else {
        filterOpen = false;
        input.hidden = true;
        const button = host.querySelector('[data-shared-color-find]');
        button.setAttribute('aria-expanded', 'false');
        button.focus({ preventScroll: true });
      }
      return;
    }
    const row = event.target.closest?.('[data-shared-color-row]');
    const actions = row?.querySelector('[data-shared-color-copy-actions]');
    if (
      event.key === 'Escape' &&
      !event.isComposing &&
      event.keyCode !== 229 &&
      !hasActiveComposition() &&
      !event.defaultPrevented &&
      event.target.closest?.('[data-shared-color-copy-menu],[data-shared-color-copy-actions]') &&
      actions &&
      !actions.hidden
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeCopyMenu(row);
      row.querySelector('[data-shared-color-copy-toggle]')?.focus({ preventScroll: true });
      return;
    }
    if (
      event.key === 'Escape' &&
      !event.isComposing &&
      event.keyCode !== 229 &&
      !hasActiveComposition() &&
      !event.defaultPrevented &&
      !event.target.closest?.('dialog[open]') &&
      event.target.closest?.('.shared-colors-panel')
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (
        live &&
        (chroma.editing ||
          (event.target.matches?.('input[type="number"]') &&
            (event.target.value !== event.target.defaultValue || event.target.validity.badInput)))
      ) {
        chroma.cancelEdit();
        render();
      } else close();
      return;
    }
    // Sidebar navigation/editing keys must not target the selected graph node.
    // Native button activation, text editing and scrollport navigation stay intact.
    if (event.target.closest?.('.shared-colors-panel')) event.stopImmediatePropagation();
  });
  const controller = {
    get composing() {
      return hasActiveComposition();
    },
    get canDeactivate() {
      return (
        !hasActiveComposition() &&
        activeColorPointer === null &&
        !invalidName(app.ownerDocument.activeElement)
      );
    },
    get editing() {
      return chroma.editing;
    },
    captureViewState() {
      chroma.captureViewState();
    },
    observeCommittedProject() {
      if (
        copiedColor?.kind === 'reference' &&
        (copiedColor.project !== getProjectIdentity() ||
          !getDocument().colorSlots?.some((slot) => slot.id === copiedColor.slotId))
      )
        copiedColor.expired = true;
    },
    get previewDocument() {
      return chroma.previewDocument;
    },
    metrics: () => chroma.metrics(),
    cancelEdit() {
      activeColorPointer = null;
      literalScrub.stop();
      chroma.cancelEdit();
    },
    toggle() {
      chroma.reset();
      open = !open;
      render();
    },
    get open() {
      return open;
    },
    createView() {
      const template = app.ownerDocument.createElement('template');
      template.innerHTML = controller.html();
      return template.content.firstElementChild;
    },
    html() {
      if (!open) return '';
      syncOrderProject();
      for (const [id, hint] of neutralHues) {
        const saved = getDocument().colorSlots?.find((slot) => slot.id === id);
        if (saved?.value.hex.toLowerCase() !== hint.hex) neutralHues.delete(id);
      }
      const slots = (chroma.previewDocument || getDocument()).colorSlots || [];
      const linked = liveKeyColorSlotIds(getDocument());
      const rowLabels = displayColorLabels(slots.map(({ id, name }) => ({ id, label: name })));
      const visibleSlots = sortNames
        ? [...slots].sort((a, b) => nameOrder.compare(a.name, b.name))
        : slots;
      const matchCount = visibleSlots.filter((slot) => matchesSearch(slot.name)).length;
      const rows = visibleSlots
        .map((slot) => {
          const owned = linked.has(slot.id),
            label = rowLabels.get(slot.id);
          const identity =
            label === slot.name
              ? ''
              : `<span class="shared-color-identity">${esc(label.slice(slot.name.length))}</span>`;
          return `<div class="shared-color-row" data-shared-color-row="${esc(slot.id)}" ${matchesSearch(slot.name) ? '' : 'hidden'}><input type="text" data-shared-color-edit="name" data-shared-color-id="${esc(slot.id)}" maxlength="128" value="${esc(slot.name)}" aria-label="Shared color name"><div class="shared-color-copy" data-shared-color-copy-menu="${esc(slot.id)}"><button type="button" data-shared-color-copy-toggle aria-label="Color actions for ${esc(label)}" aria-expanded="false">Actions…</button></div><div class="shared-color-copy-actions" data-shared-color-copy-actions role="group" aria-label="Color actions for ${esc(label)}" hidden><button type="button" data-shared-color-copy="value">Copy value in Nect</button><button type="button" data-shared-color-copy="reference">Copy reference in Nect</button><button type="button" data-shared-color-uses>Find direct uses</button><button type="button" data-shared-color-delete>Delete color</button></div>${identity}${owned ? '<span data-live-color-note title="Edit in Key color" aria-label="Linked color. Edit in Key color">Linked</span>' : ''}${renderHslFields(slot.value.hex, { mode: 'shared', name: slot.name, id: slot.id, scrub: live, disabled: owned, neutralHue: neutralHue(slot.id, slot.value.hex) })}<input type="color" data-shared-color-edit="hex" data-shared-color-id="${esc(slot.id)}" value="${esc(slot.value.hex)}" aria-label="${esc(slot.name)} color" ${owned ? 'disabled' : ''}><output data-color-coverage-id="${esc(slot.id)}" aria-label="${esc(slot.name)} visible area">—</output><input type="number" data-color-scrub-step="0.01" title="Drag horizontally to adjust; click to type" data-shared-color-edit="alpha" data-shared-color-id="${esc(slot.id)}" min="0" max="1" step="0.01" value="${slot.value.alpha}" aria-label="${esc(slot.name)} alpha" ${owned ? 'disabled' : ''}></div>`;
        })
        .join('');
      const find = slots.length > 1 || filterOpen;
      const savedColors = `<div class="shared-color-list" aria-label="Saved shared colors"><div class="shared-colors-list-heading"><h3 class="shared-colors-heading">${live && chroma.editing ? 'Live colors' : 'Saved colors'}</h3><div class="shared-colors-list-actions">${find ? `<button type="button" data-shared-color-find aria-controls="shared-colors-filter" aria-expanded="${filterOpen}">Find</button>` : ''}${slots.length > 1 ? `<button type="button" data-shared-color-sort aria-pressed="${sortNames}">Sort by name</button>` : ''}</div></div>${find ? `<input type="search" id="shared-colors-filter" data-shared-color-filter aria-label="Find saved colors" placeholder="Find colors" value="${esc(filterText)}" ${filterOpen ? '' : 'hidden'}><output class="visually-hidden" role="status" data-shared-color-filter-status>${matchCount} of ${slots.length} colors</output>` : ''}${linked.size ? '<p class="font-note">Edit linked colors in Key color.</p>' : ''}${rows || '<p class="font-note">No saved colors.</p>'}${slots.length ? `<p class="font-note" data-shared-color-filter-empty ${matchCount ? 'hidden' : ''}>No matching colors.</p>` : ''}</div>${slots.length && getDocument().colorDesign?.version !== 2 ? '<p class="font-note" data-color-coverage-status role="status">Measuring visible area…</p>' : ''}`;
      const content = !slots.length
        ? savedColors
        : live || getDocument().colorDesign?.version === 2
          ? chroma.html({ savedColors })
          : savedColors + chroma.html();
      return `<section class="shared-colors-panel" aria-label="Shared colors" ${stamp()}><header><strong>Shared colors</strong>${!live || getDocument().colorDesign?.version !== 2 ? '<button type="button" data-harmony-create>Create palette</button>' : ''}<button type="button" data-shared-color-add aria-label="Add shared color">+</button><button type="button" data-shared-color-close aria-label="Close Shared colors">×</button></header><output class="visually-hidden" role="status" data-shared-color-action-status></output><button type="button" class="key-color-recipe-launcher" data-key-color-recipe-open>Key color · Experimental</button>${content}</section>`;
    },
    bindingControl(node, key, q, layerId) {
      const slots = getDocument().colorSlots || [];
      if (!slots.length && q.colorSlotId === undefined && !copiedColor) return '';
      const disabled =
        q.locked ||
        q.source ||
        q.expression ||
        getDocument().layers.find((l) => l.id === layerId)?.locked;
      const missingReference =
        copiedColor?.kind === 'reference' &&
        (copiedColor.expired ||
          copiedColor.project !== getProjectIdentity() ||
          !slots.some((slot) => slot.id === copiedColor.slotId));
      const labels = displayColorLabels(
        slots.map(({ id, name }) => ({ id, label: name })),
        ['Local color'],
      );
      const select =
        slots.length || q.colorSlotId !== undefined
          ? `<select class="shared-color-binding" data-shared-color-binding data-shared-color-layer="${esc(layerId)}" data-shared-color-node="${esc(node.id)}" data-shared-color-key="${esc(key)}" ${stamp()} aria-label="${esc(node.name)} ${esc(key)} shared color" ${disabled ? 'disabled' : ''}><option value="" ${q.colorSlotId === undefined ? 'selected' : ''}>Local color</option>${slots.map((slot) => `<option value="${esc(slot.id)}" ${slot.id === q.colorSlotId ? 'selected' : ''}>${esc(labels.get(slot.id))}</option>`).join('')}</select>`
          : '';
      const paste = copiedColor
        ? `<button type="button" class="mini shared-color-paste" data-shared-color-paste data-shared-color-layer="${esc(layerId)}" data-shared-color-node="${esc(node.id)}" data-shared-color-key="${esc(key)}" ${stamp()} aria-label="Paste ${copiedColor.kind === 'reference' ? 'link' : 'value'} into ${esc(node.name)} ${esc(key)}" title="${missingReference ? 'Copied reference is unavailable in this project' : 'Paste color copied in Nect'}" ${disabled || node.locked || missingReference ? 'disabled' : ''}>Paste ${copiedColor.kind === 'reference' ? 'link' : 'value'}</button>`
        : '';
      return select + paste;
    },
  };
  return controller;
}
