// Drive API / OAuth credentials and document bindings remain in the native process.
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use reqwest::blocking::{Client, Response};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{
    collections::HashMap,
    fs,
    io::{Read, Write},
    net::TcpListener,
    path::{Path, PathBuf},
    sync::{Arc, Mutex},
    time::{Duration, Instant},
};
use tauri::{AppHandle, Manager, State};
use url::Url;
const SCOPE: &str = "https://www.googleapis.com/auth/drive.file";
const TOKEN: &str = "https://oauth2.googleapis.com/token";
const AUTH: &str = "https://accounts.google.com/o/oauth2/v2/auth";
const FILES: &str = "https://www.googleapis.com/drive/v2/files";
const UPLOAD: &str = "https://www.googleapis.com/upload/drive/v2/files";
const FIELDS:&str="id,title,etag,version,fileSize,mimeType,labels(trashed),capabilities(canModifyContent,canDownload)";
const MAX: usize = 64 * 1024 * 1024;
type Result<T> = std::result::Result<T, String>;
#[derive(Clone, Deserialize, Serialize)]
struct OAuthClient {
    client_id: String,
    #[serde(default)]
    client_secret: String,
}
#[derive(Clone, Deserialize, Serialize)]
struct Recent {
    id: String,
    name: String,
}
#[derive(Default, Deserialize, Serialize)]
struct Stored {
    client: Option<OAuthClient>,
    refresh: Option<String>,
    account: Option<String>,
    account_label: Option<String>,
    recent: Vec<Recent>,
}
#[derive(Deserialize)]
struct Token {
    access_token: String,
    refresh_token: Option<String>,
    expires_in: Option<u64>,
    scope: Option<String>,
}
struct Access {
    value: String,
    until: Instant,
}
#[derive(Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Meta {
    id: String,
    title: String,
    etag: Option<String>,
    version: Option<String>,
    file_size: Option<String>,
    mime_type: Option<String>,
    labels: Option<Labels>,
    capabilities: Option<Capabilities>,
}
#[derive(Clone, Deserialize)]
struct Labels {
    trashed: Option<bool>,
}
#[derive(Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Capabilities {
    can_modify_content: Option<bool>,
    can_download: Option<bool>,
}
#[derive(Clone)]
struct Binding {
    account: String,
    meta: Meta,
    hash: [u8; 32],
}
#[derive(Default)]
struct Inner {
    loaded: Option<PathBuf>,
    stored: Stored,
    access: Option<Access>,
    bindings: HashMap<String, Binding>,
}
#[derive(Clone, Default)]
pub struct GoogleDrive(Arc<Mutex<Inner>>);
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    available: bool,
    configured: bool,
    connected: bool,
    account_label: Option<String>,
    recent_files: Vec<Recent>,
}
fn random() -> Result<String> {
    let mut b = [0u8; 32];
    getrandom::getrandom(&mut b).map_err(|_| "Secure random unavailable".to_string())?;
    Ok(URL_SAFE_NO_PAD.encode(b))
}
fn client() -> Result<Client> {
    Client::builder()
        .connect_timeout(Duration::from_secs(15))
        .timeout(Duration::from_secs(90))
        .redirect(reqwest::redirect::Policy::none())
        .build()
        .map_err(|_| "Cannot initialize connection".into())
}
fn response(r: std::result::Result<Response, reqwest::Error>) -> Result<Response> {
    let r = r.map_err(|_| {
        "Google Drive connection failed. Edits are retained; check connection before retrying."
            .to_string()
    })?;
    if r.status().is_success() {
        Ok(r)
    } else if matches!(r.status().as_u16(), 409 | 412) {
        Err("Drive conflict: cloud copy changed. Save a copy or reopen.".into())
    } else {
        Err(format!(
            "Google Drive request failed (HTTP {}). Edits are retained.",
            r.status().as_u16()
        ))
    }
}
fn json<T: serde::de::DeserializeOwned>(r: Response) -> Result<T> {
    let mut data = Vec::new();
    r.take(2 * 1024 * 1024 + 1)
        .read_to_end(&mut data)
        .map_err(|_| "Cannot read Google response")?;
    if data.len() > 2 * 1024 * 1024 {
        return Err("Google response too large".into());
    }
    serde_json::from_slice(&data).map_err(|_| "Unexpected Google response".into())
}
fn id(s: &str) -> Result<&str> {
    if s.is_empty()
        || s.len() > 256
        || !s
            .bytes()
            .all(|c| c.is_ascii_alphanumeric() || c == b'-' || c == b'_')
    {
        Err("Invalid Drive file ID".into())
    } else {
        Ok(s)
    }
}
fn name(s: &str) -> Result<String> {
    let s = s.trim();
    if s.is_empty()
        || s.chars().count() > 100
        || s.chars().any(|c| c.is_control() || "/\\".contains(c))
        || s == "."
        || s == ".."
    {
        return Err("Invalid Drive project name".into());
    }
    Ok(if s.to_ascii_lowercase().ends_with(".nect") {
        s.into()
    } else {
        format!("{s}.nect")
    })
}
fn parse_client(data: &[u8]) -> Result<OAuthClient> {
    #[derive(Deserialize)]
    struct Config {
        installed: OAuthClient,
    }
    let c: Config = serde_json::from_slice(data).map_err(|_| {
        "Choose a Desktop OAuth client JSON (not Web or service account).".to_string()
    })?;
    let id = &c.installed.client_id;
    if !id.ends_with(".apps.googleusercontent.com")
        || id.len() > 256
        || !id
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b".-_".contains(&b))
    {
        return Err("Invalid Desktop OAuth client ID".into());
    }
    Ok(c.installed)
}
fn cfg_path(app: &AppHandle) -> Result<PathBuf> {
    let storage = app.state::<crate::acceptance_storage::RunStorage>();
    let root = storage.data_root().map(Ok).unwrap_or_else(|| {
        app.path()
            .app_local_data_dir()
            .map_err(|_| "Cannot locate private application storage".to_string())
    })?;
    Ok(root.join("google-drive-direct-v1.bin"))
}
#[cfg(windows)]
fn crypt(data: &[u8], protect: bool) -> Result<Vec<u8>> {
    use windows_sys::Win32::Foundation::LocalFree;
    use windows_sys::Win32::Security::Cryptography::{
        CryptProtectData, CryptUnprotectData, CRYPTPROTECT_UI_FORBIDDEN, CRYPT_INTEGER_BLOB,
    };
    let input = CRYPT_INTEGER_BLOB {
        cbData: u32::try_from(data.len()).map_err(|_| "Credential data too large")?,
        pbData: data.as_ptr() as *mut u8,
    };
    let mut out: CRYPT_INTEGER_BLOB = unsafe { std::mem::zeroed() };
    let ok = unsafe {
        if protect {
            CryptProtectData(
                &input,
                std::ptr::null(),
                std::ptr::null(),
                std::ptr::null_mut(),
                std::ptr::null(),
                CRYPTPROTECT_UI_FORBIDDEN,
                &mut out,
            )
        } else {
            CryptUnprotectData(
                &input,
                std::ptr::null_mut(),
                std::ptr::null(),
                std::ptr::null_mut(),
                std::ptr::null(),
                CRYPTPROTECT_UI_FORBIDDEN,
                &mut out,
            )
        }
    };
    if ok == 0 {
        return Err("Windows could not protect or unlock credentials for this user".into());
    }
    let result = unsafe { std::slice::from_raw_parts(out.pbData, out.cbData as usize).to_vec() };
    unsafe {
        LocalFree(out.pbData as _);
    }
    Ok(result)
}
#[cfg(not(windows))]
fn crypt(_: &[u8], _: bool) -> Result<Vec<u8>> {
    Err("Windows credential protection unavailable".into())
}
impl Inner {
    fn load(&mut self, p: &Path) -> Result<()> {
        if self.loaded.as_deref() == Some(p) {
            return Ok(());
        }
        self.stored = match fs::read(p) {
            Ok(d) => serde_json::from_slice(&crypt(&d, false)?)
                .map_err(|_| "Cannot read protected Drive settings".to_string())?,
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Stored::default(),
            Err(_) => return Err("Cannot read Drive settings".into()),
        };
        self.loaded = Some(p.to_owned());
        self.access = None;
        self.bindings.clear();
        Ok(())
    }
    fn persist(&self) -> Result<()> {
        let p = self.loaded.as_ref().ok_or("No settings path")?;
        let root = p.parent().ok_or("No settings directory")?;
        fs::create_dir_all(root).map_err(|_| "Cannot create settings directory")?;
        let data = serde_json::to_vec(&self.stored).map_err(|_| "Cannot encode settings")?;
        let encrypted = crypt(&data, true)?;
        let mut f = tempfile::NamedTempFile::new_in(root)
            .map_err(|_| "Cannot create protected settings")?;
        f.write_all(&encrypted)
            .and_then(|_| f.as_file().sync_all())
            .map_err(|_| "Cannot write settings")?;
        f.persist(p).map_err(|_| "Cannot replace settings")?;
        Ok(())
    }
    fn status(&self) -> Status {
        Status {
            available: true,
            configured: self.stored.client.is_some(),
            connected: self.stored.refresh.is_some(),
            account_label: self.stored.account_label.clone(),
            recent_files: self.stored.recent.clone(),
        }
    }
    fn set_access(&mut self, t: &Token) {
        self.access = Some(Access {
            value: t.access_token.clone(),
            until: Instant::now()
                + Duration::from_secs(t.expires_in.unwrap_or(3600).saturating_sub(60)),
        });
    }
    fn access(&mut self, h: &Client) -> Result<String> {
        if let Some(a) = &self.access {
            if a.until > Instant::now() {
                return Ok(a.value.clone());
            }
        }
        let c = self
            .stored
            .client
            .as_ref()
            .ok_or("Import a Desktop OAuth client first")?;
        let refresh = self
            .stored
            .refresh
            .as_ref()
            .ok_or("Connect Google Drive first")?;
        let mut form = vec![
            ("grant_type", "refresh_token"),
            ("client_id", c.client_id.as_str()),
            ("refresh_token", refresh.as_str()),
        ];
        if !c.client_secret.is_empty() {
            form.push(("client_secret", &c.client_secret));
        }
        let r = h
            .post(TOKEN)
            .form(&form)
            .send()
            .map_err(|_| "Cannot reach Google to refresh connection")?;
        if matches!(r.status().as_u16(), 400 | 401) {
            return Err(
                "Google session expired or revoked. Connect again; edits remain unsaved.".into(),
            );
        }
        let t: Token = json(response(Ok(r))?)?;
        scope(&t)?;
        self.set_access(&t);
        Ok(t.access_token)
    }
    fn remember(&mut self, m: &Meta) {
        self.stored.recent.retain(|r| r.id != m.id);
        self.stored.recent.insert(
            0,
            Recent {
                id: m.id.clone(),
                name: m.title.clone(),
            },
        );
        self.stored.recent.truncate(30);
        let _ = self.persist();
    }
    fn bind(&mut self, m: Meta, contents: &str) -> Result<(String, String)> {
        let token = format!("drive:{}", random()?);
        let path = format!("Google Drive / {}", m.title);
        let account = self.stored.account.clone().ok_or("Account unidentified")?;
        self.bindings.insert(
            token.clone(),
            Binding {
                account,
                meta: m.clone(),
                hash: Sha256::digest(contents.as_bytes()).into(),
            },
        );
        self.remember(&m);
        Ok((token, path))
    }
}
fn scope(t: &Token) -> Result<()> {
    if let Some(s) = &t.scope {
        if s.split_whitespace().collect::<Vec<_>>() != vec![SCOPE] {
            return Err("Google authorization did not grant only drive.file".into());
        }
    }
    if t.access_token.is_empty() {
        return Err("Google access token unavailable".into());
    }
    Ok(())
}
#[cfg(windows)]
fn browser(url: &str) -> Result<()> {
    use windows_sys::Win32::UI::Shell::ShellExecuteW;
    let op: Vec<u16> = "open\0".encode_utf16().collect();
    let target: Vec<u16> = url.encode_utf16().chain([0]).collect();
    let r = unsafe {
        ShellExecuteW(
            std::ptr::null_mut(),
            op.as_ptr(),
            target.as_ptr(),
            std::ptr::null(),
            std::ptr::null(),
            1,
        )
    };
    if r as isize <= 32 {
        Err("Could not open system browser".into())
    } else {
        Ok(())
    }
}
#[cfg(not(windows))]
fn browser(_: &str) -> Result<()> {
    Err("System browser unavailable".into())
}
#[derive(PartialEq)]
enum Pick {
    None,
    Document,
    Folder,
}
fn oauth_url(
    c: &OAuthClient,
    redirect: &str,
    state: &str,
    verifier: &str,
    pick: &Pick,
) -> Result<Url> {
    let mut url = Url::parse(AUTH).map_err(|_| "Invalid OAuth endpoint")?;
    let challenge = URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes()));
    let mut q = url.query_pairs_mut();
    q.append_pair("client_id", &c.client_id)
        .append_pair("redirect_uri", redirect)
        .append_pair("response_type", "code")
        .append_pair("scope", SCOPE)
        .append_pair("code_challenge", &challenge)
        .append_pair("code_challenge_method", "S256")
        .append_pair("state", state)
        .append_pair("access_type", "offline")
        .append_pair("prompt", "consent");
    if *pick != Pick::None {
        q.append_pair("trigger_onepick", "true");
        if *pick == Pick::Folder {
            q.append_pair("allow_folder_selection", "true")
                .append_pair("mimetypes", "application/vnd.google-apps.folder");
        }
    }
    drop(q);
    Ok(url)
}
fn callback(line: &str, state: &str) -> Option<Result<(String, Option<String>)>> {
    let mut p = line.split_whitespace();
    if p.next()? != "GET" {
        return None;
    }
    let path = p.next()?;
    if !path.starts_with("/oauth2callback?") {
        return None;
    }
    let url = Url::parse(&format!("http://127.0.0.1{path}")).ok()?;
    let mut q = HashMap::new();
    for (k, v) in url.query_pairs() {
        if q.insert(k.into_owned(), v.into_owned()).is_some() {
            return None;
        }
    }
    if q.get("state").map(String::as_str) != Some(state) {
        return None;
    }
    if q.contains_key("error") {
        return Some(Err("Google authorization cancelled or declined".into()));
    }
    let Some(code) = q.remove("code").filter(|s| !s.is_empty()) else {
        return Some(Err("Authorization code missing".into()));
    };
    Some(Ok((
        code,
        q.remove("picked_file_ids").filter(|s| !s.is_empty()),
    )))
}
fn authorize(h: &Client, c: &OAuthClient, pick: &Pick) -> Result<(Token, Option<String>)> {
    let listener =
        TcpListener::bind(("127.0.0.1", 0)).map_err(|_| "Cannot start OAuth callback")?;
    listener
        .set_nonblocking(true)
        .map_err(|_| "Cannot prepare OAuth callback")?;
    let redirect = format!(
        "http://127.0.0.1:{}/oauth2callback",
        listener
            .local_addr()
            .map_err(|_| "Cannot determine callback port")?
            .port()
    );
    let state = random()?;
    let verifier = random()?;
    browser(oauth_url(c, &redirect, &state, &verifier, pick)?.as_str())?;
    let until = Instant::now() + Duration::from_secs(600);
    let (code, picked) = loop {
        if Instant::now() > until {
            return Err("Google authorization timed out. Try again.".into());
        }
        match listener.accept() {
            Ok((mut s, _)) => {
                let _ = s.set_read_timeout(Some(Duration::from_secs(2)));
                let mut data = Vec::new();
                let mut b = [0u8; 1024];
                while data.len() < 16384 {
                    match s.read(&mut b) {
                        Ok(0) | Err(_) => break,
                        Ok(n) => {
                            data.extend_from_slice(&b[..n]);
                            if data.windows(4).any(|w| w == b"\r\n\r\n") {
                                break;
                            }
                        }
                    }
                }
                let parsed = std::str::from_utf8(&data)
                    .ok()
                    .and_then(|v| v.lines().next())
                    .and_then(|v| callback(v, &state));
                let (status, body) = if parsed.is_some() {
                    (
                        "200 OK",
                        "Return to Nect to see the result. You can close this tab.",
                    )
                } else {
                    ("400 Bad Request", "Not a valid Nect OAuth callback.")
                };
                let _=write!(s,"HTTP/1.1 {status}\r\nContent-Type: text/plain; charset=utf-8\r\nCache-Control: no-store\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",body.len());
                if let Some(parsed) = parsed {
                    break parsed?;
                }
            }
            Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                std::thread::sleep(Duration::from_millis(100))
            }
            Err(_) => return Err("OAuth callback failed".into()),
        }
    };
    let mut form = vec![
        ("grant_type", "authorization_code"),
        ("client_id", c.client_id.as_str()),
        ("code", &code),
        ("redirect_uri", &redirect),
        ("code_verifier", &verifier),
    ];
    if !c.client_secret.is_empty() {
        form.push(("client_secret", &c.client_secret));
    }
    let t: Token = json(response(h.post(TOKEN).form(&form).send())?)?;
    if t.scope.is_none() {
        return Err("Google did not confirm drive.file scope".into());
    }
    scope(&t)?;
    Ok((t, picked))
}
fn choose(i: &mut Inner, h: &Client, pick: Pick) -> Result<Option<String>> {
    let c = i
        .stored
        .client
        .clone()
        .ok_or("Import a Desktop OAuth client first")?;
    let (t, picked) = authorize(h, &c, &pick)?;
    #[derive(Deserialize)]
    struct About {
        user: User,
    }
    #[derive(Deserialize)]
    #[serde(rename_all = "camelCase")]
    struct User {
        permission_id: String,
        display_name: Option<String>,
    }
    let about: About = json(response(
        h.get("https://www.googleapis.com/drive/v3/about")
            .bearer_auth(&t.access_token)
            .query(&[("fields", "user(permissionId,displayName)")])
            .send(),
    )?)?;
    if i.stored
        .account
        .as_ref()
        .is_some_and(|a| a != &about.user.permission_id)
    {
        return Err(
            "Different Google account selected. Use the connected account or disconnect first."
                .into(),
        );
    }
    let refresh = t
        .refresh_token
        .clone()
        .or_else(|| i.stored.refresh.clone())
        .ok_or("Google did not return offline access; reconnect and grant consent.")?;
    i.stored.account = Some(about.user.permission_id);
    i.stored.account_label = about.user.display_name;
    i.stored.refresh = Some(refresh);
    i.set_access(&t);
    i.persist()?;
    match picked {
        Some(s) => {
            id(&s)?;
            Ok(Some(s))
        }
        None => Ok(None),
    }
}
fn metadata(h: &Client, a: &str, f: &str) -> Result<Meta> {
    let m: Meta = json(response(
        h.get(format!("{FILES}/{}", id(f)?))
            .bearer_auth(a)
            .query(&[("supportsAllDrives", "true"), ("fields", FIELDS)])
            .send(),
    )?)?;
    if m.id != f || m.labels.as_ref().and_then(|l| l.trashed) == Some(true) {
        return Err("Drive file trashed or unavailable".into());
    }
    Ok(m)
}
fn version(m: &Meta) -> Result<(&str, &str)> {
    let e = m
        .etag
        .as_deref()
        .filter(|s| s.starts_with('"') && s.ends_with('"') && s.len() > 2)
        .ok_or("Drive did not provide strong ETag; unsafe overwrite refused")?;
    let v = m
        .version
        .as_deref()
        .filter(|s| !s.is_empty())
        .ok_or("Drive version unavailable")?;
    Ok((e, v))
}
fn valid(m: &Meta) -> Result<()> {
    if !m.title.to_ascii_lowercase().ends_with(".nect")
        || m.mime_type
            .as_deref()
            .is_some_and(|s| s.starts_with("application/vnd.google-apps."))
    {
        return Err("Choose a .nect file, not a folder or Google document.".into());
    }
    if m.capabilities.as_ref().and_then(|c| c.can_download) == Some(false) {
        return Err("This project cannot be downloaded".into());
    }
    if m.file_size
        .as_deref()
        .and_then(|s| s.parse::<usize>().ok())
        .is_some_and(|n| n > MAX)
    {
        return Err("Project exceeds 64 MiB limit".into());
    }
    version(m)?;
    Ok(())
}
fn download_snapshot(h: &Client, a: &str, m: &Meta) -> Result<Option<String>> {
    valid(m)?;
    let r = response(
        h.get(format!(
            "https://www.googleapis.com/drive/v3/files/{}",
            id(&m.id)?
        ))
        .bearer_auth(a)
        .query(&[("alt", "media"), ("supportsAllDrives", "true")])
        .send(),
    )?;
    let mut b = Vec::new();
    r.take((MAX + 1) as u64)
        .read_to_end(&mut b)
        .map_err(|_| "Cannot download project")?;
    if b.len() > MAX {
        return Err("Project exceeds 64 MiB limit".into());
    }
    let after = metadata(h, a, &m.id)?;
    if version(&after)? != version(m)? {
        return Ok(None);
    }
    String::from_utf8(b)
        .map(Some)
        .map_err(|_| "Project is not UTF-8".into())
}
// A just-created/updated Drive item can receive an additional server metadata
// revision while its contents are being downloaded. Never repeat a write here:
// reacquire metadata and re-download the complete file, requiring a stable
// version and ETag around the read. A stable but different byte stream fails.
fn stable_download(h: &Client, a: &str, f: &str) -> Result<(Meta, String)> {
    for attempt in 0..4 {
        let m = metadata(h, a, f)?;
        if let Some(contents) = download_snapshot(h, a, &m)? {
            return Ok((m, contents));
        }
        if attempt < 3 {
            std::thread::sleep(Duration::from_millis(400 * (1 << attempt)));
        }
    }
    Err("Drive project changed repeatedly during download. Open again; edits are retained.".into())
}
fn open(i: &mut Inner, h: &Client, f: &str) -> Result<(String, String, String)> {
    let a = i.access(h)?;
    let (m, contents) = stable_download(h, &a, f)?;
    let (t, p) = i.bind(m, &contents)?;
    Ok((t, p, contents))
}
fn verify(h: &Client, a: &str, f: &str, contents: &str) -> Result<Meta> {
    let (m, downloaded) = stable_download(h, a, f)?;
    if downloaded != contents {
        return Err("Cloud write could not be verified; edits retained.".into());
    }
    Ok(m)
}
fn valid_contents(s: &str) -> Result<()> {
    if s.is_empty() || s.len() > MAX {
        Err("Project is empty or exceeds 64 MiB limit".into())
    } else {
        Ok(())
    }
}
// The stale version is also enforced by the server, not just a check followed by a write.
fn conditional_upload(
    h: &Client,
    a: &str,
    url: &str,
    expected_id: &str,
    etag: &str,
    contents: &str,
) -> Result<()> {
    let r = response(
        h.put(url)
            .bearer_auth(a)
            .query(&[
                ("uploadType", "media"),
                ("supportsAllDrives", "true"),
                ("fields", "id"),
            ])
            .header("If-Match", etag)
            .header("Content-Type", "application/octet-stream")
            .body(contents.to_owned())
            .send(),
    )?;
    let updated: serde_json::Value = json(r)?;
    if updated["id"].as_str() != Some(expected_id) {
        return Err("Unexpected cloud file ID; edits retained.".into());
    }
    Ok(())
}
fn existing(i: &mut Inner, h: &Client, token: &str, contents: &str) -> Result<(String, String)> {
    valid_contents(contents)?;
    let b = i
        .bindings
        .get(token)
        .ok_or("Drive binding expired; reopen or Save a Copy.")?
        .clone();
    if i.stored.account.as_deref() != Some(b.account.as_str()) {
        return Err("Drive account changed. Save a local copy.".into());
    }
    let a = i.access(h)?;
    let current = metadata(h, &a, &b.meta.id)?;
    let (etag, v) = version(&b.meta)?;
    if version(&current)? != (etag, v) {
        return Err("Drive conflict: cloud copy changed. Save a copy or reopen.".into());
    }
    let content_hash: [u8; 32] = Sha256::digest(contents.as_bytes()).into();
    if b.hash == content_hash {
        return Ok((
            token.to_owned(),
            format!("Google Drive / {}", current.title),
        ));
    }
    if current
        .capabilities
        .as_ref()
        .and_then(|c| c.can_modify_content)
        != Some(true)
    {
        return Err("Drive file not writable. Save a new copy.".into());
    }
    conditional_upload(
        h,
        &a,
        &format!("{UPLOAD}/{}", id(&b.meta.id)?),
        &b.meta.id,
        etag,
        contents,
    )?;
    let m = verify(h, &a, &b.meta.id, contents)?;
    if version(&m)?.1 == v {
        return Err("New cloud revision not confirmed; edits retained.".into());
    }
    let path = format!("Google Drive / {}", m.title);
    i.bindings.insert(
        token.to_owned(),
        Binding {
            account: b.account,
            meta: m.clone(),
            hash: content_hash,
        },
    );
    i.remember(&m);
    Ok((token.to_owned(), path))
}
fn create(
    i: &mut Inner,
    h: &Client,
    title: &str,
    contents: &str,
    folder: bool,
) -> Result<Option<(String, String)>> {
    valid_contents(contents)?;
    let title = name(title)?;
    let parent = if folder {
        let Some(id) = choose(i, h, Pick::Folder)? else {
            return Ok(None);
        };
        Some(id)
    } else {
        None
    };
    let a = i.access(h)?;
    if let Some(f) = &parent {
        if metadata(h, &a, f)?.mime_type.as_deref() != Some("application/vnd.google-apps.folder") {
            return Err("Choose a Google Drive folder".into());
        }
    }
    let mut meta = serde_json::json!({"title":title,"mimeType":"application/octet-stream"});
    if let Some(f) = parent {
        meta["parents"] = serde_json::json!([{"id":f}]);
    }
    let boundary = format!("nect-drive-{}", random()?);
    let body=format!("--{boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{meta}\r\n--{boundary}\r\nContent-Type: application/octet-stream\r\n\r\n{contents}\r\n--{boundary}--\r\n");
    let result: serde_json::Value = json(response(
        h.post(UPLOAD)
            .bearer_auth(&a)
            .query(&[
                ("uploadType", "multipart"),
                ("supportsAllDrives", "true"),
                ("fields", "id"),
            ])
            .header(
                "Content-Type",
                format!("multipart/related; boundary={boundary}"),
            )
            .body(body)
            .send(),
    )?)?;
    let f = result["id"].as_str().ok_or("New file ID not confirmed")?;
    let m = verify(h, &a, f, contents)
        .map_err(|e| format!("{e} New Drive file may exist; check before retrying."))?;
    Ok(Some(i.bind(m, contents)?))
}
async fn run<T: Send + 'static>(
    app: AppHandle,
    state: GoogleDrive,
    f: impl FnOnce(&mut Inner) -> Result<T> + Send + 'static,
) -> Result<T> {
    let path = cfg_path(&app)?;
    tauri::async_runtime::spawn_blocking(move || {
        let mut i = state
            .0
            .try_lock()
            .map_err(|_| "Another Google Drive action is in progress")?;
        i.load(&path)?;
        f(&mut i)
    })
    .await
    .map_err(|_| "Google Drive worker failed".to_string())?
}
#[tauri::command]
pub async fn drive_get_state(app: AppHandle, state: State<'_, GoogleDrive>) -> Result<Status> {
    if !cfg!(windows) {
        return Ok(Status {
            available: false,
            configured: false,
            connected: false,
            account_label: None,
            recent_files: vec![],
        });
    }
    run(app, state.inner().clone(), |i| Ok(i.status())).await
}
#[tauri::command]
pub async fn drive_import_client(
    app: AppHandle,
    window: tauri::WebviewWindow,
    state: State<'_, GoogleDrive>,
) -> Result<bool> {
    run(app, state.inner().clone(), move |i| {
        if i.stored.refresh.is_some() {
            return Err("Disconnect Google Drive before changing OAuth clients".into());
        }
        let Some(p) = rfd::FileDialog::new()
            .set_parent(&window)
            .add_filter("Desktop OAuth client JSON", &["json"])
            .pick_file()
        else {
            return Ok(false);
        };
        let mut d = Vec::new();
        fs::File::open(p)
            .map_err(|_| "Cannot read OAuth client JSON")?
            .take(65537)
            .read_to_end(&mut d)
            .map_err(|_| "Cannot read OAuth client JSON")?;
        if d.len() > 65536 {
            return Err("OAuth client JSON too large".into());
        }
        i.stored.client = Some(parse_client(&d)?);
        i.persist()?;
        Ok(true)
    })
    .await
}
#[tauri::command]
pub async fn drive_connect(app: AppHandle, state: State<'_, GoogleDrive>) -> Result<Status> {
    run(app, state.inner().clone(), |i| {
        choose(i, &client()?, Pick::None)?;
        Ok(i.status())
    })
    .await
}
#[tauri::command]
pub async fn drive_disconnect(app: AppHandle, state: State<'_, GoogleDrive>) -> Result<Status> {
    run(app, state.inner().clone(), |i| {
        if let Some(t) = &i.stored.refresh {
            let r = client()?
                .post("https://oauth2.googleapis.com/revoke")
                .form(&[("token", t)])
                .send()
                .map_err(|_| "Cannot reach Google to revoke access; still connected")?;
            if !r.status().is_success() {
                let status = r.status().as_u16();
                let e: serde_json::Value = json(r)?;
                if status != 400 || e["error"] != "invalid_token" {
                    return Err("Could not revoke access; still connected".into());
                }
            }
        }
        i.stored.refresh = None;
        i.stored.account = None;
        i.stored.account_label = None;
        i.stored.recent.clear();
        i.access = None;
        i.bindings.clear();
        i.persist()?;
        Ok(i.status())
    })
    .await
}
#[tauri::command]
pub async fn drive_open_picker(
    app: AppHandle,
    state: State<'_, GoogleDrive>,
) -> Result<Option<(String, String, String)>> {
    run(app, state.inner().clone(), |i| {
        let h = client()?;
        let Some(f) = choose(i, &h, Pick::Document)? else {
            return Ok(None);
        };
        open(i, &h, &f).map(Some)
    })
    .await
}
#[tauri::command]
pub async fn drive_open_recent(
    app: AppHandle,
    state: State<'_, GoogleDrive>,
    id: String,
) -> Result<(String, String, String)> {
    run(app, state.inner().clone(), move |i| {
        if !i.stored.recent.iter().any(|r| r.id == id) {
            return Err("File is not in this account's recent projects".into());
        }
        open(i, &client()?, &id)
    })
    .await
}
#[tauri::command]
pub async fn drive_save(
    app: AppHandle,
    state: State<'_, GoogleDrive>,
    token: String,
    contents: String,
    operation: u64,
) -> Result<(String, String, u64)> {
    run(app, state.inner().clone(), move |i| {
        let (t, p) = existing(i, &client()?, &token, &contents)?;
        Ok((t, p, operation))
    })
    .await
}
#[tauri::command]
pub async fn drive_save_as(
    app: AppHandle,
    state: State<'_, GoogleDrive>,
    name: String,
    contents: String,
    choose_folder: bool,
    operation: u64,
) -> Result<Option<(String, String, u64)>> {
    run(app, state.inner().clone(), move |i| {
        Ok(create(i, &client()?, &name, &contents, choose_folder)?.map(|(t, p)| (t, p, operation)))
    })
    .await
}
#[tauri::command]
pub async fn drive_release(
    app: AppHandle,
    state: State<'_, GoogleDrive>,
    token: String,
) -> Result<()> {
    run(app, state.inner().clone(), move |i| {
        i.bindings.remove(&token);
        Ok(())
    })
    .await
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn callback_identity() {
        assert!(callback("GET /oauth2callback?state=no&code=x HTTP/1.1", "yes").is_none());
        assert!(callback(
            "GET /oauth2callback?state=yes&state=no&code=x HTTP/1.1",
            "yes"
        )
        .is_none());
        assert!(matches!(
            callback(
                "GET /oauth2callback?state=yes&code=x&picked_file_ids=file_1 HTTP/1.1",
                "yes"
            ),
            Some(Ok((_, Some(_))))
        ));
        assert!(id("a,b").is_err());
    }
    #[test]
    fn oauth_pkce() {
        let c = OAuthClient {
            client_id: "test.apps.googleusercontent.com".into(),
            client_secret: "secret".into(),
        };
        let u = oauth_url(
            &c,
            "http://127.0.0.1:9999/oauth2callback",
            "state",
            "verifier",
            &Pick::Document,
        )
        .unwrap();
        let q = u.query_pairs().into_owned().collect::<HashMap<_, _>>();
        assert_eq!(q["scope"], SCOPE);
        assert_eq!(q["trigger_onepick"], "true");
        assert_eq!(q["code_challenge_method"], "S256");
        assert_eq!(
            q["code_challenge"],
            URL_SAFE_NO_PAD.encode(Sha256::digest(b"verifier"))
        );
        assert!(!u.as_str().contains("secret"));
    }
    #[test]
    fn client_name() {
        assert!(parse_client(br#"{"web":{"client_id":"a.apps.googleusercontent.com"}}"#).is_err());
        assert!(
            parse_client(br#"{"installed":{"client_id":"a.apps.googleusercontent.com"}}"#).is_ok()
        );
        assert!(name("../foo").is_err());
        assert_eq!(name("A").unwrap(), "A.nect");
    }
    #[test]
    fn weak_etag() {
        let m: Meta = serde_json::from_str(
            r#"{"id":"abc","title":"a.nect","etag":"W/\"123\"","version":"1"}"#,
        )
        .unwrap();
        assert!(version(&m).is_err());
    }
    #[test]
    fn conditional_update_sends_exact_etag_and_refuses_precondition_failure() {
        let listener = TcpListener::bind(("127.0.0.1", 0)).unwrap();
        let url = format!(
            "http://127.0.0.1:{}/files/fixture",
            listener.local_addr().unwrap().port()
        );
        let server = std::thread::spawn(move || {
            let (mut stream, _) = listener.accept().unwrap();
            stream
                .set_read_timeout(Some(Duration::from_secs(5)))
                .unwrap();
            let mut data = Vec::new();
            let mut chunk = [0u8; 1024];
            while !data.windows(4).any(|w| w == b"\r\n\r\n") {
                let n = stream.read(&mut chunk).unwrap();
                assert!(n > 0);
                data.extend_from_slice(&chunk[..n]);
            }
            let header = String::from_utf8_lossy(&data);
            assert!(header.starts_with(
                "PUT /files/fixture?uploadType=media&supportsAllDrives=true&fields=id HTTP/1.1"
            ));
            assert!(header
                .to_ascii_lowercase()
                .contains("if-match: \"old-etag\""));
            write!(stream,"HTTP/1.1 412 Precondition Failed\r\nContent-Length: 0\r\nConnection: close\r\n\r\n").unwrap();
        });
        let h = client().unwrap();
        let error = conditional_upload(
            &h,
            "fixture-token",
            &url,
            "fixture",
            "\"old-etag\"",
            "fixture data",
        )
        .unwrap_err();
        assert!(error.contains("Drive conflict"));
        server.join().unwrap();
    }
    #[cfg(windows)]
    #[test]
    #[ignore = "requires owner-approved OAuth in a closed isolated acceptance candidate"]
    fn live_google_stale_etag_disposable_only() {
        let root = PathBuf::from(
            std::env::var_os("NECT_DRIVE_LIVE_TEST_PROFILE")
                .expect("isolated candidate profile required"),
        );
        let root = root.canonicalize().expect("isolated candidate profile");
        assert!(root
            .file_name()
            .and_then(|s| s.to_str())
            .is_some_and(|s| s.starts_with("nect-svg-acceptance-")));
        let settings = root.join("google-drive-direct-v1.bin");
        assert!(settings.is_file());
        let h = client().unwrap();
        let mut i = Inner::default();
        i.load(&settings).expect("isolated settings available");
        assert!(
            i.stored.refresh.is_some(),
            "owner-authorized connection is required"
        );
        let title = format!("Nect cloud concurrency QA {}", &random().unwrap()[..10]);
        let first = r#"{"fixture":"Nect disposable cloud QA","revision":1}"#;
        let second = r#"{"fixture":"Nect disposable cloud QA","revision":2}"#;
        let rejected = r#"{"fixture":"Nect disposable cloud QA","revision":3}"#;
        let (token, _) = create(&mut i, &h, &title, first, false)
            .expect("create disposable fixture")
            .unwrap();
        let stale = i.bindings.get(&token).unwrap().meta.clone();
        let fixture_id = stale.id.clone();
        let a = i.access(&h).unwrap();
        println!("Created disposable fixture: {title}.nect");
        let (same_token, _) =
            existing(&mut i, &h, &token, second).expect("same-ID save & download verification");
        assert_eq!(same_token, token);
        let fresh = i.bindings.get(&token).unwrap().meta.clone();
        assert_eq!(fresh.id, fixture_id);
        assert_ne!(version(&fresh).unwrap(), version(&stale).unwrap());
        let stale_result = conditional_upload(
            &h,
            &a,
            &format!("{UPLOAD}/{}", id(&fixture_id).unwrap()),
            &fixture_id,
            version(&stale).unwrap().0,
            rejected,
        );
        let (_, bytes) = stable_download(&h, &a, &fixture_id).unwrap();
        // Only this disposable fixture may ever receive a deliberately stale write.
        assert!(
            matches!(stale_result,Err(ref e) if e.contains("Drive conflict")),
            "Google's actual stale If-Match was not rejected; do not release"
        );
        assert_eq!(
            bytes, second,
            "The fixture's accepted content changed unexpectedly"
        );
        println!("PASS actual Google Drive: same ID, new revision, exact download, stale If-Match rejected, accepted bytes retained");
    }
    #[cfg(windows)]
    #[test]
    fn dpapi_roundtrip() {
        let bytes = b"test-secret";
        let enc = crypt(bytes, true).unwrap();
        assert_ne!(enc, bytes);
        assert_eq!(crypt(&enc, false).unwrap(), bytes);
    }
}
