# Portable update channel and in-app updater

_Last verified against `main` at `56608b18` (2026-12-21, PR #368)._

This document is the canonical contract for publishing and applying rolling Windows portable builds from `main`. It consolidates PR #361 (release workflow + updater) and PR #368 (release detection, dialog guard, progress channel, Project Manager integration). Build identity and the earlier offline metadata/fixture validators remain documented in [offline-update-identity.md](offline-update-identity.md) and [preview-update-check.md](preview-update-check.md); delivery and application are owned here.

- Release workflow: `.github/workflows/release-portable.yml`
- Native updater: `desktop/src-tauri/src/updater.rs`
- Build identity: `desktop/src-tauri/src/build_identity.rs`
- Frontend controller: `desktop/src/portable-updater.js`
- Editor entry points: `desktop/src/main.js` (Project menu, footer status button, dialog mounting, close guard)
- Project Manager entry: `desktop/src/project-manager.js` (Updates section)

## Release pipeline (`release-portable.yml`)

- Trigger: `workflow_run` completion of **Verify Windows desktop** for a `push` to `main`, or manual `workflow_dispatch` on `refs/heads/main`. Publishing runs only when the verification conclusion is `success` and the triggering repository is this repository. `contents: read` for the workflow, `contents: write` scoped to the publish job only.
- The target SHA is resolved once (`workflow_run.head_sha` or `github.sha`) and validated as 40 lowercase hex characters. The job checks out that exact SHA, verifies `git rev-parse HEAD` matches it, runs `npm run check:native-build`, `npm run build`, then builds the standalone portable executable with `npx @tauri-apps/cli@2.12.3 build --no-bundle --ci -- --locked` and requires `desktop/src-tauri/target/release/nect-svg-desktop.exe`.
- Assets are published to a single rolling GitHub Release: tag `latest-main`, title `Nect Desktop (Latest main)`, with `nect-svg-desktop.exe` and `latest.json`. An existing tag/release is moved to the target commit (force-updated tag) and assets are re-uploaded with `--clobber`; otherwise the release is created targeting the commit. Concurrency is serialized (`nect-portable-release`, no cancel-in-progress).
- `latest.json` is written with LF endings and UTF-8 without BOM, schema version 1:

| Field           | Contract                                                                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `schemaVersion` | `1` (strict; any other value is rejected)                                                                                                              |
| `channel`       | `main` (strict; other channels rejected)                                                                                                               |
| `version`       | `desktop/package.json` version; 1–64 chars, trimmed, no control characters                                                                             |
| `commit`        | 40 lowercase hex commit SHA built from the checked-out target                                                                                          |
| `shortCommit`   | First 8 characters of `commit`; must match exactly                                                                                                     |
| `commitSubject` | Cleaned single-line commit subject (controls replaced, trimmed, fallback `Build <short>`), 1–512 chars                                                 |
| `publishedAt`   | UTC timestamp `YYYY-MM-DDTHH:MM:SSZ` (optional fractional seconds, max 9 digits)                                                                       |
| `assetName`     | Exactly `nect-svg-desktop.exe`                                                                                                                         |
| `downloadUrl`   | `https://github.com/46slv/Nect/releases/download/latest-main/nect-svg-desktop.exe` (HTTPS, allowlisted host, no credentials/fragment/non-default port) |
| `releaseUrl`    | `https://github.com/46slv/Nect/releases/tag/latest-main` (HTTPS `github.com`, `/46slv/Nect/releases/...` prefix, no query/fragment/port/credentials)   |
| `sha256`        | 64 lowercase hex SHA-256 of the executable                                                                                                             |
| `size`          | Exact executable byte length; `1..=536870912` (512 MiB)                                                                                                |

- The release notes repeat version, full commit, subject, published timestamp, SHA-256 and size. This is a rolling main build, not a signed or version-ordered release channel.

## Release-build detection (PR #368 fix)

`BuildIdentity::compiled` classifies the running app (`is_release_build = true`) only when **all** hold:

1. Native integrity is `verified` (`app_id == "com.nect.svg"` and compiled app version matches the effective Tauri config version).
2. `NECT_BUILD_COMMIT` (embedded by the workflow from `GITHUB_SHA`) is present and is 40 lowercase hex characters.
3. Build flavor is `normal` (not the `recovery-acceptance-test` feature).
4. Asset mode is `static`, determined by the runtime `tauri::is_dev()` decision — **not** the crate's own `custom-protocol` feature, which previously misclassified production EXEs as dev-server builds.
5. Runtime isolation is `ordinary` (no `NECT_SVG_ACCEPTANCE_ROOT` isolated acceptance storage).

Non-release builds (dev server, missing/malformed commit, recovery-acceptance profiles, isolated storage) return `status: "dev_build"` from the update check **without any network request**, and `apply_portable_update` refuses them before download (`reason: "dev-build"`). This is intentional: automatic updates apply only to published `main` builds.

## Check, download, verify and swap

- Renderer API (`portable-updater.js`): `checkForUpdate()` invokes `check_for_update`; `applyPortableUpdate(onProgress)` invokes `apply_portable_update` with a Tauri `Channel<UpdateProgress>`; `openReleasePage(url)` invokes `open_release_page` restricted to Nect release URLs. Browser builds return `unavailable`/`browser` and make no IPC calls.
- Frontend never supplies a URL, checksum or executable path. Native code fetches `https://github.com/46slv/Nect/releases/download/latest-main/latest.json` (max 1 MiB) over HTTPS, validates metadata strictly (`LatestMetadata::parse_strict`) and compares commits:
  - `dev_build` when not a release build (no network);
  - `up_to_date` when `current.commit == latest.commit`;
  - `update_available` when a release build differs from the published commit;
  - `unavailable` with reason `offline`, `not-published` (404), `http-error` or `invalid-metadata` on failures.
- Check result shape: `{ status, current: { version, commit, shortCommit, isReleaseBuild }, latest: LatestMetadata | null, reason?, message? }`.
- Apply (`apply_update_blocking_with_progress`): re-checks release build/current commit, fetches metadata, downloads to the sibling path `<exe>.update-tmp` with a 512 MiB cap and up to 6 HTTPS redirects (only allowlisted hosts: `github.com`, `objects.githubusercontent.com`, `release-assets.githubusercontent.com`), then verifies regular file, non-empty, exact `size`, and exact SHA-256 (`verify_update_file`). Any mismatch deletes only the temporary file; the current executable is untouched.
- Progress events (`UpdateProgress`, camelCase): `{ stage, message, downloaded?, total?, percent? }`. Stages include `downloading` (percent 0–100), `verifying` (`Verifying update size and SHA-256…`), and `restarting` (`Update verified. Restarting Nect…`). The progress channel is throttled to integer percent changes.
- Swap: the verified temp file is installed by a hidden helper copy launched with `--nect-apply-update` after the current process exits. The helper renames the current exe to `<exe>.bak`, moves the temp file into place, launches the new exe and removes the backup on success; failure restores the backup (with retry/backoff) and leaves the previous app. Startup calls `cleanup_update_leftovers` (restores a missing exe from backup if needed, otherwise removes stale `.bak`/`.update-tmp`) and removes its own stale helper copies shortly after launch.
- After the helper is spawned, the backend returns `{ applied: true, status: "restarting", message, releaseUrl: null }`, then exits the app after a short delay (600 ms) so the helper can take over. Failed apply returns `{ applied: false, status, reason, message, releaseUrl }` and the UI keeps the dialog open with a release-page fallback.

### Progress payload example

```json
{
  "stage": "downloading",
  "message": "Downloading update… 50%",
  "downloaded": 512,
  "total": 1024,
  "percent": 50
}
```

## In-app UI and dialog guard

- Desktop startup runs one silent automatic check (`startAutomaticCheck`). Silent failures/up-to-date/dev builds do not open a dialog or raise an error; an available update adds a footer status button `Update available (<short>)` and a **Check for updates** entry in the Project menu. State survives re-renders.
- Manual check from the Project menu, footer button, or Project Manager Updates section: messages are shown in the footer status line; an `update_available` result opens the modal dialog `dialog.portable-update-dialog`.
- Update dialog content is literal DOM (`textContent` only, no HTML injection): heading, Latest build `v<version> (<short>)`, Current build when known, Published timestamp, Latest change subject, dirty-warning note, status output, indeterminate/determinate progress element, and footer buttons **Later**, **Check for updates**, **Open release page**, **Update & Restart**.
  - **Update & Restart** is disabled while checking/applying or when no update is available; **Later** and **Check for updates** are disabled while applying; dialog `cancel`/Escape is ignored while applying.
  - Progress element is visible during apply; it shows the percent for `downloading`, `100` for `restarting`, and indeterminate otherwise. The status output always receives the progress message.
  - Apply failure restores controls, shows the error plus the manual **Open release page** hint, and remembers `releaseUrl` from the failure result when provided. **Open release page** validates the URL in native code before `ShellExecuteW`.
- Apply preconditions and unsaved guard (in order):
  1. `hasPendingEdits()` (`documents.hasPendingEdits() || closeHasPendingEdits()`) is checked before the guard; active edit -> `Finish or cancel the active edit before updating.` and no change.
  2. `guardUnsaved('updating Nect')` runs the existing Save/Discard/Cancel flow. Cancel -> `Update cancelled. Your unsaved changes were kept.` and controls restored.
  3. `hasPendingEdits()` is checked again after the guard (the document may have changed during the dialog).
  4. Recovery is flushed (`recovery.flush()`), then apply begins.
- **`closeHasPendingEdits` exception (PR #368):** the updater's own modal dialog owns its unsaved guard and must not block its own **Update & Restart** button. `main.js` therefore excludes `dialog.portable-update-dialog` from the generic active-dialog check: `dialog[open]:not(.portable-update-dialog)`. Other dialogs (save/discard, text/preset dialogs, etc.) still count as pending edits and block the update. The guard around native close remains unchanged and still refuses closing while pending edits exist.
- Closing the dialog restores focus to the previously focused element; opening/closing refreshes layer-deletion control state.
- **Project Manager integration:** while the manager is visible (`#app` hidden), its sidebar Updates section mirrors updater state (`checking`/`applying`/available short commit), calls `handlePrimaryAction` (open dialog if available, otherwise manual check), and shows update status messages/errors inline. `onStateChange` and `notify` keep the manager and editor footer in sync across show/hide cycles.

## Preserved offline identity and preview contracts

- [offline-update-identity.md](offline-update-identity.md) still owns the read-only `query_build_identity` shape, Build menu provenance display, build-version consistency checks and pure `assessIdentity` / `validateDiscovery` / `validateVersionSet` validators. The production preview provider remains `null`; no fixture, provider setting or preview channel is active in production.
- [preview-update-check.md](preview-update-check.md) owns the offline fixture-only `validatePreviewDiscovery` envelope (`schema: 2`, `expiresAt`, injected clock) and its test client. It has no production entry point and no apply/download capability.
- Network access, URL validation, redirects, checksums and executable swap live only in native code for the rolling portable channel documented above.

## Verification and limits

- `desktop/tests/portable-updater.test.js` — browser-mode inertness, silent automatic check, footer button, manual check/up-to-date/unavailable/dialog, unsaved guard/pending edits, apply failure fallback, progress stages, modal re-check, Project Manager primary action, and release-workflow assertions (fixed `head_sha`, main-only, success gated).
- `desktop/tests/portable-updater.e2e.js` — real Chrome flow with native IPC mock: startup check, Project Manager update button/dialog, Project menu check, dirty-document guard, progress channel values, failure release-page fallback, close-guard interaction, saved project continuation.
- `desktop/src-tauri/src/updater.rs` tests — strict metadata schema/URL/SHA validation, commit comparison, dev-build refusal without download, progress payload, download/verify/swap/rollback, backup/leftover cleanup, helper cleanup, unwritable-folder failure, retry backoff.
- `desktop/src-tauri/src/build_identity.rs` tests — release-build classification requires static asset mode (`!tauri::is_dev()`), verified integrity, valid CI commit, normal flavor and ordinary storage.
- `desktop/tests/update-discovery.test.js`, `desktop/tests/preview-update-check.test.js` — pure identity/discovery/preview validators (unchanged, no production wiring).
- Local unit/DOM/Rust tests and Chrome IPC-mock runs do not establish a real signed release, Windows network download, UAC/antivirus behavior, native dialog or physical restart on a user machine. The first real portable update round-trip remains a separate Windows acceptance step.

## Non-goals

- No installer/MSI/NSIS auto-update, no delta patches, no beta/preview channel, no signing/key custody, no version downgrade/upgrade ordering beyond exact commit comparison, no automatic rollback of user data, no background apply without explicit user action, and no update while an edit is pending.
- No renderer-supplied URLs, checksums, paths or feed overrides; no arbitrary hosts, HTTP or non-default ports; no repository/permission changes.
