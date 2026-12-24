// Thin adapter over the project-library IPC. DOM tests replace main.js's
// './storage.js' import with an in-memory stub, so this module keeps the real
// storage.js reachable while main.js gates the desktop UI on both `desktop`
// flags being true.
import * as storage from './storage.js';

export const projectLibraryDesktop = storage.desktop === true;

export const projectLibrary = Object.freeze({
  cloud: storage.driveCloud,
  getState: () => storage.getProjectLibraryState(),
  ensureDefaultLocation: () => storage.ensureDefaultProjectLocation(),
  pickAndAddLocation: () => storage.pickAndAddProjectLocation(),
  setDefaultLocation: (id) => storage.setDefaultProjectLocation(id),
  renameLocation: (id, name) => storage.renameProjectLocation(id, name),
  removeLocation: (id) => storage.removeProjectLocation(id),
  listEntries: (locationId, subpath = '') => storage.listLibraryEntries(locationId, subpath),
  createFolder: (locationId, subpath, folderName) =>
    storage.createLibraryFolder(locationId, subpath, folderName),
  createProject: (options) => storage.createProjectInLibrary(options),
  openFromPath: (path) => storage.openProjectFromPath(path),
  consumeStartupOpenFile: () => storage.consumeStartupOpenFile(),
  renameProject: (path, newName) => storage.renameLibraryProject(path, newName),
  duplicateProject: (path) => storage.duplicateLibraryProject(path),
  deleteProject: (path) => storage.deleteLibraryProject(path),
  revealProject: (path) => storage.revealInExplorer(path),
  saveThumbnail: (path, svgMarkup) => storage.saveProjectThumbnail(path, svgMarkup),
  getFileAssociationStatus: () => storage.getNectFileAssociationStatus(),
  registerFileAssociation: () => storage.registerNectFileAssociation(),
  listenOpenFile: (handler) => storage.listenOpenFileEvent(handler),
  openFileEventName: storage.NECT_OPEN_FILE_EVENT,
});
