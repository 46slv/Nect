// Project Manager bridge, New/Open/Save/Import/Recovery and close-protection
// flows. Host state and callbacks are injected through ctx; this module never
// imports main.js.
import { blankDocument, exportSVG } from './core.js';
import {
  activeCompositionDocument,
  migrateLegacyDocumentToCompositionProject,
} from './composition-project-model.js';
import { ARTBOARD_UNITS } from './artboard-units.js';
import { chooseNewProjectSize } from './new-project-dialog.js';
import { createProjectManager } from './project-manager.js';
import { captureFocus, restoreFocus } from './focus.js';

export function createProjectFlows(ctx) {
  const {
    app,
    isDesktop,
    openFile,
    listRecovery,
    readRecovery,
    projectLibrary,
    notify,
    render,
    updateDocumentStatus,
    confirmReplace,
    readDocument,
    preflightImages,
    deserializeProject,
    prepareOpenDocument,
    replaceDocument,
    serializeProject,
    closeInputBlocked,
    closeHasPendingEdits,
    scheduleRender,
  } = ctx;
  const cloud = projectLibrary?.cloud;
  const CLOUD_ID = '__nect_drive_direct';
  const cloudLocation = {
    id: CLOUD_ID,
    name: 'Google Drive (cloud)',
    kind: 'cloud',
    path: 'My Drive',
  };
  async function cloudLocations(locations) {
    let state;
    try {
      state = await cloud?.getState();
    } catch {}
    return state?.available && state.connected ? [...locations, cloudLocation] : locations;
  }
  let startupRecoveryPending = isDesktop();
  let startupRecoveryAcceptancePending = true;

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
    if (
      !ctx.libraryEnabled ||
      typeof path !== 'string' ||
      !path ||
      path.startsWith('Google Drive / ')
    )
      return Promise.resolve(false);
    let svg;
    try {
      svg = exportSVG(
        activeCompositionDocument(ctx.session.projectSnapshot(), ctx.session.activeCompositionId),
        ctx.fonts,
      );
    } catch {
      return Promise.resolve(false);
    }
    if (typeof svg !== 'string' || !svg.trimStart().startsWith('<svg'))
      return Promise.resolve(false);
    try {
      return Promise.resolve(projectLibrary.saveThumbnail(path, svg)).catch(() => false);
    } catch {
      return Promise.resolve(false);
    }
  }
  function ensureProjectManager() {
    if (!ctx.libraryEnabled) return null;
    if (ctx.projectManager) return ctx.projectManager;
    ctx.projectManagerHost = document.createElement('div');
    ctx.projectManagerHost.className = 'project-manager-host';
    ctx.projectManagerHost.hidden = true;
    document.body.append(ctx.projectManagerHost);
    ctx.projectManager = createProjectManager({
      container: ctx.projectManagerHost,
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
      cloud: cloud && {
        getState: cloud.getState,
        importClient: cloud.importClient,
        connect: cloud.connect,
        disconnect: cloud.disconnect,
        openPicker: () => openCloudProject(() => cloud.openPicker()),
        openRecent: (id) => openCloudProject(() => cloud.openRecent(id)),
      },
      onOpenProject: (path) => openLibraryPath(path),
      onOpenFile: () => openProjectFileFlow({ fromManager: true }),
      onNewProject: () => runNewProjectFlow({ fromManager: true }),
      onOpenRecovery: async () => {
        const restored = await showRecoveryCopies(false);
        if (restored) leaveProjectManager();
      },
      onStateChange: (state) => {
        if (isProjectLibraryState(state)) ctx.libraryState = state;
      },
      onError: (message) => notify(message, true),
      update: {
        getState: () => ctx.portableUpdater.getState(),
        onAction: () => ctx.portableUpdater.handlePrimaryAction(app),
      },
    });
    return ctx.projectManager;
  }
  function showProjectManager() {
    if (!ctx.libraryEnabled) return;
    const controller = ensureProjectManager();
    if (!controller) return;
    ctx.projectManagerActive = true;
    if (ctx.projectManagerHost) ctx.projectManagerHost.hidden = false;
    app.hidden = true;
    document.body.classList.add('project-manager-active');
    controller.syncUpdate?.();
    void controller.refresh();
  }
  function leaveProjectManager() {
    if (!ctx.projectManagerActive) return;
    ctx.projectManagerActive = false;
    if (ctx.projectManagerHost) ctx.projectManagerHost.hidden = true;
    app.hidden = false;
    document.body.classList.remove('project-manager-active');
    ctx.portableUpdater.sync(app);
  }
  async function refreshLibraryState() {
    const next = await projectLibrary.getState();
    if (isProjectLibraryState(next)) ctx.libraryState = next;
    return isProjectLibraryState(next) ? next : ctx.libraryState;
  }
  async function addProjectLocationForDialog() {
    if (!ctx.libraryEnabled) return null;
    const added = await projectLibrary.pickAndAddLocation();
    if (!added) return null;
    const next = await refreshLibraryState();
    return {
      locations: await cloudLocations(next?.locations || [added]),
      defaultLocationId: next?.defaultLocationId ?? null,
      ...(added?.id ? { addedId: added.id } : {}),
    };
  }
  async function enterProjectManager() {
    if (!ctx.libraryEnabled || ctx.projectManagerActive) return;
    if (!(await confirmReplace('returning to the project manager'))) return;
    if (ctx.documents.hasPendingEdits()) return;
    if (ctx.documents.dirty) {
      ctx.documents.saved = ctx.documents.observe();
      ctx.documents.savedRevision = ctx.documents.revision;
      updateDocumentStatus();
    }
    showProjectManager();
  }
  async function runNewProjectFlow({ fromManager = false } = {}) {
    if (
      ctx.documents.saving ||
      ctx.documents.transitioning ||
      document.querySelector('dialog[open]')
    )
      return false;
    const owner = ctx.session,
      state = owner.state,
      projectRevision = owner.projectRevision,
      compositionId = owner.activeCompositionId,
      generation = ctx.documents.generation,
      isCurrent = () =>
        ctx.session === owner &&
        ctx.documents.generation === generation &&
        owner.projectRevision === projectRevision &&
        owner.activeCompositionId === compositionId &&
        owner.state.sessionId === state.sessionId &&
        owner.state.expectedRevision === state.expectedRevision &&
        !ctx.documents.hasPendingEdits();
    let context = null;
    if (ctx.libraryEnabled) {
      try {
        await refreshLibraryState();
      } catch {}
      const managerContext = fromManager ? ctx.projectManager?.getContext?.() : null;
      const locations = await cloudLocations(
        Array.isArray(ctx.libraryState?.locations) ? ctx.libraryState.locations : [],
      );
      const defaultId =
        ctx.libraryState?.defaultLocationId &&
        locations.some((location) => location.id === ctx.libraryState.defaultLocationId)
          ? ctx.libraryState.defaultLocationId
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
      desktop: ctx.libraryEnabled,
      locations: context?.locations,
      defaultLocationId: context?.defaultLocationId,
      selectedLocationId: context?.selectedLocationId,
      subpath: context?.subpath,
      storage: projectStorage(),
      onAddLocation: ctx.libraryEnabled ? addProjectLocationForDialog : undefined,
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
    if (ctx.libraryEnabled && size.locationId) {
      let created = null;
      try {
        const create = size.locationId === CLOUD_ID ? cloud.create : projectLibrary.createProject;
        created = await create({
          locationId: size.locationId,
          subpath: size.subpath || '',
          projectName,
          contents: serializeProject(project),
        });
      } catch (error) {
        const message = managerErrorMessage(error);
        if (fromManager) ctx.projectManager?.reportError?.(message);
        else notify(message, true);
        return false;
      }
      if (!created?.binding?.token) {
        if (fromManager) ctx.projectManager?.reportError?.('Project could not be created');
        else notify('Project could not be created', true);
        return false;
      }
      if (!isCurrent()) {
        await ctx.documents.releaseUnused(created.binding);
        throw Error(
          'The project was created, but the editor changed. Open the new project from Recent.',
        );
      }
      binding = created.binding;
    }
    replaceDocument(project, binding ? { binding, saved: true } : {});
    ctx.artboardUnit = unit;
    ctx.selected = null;
    ctx.artworkTarget = null;
    ctx.artworkSelection = new Set();
    ctx.selection = new Set();
    ctx.tool = 'select';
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
    return openCloudProject(() => projectLibrary.openFromPath(path));
  }
  async function openCloudProject(open) {
    if (ctx.documents.saving || ctx.documents.transitioning) return false;
    const request = ++ctx.openRequest,
      before = readDocument(),
      generation = ctx.documents.generation;
    const opened = await open();
    try {
      if (request !== ctx.openRequest || generation !== ctx.documents.generation) return false;
      if (readDocument() !== before)
        throw Error('Document changed while reading; open the file again');
      if (!opened) return false;
      const next = deserializeProject(opened.contents);
      await preflightImages(next);
      if (
        request !== ctx.openRequest ||
        generation !== ctx.documents.generation ||
        ctx.documents.hasPendingEdits() ||
        readDocument() !== before
      )
        throw Error('Document changed while reading; open the file again');
      await prepareOpenDocument(next, { binding: opened.binding, saved: true });
      leaveProjectManager();
      render(true);
      notify('Project restored');
      return true;
    } finally {
      await ctx.documents.releaseUnused(opened?.binding);
    }
  }
  async function openProjectFileFlow({ fromManager = false } = {}) {
    if (!fromManager && !(await confirmReplace())) return false;
    if (isDesktop()) {
      const request = ++ctx.openRequest,
        before = readDocument(),
        generation = ctx.documents.generation;
      const opened = await openFile();
      try {
        if (request !== ctx.openRequest || generation !== ctx.documents.generation) return false;
        if (readDocument() !== before)
          throw Error('Document changed while reading; open the file again');
        if (opened !== null) {
          const next = deserializeProject(opened.contents);
          await preflightImages(next);
          if (
            request !== ctx.openRequest ||
            generation !== ctx.documents.generation ||
            ctx.documents.hasPendingEdits() ||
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
        await ctx.documents.releaseUnused(opened?.binding);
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
      if (ctx.projectManagerActive) {
        await openLibraryPath(path);
        return;
      }
      if (!(await confirmReplace('opening a project'))) return;
      await openLibraryPath(path);
    } catch (error) {
      const message = managerErrorMessage(error);
      notify(message, true);
      if (ctx.projectManagerActive) ctx.projectManager?.reportError?.(message);
    }
  }
  async function initializeProjectLibraryStartup() {
    if (!ctx.libraryEnabled || ctx.projectManagerStartupStarted) return false;
    ctx.projectManagerStartupStarted = true;
    let state;
    try {
      state = await projectLibrary.getState();
    } catch {
      return false;
    }
    if (!isProjectLibraryState(state)) return false;
    ctx.libraryState = state;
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
    if (ctx.documents.dirty) {
      ctx.documents.saved = ctx.documents.observe();
      ctx.documents.savedRevision = ctx.documents.revision;
      updateDocumentStatus();
    }
    showProjectManager();
    return true;
  }
  async function saveDriveAsFlow() {
    if (
      !cloud ||
      ctx.documents.saving ||
      ctx.documents.transitioning ||
      document.querySelector('dialog[open]')
    )
      return;
    const state = await cloud.getState();
    if (!state.connected) throw Error('Connect Google Drive in Project Manager first.');
    const generation = ctx.documents.generation;
    const dialog = document.createElement('dialog');
    dialog.className = 'composition-rename-dialog drive-save-dialog';
    dialog.innerHTML =
      '<form method="dialog"><h3>Save to Google Drive</h3><label>Project name <input name="name" required maxlength="100" autocomplete="off"></label><label class="drive-folder-choice"><input name="folder" type="checkbox"> Choose folder</label><footer><button type="submit" value="cancel" formnovalidate>Cancel</button><button type="submit" value="save" class="pm-primary">Save</button></footer></form>';
    dialog.querySelector('input[name=name]').value =
      ctx.documents.binding?.path?.split(/[\\/]/).pop() || 'Untitled.nect';
    document.body.append(dialog);
    const destination = await new Promise((resolve) => {
      dialog.addEventListener(
        'close',
        () => {
          const result =
            dialog.returnValue === 'save'
              ? {
                  kind: 'drive',
                  name: dialog.querySelector('input[name=name]').value,
                  chooseFolder: dialog.querySelector('input[name=folder]').checked,
                }
              : null;
          dialog.remove();
          resolve(result);
        },
        { once: true },
      );
      dialog.showModal();
    });
    if (!destination || generation !== ctx.documents.generation) return;
    await saveProjectFlow(true, destination);
  }
  async function saveProjectFlow(saveAs = false, destination = undefined) {
    try {
      const pending = ctx.documents.save(saveAs, destination);
      updateDocumentStatus();
      if (await pending) notify(isDesktop() ? 'Project saved' : 'Project download started');
    } finally {
      updateDocumentStatus();
    }
  }
  async function showRecoveryCopies(startup = false) {
    const before = readDocument(),
      generation = ctx.documents.generation;
    const copies = await listRecovery();
    if (!copies.length) {
      if (!startup) notify('No recovery copies');
      return;
    }
    if (
      generation !== ctx.documents.generation ||
      before !== readDocument() ||
      ctx.documents.hasPendingEdits()
    )
      return;
    const dialog = document.createElement('dialog');
    dialog.dataset.recoveryDialog = '';
    dialog.innerHTML = `<form method="dialog"><h3>Recover editing</h3><select aria-label="Recovery copy">${copies.map((item, i) => `<option value="${i}">${ctx.esc(item.name)} · ${ctx.esc(new Date(item.savedAt).toLocaleString())}${item.previous ? ' · Previous copy' : ''}</option>`).join('')}</select><p>Recovery opens as an unsaved document.</p><button value="restore">Restore copy</button> <button value="later">Later</button></form>`;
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
      generation !== ctx.documents.generation ||
      before !== readDocument() ||
      ctx.documents.hasPendingEdits()
    )
      throw Error('Document changed; choose the recovery copy again');
    if (!startup && !(await confirmReplace('restoring a recovery copy'))) return;
    const contents = await readRecovery(chosen.id),
      next = deserializeProject(contents);
    await preflightImages(next);
    if (
      generation !== ctx.documents.generation ||
      before !== readDocument() ||
      ctx.documents.hasPendingEdits()
    )
      throw Error('Document changed; current document preserved');
    await prepareOpenDocument(next);
    render(true);
    const protectedCopy = await ctx.recovery.preserve(chosen.id);
    notify(
      protectedCopy
        ? 'Recovery restored · Save As to keep a project file'
        : 'Recovery restored; recovery write failed',
      !protectedCopy,
    );
    return true;
  }

  function startRecoveryWhenReady() {
    if (!startupRecoveryPending || !ctx.closeGuardReady || ctx.closeFinalizing) return;
    startupRecoveryPending = false;
    showRecoveryCopies(true).catch((error) => {
      ctx.recovery.report(ctx.recovery.current, {
        phase: 'failed',
        error: error.message || String(error),
      });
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
      return runRecoveryAcceptance(ctx.recovery, window.nect);
    });
  }
  async function finishProtectedClose(finishClose) {
    const startup = !ctx.closeGuardReady,
      wasInert = document.body.inert,
      previousFocus = document.activeElement,
      previousViewFocus = captureFocus(app),
      dialogs = [...document.querySelectorAll('dialog[open]')].map((dialog) => [
        dialog,
        dialog.inert,
      ]);
    ctx.closeFinalizing = true;
    document.body.inert = true;
    for (const [dialog] of dialogs) dialog.inert = true;
    let completed = false;
    try {
      await finishClose();
      completed = true;
    } finally {
      if (!completed) {
        for (const [dialog, wasDialogInert] of dialogs) dialog.inert = wasDialogInert;
        document.body.inert = startup ? !ctx.closeGuardReady || ctx.startupBodyInert : wasInert;
        ctx.closeFinalizing = false;
        if (!document.body.inert) {
          if (previousFocus?.isConnected && previousFocus !== document.body)
            previousFocus.focus({ preventScroll: true });
          else restoreFocus(app, previousViewFocus);
        }
        if (ctx.needsRender) scheduleRender();
        startRecoveryWhenReady();
        startRecoveryAcceptanceWhenReady();
      }
    }
    return true;
  }
  function registerProjectCloseGuard() {
    return ctx
      .registerClose(async (finishClose) => {
        try {
          // Until registration completes, no editing or recovery selection is possible.
          // A native Close delivered during that interval can safely finish directly.
          if (!ctx.closeGuardReady) return await finishProtectedClose(finishClose);
          if (
            ctx.projectManagerActive &&
            !ctx.documents.dirty &&
            !ctx.documents.hasPendingEdits() &&
            !closeHasPendingEdits()
          )
            return await finishProtectedClose(finishClose);
          let approved;
          if (closeHasPendingEdits())
            throw Error('Finish or cancel the active edit before closing.');
          const canClose = await ctx.documents.guard('closing Nect', {
            onApproved: () => {
              if (closeHasPendingEdits())
                throw Error('Finish or cancel the active edit before closing.');
              approved = {
                owner: ctx.session,
                generation: ctx.documents.generation,
                operation: ctx.documents.operation,
                projectRevision: ctx.session.projectRevision,
                envelope: ctx.session.state,
              };
            },
          });
          updateDocumentStatus();
          if (!canClose) return false;
          await ctx.recovery?.flush();
          const state = ctx.session.state,
            pendingEdit = closeHasPendingEdits();
          if (
            ctx.session !== approved.owner ||
            ctx.documents.generation !== approved.generation ||
            ctx.documents.operation !== approved.operation ||
            ctx.documents.saving ||
            ctx.documents.transitioning ||
            ctx.session.projectRevision !== approved.projectRevision ||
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
        ctx.closeGuardReady = true;
        if (!ctx.closeFinalizing) document.body.inert = ctx.startupBodyInert;
        if (ctx.libraryEnabled) {
          void initializeProjectLibraryStartup()
            .catch(() => false)
            .finally(() => {
              if (!ctx.projectManagerActive) startRecoveryWhenReady();
              startRecoveryAcceptanceWhenReady();
            });
        } else {
          startRecoveryWhenReady();
          startRecoveryAcceptanceWhenReady();
        }
      })
      .catch(() => {
        ctx.closeGuardFailed = true;
        notify('Close protection unavailable. Restart Nect.', true);
      });
  }

  return {
    updateProjectThumbnail,
    enterProjectManager,
    leaveProjectManager,
    runNewProjectFlow,
    openProjectFileFlow,
    saveProjectFlow,
    saveDriveAsFlow,
    showRecoveryCopies,
    startRecoveryAcceptanceWhenReady,
    registerProjectCloseGuard,
  };
}
