// Composition tabs, view state, switch, rename/delete dialogs, deletion
// authority and project composition import flows. Host state and callbacks are
// injected through ctx; this module never imports main.js.
import { MAX_COMPOSITIONS } from './composition-project-model.js';
import { importsLiveKeyColors } from './color-slots.js';
import {
  COMPOSITION_PROPERTY_REFERENCE_SCHEMA_VERSION,
  QUALIFIED_COLOR_REFERENCE_SCHEMA_VERSION,
  COMPONENT_COMPOSITION_REFERENCE_SCHEMA_VERSION,
  compositionPropertyReferencesInProject,
  qualifiedColorReferencesInProject,
  componentCompositionReferencesInProject,
} from './curve-point-reference.js';

export function createCompositionUi(ctx) {
  const {
    app,
    isDesktop,
    openFile,
    MAX_PROJECT_BYTES,
    notify,
    render,
    updateDocumentStatus,
    resetTransient,
    selectionSnapshot,
    deserializeProject,
    pruneCompositionViews,
    rememberDeletedComposition,
    restoreDeletedCompositionView,
    createVariableDocumentPreparer,
    createVariablePreparationController,
    variableError,
    cancelVariableAction,
    compositionActionBusy,
    colorUseNavigationBusy,
    editingControl,
    compositionViewDefaults,
    compositionViewStates,
    selectionHistory,
    lifecycle,
  } = ctx;
  let focusedCompositionTabId = null,
    tabRenderSession = null,
    tabRenderCompositionId = null;

  function saveCompositionViewState() {
    const graph = app.querySelector('.graph-scroll');
    const state = {
      activeLayer: ctx.activeLayer,
      selected: ctx.selected,
      selection: [...ctx.selection],
      artworkTarget: ctx.artworkTarget,
      artworkSelection: [...ctx.artworkSelection],
      pointSelection: { nodeId: ctx.pointSelection.nodeId, ids: [...ctx.pointSelection.ids] },
      pointFocus: ctx.pointFocus ? { ...ctx.pointFocus } : null,
      selectedGuide: ctx.selectedGuide,
      zoom: ctx.zoom,
      canvasFit: ctx.canvasFit,
      pan: [...ctx.pan],
      graphZoom: ctx.graphZoom,
      graphFitInset: ctx.graphFitInset,
      graphScroll: graph ? [graph.scrollLeft, graph.scrollTop] : [0, 0],
      tool: ctx.tool,
      viewerState: ctx.viewerState,
    };
    compositionViewStates.save(ctx.session.activeCompositionId, state);
    return state;
  }
  function restoreCompositionViewState() {
    const state = compositionViewStates.restore(
      ctx.session.activeCompositionId,
      ctx.history.doc,
      compositionViewDefaults(ctx.history.doc),
    );
    ctx.activeLayer = state.activeLayer;
    ctx.selected = state.selected;
    ctx.selection = new Set(state.selection);
    ctx.artworkTarget = state.artworkTarget;
    ctx.artworkSelection = new Set(state.artworkSelection);
    if (ctx.artworkTarget && ctx.artworkSelection.has(ctx.artworkTarget))
      ctx.activeLayer = ctx.artworkTarget;
    ctx.pointSelection = {
      nodeId: state.pointSelection.nodeId,
      ids: new Set(state.pointSelection.ids),
    };
    ctx.pointFocus = state.pointFocus ? { ...state.pointFocus } : null;
    ctx.selectedGuide = state.selectedGuide;
    ctx.zoom = state.zoom;
    ctx.canvasFit = state.canvasFit;
    ctx.pan = [...state.pan];
    ctx.graphZoom = state.graphZoom;
    ctx.graphFitInset = state.graphFitInset ?? 0;
    ctx.tool = state.tool;
    ctx.viewerState = state.viewerState;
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
  function compositionSwitchBusy(allowedDialog = null, allowedAction = null) {
    return !!(
      compositionActionBusy(allowedDialog, allowedAction, true) ||
      colorUseNavigationBusy(allowedDialog, allowedAction, true) ||
      ctx.editorPicker ||
      ctx.fontRequest ||
      ctx.documents.saving ||
      ctx.documents.transitioning
    );
  }
  function switchActiveComposition(
    compositionId,
    { allowedDialog = null, isCurrent = () => true } = {},
  ) {
    const session = ctx.session;
    if (compositionSwitchBusy(allowedDialog))
      throw Error('Finish or cancel the current edit before changing compositions');
    if (compositionId === session.activeCompositionId) return false;
    const project = session.projectSnapshot();
    if (!project.compositions.some((composition) => composition.id === compositionId))
      throw Error('Unknown active Composition ID');
    let switched;
    try {
      // prettier-ignore
      switched = session.switchComposition(compositionId, { beforeCommit: beforeCompositionSwitch });
    } catch (error) {
      if (error.code !== 'PREPARATION_REQUIRED') throw error;
      return prepareCompositionSwitch(compositionId, project, { allowedDialog, isCurrent });
    }
    return switched ? finishCompositionSwitch(project) : false;
  }
  async function prepareCompositionSwitch(compositionId, project, { allowedDialog, isCurrent }) {
    const owner = ctx.session,
      bridge = ctx.variableBridge || createVariableDocumentPreparer(),
      action = {
        owner,
        bridge,
        switching: true,
        ownedBridge: !ctx.variableBridge,
        revision: owner.state.expectedRevision,
        projectRevision: owner.projectRevision,
        sourceId: owner.activeCompositionId,
        generation: ctx.documents.generation,
        operation: ctx.documents.operation,
        interactionEpoch: ctx.compositionInteractionEpoch,
        controller: createVariablePreparationController(),
      };
    ctx.variableAction = action;
    notify('Preparing variable text… Escape cancels');
    try {
      const token = await owner.prepareCompositionSwitch(compositionId, bridge, {
        signal: action.controller.signal,
      });
      if (ctx.variableAction !== action) return false;
      if (
        ctx.session !== owner ||
        owner.state.expectedRevision !== action.revision ||
        owner.projectRevision !== action.projectRevision ||
        owner.activeCompositionId !== action.sourceId ||
        ctx.documents.generation !== action.generation ||
        ctx.documents.operation !== action.operation ||
        ctx.compositionInteractionEpoch !== action.interactionEpoch ||
        !isCurrent() ||
        compositionSwitchBusy(allowedDialog, action)
      )
        throw Error('Document changed while preparing; select the Composition again');
      owner.commitPreparedCompositionSwitch(token, { beforeCommit: beforeCompositionSwitch });
      ctx.variableBridge = bridge;
      ctx.variableAction = null;
      notify('');
      return finishCompositionSwitch(project);
    } catch (error) {
      if (ctx.variableAction !== action) return false;
      cancelVariableAction();
      throw Error(variableError(error));
    }
  }
  function renderCompositionTablist() {
    const compositions = ctx.session.projectSnapshot().compositions,
      activeId = ctx.session.activeCompositionId,
      select = app.querySelector('[data-active-composition]')?.closest('label'),
      workspace = app.querySelector('.workspace');
    if (tabRenderSession !== ctx.session || tabRenderCompositionId !== activeId) {
      focusedCompositionTabId = activeId;
      tabRenderSession = ctx.session;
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
      initialInteractionEpoch = ctx.compositionInteractionEpoch;
    const focusWasTab = initialFocus?.matches?.('[role="tab"][data-active-composition]');
    try {
      if (!(await switchActiveComposition(compositionId))) return;
      if (
        focusWasTab &&
        ctx.compositionInteractionEpoch === initialInteractionEpoch &&
        (document.activeElement === initialFocus || document.activeElement === document.body)
      )
        focusCompositionTab(ctx.session.activeCompositionId);
    } catch (error) {
      notify(error.message, true);
    }
  }
  function renameCompositionDialog(compositionId = ctx.session.activeCompositionId) {
    if (compositionActionBusy()) throw Error('Finish or cancel the current edit before renaming');
    const owner = ctx.session,
      envelope = ctx.session.state,
      projectRevision = ctx.session.projectRevision,
      generation = ctx.documents.generation,
      target = ctx.session.projectSnapshot().compositions.find((item) => item.id === compositionId);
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
          ctx.session !== owner ||
          ctx.documents.generation !== generation ||
          ctx.session.projectRevision !== projectRevision ||
          ctx.session.state.sessionId !== envelope.sessionId ||
          ctx.session.state.expectedRevision !== envelope.expectedRevision ||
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
        const result = ctx.session.dispatch({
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
          selectionHistory.set(ctx.history.past.at(-1), priorUI);
          selectionHistory.set(ctx.history.doc, selectionSnapshot(true));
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
        ctx.session !== owner ||
        ctx.documents.generation !== generation ||
        (!committed &&
          (ctx.session.projectRevision !== projectRevision ||
            ctx.session.state.sessionId !== envelope.sessionId ||
            ctx.session.state.expectedRevision !== envelope.expectedRevision))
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
      owner: ctx.session,
      generation: ctx.documents.generation,
      activeId: ctx.session.activeCompositionId,
      projectRevision: ctx.session.projectRevision,
      envelope: ctx.session.state,
    };
  }
  function assertCompositionDeletionAuthority(authority) {
    const { owner, generation, activeId, projectRevision, envelope } = authority;
    if (
      ctx.session !== owner ||
      ctx.documents.generation !== generation ||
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
      before = ctx.history.entryToken,
      currentView = saveCompositionViewState();
    const result = owner.dispatch(request);
    if (
      ctx.session !== owner ||
      ctx.documents.generation !== generation ||
      owner.projectRevision !== projectRevision + (result.changed ? 1 : 0) ||
      owner.state.sessionId !== result.sessionId
    )
      throw Error('STALE_SESSION: document changed');
    let graphScroll = null;
    if (result.changed) {
      const id = result.deletedCompositionId;
      const view = id === previousActive ? currentView : compositionViewStates.snapshot(id);
      rememberDeletedComposition(before, ctx.history.entryToken, id, view);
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
    const entryToken = ctx.history.entryToken;
    saveCompositionViewState();
    const deletedView =
      entryToken === deleted.before ? compositionViewStates.snapshot(deleted.compositionId) : null;
    const result = owner.dispatch(request);
    if (
      ctx.session !== owner ||
      ctx.documents.generation !== generation ||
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
    const owner = ctx.session,
      envelope = owner.state,
      projectRevision = owner.projectRevision,
      generation = ctx.documents.generation,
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
    dialog.querySelector('[data-composition-references]').hidden =
      !compositionHasExternalReferences(project, compositionId);
    let committed = false,
      graphScroll = null;
    dialog.querySelector('[data-cancel]').addEventListener('click', () => dialog.close());
    dialog.querySelector('form').addEventListener('submit', (event) => {
      event.preventDefault();
      if (event.isComposing || lifecycle.isTextComposing()) return;
      try {
        if (
          ctx.session !== owner ||
          ctx.documents.generation !== generation ||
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
        ctx.session !== owner ||
        ctx.documents.generation !== generation ||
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
  async function openCompositionImportDialog() {
    const documents = ctx.documents;
    if (ctx.variableAction) throw Error('Finish or cancel variable font preparation first');
    if (documents.hasPendingEdits()) throw Error('Finish or cancel the active edit first');
    const owner = ctx.session,
      envelope = ctx.session.state,
      projectRevision = ctx.session.projectRevision,
      generation = documents.generation;
    const opened = isDesktop()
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
        ctx.session !== owner ||
        ctx.session.state.sessionId !== envelope.sessionId ||
        ctx.session.state.expectedRevision !== envelope.expectedRevision ||
        ctx.session.projectRevision !== projectRevision ||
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
    const destination = ctx.session.projectSnapshot(),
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
        const session = ctx.session;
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

  function installCompositionEvents() {
    for (const type of ['pointerdown', 'click', 'keydown', 'input', 'focusin'])
      document.addEventListener(type, () => ctx.compositionInteractionEpoch++, true);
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
          (editingControl(document.activeElement) || ctx.sharedColors.editing) &&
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
  }

  return {
    renderCompositionTablist,
    focusCompositionTab,
    activateCompositionTab,
    switchActiveComposition,
    saveCompositionViewState,
    restoreCompositionViewState,
    renameCompositionDialog,
    deleteCompositionDialog,
    openCompositionImportDialog,
    captureCompositionDeletionAuthority,
    assertCompositionDeletionAuthority,
    dispatchCompositionDeletion,
    dispatchDeletedCompositionHistory,
    installCompositionEvents,
  };
}
