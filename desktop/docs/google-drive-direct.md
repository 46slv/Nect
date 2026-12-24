# Google Drive direct storage (Windows)

Direct cloud storage is independent of the existing filesystem Project Manager and remains opt-in. No Google Drive for desktop installation or H: mount is required.

## Owner setup

1. In the dedicated Google Cloud project, enable the **Google Drive API** and **Google Picker API**. Configure the OAuth consent screen for the owner's use, with External / Testing and the owner as test user if appropriate. Create an OAuth **Desktop app** client; download its JSON. No API key, service account, billing change, or unrestricted Drive scope is required.
2. Project Manager → Google Drive (cloud) → **Set Up…**: select the downloaded Desktop OAuth JSON. Nect imports only its installed-client fields into Windows current-user DPAPI-encrypted app settings. The file itself can be kept privately for configuring other authorized PCs; never commit it.
3. Select **Connect**, choose the intended Google account in the system browser, and consent to the per-file scope. After the callback, return to Nect. Testing-mode refresh tokens can expire after seven days; use **Reconnect** if needed.
4. **Open from Drive…** invokes Google's official Desktop Picker. Select one .nect file. The resulting file ID is bound to the editor; the recent list refers to that account's known files only.
5. Ctrl+S saves to that same file ID. **Save As…** retains the existing local save behavior; **Save to Drive…** creates a new file (My Drive root by default, optionally a separately selected folder). New Project → Google Drive (cloud) creates a new cloud project in My Drive. The existing local and synced H: library locations remain available.
6. **Disconnect** revokes the token with Google and clears local session/recent bindings. It does not delete cloud files. If offline, disconnection reports failure; reconnect to revoke, or remove Nect Drive from the Google Account's third-party access page. A connected project is no longer writable through an invalidated binding after disconnect; save a local copy or reopen.

## Data safety

- Native code exclusively handles OAuth and Drive requests; no credentials in JavaScript or repository. The OAuth client must be an installed client; auth/token/revoke endpoints are hardcoded Google HTTPS endpoints. PKCE S256, a single-use random state, an ephemeral 127.0.0.1 callback and the system browser are used. The only requested scope is drive.file, not whole-Drive access. Callback reads are size/time bounded.
- Windows DPAPI protection is per user and settings writes are atomic; isolated acceptance profiles use isolated credentials. The UI exposes only names, recent granted IDs and opaque in-memory document tokens.
- Metadata and download use official Drive API, checking versions before and after reads. If Drive changes the metadata while serving a download, only the complete read is retried (at most four snapshots), never the write. Same-file save verifies the ID and expected strong ETag/version before upload, sends If-Match and verifies the returned ID, new revision and byte-for-byte redownload. Missing strong ETag/version or writability is a refusal, not a blind overwrite.
- All cloud actions are isolated from local filesystem commands and local thumbnail generation. A failed or cancelled write retains the document editor's current binding and dirty edits. Existing recovery autosave and local **Save As…** remain available. Save to Drive creates a fresh ID rather than overwriting by name. If a create's network result is uncertain, inspect the Drive location before retrying to avoid duplicates.
- No background sync, all-Drive scanning, collaboration or blanket account access. Project downloads/uploads are limited to 64 MiB.
- Live verification requires stale If-Match rejection from Google itself. On December 24, 2026 the dedicated client and isolated Windows candidate completed OAuth and OnePick on a disposable project; the live Rust test then confirmed same-ID update, exact re-download, prior strong ETag rejection and unchanged accepted bytes. The initial post-create metadata movement was corrected by bounded read-only retries. The local conditional mock is supplementary, not proof of server-side atomicity.

## Official references

- https://developers.google.com/workspace/drive/picker/guides/desktop-mobile-picker
- https://developers.google.com/identity/protocols/oauth2/native-app
- https://developers.google.com/workspace/drive/api/guides/api-specific-auth
- https://developers.google.com/workspace/drive/api/reference/rest/v2/files/update
- https://developers.google.com/workspace/drive/api/reference/rest/v2/files
- https://developers.google.com/workspace/drive/api/guides/manage-uploads
