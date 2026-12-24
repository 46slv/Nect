# Project Manager, libraries and new-project presets

_Last verified against `main` at `56608b18` (2026-12-21, PR #373)._

This document is the contract for the Desktop Project Manager surface, the local/Google-Drive project library, the `.nect` file association, single-instance handoff and the Illustrator-style New project dialog. It consolidates PR #363 (Wave 1 backend + Wave 2 manager/library flow), PR #373 (standard `Documents\Nect Projects` library) and the Project Manager update entry added by PR #368. Implementation evidence lives in `desktop/src/project-manager.js`, `desktop/src/project-library-client.js`, `desktop/src/new-project-dialog.js`, `desktop/src/project-presets.js`, `desktop/src/storage.js`, `desktop/src-tauri/src/project_library.rs`, `single_instance.rs`, `file_association.rs`, `project_library.rs` and `main.rs`.

## Entry, startup and lifecycle

- Production Desktop opens into the **Project Manager** after close-protection registration when the desktop library is available. `initializeProjectLibraryStartup()` reads library state, subscribes to the native `nect://open-file` event, consumes a startup-open path and opens it directly when present; otherwise it leaves the startup blank document and shows the Project Manager (`#app` is hidden, `project-manager-host` is shown). Startup recovery copies are counted in the manager sidebar while the manager is active.
- Outside the manager, the header **Projects** button (`data-action="project-manager"`) enters it. Entering the manager routes through the existing unsaved-changes guard (`confirmReplace` / `ChooseUnsaved`) and refuses while a pending edit exists. Leaving the manager shows the editor again and re-syncs the updater controls.
- **New Project** (Project Manager toolbar, or Ctrl/Cmd+N while the manager is active) opens the New project dialog. If a save location is chosen, the blank project is created in the library through `create_project_in_library`, bound to the new file token and treated as already saved; otherwise it opens as an unsaved blank document. The dialog is cancellable with Escape/Cancel and respects IME composition and active numeric scrubs.
- **Open File** opens a native file dialog and loads a `.nect`/`.json` project. Opening from the manager does not ask for replacement. Opening from the editor keeps the existing unsaved-work guard. A project opened from the library is path-allowlisted, deserialized, image-preflighted and re-checked for stale request/generation before replacing the current document.

## Libraries (registered folders)

- Library settings and thumbnails live in the application local data directory (`project-library-v1.json`, `thumbnails-v1/`), or inside the isolated acceptance storage root in acceptance runs. The library config schema version is `1`.
- A _location_ is a registered folder `{ id, name, path, kind: local | google_drive, addedAtMs }`. The config also stores `defaultLocationId`, up to 30 `recentFiles` (`path`, `name`, `updatedAtMs`) and `defaultLocationInitialized`.
- **Add Location** (`pick_and_add_project_location`) uses the native folder dialog. Re-adding the same canonical path (case-insensitive, long-prefix and slash normalized) reuses the existing registration instead of creating a duplicate. The first location added becomes the default only when no default exists.
- Location controls are independent single-purpose buttons: switch location, **Set Default**, **Rename** (1–120 trimmed characters, controls rejected), **Remove**. Removing a location only unregisters it; project files on disk are not deleted. If the default location is removed, the default moves to the location now at that index (the following list entry) or clears if none follows. Explicit removal is final: the standard Documents library is never re-registered automatically on a later launch.
- `LibraryState` returned to the UI contains `defaultLocationId`, `locations`, `recentFiles`, `fileAssociation`, `startupOpenPath` and `suggestedDefaultPath`. The suggested path guides the empty state and manual restore.

### Standard `Documents\Nect Projects` library (PR #373)

| Case                                                  | Contract                                                                                                                                                                                                                                                                     |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First run, no libraries ever registered               | Create and register `<OS Documents>\Nect Projects` as a location named `Nect Projects` (classified `local` unless the path/volume indicates Google Drive), make it the default and set `defaultLocationInitialized = true`.                                                  |
| Existing custom libraries on upgrade                  | Preserve every registered location and the existing default. Mark initialization decided so the standard folder is not injected later.                                                                                                                                       |
| User removes the standard library (or every location) | Keep `defaultLocationInitialized = true`; do not recreate the folder or registration on restart.                                                                                                                                                                             |
| **Use Default Folder** in the empty state             | Calls `ensure_default_project_location`: creates the standard folder if needed, reuses an existing registration of the same path (case-insensitive identity), sets it as default, marks initialized and returns it. Idempotent; repeated calls return the same registration. |
| Documents folder unavailable                          | Auto-initialization leaves the manager usable and retryable on a later load; it does not guess another profile path. **Use Default Folder** reports the error and leaves the empty state unchanged.                                                                          |
| Empty state UI                                        | Shows **Choose Project Folder…**, **Use Default Folder** and the standard path text, plus toolbar **Open File** / **New Project**; no long explanatory prose.                                                                                                                |
| Path identity                                         | Canonical paths + strict relative-component validation; stored paths compare case-insensitively with `\\?\`/slash normalization so drive-letter and directory casing differences resolve to one library.                                                                     |

### Google Drive tolerance

Google Drive for Desktop mounts (`H:\`, `My Drive`, `マイドライブ`, `共有ドライブ`, `shared drives`, or a volume labeled `Google Drive`) can carry reparse-point attributes. The library **never rejects reparse points or final handle names** for library folders or files. Containment is enforced by canonical paths and strict relative components instead. Rename/remove/atomic write use the shared retry helpers in `fs_resilience.rs`. A location is classified `google_drive` by those path markers or the volume label and shows a **Google Drive** badge; the manager still treats it as an ordinary driven folder (no Drive API, sync engine or cloud state).

## Project listing and actions

| Behavior            | Contract                                                                                                                                                                                                                                            |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Navigation          | Locations sidebar with Default / Google Drive badges; per-location subfolders with root button, breadcrumbs, Up, inline **+ Folder** creation. Folder names are sanitized for Windows, reject traversal/reserved names, and must not already exist. |
| Listing             | Only `.nect` and `.json` project files, hidden/temp entries filtered out, sorted by name; listing capped at 500 entries. Entries expose name, extension, size, modified time, path, relative path and optional cached thumbnail SVG data URL.       |
| Views               | Grid and list views; preference stored under `nect.project-manager-view.v1`. Search matches name/file name/`name.ext`; sort by updated (default) or name.                                                                                           |
| Project actions     | Card/row menu: **Open**, **Rename**, **Duplicate**, **Reveal in Explorer**, **Delete**. Double-click or Enter opens the selected card. Menus are mutually exclusive and close on outside click.                                                     |
| Rename              | Renames the project file on disk, follows the active file binding, recent list, thumbnail cache and startup-open path; refuses collisions and invalid names.                                                                                        |
| Duplicate           | Writes a new independent `.nect` file without overwriting; copies bytes and generates a fresh thumbnail.                                                                                                                                            |
| Delete              | Requires a modal confirmation dialog. Refuses a project currently bound/open (`Close or release this project before deleting it`); on success removes the file, thumbnail, recent entry and any startup path.                                       |
| Reveal in Explorer  | Allowed only for paths inside a registered location or in recent projects.                                                                                                                                                                          |
| Thumbnails          | Saved to local `thumbnails-v1` keyed by path; the renderer must be a bounded, validated SVG data source (max 512 KiB). Cache is ignored when older than the project file mtime.                                                                     |
| Bounds / budgets    | Project file max 50 MB; thumbnail max 512 KiB; listing max 500 entries; recent max 30; location name max 120 chars; project/folder component max 100/200 char rules; atomic create (`create_new_atomic`) and atomic writes.                         |
| Recent and recovery | Sidebar lists recent projects (clicking opens through the same guarded flow) and a **Recovery (N)** button when recovery copies exist; opening recovery leaves the manager on a successful restore.                                                 |

## `.nect` association and single-instance handoff

- File association is **per-user only** under `HKCU\Software\Classes` (no administrator rights, no machine-wide or system changes): `.nect` → ProgID `Nect.Project` (name `Nect Project`), command `"<current exe>" "%1"`. Status reports `registered`, `registeredCommand`, `currentExe` and `matchesCurrentExe`.
- The manager footer shows **Associated** when the stored command points at the current executable with the `%1` argument; otherwise it shows **Associate .nect**, which registers the association and refreshes status. Matching normalizes quotes, slashes, `\\?\` prefixes and ASCII case.
- **Single instance** uses a Win32 named mutex plus named pipe keyed by a hash of the normalized executable path (`Local\NectSvgSingleInstance-v1-*`, `\\.\pipe\nect-svg-open-v1-*`). Acceptance runs (`NECT_SVG_ACCEPTANCE_ROOT`) skip this module so isolated test instances never talk to each other.
- A secondary launch picks the first existing `.nect`/`.json` file argument (flags, missing paths, directories and other extensions are ignored), forwards it to the primary instance over the pipe and exits. The primary emits `nect://open-file` to the frontend, unminimizes/focuses its window, and the frontend opens it through the manager or guarded editor flow. The native allowlist accepts only `.nect`/`.json` files inside registered locations, recent projects, paths explicitly offered by startup/single-instance handoff, or paths already approved in this session.
- Startup also consumes a CLI/shell-open path through `consume_startup_open_file`; opening it directly keeps the manager hidden once the project loads.

## New project dialog and Illustrator-style presets

- The New project dialog starts with a preset rail and settings pane:
  - Categories: **Recent**, **Web & UI**, **Social**, **Video**, **Print**, **Custom** (Web & UI is the initial tab).
  - Built-in presets: Web (`Nect Default` 960×540, `Desktop` 1440×900, `Full HD` 1920×1080, `Mobile` 390×844, `Tablet` 1024×768 px), Social (`Square` 1080×1080, `Story / Reels` 1080×1920, `OGP / Card` 1200×630, `Thumbnail` 1280×720 px), Video (`1080p HD` 1920×1080, `4K UHD` 3840×2160, `Vertical 4K` 2160×3840 px), Print (`A4` 210×297, `A3` 297×420, `A5` 148×210, `B5` 182×257, `Business Card` 91×55, `Postcard` 100×148 mm).
  - **Recent** keeps the newest 12 recorded presets (deduplicated by name/dimensions/unit); **Custom** keeps up to 100 saved presets persisted under `nect.project-presets.v1`. Malformed stored entries are ignored safely. Categories and built-ins match the Illustrator-style project list in labels and units.
  - Preset dimensions convert through the shared artboard unit helpers (`px`/`mm`/`cm`) and accept only positive finite values up to the document dimension limit. Legacy launch prefill (960×540) still submits in one click.
- Fields: Project name (trimmed; empty falls back to `Untitled`), Width/Height (numeric scrub or type), Units, **Landscape** / **Portrait** buttons (ensure width ≥ height / height ≥ width by swapping the two dimensions when needed), **Save preset** (adds a Custom card), and desktop-only **Save location** (`Save later` or a library location, `+ Add folder` adds a location through the native picker). Browser builds show no save-location controls.
- The dialog is a temporary proposal: it never mutates the open document until Create project is submitted and the stale-state check passes. Escape/Cancel, IME composition, numeric scrubs and focus restoration follow the shared dialog contract. Submitting records the recent preset and closes with `{ width, height, unit, name, locationId, subpath }`.

## Project Manager update entry (PR #368)

- The sidebar **Updates** section renders the shared portable-updater state: primary button calls `portableUpdater.handlePrimaryAction(app)`, which opens the update dialog when an update is available and otherwise runs a manual check. Labels: `Check for updates`, `Checking for updates…`, `Update available (shortCommit)`, `Updating Nect…`; disabled while checking/applying.
- Update notifications and state changes are mirrored into the visible Project Manager (`reportUpdateStatus`, `syncUpdate`) while `#app` is hidden. See [portable-updater.md](portable-updater.md) for release detection, verification and restart contracts.

## Constraints and non-goals

- Direct cloud storage is a separate opt-in integration, documented in [Google Drive direct](google-drive-direct.md). The existing filesystem-mounted Google Drive library remains unchanged. No background sync engine or collaboration feature.
- No machine-wide or administrator file-association changes; no changes to repository/account policy.
- Removing a library location never deletes its project files. Deleting a project is an explicit, confirmed per-file action and refuses open bindings.
- No automatic re-creation of the standard Documents library after an explicit removal; restore only through **Use Default Folder**.
- Preset and view choices are local UI preferences only (localStorage + app-data JSON); they never alter project JSON, History or authored state.
- The `.nect` extension is the Desktop project format. Legacy C++/Qt `.nect` files are a distinct format and are rejected by format validation rather than converted.

## Tests and evidence

- `desktop/tests/project-manager-dom.test.js` — helpers, empty state with default-folder restore/error, location actions/badges, breadcrumbs/folders, grid/list/search/sort/keyboard/menus, recent/recovery/association, error surfacing, updater controls visible while the editor is hidden.
- `desktop/tests/project-manager.e2e.js` — real Chrome manager flow with native IPC mock: first-run `Documents\Nect Projects`, creation/binding/Ctrl+S, save/reopen, single-instance event, association status, Google Drive location and explicit removal + **Use Default Folder**.
- `desktop/tests/project-presets.test.js` — built-in categories/dimensions, unit conversion, validation, recent/custom limits and malformed storage.
- `desktop/tests/new-project-dialog-presets-dom.test.js` — legacy prefill, category tabs/A4/orientation, Save/Delete preset, desktop save location.
- `desktop/src-tauri/src/project_library.rs`, `file_association.rs`, `single_instance.rs`, `main.rs` — native tests for settings persistence, path identity, Google Drive classification, sanitization/traversal, library listing, default initialization/removal/restore, association matching, single-instance handoff and startup environment.
- `desktop/tests/portable-updater.e2e.js` — manager update button/dialog flow (see [portable-updater.md](portable-updater.md)).
- These tests are Chrome/synthetic DOM and Rust unit evidence; physical Windows native dialog/IME acceptance remains separately verified, not implied by a passing browser run.
