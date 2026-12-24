export const PROJECT_MANAGER_VIEW_KEY = 'nect.project-manager-view.v1';

const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character],
  );

const errorMessage = (error) =>
  error && typeof error === 'object' && 'message' in error
    ? String(error.message)
    : String(error ?? 'Operation failed');

export function normalizeProjectManagerView(value) {
  return value === 'list' ? 'list' : 'grid';
}

export function loadProjectManagerView(storage) {
  if (!storage || typeof storage.getItem !== 'function') return 'grid';
  try {
    return normalizeProjectManagerView(storage.getItem(PROJECT_MANAGER_VIEW_KEY));
  } catch {
    return 'grid';
  }
}

export function saveProjectManagerView(storage, value) {
  const view = normalizeProjectManagerView(value);
  if (storage && typeof storage.setItem === 'function') {
    try {
      storage.setItem(PROJECT_MANAGER_VIEW_KEY, view);
    } catch {}
  }
  return view;
}

export function projectFileExtension(entry) {
  const raw = entry?.ext ?? entry?.fileName?.split('.').pop() ?? '';
  return String(raw).replace(/^\./, '').toLowerCase() || 'nect';
}

export function formatProjectSize(bytes) {
  const size = Number(bytes);
  if (!Number.isFinite(size) || size < 0) return '—';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatProjectUpdated(value) {
  const time = Number(value);
  if (!Number.isFinite(time) || time <= 0) return '—';
  const date = new Date(time);
  if (Number.isNaN(date.getTime())) return '—';
  const pad = (part) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function filterProjectEntries(files, query) {
  const text = typeof query === 'string' ? query.trim().toLowerCase() : '';
  if (!text) return [...files];
  return files.filter((entry) =>
    [entry.name, entry.fileName, `${entry.name}.${projectFileExtension(entry)}`]
      .filter((value) => typeof value === 'string')
      .some((value) => value.toLowerCase().includes(text)),
  );
}

export function sortProjectEntries(files, mode = 'updated') {
  const list = [...files];
  if (mode === 'name') {
    return list.sort(
      (left, right) =>
        String(left.name).localeCompare(String(right.name), undefined, { sensitivity: 'base' }) ||
        String(left.fileName).localeCompare(String(right.fileName), undefined, {
          sensitivity: 'base',
        }),
    );
  }
  return list.sort(
    (left, right) =>
      (Number(right.modifiedAtMs) || 0) - (Number(left.modifiedAtMs) || 0) ||
      String(left.name).localeCompare(String(right.name), undefined, { sensitivity: 'base' }),
  );
}

function normalizeState(value) {
  return {
    defaultLocationId:
      typeof value?.defaultLocationId === 'string' ? value.defaultLocationId : null,
    locations: Array.isArray(value?.locations)
      ? value.locations
          .filter(
            (entry) => entry && typeof entry.id === 'string' && typeof entry.name === 'string',
          )
          .map((entry) => ({
            id: entry.id,
            name: entry.name,
            path: typeof entry.path === 'string' ? entry.path : '',
            kind: entry.kind === 'google_drive' ? 'google_drive' : 'local',
            addedAtMs: Number(entry.addedAtMs) || 0,
          }))
      : [],
    recentFiles: Array.isArray(value?.recentFiles)
      ? value.recentFiles
          .filter((entry) => entry && typeof entry.path === 'string')
          .map((entry) => ({
            path: entry.path,
            name: typeof entry.name === 'string' ? entry.name : entry.path,
            updatedAtMs: Number(entry.updatedAtMs) || 0,
          }))
      : [],
    fileAssociation: {
      registered: value?.fileAssociation?.registered === true,
      registeredCommand:
        typeof value?.fileAssociation?.registeredCommand === 'string'
          ? value.fileAssociation.registeredCommand
          : null,
      currentExe:
        typeof value?.fileAssociation?.currentExe === 'string'
          ? value.fileAssociation.currentExe
          : '',
      matchesCurrentExe: value?.fileAssociation?.matchesCurrentExe === true,
    },
    suggestedDefaultPath:
      typeof value?.suggestedDefaultPath === 'string' && value.suggestedDefaultPath
        ? value.suggestedDefaultPath
        : null,
  };
}

function normalizeListing(value) {
  const folders = Array.isArray(value?.folders)
    ? value.folders
        .filter(
          (entry) =>
            entry && typeof entry.name === 'string' && typeof entry.relativePath === 'string',
        )
        .map((entry) => ({
          name: entry.name,
          relativePath: entry.relativePath,
          modifiedAtMs: Number(entry.modifiedAtMs) || 0,
        }))
    : [];
  const files = Array.isArray(value?.files)
    ? value.files
        .filter((entry) => entry && typeof entry.path === 'string')
        .map((entry) => ({
          ...entry,
          name:
            typeof entry.name === 'string' && entry.name
              ? entry.name
              : String(entry.fileName || entry.path).replace(/\.(?:nect|json)$/i, ''),
          fileName:
            typeof entry.fileName === 'string'
              ? entry.fileName
              : String(entry.path).split(/[\\/]/).pop(),
          ext: projectFileExtension(entry),
          size: Number(entry.size) || 0,
          modifiedAtMs: Number(entry.modifiedAtMs) || 0,
          thumbnailDataUrl:
            typeof entry.thumbnailDataUrl === 'string' && entry.thumbnailDataUrl
              ? entry.thumbnailDataUrl
              : null,
        }))
    : [];
  return { folders, files };
}

function placeholderMarkup() {
  return `<span class="pm-placeholder" aria-hidden="true"><svg viewBox="0 0 48 32" focusable="false"><rect x="8" y="3" width="32" height="26" rx="1.5"/><path d="M8 22l8-6 5 4 7-8 12 10"/></svg></span>`;
}

function projectMenuMarkup(entry) {
  const name = esc(entry.name);
  return `<details class="pm-project-menu"><summary aria-label="Project actions: ${name}" title="Project actions">⋯</summary><div class="pm-menu-items"><button type="button" data-pm-action="open">Open</button><button type="button" data-pm-action="rename">Rename</button><button type="button" data-pm-action="duplicate">Duplicate</button><button type="button" data-pm-action="reveal">Reveal in Explorer</button><button type="button" data-pm-action="delete" class="danger">Delete</button></div></details>`;
}

function projectCardMarkup(entry, selected) {
  const ext = projectFileExtension(entry);
  const thumbnail = entry.thumbnailDataUrl
    ? `<img src="${esc(entry.thumbnailDataUrl)}" alt="" loading="lazy">`
    : placeholderMarkup();
  return `<article class="pm-project-card${selected ? ' selected' : ''}" data-pm-project data-path="${esc(entry.path)}" role="option" aria-selected="${selected}" tabindex="0"><div class="pm-thumb">${thumbnail}</div><div class="pm-card-meta"><div class="pm-card-title"><strong class="pm-name">${esc(entry.name)}</strong><span class="pm-ext">.${esc(ext)}</span></div><span class="pm-sub">${esc(formatProjectUpdated(entry.modifiedAtMs))} · ${esc(formatProjectSize(entry.size))}</span></div>${projectMenuMarkup(entry)}</article>`;
}

function projectRowMarkup(entry, selected) {
  const ext = projectFileExtension(entry);
  return `<div class="pm-project-row${selected ? ' selected' : ''}" data-pm-project data-path="${esc(entry.path)}" role="option" aria-selected="${selected}" tabindex="0"><span class="pm-name">${esc(entry.name)}</span><span class="pm-type">.${esc(ext)}</span><span class="pm-updated">${esc(formatProjectUpdated(entry.modifiedAtMs))}</span><span class="pm-size">${esc(formatProjectSize(entry.size))}</span>${projectMenuMarkup(entry)}</div>`;
}

export function createProjectManager({
  container,
  library,
  document: doc = globalThis.document,
  storage = null,
  onOpenProject = async () => {},
  onOpenFile = async () => {},
  onNewProject = async () => {},
  onOpenRecovery = async () => {},
  onStateChange = () => {},
  onError = () => {},
  update = null,
  cloud = null,
  storageKey = PROJECT_MANAGER_VIEW_KEY,
} = {}) {
  if (!container || typeof container.replaceChildren !== 'function')
    throw Error('Project manager requires a container element');
  if (!library || typeof library.getState !== 'function')
    throw Error('Project manager requires a library adapter');
  if (!doc) throw Error('Project manager requires a document');

  const viewStore = {
    getItem: () => {
      try {
        return storage?.getItem?.(storageKey) ?? null;
      } catch {
        return null;
      }
    },
    setItem: (key, value) => {
      try {
        storage?.setItem?.(key, value);
      } catch {}
    },
  };

  let state = normalizeState(null);
  let cloudState = null;
  let cloudBusy = false;
  let stateLoaded = false;
  let selectedLocationId = null;
  let subpath = '';
  let listing = { folders: [], files: [] };
  let listingLoaded = false;
  let search = '';
  let sort = 'updated';
  let view = loadProjectManagerView(viewStore);
  let selectedPath = null;
  let folderFormOpen = false;
  let recoveryCount = 0;
  let refreshRequest = 0;
  let listingRequest = 0;
  let statusMessage = '';
  let statusError = false;
  let updateStatus = { message: '', error: false };

  const root = doc.createElement('section');
  root.className = 'project-manager';
  root.dataset.projectManager = '';
  root.setAttribute('aria-label', 'Project Manager');
  root.innerHTML =
    '<aside class="pm-sidebar" data-pm-sidebar></aside><main class="pm-main"><div class="pm-toolbar" data-pm-toolbar></div><div class="pm-content" data-pm-content></div><output class="pm-status" data-pm-status role="status" hidden></output></main>';
  container.replaceChildren(root);
  const sidebarEl = root.querySelector('[data-pm-sidebar]');
  const toolbarEl = root.querySelector('[data-pm-toolbar]');
  const contentEl = root.querySelector('[data-pm-content]');
  const statusEl = root.querySelector('[data-pm-status]');

  const selectedLocation = () =>
    state.locations.find((location) => location.id === selectedLocationId) || null;

  function clearStatus() {
    statusMessage = '';
    statusError = false;
    if (statusEl) {
      statusEl.textContent = '';
      statusEl.hidden = true;
      statusEl.classList.remove('error');
    }
  }
  function setStatus(message, isError = false) {
    statusMessage = message || '';
    statusError = !!isError;
    if (statusEl) {
      statusEl.textContent = statusMessage;
      statusEl.hidden = !statusMessage;
      statusEl.classList.toggle('error', statusError);
    }
    if (isError && statusMessage) onError(statusMessage);
  }

  function updateMarkup() {
    if (!update || typeof update.getState !== 'function') return '';
    let state = {};
    try {
      state = update.getState() || {};
    } catch {
      state = {};
    }
    const result = state.result;
    const latest = result?.status === 'update_available' ? result.latest : null;
    const short =
      typeof latest?.shortCommit === 'string' && latest.shortCommit.length >= 8
        ? latest.shortCommit.slice(0, 8)
        : typeof latest?.commit === 'string' && latest.commit.length >= 8
          ? latest.commit.slice(0, 8)
          : '';
    let label = 'Check for updates';
    if (state.applying) label = 'Updating Nect…';
    else if (state.checking) label = 'Checking for updates…';
    else if (latest) label = short ? `Update available (${short})` : 'Update available';
    const disabled = state.checking || state.applying ? ' disabled' : '';
    const title = latest?.commitSubject ? ` title="${esc(latest.commitSubject)}"` : '';
    const statusText = esc(updateStatus.message);
    return `<button type="button" class="pm-update-button${latest ? ' pm-primary' : ''}" data-pm-update-action${title}${disabled}>${esc(label)}</button><output class="pm-update-status" data-pm-update-status data-error="${updateStatus.error ? 'true' : 'false'}" role="status"${updateStatus.message ? '' : ' hidden'}>${statusText}</output>`;
  }

  function reportUpdateStatus(message, isError = false) {
    updateStatus = { message: message || '', error: !!isError };
    const element = sidebarEl.querySelector('[data-pm-update-status]');
    if (!element) return;
    element.textContent = updateStatus.message;
    element.hidden = !updateStatus.message;
    element.dataset.error = updateStatus.error ? 'true' : 'false';
  }

  function syncUpdate() {
    if (!update) return;
    const region = sidebarEl.querySelector('[data-pm-update-region]');
    if (region) region.innerHTML = updateMarkup();
    else renderSidebar();
  }

  function visibleProjects() {
    return sortProjectEntries(filterProjectEntries(listing.files, search), sort);
  }

  function projectsMarkup() {
    const projects = visibleProjects();
    if (!projects.length) return '<p class="pm-no-projects muted">No projects</p>';
    return projects
      .map((entry) =>
        view === 'list'
          ? projectRowMarkup(entry, entry.path === selectedPath)
          : projectCardMarkup(entry, entry.path === selectedPath),
      )
      .join('');
  }

  function renderSidebar() {
    const location = selectedLocation();
    const segments = subpath ? subpath.split('/').filter(Boolean) : [];
    let accumulated = '';
    const crumbs = segments
      .map((segment) => {
        accumulated = accumulated ? `${accumulated}/${segment}` : segment;
        return `<span class="pm-crumb-sep" aria-hidden="true">/</span><button type="button" data-pm-crumb="${esc(accumulated)}">${esc(segment)}</button>`;
      })
      .join('');
    const foldersMarkup = listing.folders.length
      ? listing.folders
          .map(
            (folder) =>
              `<button type="button" class="pm-folder" data-pm-folder="${esc(folder.relativePath)}">${esc(folder.name)}</button>`,
          )
          .join('')
      : '<span class="pm-muted pm-folders-empty">No folders</span>';
    const locationsMarkup = state.locations.length
      ? state.locations
          .map((entry) => {
            const selected = entry.id === selectedLocationId;
            const badges = [
              entry.id === state.defaultLocationId
                ? '<span class="pm-badge" data-badge="default">Default</span>'
                : '',
              entry.kind === 'google_drive'
                ? '<span class="pm-badge" data-badge="google-drive">Google Drive</span>'
                : '',
            ].join('');
            return `<div class="pm-location${selected ? ' selected' : ''}" data-pm-location="${esc(entry.id)}"><button type="button" class="pm-location-select" data-pm-select-location="${esc(entry.id)}" aria-current="${selected}"><span class="pm-location-name">${esc(entry.name)}</span>${badges}</button></div>`;
          })
          .join('')
      : '';
    const recentMarkup = state.recentFiles.length
      ? state.recentFiles
          .map((entry) => {
            const extension = String(entry.path)
              .match(/\.(nect|json)$/i)?.[1]
              ?.toLowerCase();
            return `<button type="button" class="pm-recent" data-pm-recent-path="${esc(entry.path)}" title="${esc(entry.path)}"><span class="pm-recent-name">${esc(entry.name)}</span>${extension ? `<span class="pm-ext">.${esc(extension)}</span>` : ''}</button>`;
          })
          .join('')
      : '<span class="pm-muted">No recent projects</span>';
    const folderForm = folderFormOpen
      ? `<form class="pm-folder-form" data-pm-folder-form><input data-pm-folder-name aria-label="Folder name" placeholder="Folder name" autocomplete="off" spellcheck="false" maxlength="100"><button type="submit">Create</button><button type="button" data-pm-folder-cancel>Cancel</button></form>`
      : '';
    const foldersSection = location
      ? `<section class="pm-section" aria-label="Folders"><div class="pm-section-head"><h2>Folders</h2><button type="button" data-pm-new-folder>+ Folder</button></div><nav class="pm-breadcrumbs" aria-label="Folder path"><button type="button" class="pm-root" data-pm-root aria-label="Go to root folder">${esc(location.name)}</button>${crumbs}</nav><button type="button" class="pm-up" data-pm-up ${subpath ? '' : 'disabled'}>↑ Up</button><div class="pm-list" data-pm-folders>${foldersMarkup}</div>${folderForm}</section>`
      : '';
    const recoverySection =
      recoveryCount > 0
        ? `<section class="pm-section" aria-label="Recovery"><button type="button" class="pm-recovery" data-pm-recovery>Recovery (${recoveryCount})</button></section>`
        : '';
    const association = state.fileAssociation?.matchesCurrentExe
      ? '<span class="pm-association" data-pm-association="associated">Associated</span>'
      : '<button type="button" class="pm-associate" data-pm-associate>Associate .nect</button>';
    const updateSection = update
      ? `<section class="pm-section pm-update-section" aria-label="Updates"><div class="pm-section-head"><h2>Updates</h2></div><div class="pm-update-region" data-pm-update-region>${updateMarkup()}</div></section>`
      : '';
    const cloudSection = cloudState?.available
      ? '<section class="pm-section" aria-label="Google Drive cloud"><div class="pm-section-head"><h2>Google Drive (cloud)</h2></div><div class="pm-list" data-pm-cloud>' +
        (cloudBusy
          ? '<span class="pm-muted" role="status">Waiting for Google Drive...</span>'
          : !cloudState.configured
            ? '<button type="button" data-pm-cloud-import>Set Up...</button>'
            : cloudState.connected
              ? '<button type="button" data-pm-cloud-open>Open from Drive...</button><button type="button" data-pm-cloud-connect>Reconnect</button><button type="button" data-pm-cloud-disconnect>Disconnect</button>'
              : '<button type="button" data-pm-cloud-connect>Connect</button><button type="button" data-pm-cloud-import>Change OAuth Client...</button>') +
        (cloudState.connected
          ? '<span class="pm-muted">' +
            esc(cloudState.accountLabel || 'Connected') +
            '</span>' +
            (Array.isArray(cloudState.recentFiles)
              ? cloudState.recentFiles
                  .map(
                    (entry) =>
                      '<button type="button" class="pm-recent" data-pm-cloud-recent="' +
                      esc(entry.id) +
                      '"' +
                      (cloudBusy ? ' disabled' : '') +
                      '>' +
                      esc(entry.name) +
                      '</button>',
                  )
                  .join('')
              : '')
          : '') +
        '</div></section>'
      : '';
    sidebarEl.innerHTML = `<div class="pm-brand"><b>Nect</b><small>Projects</small></div><section class="pm-section" aria-label="Libraries"><div class="pm-section-head"><h2>Libraries</h2><button type="button" data-pm-add-location>+ Add Location</button></div><div class="pm-list" data-pm-locations>${locationsMarkup}</div>${
      location
        ? `<div class="pm-location-actions"><button type="button" data-pm-set-default>Set Default</button><button type="button" data-pm-rename-location>Rename</button><button type="button" data-pm-remove-location>Remove</button></div>`
        : ''
    }</section>${foldersSection}${cloudSection}<section class="pm-section" aria-label="Recent"><div class="pm-section-head"><h2>Recent</h2></div><div class="pm-list" data-pm-recent>${recentMarkup}</div></section>${recoverySection}${updateSection}<div class="pm-sidebar-footer" data-pm-association-footer>${association}</div>`;
  }

  function renderToolbar() {
    const hasLocation = state.locations.length > 0;
    toolbarEl.innerHTML = `${
      hasLocation
        ? `<input class="pm-search" type="search" data-pm-search placeholder="Search projects" aria-label="Search projects" autocomplete="off" spellcheck="false" value="${esc(search)}"><div class="pm-sort" role="group" aria-label="Sort projects"><button type="button" data-pm-sort="updated" aria-pressed="${sort === 'updated'}">Updated</button><button type="button" data-pm-sort="name" aria-pressed="${sort === 'name'}">Name</button></div><div class="pm-view" role="group" aria-label="Project view"><button type="button" data-pm-view="grid" aria-pressed="${view === 'grid'}">Grid</button><button type="button" data-pm-view="list" aria-pressed="${view === 'list'}">List</button></div>`
        : ''
    }<span class="pm-spacer"></span><button type="button" data-pm-open-file>Open File…</button><button type="button" class="pm-primary" data-pm-new>New Project</button>`;
  }

  function renderContent() {
    if (!stateLoaded) {
      contentEl.innerHTML =
        '<section class="pm-content-body"><div class="pm-projects" data-pm-projects></div></section>';
      return;
    }
    if (!state.locations.length) {
      const defaultPath = state.suggestedDefaultPath
        ? `<p class="pm-empty-hint" data-pm-default-path>${esc(state.suggestedDefaultPath)}</p>`
        : '';
      contentEl.innerHTML = `<section class="pm-empty" aria-label="Project library"><div class="pm-empty-actions"><button type="button" class="pm-choose-folder" data-pm-choose-folder>Choose Project Folder…</button><button type="button" class="pm-use-default-folder" data-pm-use-default-folder>Use Default Folder</button></div>${defaultPath}</section>`;
      return;
    }
    if (!listingLoaded) {
      contentEl.innerHTML =
        '<section class="pm-content-body"><div class="pm-projects" data-pm-projects></div></section>';
      return;
    }
    const header =
      view === 'list'
        ? '<div class="pm-list-head" aria-hidden="true"><span>Name</span><span>Type</span><span>Updated</span><span>Size</span><span></span></div>'
        : '';
    contentEl.innerHTML = `<section class="pm-content-body">${header}<div class="pm-projects ${view === 'list' ? 'pm-list' : 'pm-grid'}" data-pm-projects role="listbox" aria-label="Projects">${projectsMarkup()}</div></section>`;
  }

  function renderAll() {
    renderSidebar();
    renderToolbar();
    renderContent();
  }

  async function loadListing(parentRequest = refreshRequest) {
    const request = ++listingRequest;
    if (!selectedLocationId) {
      listing = { folders: [], files: [] };
      listingLoaded = true;
      if (parentRequest === refreshRequest) renderContent();
      return;
    }
    const locationId = selectedLocationId;
    const folder = subpath;
    try {
      const next = await library.listEntries(locationId, folder);
      if (
        request !== listingRequest ||
        parentRequest !== refreshRequest ||
        locationId !== selectedLocationId ||
        folder !== subpath
      )
        return;
      listing = normalizeListing(next);
      listingLoaded = true;
      renderSidebar();
      renderContent();
    } catch (error) {
      if (
        request !== listingRequest ||
        parentRequest !== refreshRequest ||
        locationId !== selectedLocationId ||
        folder !== subpath
      )
        return;
      listing = { folders: [], files: [] };
      listingLoaded = true;
      setStatus(errorMessage(error), true);
      renderSidebar();
      renderContent();
    }
  }

  async function refresh() {
    const request = ++refreshRequest;
    clearStatus();
    try {
      const next = await library.getState();
      if (cloud) {
        try {
          const current = await cloud.getState();
          if (request === refreshRequest) cloudState = current;
        } catch (error) {
          if (cloudState?.available) setStatus(errorMessage(error), true);
        }
      }
      if (request !== refreshRequest) return;
      state = normalizeState(next);
      stateLoaded = true;
      onStateChange(state);
      if (!state.locations.some((location) => location.id === selectedLocationId)) {
        const previous = selectedLocationId;
        const fallback =
          state.defaultLocationId &&
          state.locations.some((location) => location.id === state.defaultLocationId)
            ? state.defaultLocationId
            : state.locations[0]?.id || null;
        selectedLocationId = fallback;
        if (!selectedLocationId || fallback !== previous) subpath = '';
      }
      if (!selectedLocationId) subpath = '';
      let count = 0;
      if (typeof library.getRecoveryCount === 'function') {
        try {
          count = Math.max(0, Math.floor(Number(await library.getRecoveryCount()) || 0));
        } catch {
          count = 0;
        }
      }
      if (request !== refreshRequest) return;
      recoveryCount = count;
      if (selectedLocationId) listingLoaded = false;
      else {
        listing = { folders: [], files: [] };
        listingLoaded = true;
      }
      renderSidebar();
      renderToolbar();
      if (selectedLocationId) await loadListing(request);
      else renderContent();
    } catch (error) {
      if (request !== refreshRequest) return;
      stateLoaded = true;
      setStatus(errorMessage(error), true);
      renderSidebar();
      renderToolbar();
      renderContent();
    }
  }

  async function selectLocation(id) {
    if (!state.locations.some((location) => location.id === id)) return;
    if (id === selectedLocationId) return;
    selectedLocationId = id;
    subpath = '';
    selectedPath = null;
    folderFormOpen = false;
    listingLoaded = false;
    clearStatus();
    renderSidebar();
    renderContent();
    await loadListing();
  }

  async function setSubpath(next) {
    const normalized = typeof next === 'string' ? next.replace(/^\/+|\/+$/g, '') : '';
    if (normalized === subpath) return;
    subpath = normalized;
    selectedPath = null;
    folderFormOpen = false;
    listingLoaded = false;
    clearStatus();
    renderSidebar();
    renderContent();
    await loadListing();
  }

  function updateAssociation() {
    const footer = sidebarEl.querySelector('[data-pm-association-footer]');
    if (!footer) return;
    footer.innerHTML = state.fileAssociation?.matchesCurrentExe
      ? '<span class="pm-association" data-pm-association="associated">Associated</span>'
      : '<button type="button" class="pm-associate" data-pm-associate>Associate .nect</button>';
  }

  function findEntry(path) {
    return listing.files.find((entry) => entry.path === path) || null;
  }

  function selectCard(path) {
    selectedPath = path;
    for (const element of root.querySelectorAll('[data-pm-project]')) {
      const selected = element.dataset.path === path;
      element.classList.toggle('selected', selected);
      element.setAttribute('aria-selected', String(selected));
    }
  }

  async function openEntry(path) {
    clearStatus();
    try {
      await onOpenProject(path);
    } catch (error) {
      setStatus(errorMessage(error), true);
    }
  }

  async function addLocation() {
    if (typeof library.pickAndAddLocation !== 'function') return;
    clearStatus();
    try {
      const added = await library.pickAndAddLocation();
      if (!added) return;
      await refresh();
      if (
        added.id &&
        state.locations.some((location) => location.id === added.id) &&
        added.id !== selectedLocationId
      ) {
        selectedLocationId = added.id;
        subpath = '';
        selectedPath = null;
        listingLoaded = false;
        renderSidebar();
        renderContent();
        await loadListing();
      }
    } catch (error) {
      setStatus(errorMessage(error), true);
    }
  }

  async function useDefaultLocation() {
    if (typeof library.ensureDefaultLocation !== 'function') return;
    clearStatus();
    try {
      const ensured = await library.ensureDefaultLocation();
      await refresh();
      const targetId = ensured?.id;
      if (
        targetId &&
        targetId !== selectedLocationId &&
        state.locations.some((location) => location.id === targetId)
      ) {
        selectedLocationId = targetId;
        subpath = '';
        selectedPath = null;
        listingLoaded = false;
        renderSidebar();
        renderToolbar();
        renderContent();
        await loadListing();
      }
    } catch (error) {
      setStatus(errorMessage(error), true);
    }
  }

  async function setDefaultLocation() {
    if (!selectedLocationId || typeof library.setDefaultLocation !== 'function') return;
    const id = selectedLocationId;
    clearStatus();
    try {
      await library.setDefaultLocation(id);
      await refresh();
    } catch (error) {
      setStatus(errorMessage(error), true);
    }
  }

  async function removeLocation() {
    if (!selectedLocationId || typeof library.removeLocation !== 'function') return;
    const id = selectedLocationId;
    clearStatus();
    try {
      await library.removeLocation(id);
      await refresh();
    } catch (error) {
      setStatus(errorMessage(error), true);
    }
  }

  async function createFolder(rawName) {
    if (!selectedLocationId || typeof library.createFolder !== 'function') return false;
    const folderName = String(rawName ?? '').trim();
    if (!folderName) {
      setStatus('Enter a folder name', true);
      return false;
    }
    clearStatus();
    try {
      await library.createFolder(selectedLocationId, subpath, folderName);
      folderFormOpen = false;
      await loadListing();
      return true;
    } catch (error) {
      setStatus(errorMessage(error), true);
      return false;
    }
  }

  async function registerAssociation() {
    if (typeof library.registerFileAssociation !== 'function') return;
    clearStatus();
    try {
      await library.registerFileAssociation();
      await refresh();
    } catch (error) {
      setStatus(errorMessage(error), true);
    }
  }

  async function duplicateProject(entry) {
    if (typeof library.duplicateProject !== 'function') return;
    clearStatus();
    try {
      await library.duplicateProject(entry.path);
      await refresh();
    } catch (error) {
      setStatus(errorMessage(error), true);
    }
  }

  async function revealProject(entry) {
    if (typeof library.revealProject !== 'function') return;
    clearStatus();
    try {
      await library.revealProject(entry.path);
    } catch (error) {
      setStatus(errorMessage(error), true);
    }
  }

  function openTextDialog({ kind, title, label, value, confirmLabel, submit }) {
    return new Promise((resolve) => {
      const dialog = doc.createElement('dialog');
      dialog.className = 'pm-dialog';
      dialog.dataset.pmDialog = kind;
      dialog.innerHTML = `<form method="dialog" class="pm-dialog-form"><h3>${esc(title)}</h3><label>${esc(label)}<input data-pm-dialog-input autocomplete="off" spellcheck="false" maxlength="120" value="${esc(value)}"></label><output data-pm-dialog-error role="alert"></output><footer><button type="button" data-pm-dialog-cancel>Cancel</button><button type="submit" data-pm-dialog-confirm>${esc(confirmLabel)}</button></footer></form>`;
      const form = dialog.querySelector('form');
      const input = dialog.querySelector('[data-pm-dialog-input]');
      const errorEl = dialog.querySelector('[data-pm-dialog-error]');
      const confirmButton = dialog.querySelector('[data-pm-dialog-confirm]');
      let working = false;
      let settled = false;
      let composing = false;
      const resetComposing = () => {
        composing = false;
      };
      const window = doc.defaultView;
      input.addEventListener('compositionstart', () => {
        composing = true;
      });
      input.addEventListener('compositionend', resetComposing);
      input.addEventListener('focusout', resetComposing);
      window?.addEventListener('blur', resetComposing);
      const finish = (result) => {
        if (settled) return;
        settled = true;
        window?.removeEventListener('blur', resetComposing);
        if (dialog.open) dialog.close();
        dialog.remove();
        resolve(result);
      };
      dialog.addEventListener('cancel', (event) => {
        event.preventDefault();
        if (!working) finish(null);
      });
      dialog.querySelector('[data-pm-dialog-cancel]').addEventListener('click', () => {
        if (!working) finish(null);
      });
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (working || composing || event.isComposing) return;
        const next = input.value.trim();
        if (!next) {
          errorEl.textContent = 'Enter a name';
          return;
        }
        working = true;
        confirmButton.disabled = true;
        errorEl.textContent = '';
        try {
          await submit(next);
          finish(next);
        } catch (error) {
          errorEl.textContent = errorMessage(error);
          working = false;
          confirmButton.disabled = false;
        }
      });
      doc.body.append(dialog);
      try {
        dialog.showModal();
        input.focus();
        input.select?.();
      } catch (error) {
        dialog.remove();
        resolve(null);
      }
    });
  }

  function requestDelete(entry) {
    return new Promise((resolve) => {
      const dialog = doc.createElement('dialog');
      dialog.className = 'pm-dialog';
      dialog.dataset.pmDialog = 'delete-project';
      dialog.innerHTML = `<form method="dialog" class="pm-dialog-form"><h3>Delete project?</h3><p>Delete ${esc(entry.name)}.${esc(projectFileExtension(entry))}?</p><output data-pm-dialog-error role="alert"></output><footer><button type="button" data-pm-delete-cancel>Cancel</button><button type="submit" data-pm-delete-confirm class="danger">Delete</button></footer></form>`;
      const form = dialog.querySelector('form');
      const errorEl = dialog.querySelector('[data-pm-dialog-error]');
      const confirmButton = dialog.querySelector('[data-pm-delete-confirm]');
      let working = false;
      let settled = false;
      const finish = (result) => {
        if (settled) return;
        settled = true;
        if (dialog.open) dialog.close();
        dialog.remove();
        resolve(result);
      };
      dialog.addEventListener('cancel', (event) => {
        event.preventDefault();
        if (!working) finish(false);
      });
      dialog.querySelector('[data-pm-delete-cancel]').addEventListener('click', () => {
        if (!working) finish(false);
      });
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (working) return;
        working = true;
        confirmButton.disabled = true;
        errorEl.textContent = '';
        try {
          await library.deleteProject(entry.path);
          finish(true);
        } catch (error) {
          errorEl.textContent = errorMessage(error);
          working = false;
          confirmButton.disabled = false;
        }
      });
      doc.body.append(dialog);
      try {
        dialog.showModal();
        confirmButton.focus();
      } catch {
        dialog.remove();
        resolve(false);
      }
    });
  }

  async function handleProjectAction(action, entry) {
    if (!entry) return;
    if (action === 'open') return openEntry(entry.path);
    if (action === 'rename') {
      if (typeof library.renameProject !== 'function') return;
      return openTextDialog({
        kind: 'rename-project',
        title: 'Rename project',
        label: 'Project name',
        value: entry.name,
        confirmLabel: 'Rename',
        submit: async (next) => {
          const result = await library.renameProject(entry.path, next);
          if (selectedPath === entry.path)
            selectedPath = typeof result === 'string' && result ? result : entry.path;
          await refresh();
        },
      });
    }
    if (action === 'duplicate') return duplicateProject(entry);
    if (action === 'reveal') return revealProject(entry);
    if (action === 'delete') {
      const deleted = await requestDelete(entry);
      if (deleted) {
        if (selectedPath === entry.path) selectedPath = null;
        await refresh();
      }
    }
  }

  async function cloudAction(action) {
    if (cloudBusy || !cloud) return;
    cloudBusy = true;
    clearStatus();
    renderSidebar();
    try {
      await action();
      cloudState = await cloud.getState();
    } catch (error) {
      setStatus(errorMessage(error), true);
    } finally {
      cloudBusy = false;
      renderSidebar();
    }
  }
  const onClick = (event) => {
    const target = event.target;
    if (!target || typeof target.closest !== 'function') return;
    if (target.closest('[data-pm-dialog]')) return;
    const direct = (selector) => target.closest(selector);
    if (direct('[data-pm-cloud-import]')) {
      void cloudAction(cloud.importClient);
      return;
    }
    if (direct('[data-pm-cloud-connect]')) {
      void cloudAction(cloud.connect);
      return;
    }
    if (direct('[data-pm-cloud-disconnect]')) {
      void cloudAction(cloud.disconnect);
      return;
    }
    if (direct('[data-pm-cloud-open]')) {
      void cloudAction(cloud.openPicker);
      return;
    }
    const cloudRecent = direct('[data-pm-cloud-recent]');
    if (cloudRecent) {
      void cloudAction(() => cloud.openRecent(cloudRecent.dataset.pmCloudRecent));
      return;
    }
    if (direct('[data-pm-add-location]')) {
      void addLocation();
      return;
    }
    const locationButton = direct('[data-pm-select-location]');
    if (locationButton) {
      void selectLocation(locationButton.dataset.pmSelectLocation);
      return;
    }
    if (direct('[data-pm-set-default]')) {
      void setDefaultLocation();
      return;
    }
    if (direct('[data-pm-rename-location]')) {
      const location = selectedLocation();
      if (!location || typeof library.renameLocation !== 'function') return;
      void openTextDialog({
        kind: 'rename-location',
        title: 'Rename folder',
        label: 'Folder name',
        value: location.name,
        confirmLabel: 'Rename',
        submit: async (next) => {
          await library.renameLocation(location.id, next);
          await refresh();
        },
      });
      return;
    }
    if (direct('[data-pm-remove-location]')) {
      void removeLocation();
      return;
    }
    if (direct('[data-pm-root]')) {
      void setSubpath('');
      return;
    }
    const crumb = direct('[data-pm-crumb]');
    if (crumb) {
      void setSubpath(crumb.dataset.pmCrumb);
      return;
    }
    if (direct('[data-pm-up]')) {
      if (!subpath) return;
      const parts = subpath.split('/');
      parts.pop();
      void setSubpath(parts.join('/'));
      return;
    }
    if (direct('[data-pm-new-folder]')) {
      folderFormOpen = true;
      renderSidebar();
      sidebarEl.querySelector('[data-pm-folder-name]')?.focus();
      return;
    }
    if (direct('[data-pm-folder-cancel]')) {
      folderFormOpen = false;
      renderSidebar();
      return;
    }
    const folder = direct('[data-pm-folder]');
    if (folder) {
      void setSubpath(folder.dataset.pmFolder);
      return;
    }
    const recent = direct('[data-pm-recent-path]');
    if (recent) {
      void openEntry(recent.dataset.pmRecentPath);
      return;
    }
    if (direct('[data-pm-recovery]')) {
      clearStatus();
      void onOpenRecovery();
      return;
    }
    if (direct('[data-pm-associate]')) {
      void registerAssociation();
      return;
    }
    if (direct('[data-pm-update-action]')) {
      if (!update || typeof update.onAction !== 'function') return;
      Promise.resolve(update.onAction()).catch((error) =>
        reportUpdateStatus(errorMessage(error), true),
      );
      return;
    }
    if (direct('[data-pm-choose-folder]')) {
      void addLocation();
      return;
    }
    if (direct('[data-pm-use-default-folder]')) {
      void useDefaultLocation();
      return;
    }
    if (direct('[data-pm-open-file]')) {
      clearStatus();
      Promise.resolve(onOpenFile()).catch((error) => setStatus(errorMessage(error), true));
      return;
    }
    if (direct('[data-pm-new]')) {
      clearStatus();
      Promise.resolve(onNewProject()).catch((error) => setStatus(errorMessage(error), true));
      return;
    }
    const sortButton = direct('[data-pm-sort]');
    if (sortButton) {
      sort = sortButton.dataset.pmSort === 'name' ? 'name' : 'updated';
      renderToolbar();
      renderContent();
      return;
    }
    const viewButton = direct('[data-pm-view]');
    if (viewButton) {
      view = saveProjectManagerView(viewStore, viewButton.dataset.pmView);
      renderToolbar();
      renderContent();
      return;
    }
    const actionButton = direct('[data-pm-action]');
    if (actionButton) {
      const projectEl = actionButton.closest('[data-pm-project]');
      const entry = projectEl ? findEntry(projectEl.dataset.path) : null;
      actionButton.closest('.pm-project-menu')?.removeAttribute('open');
      void handleProjectAction(actionButton.dataset.pmAction, entry);
      return;
    }
    const summary = direct('summary');
    if (summary && summary.parentElement?.matches('.pm-project-menu')) {
      for (const opened of root.querySelectorAll('.pm-project-menu[open]')) {
        if (opened !== summary.parentElement) opened.open = false;
      }
      return;
    }
    if (direct('.pm-project-menu')) return;
    const project = direct('[data-pm-project]');
    if (project) selectCard(project.dataset.path);
  };

  const onDoubleClick = (event) => {
    const target = event.target;
    if (!target || typeof target.closest !== 'function') return;
    if (target.closest('.pm-project-menu') || target.closest('[data-pm-dialog]')) return;
    const project = target.closest('[data-pm-project]');
    if (project) void openEntry(project.dataset.path);
  };

  const onKeyDown = (event) => {
    if (event.key !== 'Enter') return;
    const target = event.target;
    if (!target || typeof target.closest !== 'function') return;
    if (target.closest('button, input, select, textarea, summary, dialog')) return;
    const project = target.closest('[data-pm-project]');
    if (!project || !root.contains(project)) return;
    event.preventDefault();
    void openEntry(project.dataset.path);
  };

  const onInput = (event) => {
    const target = event.target;
    if (!target || typeof target.matches !== 'function' || !target.matches('[data-pm-search]'))
      return;
    search = target.value;
    const projectsEl = root.querySelector('[data-pm-projects]');
    if (projectsEl) {
      projectsEl.innerHTML = projectsMarkup();
    }
  };

  const folderComposing = new WeakSet();
  const onFolderCompositionStart = (event) => {
    if (event.target?.matches?.('[data-pm-folder-name]')) folderComposing.add(event.target);
  };
  const onFolderCompositionEnd = (event) => {
    folderComposing.delete(event.target);
  };
  const onSubmit = (event) => {
    const form = event.target;
    if (!form || typeof form.matches !== 'function' || !form.matches('[data-pm-folder-form]'))
      return;
    event.preventDefault();
    const input = form.querySelector('[data-pm-folder-name]');
    if (folderComposing.has(input) || event.isComposing) return;
    void createFolder(input?.value).then((created) => {
      if (!created) sidebarEl.querySelector('[data-pm-folder-name]')?.focus();
    });
  };

  const onDocumentClick = (event) => {
    if (root.contains(event.target)) return;
    for (const opened of root.querySelectorAll('.pm-project-menu[open]')) opened.open = false;
  };

  root.addEventListener('click', onClick);
  root.addEventListener('dblclick', onDoubleClick);
  root.addEventListener('keydown', onKeyDown);
  root.addEventListener('input', onInput);
  root.addEventListener('submit', onSubmit);
  root.addEventListener('compositionstart', onFolderCompositionStart);
  root.addEventListener('compositionend', onFolderCompositionEnd);
  root.addEventListener('focusout', onFolderCompositionEnd);
  doc.addEventListener('click', onDocumentClick);
  renderAll();

  return {
    root,
    refresh,
    getContext: () => ({ locationId: selectedLocationId, subpath }),
    getState: () => state,
    getView: () => view,
    reportError(message) {
      setStatus(message, true);
    },
    reportUpdateStatus(message, isError = false) {
      reportUpdateStatus(message, isError);
    },
    syncUpdate,
    destroy() {
      root.removeEventListener('click', onClick);
      root.removeEventListener('dblclick', onDoubleClick);
      root.removeEventListener('keydown', onKeyDown);
      root.removeEventListener('input', onInput);
      root.removeEventListener('submit', onSubmit);
      root.removeEventListener('compositionstart', onFolderCompositionStart);
      root.removeEventListener('compositionend', onFolderCompositionEnd);
      root.removeEventListener('focusout', onFolderCompositionEnd);
      doc.removeEventListener('click', onDocumentClick);
      for (const dialog of doc.querySelectorAll('.pm-dialog')) dialog.remove();
      root.remove();
    },
  };
}
