//! Project library: registered project folders, default save location, recent
//! projects, local thumbnail cache and the allowlist for path-based project
//! commands. Project bytes still flow through `RunStorage`; text content stays
//! in JS.
//!
//! Google Drive for Desktop mounts (`H:\`, `My Drive`, shared drives) and the
//! files below them can carry reparse-point attributes. This module therefore
//! never rejects reparse points or checks final handle names for library
//! folders/files. Containment is enforced with canonical paths and strict
//! relative-component validation instead.
use crate::{
    acceptance_storage::RunStorage,
    document_storage::Documents,
    file_association::FileAssociationStatus,
    fs_resilience::{
        atomic_write, create_new_atomic, read_bytes_if_exists, remove_retry, rename_retry,
    },
};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{
    collections::HashSet,
    fs, io,
    path::{Component, Path, PathBuf},
    sync::Mutex,
    time::{SystemTime, UNIX_EPOCH},
};

pub const MAX_PROJECT_BYTES: usize = 50_000_000;
pub const MAX_THUMBNAIL_BYTES: usize = 512 * 1024;
pub const MAX_LIBRARY_ENTRIES: usize = 500;
const MAX_RECENT_FILES: usize = 30;
const MAX_NAME_CHARS: usize = 100;
const MAX_LOCATION_NAME_CHARS: usize = 120;
const CONFIG_FILE_NAME: &str = "project-library-v1.json";
const THUMBNAILS_DIR_NAME: &str = "thumbnails-v1";
const DEFAULT_PROJECTS_DIR_NAME: &str = "Nect Projects";

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum LocationKind {
    Local,
    GoogleDrive,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Location {
    pub id: String,
    pub name: String,
    pub path: String,
    pub kind: LocationKind,
    pub added_at_ms: u64,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecentFile {
    pub path: String,
    pub name: String,
    pub updated_at_ms: u64,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct LibraryConfig {
    pub version: u32,
    pub default_location_id: Option<String>,
    pub locations: Vec<Location>,
    pub recent_files: Vec<RecentFile>,
    /// Whether the standard Documents library was either created or already
    /// decided against on an earlier run. Explicit removal keeps this true so
    /// the folder is not silently re-registered on the next launch.
    #[serde(default)]
    pub default_location_initialized: bool,
}

impl Default for LibraryConfig {
    fn default() -> Self {
        Self {
            version: 1,
            default_location_id: None,
            locations: Vec::new(),
            recent_files: Vec::new(),
            default_location_initialized: false,
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LibraryState {
    pub default_location_id: Option<String>,
    pub locations: Vec<Location>,
    pub recent_files: Vec<RecentFile>,
    pub file_association: FileAssociationStatus,
    pub startup_open_path: Option<String>,
    /// Standard Documents library path for UI guidance and manual restore.
    pub suggested_default_path: Option<String>,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FolderEntry {
    pub name: String,
    pub relative_path: String,
    pub modified_at_ms: u64,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectEntry {
    pub name: String,
    pub file_name: String,
    pub path: String,
    pub relative_path: String,
    pub ext: String,
    pub size: u64,
    pub modified_at_ms: u64,
    pub thumbnail_data_url: Option<String>,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LibraryListing {
    pub folders: Vec<FolderEntry>,
    pub files: Vec<ProjectEntry>,
}

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64
}

fn modified_ms(metadata: &fs::Metadata) -> u64 {
    metadata
        .modified()
        .ok()
        .and_then(|modified| modified.duration_since(UNIX_EPOCH).ok())
        .map(|duration| duration.as_millis() as u64)
        .unwrap_or(0)
}

/// Removes a Win32 `\\?\` verbatim prefix for display and stable hashing.
pub(crate) fn plain_path(path: &Path) -> PathBuf {
    #[cfg(windows)]
    {
        let text = path.to_string_lossy();
        if let Some(rest) = text.strip_prefix("\\\\?\\UNC\\") {
            return PathBuf::from(format!("\\\\{rest}"));
        }
        if let Some(rest) = text.strip_prefix("\\\\?\\") {
            return PathBuf::from(rest);
        }
    }
    path.to_path_buf()
}

/// Case-folded identity for Windows paths so allowlists and bindings compare
/// the same file regardless of drive-letter or directory casing.
pub(crate) fn path_identity(path: &Path) -> String {
    let text = plain_path(path).to_string_lossy().replace('/', "\\");
    if cfg!(windows) {
        text.to_ascii_lowercase()
    } else {
        text
    }
}

fn component_key(component: Component<'_>) -> String {
    let text = plain_path(Path::new(component.as_os_str()))
        .to_string_lossy()
        .replace('/', "\\");
    if cfg!(windows) {
        text.to_ascii_lowercase()
    } else {
        text
    }
}

/// Component-wise containment check. Prevents `C:\library-other` from matching
/// `C:\library` and folds case on Windows.
fn path_within(root: &Path, candidate: &Path) -> bool {
    let root: Vec<String> = plain_path(root).components().map(component_key).collect();
    let candidate: Vec<String> = plain_path(candidate)
        .components()
        .map(component_key)
        .collect();
    root.len() <= candidate.len()
        && root
            .iter()
            .zip(candidate.iter())
            .all(|(left, right)| left == right)
}

fn canonical_existing(path: &Path) -> Result<PathBuf, String> {
    fs::canonicalize(path)
        .map(|resolved| plain_path(&resolved))
        .map_err(|error| error.to_string())
}

fn is_already_exists(error: &io::Error) -> bool {
    error.kind() == io::ErrorKind::AlreadyExists
        || matches!(error.raw_os_error(), Some(80) | Some(183))
}

fn volume_root(path: &Path) -> PathBuf {
    let mut root = PathBuf::new();
    for component in path.components() {
        match component {
            Component::Prefix(_) => root.push(component.as_os_str()),
            Component::RootDir => {
                root.push(component.as_os_str());
                return root;
            }
            _ => break,
        }
    }
    root
}

#[cfg(windows)]
fn volume_name_for(path: &Path) -> Option<String> {
    #[link(name = "kernel32")]
    extern "system" {
        fn GetVolumeInformationW(
            root: *const u16,
            volume_name: *mut u16,
            volume_name_size: u32,
            serial: *mut u32,
            max_component: *mut u32,
            flags: *mut u32,
            file_system: *mut u16,
            file_system_size: u32,
        ) -> i32;
    }
    let root = volume_root(path);
    if root.as_os_str().is_empty() {
        return None;
    }
    let wide: Vec<u16> = root
        .to_string_lossy()
        .encode_utf16()
        .chain(std::iter::once(0))
        .collect();
    let mut name = vec![0u16; 261];
    let ok = unsafe {
        GetVolumeInformationW(
            wide.as_ptr(),
            name.as_mut_ptr(),
            name.len() as u32,
            std::ptr::null_mut(),
            std::ptr::null_mut(),
            std::ptr::null_mut(),
            std::ptr::null_mut(),
            0,
        )
    };
    if ok == 0 {
        return None;
    }
    let length = name.iter().position(|value| *value == 0).unwrap_or(0);
    if length == 0 {
        None
    } else {
        Some(String::from_utf16_lossy(&name[..length]))
    }
}

#[cfg(not(windows))]
fn volume_name_for(_path: &Path) -> Option<String> {
    None
}

/// Google Drive for Desktop mounts are labeled `Google Drive` or use
/// `My Drive` / `マイドライブ` / shared-drive folder names.
pub fn classify_location_kind(path: &Path, volume_name: Option<&str>) -> LocationKind {
    let text = plain_path(path).to_string_lossy().to_lowercase();
    let markers = [
        "google drive",
        "マイドライブ",
        "my drive",
        "共有ドライブ",
        "shared drives",
    ];
    if markers.iter().any(|marker| text.contains(marker))
        || volume_name.is_some_and(|name| name.trim().eq_ignore_ascii_case("Google Drive"))
    {
        LocationKind::GoogleDrive
    } else {
        LocationKind::Local
    }
}

fn file_extension_kind(path: &Path) -> Option<&'static str> {
    let extension = path.extension()?.to_str()?;
    if extension.eq_ignore_ascii_case("nect") {
        Some("nect")
    } else if extension.eq_ignore_ascii_case("json") {
        Some("json")
    } else {
        None
    }
}

fn project_display_name(path: &Path) -> String {
    path.file_stem()
        .and_then(|stem| stem.to_str())
        .filter(|stem| !stem.is_empty())
        .or_else(|| path.file_name().and_then(|name| name.to_str()))
        .unwrap_or("Untitled")
        .to_string()
}

fn valid_component(value: &str) -> bool {
    if value.is_empty() || value.len() > 200 || value.trim() != value {
        return false;
    }
    if value == "." || value == ".." || value.ends_with(['.', ' ']) {
        return false;
    }
    if value
        .chars()
        .any(|character| character.is_control() || "<>:\"/\\|?*".contains(character))
    {
        return false;
    }
    let stem = value
        .split('.')
        .next()
        .unwrap_or("")
        .trim_end_matches(' ')
        .to_ascii_uppercase();
    let reserved = ["CON", "PRN", "AUX", "NUL", "CONIN$", "CONOUT$"];
    let port = stem
        .strip_prefix("COM")
        .or_else(|| stem.strip_prefix("LPT"));
    !reserved.contains(&stem.as_str())
        && !port.is_some_and(|rest| rest.len() == 1 && "123456789".contains(rest))
}

fn normalize_subpath(subpath: Option<&str>) -> Result<Vec<String>, String> {
    let Some(raw) = subpath else {
        return Ok(Vec::new());
    };
    if raw.contains('\0') {
        return Err("Invalid folder path".into());
    }
    let mut parts = Vec::new();
    for segment in raw.replace('\\', "/").split('/') {
        if segment.is_empty() {
            continue;
        }
        if !valid_component(segment) {
            return Err("Invalid folder path".into());
        }
        parts.push(segment.to_string());
    }
    Ok(parts)
}

fn join_relative(parts: &[String], name: &str) -> String {
    let mut pieces: Vec<&str> = parts.iter().map(String::as_str).collect();
    pieces.push(name);
    pieces.join("/")
}

fn strip_matching_extension<'a>(name: &'a str, extension: &str) -> &'a str {
    let trimmed = name.trim();
    let suffix = format!(".{extension}");
    let boundary = trimmed.len().saturating_sub(suffix.len());
    if trimmed.len() > suffix.len()
        && trimmed.is_char_boundary(boundary)
        && trimmed[boundary..].eq_ignore_ascii_case(&suffix)
    {
        &trimmed[..boundary]
    } else {
        trimmed
    }
}

/// Replaces characters Windows forbids in file/folder names, trims trailing
/// dots and spaces, avoids reserved device names and bounds the length.
fn sanitize_name(raw: &str, fallback: &str) -> String {
    let mut cleaned = String::new();
    for character in raw.trim().chars() {
        if character.is_control() || "<>:\"/\\|?*".contains(character) {
            cleaned.push('_');
        } else {
            cleaned.push(character);
        }
    }
    let mut cleaned = cleaned
        .trim_matches(|character: char| character == '.' || character == ' ' || character == '\t')
        .to_string();
    if cleaned.is_empty() {
        cleaned = fallback.to_string();
    }
    let stem = cleaned
        .split('.')
        .next()
        .unwrap_or("")
        .trim_end_matches(' ')
        .to_ascii_uppercase();
    let reserved = ["CON", "PRN", "AUX", "NUL", "CONIN$", "CONOUT$"];
    let port = stem
        .strip_prefix("COM")
        .or_else(|| stem.strip_prefix("LPT"));
    if reserved.contains(&stem.as_str())
        || port.is_some_and(|rest| rest.len() == 1 && "123456789".contains(rest))
    {
        match cleaned.find('.') {
            Some(index) => cleaned.insert(index, '_'),
            None => cleaned.push('_'),
        }
    }
    let limited: String = cleaned.chars().take(MAX_NAME_CHARS).collect();
    let limited = limited
        .trim_end_matches(|character: char| character == '.' || character == ' ')
        .to_string();
    if limited.is_empty() {
        fallback.to_string()
    } else {
        limited
    }
}

fn is_temp_entry_name(name: &str) -> bool {
    let lowered = name.to_ascii_lowercase();
    name.starts_with('.')
        || name.starts_with('~')
        || lowered.ends_with(".tmp")
        || lowered.ends_with(".temp")
        || lowered.ends_with(".bak")
        || lowered.ends_with(".crdownload")
        || lowered.ends_with(".part")
}

/// SHA-256 over the lowercased, backslash-normalized absolute path.
pub fn thumbnail_key(path: &Path) -> String {
    let normalized = plain_path(path)
        .to_string_lossy()
        .replace('/', "\\")
        .to_lowercase();
    let digest = Sha256::digest(normalized.as_bytes());
    digest.iter().map(|byte| format!("{byte:02x}")).collect()
}

pub fn base64_encode(bytes: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut encoded = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let first = chunk[0] as u32;
        let second = *chunk.get(1).unwrap_or(&0) as u32;
        let third = *chunk.get(2).unwrap_or(&0) as u32;
        let triple = (first << 16) | (second << 8) | third;
        encoded.push(TABLE[((triple >> 18) & 63) as usize] as char);
        encoded.push(TABLE[((triple >> 12) & 63) as usize] as char);
        encoded.push(if chunk.len() > 1 {
            TABLE[((triple >> 6) & 63) as usize] as char
        } else {
            '='
        });
        encoded.push(if chunk.len() > 2 {
            TABLE[(triple & 63) as usize] as char
        } else {
            '='
        });
    }
    encoded
}

fn svg_data_url(svg: &str) -> String {
    format!(
        "data:image/svg+xml;base64,{}",
        base64_encode(svg.as_bytes())
    )
}

fn validate_thumbnail_svg(svg: &str) -> Result<(), String> {
    if svg.len() > MAX_THUMBNAIL_BYTES {
        return Err("Thumbnail must be SVG markup under 512 KB".into());
    }
    if !svg.trim_start().starts_with("<svg") {
        return Err("Thumbnail must be SVG markup".into());
    }
    Ok(())
}

pub struct LibraryCore {
    config_path: PathBuf,
    thumbs_dir: PathBuf,
    config: LibraryConfig,
    approved_paths: HashSet<String>,
    startup_open_path: Option<String>,
    default_project_root: Option<PathBuf>,
    sequence: u64,
}

impl LibraryCore {
    /// Opens the library with the OS Documents directory as the standard
    /// project folder parent. `None` disables automatic library creation so
    /// tests and environments without a resolvable Documents folder never
    /// guess at, or write to, a user profile location.
    pub fn open_with_default_project_root(
        root: PathBuf,
        default_project_root: Option<PathBuf>,
    ) -> Result<Self, String> {
        fs::create_dir_all(&root).map_err(|error| error.to_string())?;
        let config_path = root.join(CONFIG_FILE_NAME);
        let thumbs_dir = root.join(THUMBNAILS_DIR_NAME);
        let config = match fs::read_to_string(&config_path) {
            Ok(text) => {
                let config: LibraryConfig = serde_json::from_str(&text)
                    .map_err(|error| format!("Project library settings are unreadable: {error}"))?;
                if config.version != 1 {
                    return Err(format!(
                        "Unsupported project library version {}",
                        config.version
                    ));
                }
                config
            }
            Err(error) if error.kind() == io::ErrorKind::NotFound => LibraryConfig::default(),
            Err(error) => return Err(error.to_string()),
        };
        Ok(Self {
            config_path,
            thumbs_dir,
            config,
            approved_paths: HashSet::new(),
            startup_open_path: None,
            default_project_root,
            sequence: 0,
        })
    }

    fn standard_projects_dir(&self) -> Option<PathBuf> {
        self.default_project_root
            .as_ref()
            .map(|root| root.join(DEFAULT_PROJECTS_DIR_NAME))
    }

    fn save_config(&self) -> Result<(), String> {
        if let Some(parent) = self.config_path.parent() {
            fs::create_dir_all(parent).map_err(|error| error.to_string())?;
        }
        let text = serde_json::to_string_pretty(&self.config).map_err(|error| error.to_string())?;
        atomic_write(&self.config_path, text.as_bytes())
    }

    pub fn state_with(&self, association: FileAssociationStatus) -> LibraryState {
        LibraryState {
            default_location_id: self.config.default_location_id.clone(),
            locations: self.config.locations.clone(),
            recent_files: self.config.recent_files.clone(),
            file_association: association,
            startup_open_path: self.startup_open_path.clone(),
            suggested_default_path: self
                .standard_projects_dir()
                .map(|path| path.to_string_lossy().into_owned()),
        }
    }

    /// First-run behaviour: when no location has ever been registered, create
    /// and register the standard Documents library. Existing custom libraries
    /// stay untouched and explicit removals are not undone on a later launch.
    fn auto_initialize_default_location(&mut self) -> Result<(), String> {
        if self.config.default_location_initialized {
            return Ok(());
        }
        if !self.config.locations.is_empty() || self.standard_projects_dir().is_none() {
            // Either the user already has libraries, or no Documents folder is
            // resolvable. Remember the decision when we can so removing every
            // later location does not silently reintroduce the standard one.
            if !self.config.locations.is_empty() {
                self.config.default_location_initialized = true;
                self.save_config()?;
            }
            return Ok(());
        }
        // A failure to create the standard folder must not hide the manager or
        // the existing Choose Project Folder path; it can retry on a later load.
        let _ = self.ensure_default_location();
        Ok(())
    }

    /// Opens or creates the standard Documents library and makes it the
    /// default. Existing registrations of the same path are reused.
    fn ensure_default_location(&mut self) -> Result<Location, String> {
        let path = self
            .standard_projects_dir()
            .ok_or_else(|| "The standard Documents folder is not available".to_string())?;
        fs::create_dir_all(&path)
            .map_err(|error| format!("Could not create the default project folder: {error}"))?;
        let canonical = canonical_existing(&path)?;
        let identity = path_identity(&canonical);
        let existing = self
            .config
            .locations
            .iter()
            .find(|location| {
                let stored = Path::new(&location.path);
                path_identity(stored) == identity
                    || canonical_existing(stored)
                        .is_ok_and(|resolved| path_identity(&resolved) == identity)
            })
            .cloned();
        let location = match existing {
            Some(location) => location,
            None => self.add_location(&path)?,
        };
        self.config.default_location_id = Some(location.id.clone());
        self.config.default_location_initialized = true;
        self.save_config()?;
        Ok(location)
    }

    pub fn state_with_auto_init(&mut self, association: FileAssociationStatus) -> LibraryState {
        let _ = self.auto_initialize_default_location();
        self.state_with(association)
    }

    fn location(&self, id: &str) -> Result<Location, String> {
        self.config
            .locations
            .iter()
            .find(|location| location.id == id)
            .cloned()
            .ok_or_else(|| "Unknown project folder".to_string())
    }

    fn default_location(&self) -> Option<Location> {
        let id = self.config.default_location_id.as_deref()?;
        self.config
            .locations
            .iter()
            .find(|location| location.id == id)
            .cloned()
    }

    pub fn default_location_dir(&self) -> Option<PathBuf> {
        let location = self.default_location()?;
        let path = PathBuf::from(&location.path);
        path.is_dir().then_some(path)
    }

    fn next_location_id(&mut self, path: &Path) -> String {
        loop {
            self.sequence += 1;
            let seed = format!("{}|{}|{}", path_identity(path), now_ms(), self.sequence);
            let digest = Sha256::digest(seed.as_bytes());
            let id: String = digest[..8]
                .iter()
                .map(|byte| format!("{byte:02x}"))
                .collect();
            if !self
                .config
                .locations
                .iter()
                .any(|location| location.id == id)
            {
                return id;
            }
        }
    }

    fn add_location(&mut self, path: &Path) -> Result<Location, String> {
        let metadata =
            fs::metadata(path).map_err(|_| "Project folder is not available".to_string())?;
        if !metadata.is_dir() {
            return Err("Project folder is not available".into());
        }
        let canonical = canonical_existing(path)?;
        let identity = path_identity(&canonical);
        if let Some(existing) = self
            .config
            .locations
            .iter()
            .find(|location| path_identity(Path::new(&location.path)) == identity)
        {
            return Ok(existing.clone());
        }
        let name = canonical
            .file_name()
            .and_then(|name| name.to_str())
            .filter(|name| !name.is_empty())
            .map(str::to_owned)
            .unwrap_or_else(|| {
                canonical
                    .to_string_lossy()
                    .trim_end_matches('\\')
                    .to_owned()
            });
        let display = canonical.to_string_lossy().into_owned();
        let kind = classify_location_kind(&canonical, volume_name_for(&canonical).as_deref());
        let id = self.next_location_id(&canonical);
        let location = Location {
            id: id.clone(),
            name,
            path: display,
            kind,
            added_at_ms: now_ms(),
        };
        self.config.locations.push(location.clone());
        self.config.default_location_initialized = true;
        if self.config.default_location_id.is_none() {
            self.config.default_location_id = Some(id);
        }
        self.save_config()?;
        Ok(location)
    }

    fn set_default_location(&mut self, id: &str) -> Result<(), String> {
        self.location(id)?;
        self.config.default_location_id = Some(id.to_string());
        self.save_config()
    }

    fn rename_location(&mut self, id: &str, name: &str) -> Result<Location, String> {
        let name = name.trim();
        if name.is_empty()
            || name.chars().count() > MAX_LOCATION_NAME_CHARS
            || name.chars().any(char::is_control)
        {
            return Err("Enter a folder name of 1 to 120 characters".into());
        }
        let location = self
            .config
            .locations
            .iter_mut()
            .find(|location| location.id == id)
            .ok_or_else(|| "Unknown project folder".to_string())?;
        location.name = name.to_string();
        let updated = location.clone();
        self.save_config()?;
        Ok(updated)
    }

    fn remove_location(&mut self, id: &str) -> Result<(), String> {
        let index = self
            .config
            .locations
            .iter()
            .position(|location| location.id == id)
            .ok_or_else(|| "Unknown project folder".to_string())?;
        self.config.locations.remove(index);
        if self.config.default_location_id.as_deref() == Some(id) {
            self.config.default_location_id = self
                .config
                .locations
                .get(index)
                .map(|location| location.id.clone());
        }
        // An explicit removal is final: never restore the standard library
        // automatically on a later launch.
        self.config.default_location_initialized = true;
        self.save_config()
    }

    fn resolve_subdir(
        &self,
        location: &Location,
        subpath: Option<&str>,
    ) -> Result<(PathBuf, Vec<String>), String> {
        let root = PathBuf::from(&location.path);
        let metadata =
            fs::metadata(&root).map_err(|_| "Project folder is not available".to_string())?;
        if !metadata.is_dir() {
            return Err("Project folder is not available".into());
        }
        let parts = normalize_subpath(subpath)?;
        if parts.is_empty() {
            return Ok((root, parts));
        }
        let mut current = root.clone();
        for part in &parts {
            current.push(part);
        }
        let canonical = match fs::canonicalize(&current) {
            Ok(resolved) => plain_path(&resolved),
            Err(_) => return Err("Folder is not available".into()),
        };
        if !path_within(&root, &canonical) || !canonical.is_dir() {
            return Err("Folder is outside the project library".into());
        }
        Ok((canonical, parts))
    }

    fn location_project(&self, path: &Path) -> Result<(Location, PathBuf), String> {
        if file_extension_kind(path).is_none() {
            return Err("Only .nect and .json project files are supported".into());
        }
        let metadata =
            fs::metadata(path).map_err(|_| "Project file is not available".to_string())?;
        if !metadata.is_file() {
            return Err("Project file is not available".into());
        }
        let canonical = canonical_existing(path)?;
        if file_extension_kind(&canonical).is_none() {
            return Err("Only .nect and .json project files are supported".into());
        }
        let location = self
            .config
            .locations
            .iter()
            .find(|location| path_within(Path::new(&location.path), &canonical))
            .cloned()
            .ok_or_else(|| "Project is outside the registered project folders".to_string())?;
        Ok((location, canonical))
    }

    /// Any real project file inside a registered location, a recent project,
    /// or a path explicitly handed in by CLI/single-instance startup.
    fn allowed_open_file(&self, path: &Path) -> Result<PathBuf, String> {
        if file_extension_kind(path).is_none() {
            return Err("Only .nect and .json project files can be opened".into());
        }
        let metadata =
            fs::metadata(path).map_err(|_| "Project file is not available".to_string())?;
        if !metadata.is_file() {
            return Err("Project file is not available".into());
        }
        let canonical = canonical_existing(path)?;
        if file_extension_kind(&canonical).is_none() {
            return Err("Only .nect and .json project files can be opened".into());
        }
        let identity = path_identity(&canonical);
        let in_location = self
            .config
            .locations
            .iter()
            .any(|location| path_within(Path::new(&location.path), &canonical));
        let in_recent = self
            .config
            .recent_files
            .iter()
            .any(|entry| path_identity(Path::new(&entry.path)) == identity);
        let approved = self.approved_paths.contains(&identity);
        let pending = self
            .startup_open_path
            .as_deref()
            .is_some_and(|entry| path_identity(Path::new(entry)) == identity);
        if in_location || in_recent || approved || pending {
            Ok(canonical)
        } else {
            Err("Project is outside the registered project folders".into())
        }
    }

    fn record_recent(&mut self, path: &Path) -> Result<(), String> {
        let canonical = canonical_existing(path).unwrap_or_else(|_| plain_path(path));
        let display = canonical.to_string_lossy().into_owned();
        let identity = path_identity(&canonical);
        let name = project_display_name(&canonical);
        self.config
            .recent_files
            .retain(|entry| path_identity(Path::new(&entry.path)) != identity);
        self.config.recent_files.insert(
            0,
            RecentFile {
                path: display,
                name,
                updated_at_ms: now_ms(),
            },
        );
        self.config.recent_files.truncate(MAX_RECENT_FILES);
        self.save_config()
    }

    fn offer_external_path(&mut self, path: &Path) -> Result<Option<String>, String> {
        if file_extension_kind(path).is_none() {
            return Err("Only .nect and .json project files can be opened".into());
        }
        let metadata =
            fs::metadata(path).map_err(|_| "Project file is not available".to_string())?;
        if !metadata.is_file() {
            return Err("Project file is not available".into());
        }
        let canonical = canonical_existing(path)?;
        let display = canonical.to_string_lossy().into_owned();
        self.approved_paths.insert(path_identity(&canonical));
        self.startup_open_path = Some(display.clone());
        Ok(Some(display))
    }

    fn take_startup_open_file(&mut self) -> Option<String> {
        // The approved set is intentionally kept so a frontend that consumes
        // the path can follow up with `open_project_from_path`.
        self.startup_open_path.take()
    }

    fn thumbnail_path(&self, project: &Path) -> PathBuf {
        self.thumbs_dir
            .join(format!("{}.svg", thumbnail_key(project)))
    }

    fn fresh_thumbnail_svg(&self, project: &Path) -> Option<String> {
        let cache = self.thumbnail_path(project);
        let cache_metadata = fs::metadata(&cache).ok()?;
        if let (Ok(cached), Ok(project_modified)) = (
            cache_metadata.modified(),
            fs::metadata(project).and_then(|metadata| metadata.modified()),
        ) {
            if cached < project_modified {
                return None;
            }
        }
        let bytes = fs::read(&cache).ok()?;
        String::from_utf8(bytes).ok()
    }

    fn save_thumbnail(&self, path: &Path, svg_markup: &str) -> Result<(), String> {
        validate_thumbnail_svg(svg_markup)?;
        let canonical = self.allowed_open_file(path)?;
        fs::create_dir_all(&self.thumbs_dir).map_err(|error| error.to_string())?;
        atomic_write(&self.thumbnail_path(&canonical), svg_markup.as_bytes())
    }

    fn create_folder(
        &mut self,
        location_id: &str,
        subpath: Option<&str>,
        folder_name: &str,
    ) -> Result<FolderEntry, String> {
        let location = self.location(location_id)?;
        let (directory, parts) = self.resolve_subdir(&location, subpath)?;
        let raw = folder_name.trim();
        if raw.is_empty() {
            return Err("Enter a folder name".into());
        }
        let name = sanitize_name(raw, "");
        if name.is_empty() {
            return Err("Enter a folder name".into());
        }
        let target = directory.join(&name);
        if target.exists() {
            return Err("A folder with that name already exists".into());
        }
        fs::create_dir(&target).map_err(|error| error.to_string())?;
        let canonical = canonical_existing(&target).unwrap_or_else(|_| plain_path(&target));
        if !path_within(Path::new(&location.path), &canonical) {
            let _ = fs::remove_dir(&target);
            return Err("Folder is outside the project library".into());
        }
        let metadata = fs::metadata(&canonical).map_err(|error| error.to_string())?;
        Ok(FolderEntry {
            name: name.clone(),
            relative_path: join_relative(&parts, &name),
            modified_at_ms: modified_ms(&metadata),
        })
    }

    fn list_entries(
        &self,
        location_id: &str,
        subpath: Option<&str>,
    ) -> Result<LibraryListing, String> {
        let location = self.location(location_id)?;
        let (directory, parts) = self.resolve_subdir(&location, subpath)?;
        let root = PathBuf::from(&location.path);
        let mut folders = Vec::new();
        let mut files = Vec::new();
        let mut total = 0usize;
        let entries = match fs::read_dir(&directory) {
            Ok(entries) => entries,
            Err(_) => return Err("Folder is not available".into()),
        };
        for entry in entries.flatten() {
            if total >= MAX_LIBRARY_ENTRIES {
                break;
            }
            let file_name = entry.file_name();
            let Some(file_name) = file_name.to_str() else {
                continue;
            };
            if is_temp_entry_name(file_name) {
                continue;
            }
            let metadata = match entry.metadata() {
                Ok(metadata) => metadata,
                Err(_) => continue,
            };
            let path = entry.path();
            if metadata.is_dir() {
                let canonical = match fs::canonicalize(&path) {
                    Ok(resolved) => plain_path(&resolved),
                    Err(_) => continue,
                };
                if !path_within(&root, &canonical) {
                    continue;
                }
                folders.push(FolderEntry {
                    name: file_name.to_string(),
                    relative_path: join_relative(&parts, file_name),
                    modified_at_ms: modified_ms(&metadata),
                });
                total += 1;
            } else if metadata.is_file() {
                let Some(extension) = file_extension_kind(Path::new(file_name)) else {
                    continue;
                };
                let canonical = canonical_existing(&path).unwrap_or_else(|_| plain_path(&path));
                if !path_within(&root, &canonical) {
                    continue;
                }
                files.push(ProjectEntry {
                    name: project_display_name(&canonical),
                    file_name: file_name.to_string(),
                    path: canonical.to_string_lossy().into_owned(),
                    relative_path: join_relative(&parts, file_name),
                    ext: extension.to_string(),
                    size: metadata.len(),
                    modified_at_ms: modified_ms(&metadata),
                    thumbnail_data_url: self
                        .fresh_thumbnail_svg(&canonical)
                        .map(|svg| svg_data_url(&svg)),
                });
                total += 1;
            }
        }
        folders.sort_by(|left, right| {
            left.name
                .to_lowercase()
                .cmp(&right.name.to_lowercase())
                .then_with(|| left.name.cmp(&right.name))
        });
        files.sort_by(|left, right| {
            left.name
                .to_lowercase()
                .cmp(&right.name.to_lowercase())
                .then_with(|| left.file_name.cmp(&right.file_name))
        });
        Ok(LibraryListing { folders, files })
    }

    fn create_project(
        &mut self,
        location_id: Option<&str>,
        subpath: Option<&str>,
        project_name: &str,
        contents: &str,
        docs: &Documents,
    ) -> Result<(String, String), String> {
        if contents.len() > MAX_PROJECT_BYTES {
            return Err("Project exceeds 50 MB".into());
        }
        let location = match location_id {
            Some(id) => self.location(id)?,
            None => self
                .default_location()
                .ok_or_else(|| "Choose a default project folder first".to_string())?,
        };
        let (directory, _) = self.resolve_subdir(&location, subpath)?;
        let stem = sanitize_name(strip_matching_extension(project_name, "nect"), "Untitled");
        let bytes = contents.as_bytes();
        let mut chosen: Option<PathBuf> = None;
        for index in 1..=999 {
            let file_name = if index == 1 {
                format!("{stem}.nect")
            } else {
                format!("{stem} ({index}).nect")
            };
            let candidate = directory.join(&file_name);
            if candidate.exists() {
                continue;
            }
            match create_new_atomic(&candidate, bytes) {
                Ok(()) => {
                    chosen = Some(candidate);
                    break;
                }
                Err(error) if is_already_exists(&error) => continue,
                Err(error) => return Err(error.to_string()),
            }
        }
        let path = chosen.ok_or_else(|| "Too many projects with that name".to_string())?;
        let canonical = canonical_existing(&path).unwrap_or_else(|_| plain_path(&path));
        if !path_within(Path::new(&location.path), &canonical) {
            let _ = fs::remove_file(&path);
            return Err("Project is outside the registered project folders".into());
        }
        let display = canonical.to_string_lossy().into_owned();
        let token = docs
            .0
            .lock()
            .map_err(|_| "File binding unavailable".to_string())?
            .bind(canonical.clone(), bytes.to_vec());
        self.record_recent(&canonical)?;
        Ok((token, display))
    }

    fn open_project(
        &mut self,
        path: &Path,
        storage: &RunStorage,
        docs: &Documents,
    ) -> Result<(String, String, String), String> {
        let canonical = self.allowed_open_file(path)?;
        let contents = storage.read_project(&canonical)?;
        let token = docs
            .0
            .lock()
            .map_err(|_| "File binding unavailable".to_string())?
            .bind(canonical.clone(), contents.as_bytes().to_vec());
        let display = canonical.to_string_lossy().into_owned();
        self.record_recent(&canonical)?;
        Ok((token, display, contents))
    }

    fn rename_project(
        &mut self,
        path: &Path,
        new_name: &str,
        docs: &Documents,
    ) -> Result<String, String> {
        let (_, canonical) = self.location_project(path)?;
        let extension = file_extension_kind(&canonical)
            .ok_or_else(|| "Only .nect and .json project files are supported".to_string())?;
        let stem = sanitize_name(strip_matching_extension(new_name, extension), "Untitled");
        let parent = canonical
            .parent()
            .ok_or_else(|| "Invalid project location".to_string())?;
        let target = parent.join(format!("{stem}.{extension}"));
        if path_identity(&canonical) == path_identity(&target) {
            return Ok(canonical.to_string_lossy().into_owned());
        }
        if target.exists() {
            return Err("A project with that name already exists".into());
        }
        rename_retry(&canonical, &target)?;
        let renamed = canonical_existing(&target).unwrap_or_else(|_| plain_path(&target));
        {
            let mut bindings = docs
                .0
                .lock()
                .map_err(|_| "File binding unavailable".to_string())?;
            bindings.rebind_path(&canonical, &renamed);
        }
        let old_thumb = self.thumbnail_path(&canonical);
        let new_thumb = self.thumbnail_path(&renamed);
        if old_thumb.exists() {
            let _ = fs::create_dir_all(&self.thumbs_dir);
            let _ = fs::remove_file(&new_thumb);
            if rename_retry(&old_thumb, &new_thumb).is_err() {
                let _ = fs::remove_file(&old_thumb);
            }
        }
        let old_identity = path_identity(&canonical);
        let new_identity = path_identity(&renamed);
        let new_display = renamed.to_string_lossy().into_owned();
        let new_display_name = project_display_name(&renamed);
        let mut recent_changed = false;
        for entry in &mut self.config.recent_files {
            if path_identity(Path::new(&entry.path)) == old_identity {
                entry.path = new_display.clone();
                entry.name = new_display_name.clone();
                entry.updated_at_ms = now_ms();
                recent_changed = true;
            }
        }
        if self.approved_paths.remove(&old_identity) {
            self.approved_paths.insert(new_identity);
        }
        if self
            .startup_open_path
            .as_deref()
            .is_some_and(|entry| path_identity(Path::new(entry)) == old_identity)
        {
            self.startup_open_path = Some(new_display.clone());
        }
        if recent_changed {
            self.save_config()?;
        }
        Ok(new_display)
    }

    fn duplicate_project(&mut self, path: &Path) -> Result<String, String> {
        let (_, canonical) = self.location_project(path)?;
        let extension = file_extension_kind(&canonical)
            .ok_or_else(|| "Only .nect and .json project files are supported".to_string())?;
        let stem = project_display_name(&canonical);
        let parent = canonical
            .parent()
            .ok_or_else(|| "Invalid project location".to_string())?;
        let bytes = match read_bytes_if_exists(&canonical, MAX_PROJECT_BYTES as u64)
            .map_err(|error| error.to_string())?
        {
            Some(bytes) if bytes.len() <= MAX_PROJECT_BYTES => bytes,
            Some(_) => return Err("Project exceeds 50 MB".into()),
            None => return Err("Project file is not available".into()),
        };
        let mut chosen: Option<PathBuf> = None;
        for index in 1..=999 {
            let file_name = if index == 1 {
                format!("{stem} copy.{extension}")
            } else {
                format!("{stem} copy {index}.{extension}")
            };
            let candidate = parent.join(&file_name);
            if candidate.exists() {
                continue;
            }
            match create_new_atomic(&candidate, &bytes) {
                Ok(()) => {
                    chosen = Some(candidate);
                    break;
                }
                Err(error) if is_already_exists(&error) => continue,
                Err(error) => return Err(error.to_string()),
            }
        }
        let new_path = chosen.ok_or_else(|| "Too many copies of that project".to_string())?;
        let canonical_new = canonical_existing(&new_path).unwrap_or_else(|_| plain_path(&new_path));
        if let Some(svg) = self.fresh_thumbnail_svg(&canonical) {
            let _ = fs::create_dir_all(&self.thumbs_dir);
            let _ = atomic_write(&self.thumbnail_path(&canonical_new), svg.as_bytes());
        }
        Ok(canonical_new.to_string_lossy().into_owned())
    }

    fn delete_project(&mut self, path: &Path, docs: &Documents) -> Result<(), String> {
        let (_, canonical) = self.location_project(path)?;
        let identity = path_identity(&canonical);
        let bound = docs
            .0
            .lock()
            .map_err(|_| "File binding unavailable".to_string())?
            .has_path(&canonical);
        if bound {
            return Err("Close or release this project before deleting it".into());
        }
        remove_retry(&canonical)?;
        let _ = fs::remove_file(self.thumbnail_path(&canonical));
        let before = self.config.recent_files.len();
        self.config
            .recent_files
            .retain(|entry| path_identity(Path::new(&entry.path)) != identity);
        self.approved_paths.remove(&identity);
        if self
            .startup_open_path
            .as_deref()
            .is_some_and(|entry| path_identity(Path::new(entry)) == identity)
        {
            self.startup_open_path = None;
        }
        if self.config.recent_files.len() != before {
            self.save_config()?;
        }
        Ok(())
    }

    fn reveal_path(&self, path: &Path) -> Result<PathBuf, String> {
        let canonical = canonical_existing(path)?;
        let identity = path_identity(&canonical);
        let in_location = self
            .config
            .locations
            .iter()
            .any(|location| path_within(Path::new(&location.path), &canonical));
        let in_recent = self
            .config
            .recent_files
            .iter()
            .any(|entry| path_identity(Path::new(&entry.path)) == identity);
        if in_location || in_recent {
            Ok(canonical)
        } else {
            Err("Reveal is limited to registered project folders and recent projects".into())
        }
    }
}

#[derive(Default)]
pub struct ProjectLibrary(pub Mutex<Option<Result<LibraryCore, String>>>);

impl ProjectLibrary {
    pub fn initialize_with_default_root(
        &self,
        root: Result<PathBuf, String>,
        default_project_root: Option<PathBuf>,
    ) {
        if let Ok(mut state) = self.0.lock() {
            *state = Some(root.and_then(|root| {
                LibraryCore::open_with_default_project_root(root, default_project_root)
            }));
        }
    }

    fn access<T>(
        &self,
        operation: impl FnOnce(&mut LibraryCore) -> Result<T, String>,
    ) -> Result<T, String> {
        let mut state = self
            .0
            .lock()
            .map_err(|_| "Project library is busy".to_string())?;
        match state.as_mut().ok_or("Project library is not initialized")? {
            Ok(core) => operation(core),
            Err(error) => Err(error.clone()),
        }
    }

    pub fn record_recent(&self, path: &Path) -> Result<(), String> {
        self.access(|core| core.record_recent(path))
    }

    pub fn offer_external_path(&self, path: &Path) -> Result<Option<String>, String> {
        self.access(|core| core.offer_external_path(path))
    }

    pub fn default_location_dir(&self) -> Option<PathBuf> {
        self.access(|core| Ok(core.default_location_dir()))
            .ok()
            .flatten()
    }

    pub fn state_with(&self, association: FileAssociationStatus) -> Result<LibraryState, String> {
        self.access(|core| Ok(core.state_with_auto_init(association)))
    }

    pub fn ensure_default_location(&self) -> Result<Location, String> {
        self.access(|core| core.ensure_default_location())
    }
}

#[tauri::command]
pub fn get_project_library_state(
    library: tauri::State<'_, ProjectLibrary>,
) -> Result<LibraryState, String> {
    library.state_with(crate::file_association::current_status())
}

#[tauri::command]
pub fn ensure_default_project_location(
    library: tauri::State<'_, ProjectLibrary>,
) -> Result<Location, String> {
    library.ensure_default_location()
}

#[tauri::command]
pub fn pick_and_add_project_location(
    window: tauri::WebviewWindow,
    library: tauri::State<'_, ProjectLibrary>,
    storage: tauri::State<'_, RunStorage>,
) -> Result<Option<Location>, String> {
    let Some(path) = storage.dialog(&window).pick_folder() else {
        return Ok(None);
    };
    library.access(|core| core.add_location(&path).map(Some))
}

#[tauri::command]
pub fn set_default_project_location(
    id: String,
    library: tauri::State<'_, ProjectLibrary>,
) -> Result<(), String> {
    library.access(|core| core.set_default_location(&id))
}

#[tauri::command]
pub fn rename_project_location(
    id: String,
    name: String,
    library: tauri::State<'_, ProjectLibrary>,
) -> Result<Location, String> {
    library.access(|core| core.rename_location(&id, &name))
}

#[tauri::command]
pub fn remove_project_location(
    id: String,
    library: tauri::State<'_, ProjectLibrary>,
) -> Result<(), String> {
    library.access(|core| core.remove_location(&id))
}

#[tauri::command]
pub fn list_library_entries(
    location_id: String,
    subpath: Option<String>,
    library: tauri::State<'_, ProjectLibrary>,
) -> Result<LibraryListing, String> {
    library.access(|core| core.list_entries(&location_id, subpath.as_deref()))
}

#[tauri::command]
pub fn create_library_folder(
    location_id: String,
    subpath: Option<String>,
    folder_name: String,
    library: tauri::State<'_, ProjectLibrary>,
) -> Result<FolderEntry, String> {
    library.access(|core| core.create_folder(&location_id, subpath.as_deref(), &folder_name))
}

#[tauri::command]
pub fn create_project_in_library(
    location_id: Option<String>,
    subpath: Option<String>,
    project_name: String,
    contents: String,
    library: tauri::State<'_, ProjectLibrary>,
    docs: tauri::State<'_, Documents>,
) -> Result<(String, String), String> {
    library.access(|core| {
        core.create_project(
            location_id.as_deref(),
            subpath.as_deref(),
            &project_name,
            &contents,
            &docs,
        )
    })
}

#[tauri::command]
pub fn open_project_from_path(
    path: String,
    library: tauri::State<'_, ProjectLibrary>,
    storage: tauri::State<'_, RunStorage>,
    docs: tauri::State<'_, Documents>,
) -> Result<(String, String, String), String> {
    library.access(|core| core.open_project(Path::new(&path), &storage, &docs))
}

#[tauri::command]
pub fn rename_library_project(
    path: String,
    new_name: String,
    library: tauri::State<'_, ProjectLibrary>,
    docs: tauri::State<'_, Documents>,
) -> Result<String, String> {
    library.access(|core| core.rename_project(Path::new(&path), &new_name, &docs))
}

#[tauri::command]
pub fn duplicate_library_project(
    path: String,
    library: tauri::State<'_, ProjectLibrary>,
) -> Result<String, String> {
    library.access(|core| core.duplicate_project(Path::new(&path)))
}

#[tauri::command]
pub fn delete_library_project(
    path: String,
    library: tauri::State<'_, ProjectLibrary>,
    docs: tauri::State<'_, Documents>,
) -> Result<(), String> {
    library.access(|core| core.delete_project(Path::new(&path), &docs))
}

#[tauri::command]
pub fn reveal_in_explorer(
    path: String,
    library: tauri::State<'_, ProjectLibrary>,
) -> Result<(), String> {
    let canonical = library.access(|core| core.reveal_path(Path::new(&path)))?;
    #[cfg(windows)]
    {
        let argument = format!("/select,{}", plain_path(&canonical).to_string_lossy());
        std::process::Command::new("explorer.exe")
            .arg(argument)
            .spawn()
            .map_err(|error| error.to_string())?;
        Ok(())
    }
    #[cfg(not(windows))]
    {
        let _ = canonical;
        Err("Reveal in Explorer is supported on Windows only".into())
    }
}

#[tauri::command]
pub fn save_project_thumbnail(
    path: String,
    svg_markup: String,
    library: tauri::State<'_, ProjectLibrary>,
) -> Result<(), String> {
    library.access(|core| core.save_thumbnail(Path::new(&path), &svg_markup))
}

#[tauri::command]
pub fn consume_startup_open_file(
    library: tauri::State<'_, ProjectLibrary>,
) -> Result<Option<String>, String> {
    library.access(|core| Ok(core.take_startup_open_file()))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::Duration;

    struct Fixture {
        _base: tempfile::TempDir,
        app_root: PathBuf,
        library_dir: PathBuf,
        outside_dir: PathBuf,
        core: LibraryCore,
        docs: Documents,
    }

    fn fixture() -> Fixture {
        let base = tempfile::tempdir().unwrap();
        // Windows CI runners expose TEMP through an 8.3 short name (`RUNNER~1`),
        // while `fs::canonicalize` resolves the same folder to the long form
        // (`runneradmin`). Build the fixture paths from the canonical base so
        // assertions compare against the paths the library actually returns.
        let base_dir = canonical_existing(base.path()).unwrap();
        let app_root = base_dir.join("appdata");
        let library_dir = base_dir.join("library");
        let outside_dir = base_dir.join("outside");
        fs::create_dir_all(&library_dir).unwrap();
        fs::create_dir_all(&outside_dir).unwrap();
        let core = LibraryCore::open_with_default_project_root(app_root.clone(), None).unwrap();
        Fixture {
            _base: base,
            app_root,
            library_dir,
            outside_dir,
            core,
            docs: Documents::default(),
        }
    }

    fn association() -> FileAssociationStatus {
        FileAssociationStatus {
            registered: true,
            registered_command: Some(r#""C:\Nect\Nect SVG.exe" "%1""#.into()),
            current_exe: r"C:\Nect\Nect SVG.exe".into(),
            matches_current_exe: true,
        }
    }

    fn bound_path(docs: &Documents, token: &str) -> Option<PathBuf> {
        docs.0
            .lock()
            .unwrap()
            .bound_path(token)
            .map(Path::to_path_buf)
    }

    fn release_token(docs: &Documents, token: &str) {
        docs.0.lock().unwrap().release(token);
    }

    #[test]
    fn settings_persist_and_restore_with_schema_fields() {
        let mut f = fixture();
        let second_dir = f.library_dir.join("second");
        fs::create_dir_all(&second_dir).unwrap();
        let first = f.core.add_location(&f.library_dir).unwrap();
        assert_eq!(
            f.core.config.default_location_id.as_deref(),
            Some(first.id.as_str())
        );
        assert_eq!(first.kind, LocationKind::Local);
        let second = f.core.add_location(&second_dir).unwrap();
        assert_ne!(first.id, second.id);
        f.core.set_default_location(&second.id).unwrap();
        let renamed = f
            .core
            .rename_location(&second.id, "  Client work  ")
            .unwrap();
        assert_eq!(renamed.name, "Client work");

        // Duplicate paths return the existing registration instead of adding.
        let duplicate = f.core.add_location(&second_dir).unwrap();
        assert_eq!(duplicate.id, second.id);
        assert_eq!(f.core.config.locations.len(), 2);

        let restored =
            LibraryCore::open_with_default_project_root(f.app_root.clone(), None).unwrap();
        assert_eq!(restored.config.locations.len(), 2);
        assert_eq!(
            restored.config.default_location_id.as_deref(),
            Some(second.id.as_str())
        );
        assert_eq!(restored.config.locations[1].name, "Client work");
        assert!(Path::new(&restored.config.locations[0].path).is_dir());

        let raw: serde_json::Value =
            serde_json::from_str(&fs::read_to_string(f.app_root.join(CONFIG_FILE_NAME)).unwrap())
                .unwrap();
        assert_eq!(raw["version"], 1);
        assert_eq!(raw["defaultLocationId"], second.id);
        assert_eq!(raw["locations"][0]["kind"], "local");
        assert!(raw["locations"][0]["addedAtMs"].is_u64());
        assert_eq!(raw["recentFiles"].as_array().unwrap().len(), 0);
        assert_eq!(
            restored.state_with(association()).file_association,
            association()
        );
    }

    #[test]
    fn invalid_locations_and_names_are_rejected_without_mutation() {
        let mut f = fixture();
        assert!(f.core.add_location(&f.library_dir.join("missing")).is_err());
        let file = f.library_dir.join("not-a-dir.txt");
        fs::write(&file, b"x").unwrap();
        assert!(f.core.add_location(&file).is_err());
        assert!(f.core.set_default_location("missing-id").is_err());
        assert!(f.core.rename_location("missing-id", "Name").is_err());
        assert!(f.core.remove_location("missing-id").is_err());

        let first = f.core.add_location(&f.library_dir).unwrap();
        assert!(f.core.rename_location(&first.id, "   ").is_err());
        assert!(f.core.rename_location(&first.id, "bad\nname").is_err());
        assert!(f.core.rename_location(&first.id, &"a".repeat(121)).is_err());
        assert_eq!(f.core.location(&first.id).unwrap().name, "library");
    }

    #[test]
    fn removing_the_default_location_advances_or_clears() {
        let mut f = fixture();
        for name in ["a", "b", "c"] {
            fs::create_dir_all(f.library_dir.join(name)).unwrap();
        }
        let a = f.core.add_location(&f.library_dir.join("a")).unwrap();
        let b = f.core.add_location(&f.library_dir.join("b")).unwrap();
        let c = f.core.add_location(&f.library_dir.join("c")).unwrap();
        assert_eq!(
            f.core.config.default_location_id.as_deref(),
            Some(a.id.as_str())
        );
        f.core.remove_location(&a.id).unwrap();
        assert_eq!(
            f.core.config.default_location_id.as_deref(),
            Some(b.id.as_str())
        );
        f.core.remove_location(&b.id).unwrap();
        assert_eq!(
            f.core.config.default_location_id.as_deref(),
            Some(c.id.as_str())
        );
        f.core.remove_location(&c.id).unwrap();
        assert_eq!(f.core.config.default_location_id, None);
        assert!(f.core.default_location_dir().is_none());
        assert_eq!(
            LibraryCore::open_with_default_project_root(f.app_root.clone(), None)
                .unwrap()
                .config
                .locations
                .len(),
            0
        );
    }

    #[test]
    fn google_drive_kind_is_detected_from_path_and_volume_name() {
        assert_eq!(
            classify_location_kind(Path::new(r"H:\My Drive\Projects"), Some("Google Drive")),
            LocationKind::GoogleDrive
        );
        for path in [
            r"H:\Google Drive\Projects",
            r"G:\マイドライブ\作品",
            r"G:\共有ドライブ\team",
            r"G:\Shared drives\team",
        ] {
            assert_eq!(
                classify_location_kind(Path::new(path), None),
                LocationKind::GoogleDrive,
                "{path}"
            );
        }
        assert_eq!(
            classify_location_kind(Path::new(r"H:\Projects"), Some("Google Drive")),
            LocationKind::GoogleDrive
        );
        assert_eq!(
            classify_location_kind(Path::new(r"D:\Projects"), Some("Windows")),
            LocationKind::Local
        );
        assert_eq!(
            classify_location_kind(Path::new(r"D:\Projects"), None),
            LocationKind::Local
        );
    }

    #[test]
    fn create_folders_sanitizes_and_rejects_traversal() {
        let mut f = fixture();
        let location = f.core.add_location(&f.library_dir).unwrap();
        let created = f
            .core
            .create_folder(&location.id, None, "Art/2026")
            .unwrap();
        assert_eq!(created.name, "Art_2026");
        assert_eq!(created.relative_path, "Art_2026");
        assert!(f.library_dir.join("Art_2026").is_dir());
        let nested = f
            .core
            .create_folder(&location.id, Some("Art_2026"), "WIP")
            .unwrap();
        assert_eq!(nested.relative_path, "Art_2026/WIP");
        assert!(f.library_dir.join("Art_2026/WIP").is_dir());
        assert!(f
            .core
            .create_folder(&location.id, Some("Art_2026"), "WIP")
            .is_err());
        assert!(f.core.create_folder(&location.id, None, "   ").is_err());
        for bad in ["..", ".", " ... "] {
            assert!(
                f.core.create_folder(&location.id, None, bad).is_err(),
                "{bad}"
            );
        }
        // Backslashes are sanitized into a single folder name, not a path.
        let single = f.core.create_folder(&location.id, None, "a\\b").unwrap();
        assert_eq!(single.name, "a_b");
        // Reserved device names are made safe.
        let reserved = f.core.create_folder(&location.id, None, "CON").unwrap();
        assert_eq!(reserved.name, "CON_");
        for traversal in [
            "../outside",
            "..",
            "Art_2026/../../outside",
            r"C:\outside",
            "sub/\0bad",
        ] {
            assert!(
                f.core
                    .create_folder(&location.id, Some(traversal), "escaped")
                    .is_err(),
                "{traversal:?}"
            );
        }
        assert!(!f.outside_dir.join("escaped").exists());
        assert!(!Path::new(r"C:\outside\escaped").exists());
        let listing = f.core.list_entries(&location.id, None).unwrap();
        let names: Vec<_> = listing
            .folders
            .iter()
            .map(|folder| folder.name.as_str())
            .collect();
        assert_eq!(names, vec!["a_b", "Art_2026", "CON_"]);
        let nested_listing = f.core.list_entries(&location.id, Some("Art_2026")).unwrap();
        assert_eq!(nested_listing.folders[0].relative_path, "Art_2026/WIP");
    }

    #[test]
    fn project_names_are_sanitized_and_extensions_are_not_doubled() {
        assert_eq!(sanitize_name("My Project", "Untitled"), "My Project");
        assert_eq!(sanitize_name("Bad: name?*", "Untitled"), "Bad_ name__");
        assert_eq!(
            sanitize_name("  trailing dots... ", "Untitled"),
            "trailing dots"
        );
        assert_eq!(sanitize_name("...", "Untitled"), "Untitled");
        assert_eq!(sanitize_name("CON", "Untitled"), "CON_");
        assert_eq!(sanitize_name("con.notes", "Untitled"), "con_.notes");
        assert_eq!(sanitize_name("COM1", "Untitled"), "COM1_");
        assert_eq!(strip_matching_extension("Story.nect", "nect"), "Story");
        assert_eq!(strip_matching_extension("Story.NECT", "nect"), "Story");
        assert_eq!(strip_matching_extension("Story.json", "nect"), "Story.json");
        assert_eq!(strip_matching_extension("日本語.nect", "nect"), "日本語");
    }

    #[test]
    fn create_project_uses_default_location_numbers_and_preserves_existing_files() {
        let mut f = fixture();
        let location = f.core.add_location(&f.library_dir).unwrap();
        // Without a location id the default location is used.
        let (token, path) = f
            .core
            .create_project(None, None, "My Project", "{\"schemaVersion\":1}", &f.docs)
            .unwrap();
        let first_path = f.library_dir.join("My Project.nect");
        assert_eq!(PathBuf::from(&path), first_path);
        assert_eq!(
            fs::read_to_string(&first_path).unwrap(),
            "{\"schemaVersion\":1}"
        );
        assert_eq!(bound_path(&f.docs, &token), Some(first_path.clone()));
        assert_eq!(f.core.config.recent_files[0].path, path);
        assert_eq!(f.core.config.recent_files[0].name, "My Project");

        // Re-creating the same name never overwrites; it numbers upward.
        let (second_token, second_path) = f
            .core
            .create_project(None, None, "My Project", "{\"second\":true}", &f.docs)
            .unwrap();
        assert_ne!(token, second_token);
        assert_eq!(
            PathBuf::from(&second_path),
            f.library_dir.join("My Project (2).nect")
        );
        assert_eq!(
            fs::read_to_string(&first_path).unwrap(),
            "{\"schemaVersion\":1}"
        );

        // An existing sentinel at (3) is preserved and skipped.
        let sentinel = f.library_dir.join("My Project (3).nect");
        fs::write(&sentinel, b"sentinel").unwrap();
        let (_, third_path) = f
            .core
            .create_project(Some(&location.id), None, "My Project.nect", "{}", &f.docs)
            .unwrap();
        assert_eq!(
            PathBuf::from(&third_path),
            f.library_dir.join("My Project (4).nect")
        );
        assert_eq!(fs::read(&sentinel).unwrap(), b"sentinel");

        // Sanitized names and explicit subfolders.
        f.core.create_folder(&location.id, None, "Client").unwrap();
        let (_, sanitized) = f
            .core
            .create_project(
                Some(&location.id),
                Some("Client"),
                "Bad: name?",
                "{}",
                &f.docs,
            )
            .unwrap();
        assert_eq!(
            PathBuf::from(&sanitized),
            f.library_dir.join("Client").join("Bad_ name_.nect")
        );
        assert_eq!(f.core.config.recent_files[0].path, sanitized);
        assert_eq!(f.core.config.recent_files[0].name, "Bad_ name_");
        assert_eq!(
            f.core
                .config
                .recent_files
                .iter()
                .filter(|entry| entry.path == sanitized)
                .count(),
            1
        );

        // Recent list is front-loaded, de-duplicated and bounded.
        for _ in 0..40 {
            let (_, recent) = f
                .core
                .create_project(None, None, &format!("Recent {}", now_ms()), "{}", &f.docs)
                .unwrap();
            assert_eq!(f.core.config.recent_files[0].path, recent);
        }
        assert_eq!(f.core.config.recent_files.len(), MAX_RECENT_FILES);
        // Re-opening an older project moves it to the front without duplicates.
        f.core
            .open_project(Path::new(&sanitized), &RunStorage::default(), &f.docs)
            .unwrap();
        assert_eq!(f.core.config.recent_files[0].path, sanitized);
        assert_eq!(
            f.core
                .config
                .recent_files
                .iter()
                .filter(|entry| entry.path == sanitized)
                .count(),
            1
        );
    }

    #[test]
    fn create_project_requires_a_location_and_rejects_traversal_and_oversized_contents() {
        let mut f = fixture();
        assert!(f
            .core
            .create_project(None, None, "No location", "{}", &f.docs)
            .unwrap_err()
            .contains("default project folder"));
        assert!(f.core.config.locations.is_empty());
        let location = f.core.add_location(&f.library_dir).unwrap();
        // With a default set, the same call succeeds.
        f.core
            .create_project(None, None, "No location", "{}", &f.docs)
            .unwrap();
        // Remove default and assert a clear failure.
        f.core.remove_location(&location.id).unwrap();
        assert!(f
            .core
            .create_project(None, None, "Where", "{}", &f.docs)
            .unwrap_err()
            .contains("default project folder"));
        let location = f.core.add_location(&f.library_dir).unwrap();
        for traversal in [
            "../outside",
            "..\\outside",
            r"C:\outside",
            "a/../../outside",
        ] {
            assert!(
                f.core
                    .create_project(Some(&location.id), Some(traversal), "Escape", "{}", &f.docs)
                    .is_err(),
                "{traversal:?}"
            );
        }
        assert!(!f.outside_dir.join("Escape.nect").exists());
        assert!(f
            .core
            .create_project(Some("missing"), None, "X", "{}", &f.docs)
            .is_err());
        let oversized = "x".repeat(MAX_PROJECT_BYTES + 1);
        assert_eq!(
            f.core
                .create_project(Some(&location.id), None, "Huge", &oversized, &f.docs)
                .unwrap_err(),
            "Project exceeds 50 MB"
        );
        assert!(!f.library_dir.join("Huge.nect").exists());
        assert!(!f.library_dir.join("Escape.nect").exists());
    }

    #[test]
    fn open_project_from_path_enforces_the_allowlist_and_records_recent() {
        let mut f = fixture();
        let location = f.core.add_location(&f.library_dir).unwrap();
        let inside = f.library_dir.join("Inside.nect");
        let legacy = f.library_dir.join("Legacy.JSON");
        let text = f.library_dir.join("Notes.txt");
        let outside = f.outside_dir.join("Outside.nect");
        for file in [&inside, &legacy, &outside] {
            fs::write(file, b"{\"project\":true}").unwrap();
        }
        fs::write(&text, b"{}").unwrap();
        let storage = RunStorage::default();

        // Registered location + .nect/.json are allowed.
        let (token, path, contents) = f.core.open_project(&inside, &storage, &f.docs).unwrap();
        assert_eq!(PathBuf::from(&path), inside.clone());
        assert_eq!(contents, "{\"project\":true}");
        assert_eq!(bound_path(&f.docs, &token), Some(inside.clone()));
        assert_eq!(f.core.config.recent_files[0].path, path);
        assert!(f.core.open_project(&legacy, &storage, &f.docs).is_ok());

        // Wrong extension and outside files are refused, even if present in recent.
        assert!(f.core.open_project(&text, &storage, &f.docs).is_err());
        assert!(f
            .core
            .open_project(&outside, &storage, &f.docs)
            .unwrap_err()
            .contains("outside"));
        assert!(f
            .core
            .open_project(&f.outside_dir.join("missing.nect"), &storage, &f.docs)
            .is_err());

        // External CLI/single-instance handoff is allowed after offering it.
        let display = f.core.offer_external_path(&outside).unwrap().unwrap();
        assert_eq!(PathBuf::from(&display), outside);
        assert_eq!(
            f.core.state_with(association()).startup_open_path,
            Some(display.clone())
        );
        assert!(f.core.offer_external_path(&text).is_err());
        // Consuming clears the pending UI path but keeps the approval.
        assert_eq!(f.core.take_startup_open_file(), Some(display));
        assert_eq!(f.core.take_startup_open_file(), None);
        assert!(f.core.open_project(&outside, &storage, &f.docs).is_ok());
        assert_eq!(
            f.core.config.recent_files[0].path,
            outside.to_string_lossy()
        );

        // Removing the location keeps recent projects openable.
        f.core.remove_location(&location.id).unwrap();
        assert!(f.core.open_project(&inside, &storage, &f.docs).is_ok());
        // A never-approved outside file stays refused.
        let another = f.outside_dir.join("Never.nect");
        fs::write(&another, b"{}").unwrap();
        f.core.config.recent_files.clear();
        assert!(f.core.open_project(&another, &storage, &f.docs).is_err());
    }

    #[test]
    fn list_entries_filters_hidden_temp_and_non_project_files_and_caps_at_500() {
        let mut f = fixture();
        let location = f.core.add_location(&f.library_dir).unwrap();
        fs::write(f.library_dir.join("Real.nect"), b"{\"a\":1}").unwrap();
        fs::write(f.library_dir.join("Old.json"), b"{\"legacy\":true}").unwrap();
        fs::write(f.library_dir.join("Notes.txt"), b"text").unwrap();
        fs::write(f.library_dir.join(".hidden.nect"), b"{}").unwrap();
        fs::write(f.library_dir.join("project.json.tmp"), b"{}").unwrap();
        fs::write(f.library_dir.join("backup.json.bak"), b"{}").unwrap();
        fs::write(f.library_dir.join("~$scratch.nect"), b"{}").unwrap();
        fs::create_dir(f.library_dir.join("Folder")).unwrap();
        fs::create_dir(f.library_dir.join(".hidden-folder")).unwrap();
        let storage = RunStorage::default();
        let (_, real_path, _) = f
            .core
            .open_project(&f.library_dir.join("Real.nect"), &storage, &f.docs)
            .unwrap();

        let listing = f.core.list_entries(&location.id, None).unwrap();
        assert_eq!(listing.folders.len(), 1);
        assert_eq!(listing.folders[0].name, "Folder");
        assert_eq!(listing.folders[0].relative_path, "Folder");
        assert_eq!(listing.files.len(), 2);
        let names: Vec<_> = listing
            .files
            .iter()
            .map(|file| file.file_name.as_str())
            .collect();
        assert_eq!(names, vec!["Old.json", "Real.nect"]);
        let real = listing
            .files
            .iter()
            .find(|file| file.file_name == "Real.nect")
            .unwrap();
        assert_eq!(real.name, "Real");
        assert_eq!(real.ext, "nect");
        assert_eq!(real.size, 7);
        assert_eq!(real.path, real_path);
        assert_eq!(real.relative_path, "Real.nect");
        assert!(real.thumbnail_data_url.is_none());
        assert_eq!(
            listing
                .files
                .iter()
                .find(|file| file.file_name == "Old.json")
                .unwrap()
                .ext,
            "json"
        );

        // Subfolder listing uses relative paths.
        fs::write(f.library_dir.join("Folder").join("Nested.nect"), b"{}").unwrap();
        let nested = f.core.list_entries(&location.id, Some("Folder")).unwrap();
        assert_eq!(nested.files[0].relative_path, "Folder/Nested.nect");
        assert!(f.core.list_entries(&location.id, Some("missing")).is_err());
        assert!(f
            .core
            .list_entries(&location.id, Some("../outside"))
            .is_err());

        // Hard cap of 500 scanned entries.
        let many = f.library_dir.join("Many");
        fs::create_dir(&many).unwrap();
        for index in 0..520 {
            fs::write(many.join(format!("p{index:03}.nect")), b"{}").unwrap();
        }
        let capped = f.core.list_entries(&location.id, Some("Many")).unwrap();
        assert_eq!(capped.files.len(), MAX_LIBRARY_ENTRIES);
    }

    #[test]
    fn thumbnail_cache_is_local_validated_and_goes_stale() {
        let mut f = fixture();
        let location = f.core.add_location(&f.library_dir).unwrap();
        let (_, path) = f
            .core
            .create_project(Some(&location.id), None, "Art", "{\"a\":1}", &f.docs)
            .unwrap();
        let project = PathBuf::from(&path);
        let svg = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"10\" height=\"10\"><rect width=\"10\" height=\"10\"/></svg>";
        f.core.save_thumbnail(&project, svg).unwrap();
        let expected_cache = f
            .app_root
            .join(THUMBNAILS_DIR_NAME)
            .join(format!("{}.svg", thumbnail_key(&project)));
        assert_eq!(fs::read_to_string(&expected_cache).unwrap(), svg);
        // The thumbnail lives in app data, never inside the (possibly synced)
        // project folder.
        let project_dir_names: Vec<_> = fs::read_dir(&f.library_dir)
            .unwrap()
            .map(|entry| entry.unwrap().file_name().to_string_lossy().into_owned())
            .collect();
        assert_eq!(project_dir_names, vec!["Art.nect"]);
        assert_eq!(thumbnail_key(&project), {
            let normalized = plain_path(&project)
                .to_string_lossy()
                .replace('/', "\\")
                .to_lowercase();
            Sha256::digest(normalized.as_bytes())
                .iter()
                .map(|byte| format!("{byte:02x}"))
                .collect::<String>()
        });
        assert_eq!(base64_encode(b"hello"), "aGVsbG8=");
        assert_eq!(base64_encode(b""), "");
        assert_eq!(base64_encode(b"ab"), "YWI=");

        let listing = f.core.list_entries(&location.id, None).unwrap();
        let entry = &listing.files[0];
        assert_eq!(
            entry.thumbnail_data_url.as_deref(),
            Some(
                format!(
                    "data:image/svg+xml;base64,{}",
                    base64_encode(svg.as_bytes())
                )
                .as_str()
            )
        );

        // Validation: markup must start with <svg and stay under 512 KB; only
        // allowed project paths may cache thumbnails.
        let huge = format!("<svg>{}</svg>", "x".repeat(MAX_THUMBNAIL_BYTES));
        for bad in ["", "<html></html>", huge.as_str()] {
            assert!(f.core.save_thumbnail(&project, bad).is_err() || bad == "<svg");
        }
        let outside = f.outside_dir.join("Outside.nect");
        fs::write(&outside, b"{}").unwrap();
        assert!(f.core.save_thumbnail(&outside, "<svg/>").is_err());
        assert!(!f
            .app_root
            .join(THUMBNAILS_DIR_NAME)
            .join(format!("{}.svg", thumbnail_key(&outside)))
            .exists());

        // A newer project file makes the cached thumbnail stale.
        let later = SystemTime::now() + Duration::from_secs(10);
        let handle = fs::OpenOptions::new().write(true).open(&project).unwrap();
        handle.set_modified(later).unwrap();
        drop(handle);
        assert_eq!(
            f.core.list_entries(&location.id, None).unwrap().files[0].thumbnail_data_url,
            None
        );
    }

    #[test]
    fn rename_follows_binding_recent_and_thumbnail_and_refuses_collisions() {
        let mut f = fixture();
        let location = f.core.add_location(&f.library_dir).unwrap();
        let (token, path) = f
            .core
            .create_project(Some(&location.id), None, "Draft", "{\"v\":1}", &f.docs)
            .unwrap();
        let original = PathBuf::from(&path);
        let svg = "<svg xmlns=\"http://www.w3.org/2000/svg\"/>";
        f.core.save_thumbnail(&original, svg).unwrap();
        let old_thumb = f
            .app_root
            .join(THUMBNAILS_DIR_NAME)
            .join(format!("{}.svg", thumbnail_key(&original)));
        assert!(old_thumb.exists());

        let renamed = f
            .core
            .rename_project(&original, "Final name.nect", &f.docs)
            .unwrap();
        let renamed_path = f.library_dir.join("Final name.nect");
        assert_eq!(PathBuf::from(&renamed), renamed_path);
        assert!(!original.exists());
        assert_eq!(fs::read(&renamed_path).unwrap(), b"{\"v\":1}");
        // The open binding follows the renamed path.
        assert_eq!(bound_path(&f.docs, &token), Some(renamed_path.clone()));
        // Recent entry and thumbnail cache follow too.
        assert_eq!(f.core.config.recent_files[0].path, renamed);
        assert_eq!(f.core.config.recent_files[0].name, "Final name");
        let new_thumb = f
            .app_root
            .join(THUMBNAILS_DIR_NAME)
            .join(format!("{}.svg", thumbnail_key(&renamed_path)));
        assert!(new_thumb.exists());
        assert!(!old_thumb.exists());
        // No-op rename to the same name succeeds.
        assert_eq!(
            f.core
                .rename_project(&renamed_path, "Final name", &f.docs)
                .unwrap(),
            renamed
        );

        // Collision is refused and the other project is preserved.
        let other = f
            .core
            .create_project(Some(&location.id), None, "Other", "{\"other\":1}", &f.docs)
            .unwrap()
            .1;
        let error = f
            .core
            .rename_project(&renamed_path, "Other", &f.docs)
            .unwrap_err();
        assert!(error.contains("already exists"));
        assert!(renamed_path.exists());
        assert_eq!(fs::read_to_string(&other).unwrap(), "{\"other\":1}");

        // Files outside registered locations or with other extensions fail.
        let outside = f.outside_dir.join("Outside.nect");
        fs::write(&outside, b"{}").unwrap();
        assert!(f.core.rename_project(&outside, "Stolen", &f.docs).is_err());
        let text = f.library_dir.join("Notes.txt");
        fs::write(&text, b"text").unwrap();
        assert!(f.core.rename_project(&text, "Renamed", &f.docs).is_err());
        assert!(outside.exists());
        assert!(text.exists());
    }

    #[test]
    fn duplicate_never_overwrites_and_copies_bytes_and_fresh_thumbnails() {
        let mut f = fixture();
        let location = f.core.add_location(&f.library_dir).unwrap();
        let (_, path) = f
            .core
            .create_project(Some(&location.id), None, "Star", "{\"star\":true}", &f.docs)
            .unwrap();
        let original = PathBuf::from(&path);
        let svg = "<svg xmlns=\"http://www.w3.org/2000/svg\"/>";
        f.core.save_thumbnail(&original, svg).unwrap();

        // Pre-existing sentinel at the first copy name is preserved.
        let sentinel = f.library_dir.join("Star copy.nect");
        fs::write(&sentinel, b"sentinel").unwrap();
        let first_copy = f.core.duplicate_project(&original).unwrap();
        assert_eq!(
            PathBuf::from(&first_copy),
            f.library_dir.join("Star copy 2.nect")
        );
        assert_eq!(fs::read(&first_copy).unwrap(), b"{\"star\":true}");
        assert_eq!(fs::read(&sentinel).unwrap(), b"sentinel");
        let copy_thumb = f
            .app_root
            .join(THUMBNAILS_DIR_NAME)
            .join(format!("{}.svg", thumbnail_key(Path::new(&first_copy))));
        assert_eq!(fs::read_to_string(copy_thumb).unwrap(), svg);

        let second_copy = f.core.duplicate_project(&original).unwrap();
        assert_eq!(
            PathBuf::from(&second_copy),
            f.library_dir.join("Star copy 3.nect")
        );

        let outside = f.outside_dir.join("Outside.nect");
        fs::write(&outside, b"{}").unwrap();
        assert!(f.core.duplicate_project(&outside).is_err());
        assert!(!f.outside_dir.join("Outside copy.nect").exists());
        let no_ext = f.library_dir.join("NoExt");
        fs::write(&no_ext, b"{}").unwrap();
        assert!(f.core.duplicate_project(&no_ext).is_err());
    }

    #[test]
    fn delete_refuses_bound_projects_then_removes_file_recent_and_thumbnail() {
        let mut f = fixture();
        let location = f.core.add_location(&f.library_dir).unwrap();
        let (token, path) = f
            .core
            .create_project(Some(&location.id), None, "Temp", "{\"t\":1}", &f.docs)
            .unwrap();
        let project = PathBuf::from(&path);
        f.core.save_thumbnail(&project, "<svg/>").unwrap();
        let thumb = f
            .app_root
            .join(THUMBNAILS_DIR_NAME)
            .join(format!("{}.svg", thumbnail_key(&project)));
        assert!(thumb.exists());
        assert_eq!(f.core.config.recent_files[0].path, path);

        // Still bound by the token returned from create: deletion is refused.
        let error = f.core.delete_project(&project, &f.docs).unwrap_err();
        assert!(error.contains("release"));
        assert!(project.exists());
        assert!(f
            .core
            .config
            .recent_files
            .iter()
            .any(|entry| entry.path == path));

        release_token(&f.docs, &token);
        f.core.delete_project(&project, &f.docs).unwrap();
        assert!(!project.exists());
        assert!(!thumb.exists());
        assert!(!f
            .core
            .config
            .recent_files
            .iter()
            .any(|entry| entry.path == path));

        // Outside / wrong extensions are rejected.
        let outside = f.outside_dir.join("Outside.nect");
        fs::write(&outside, b"{}").unwrap();
        assert!(f.core.delete_project(&outside, &f.docs).is_err());
        assert!(outside.exists());
        let text = f.library_dir.join("Note.txt");
        fs::write(&text, b"x").unwrap();
        assert!(f.core.delete_project(&text, &f.docs).is_err());
        assert!(text.exists());
    }

    #[test]
    fn reveal_is_limited_to_registered_locations_and_recent_projects() {
        let mut f = fixture();
        let location = f.core.add_location(&f.library_dir).unwrap();
        let (_, path) = f
            .core
            .create_project(Some(&location.id), None, "Visible", "{}", &f.docs)
            .unwrap();
        let inside = PathBuf::from(&path);
        assert_eq!(f.core.reveal_path(&inside).unwrap(), inside);
        assert!(f
            .core
            .reveal_path(&f.library_dir.join("missing.nect"))
            .is_err());

        let outside = f.outside_dir.join("Outside.nect");
        fs::write(&outside, b"{}").unwrap();
        assert!(f.core.reveal_path(&outside).is_err());
        // A recent entry permits revealing an external project again.
        f.core.config.recent_files.push(RecentFile {
            path: outside.to_string_lossy().into_owned(),
            name: "Outside".into(),
            updated_at_ms: 1,
        });
        assert_eq!(f.core.reveal_path(&outside).unwrap(), outside);
    }

    #[test]
    fn state_exposes_association_startup_path_and_recent_metadata() {
        let mut f = fixture();
        let location = f.core.add_location(&f.library_dir).unwrap();
        let external = f.outside_dir.join("Handoff.nect");
        fs::write(&external, b"{}").unwrap();
        let display = f.core.offer_external_path(&external).unwrap().unwrap();
        let state = f.core.state_with(association());
        assert_eq!(
            state.default_location_id.as_deref(),
            Some(location.id.as_str())
        );
        assert_eq!(state.locations.len(), 1);
        assert_eq!(state.startup_open_path.as_deref(), Some(display.as_str()));
        assert_eq!(state.file_association, association());
        let value = serde_json::to_value(&state).unwrap();
        for key in [
            "defaultLocationId",
            "locations",
            "recentFiles",
            "fileAssociation",
            "startupOpenPath",
        ] {
            assert!(value.get(key).is_some(), "{key}");
        }
        assert_eq!(value["locations"][0]["path"], location.path);
    }

    fn default_root_fixture() -> (tempfile::TempDir, PathBuf, PathBuf) {
        let base = tempfile::tempdir().unwrap();
        let base_dir = canonical_existing(base.path()).unwrap();
        let app_root = base_dir.join("appdata");
        let documents_root = base_dir.join("Documents");
        fs::create_dir_all(&documents_root).unwrap();
        (base, app_root, documents_root)
    }

    #[test]
    fn first_run_creates_and_registers_the_standard_documents_library() {
        let (_base, app_root, documents_root) = default_root_fixture();
        let expected_dir = documents_root.join(DEFAULT_PROJECTS_DIR_NAME);
        let library = ProjectLibrary::default();
        library.initialize_with_default_root(Ok(app_root.clone()), Some(documents_root.clone()));

        let state = library.state_with(association()).unwrap();
        assert!(expected_dir.is_dir());
        assert_eq!(state.locations.len(), 1);
        let location = &state.locations[0];
        assert_eq!(location.name, "Nect Projects");
        assert_eq!(location.kind, LocationKind::Local);
        assert_eq!(
            PathBuf::from(&location.path),
            canonical_existing(&expected_dir).unwrap()
        );
        assert_eq!(
            state.default_location_id.as_deref(),
            Some(location.id.as_str())
        );
        assert_eq!(
            state.suggested_default_path.as_deref(),
            Some(expected_dir.to_string_lossy().as_ref())
        );

        let raw: serde_json::Value =
            serde_json::from_str(&fs::read_to_string(app_root.join(CONFIG_FILE_NAME)).unwrap())
                .unwrap();
        assert_eq!(raw["defaultLocationInitialized"], true);
        assert_eq!(raw["defaultLocationId"], location.id);

        // A second launch reuses the same registration and never duplicates it.
        let reopened = ProjectLibrary::default();
        reopened.initialize_with_default_root(Ok(app_root.clone()), Some(documents_root.clone()));
        let again = reopened.state_with(association()).unwrap();
        assert_eq!(again.locations.len(), 1);
        assert_eq!(again.locations[0].id, location.id);
        assert_eq!(
            again.default_location_id.as_deref(),
            Some(location.id.as_str())
        );
    }

    #[test]
    fn existing_custom_library_is_preserved_when_the_default_feature_appears() {
        let (_base, app_root, documents_root) = default_root_fixture();
        let custom_dir = canonical_existing(&documents_root)
            .unwrap()
            .join("Client work");
        fs::create_dir_all(&custom_dir).unwrap();
        let custom = Location {
            id: "custom-location-id".into(),
            name: "Client work".into(),
            path: custom_dir.to_string_lossy().into_owned(),
            kind: LocationKind::Local,
            added_at_ms: 42,
        };
        let legacy = serde_json::json!({
            "version": 1,
            "defaultLocationId": custom.id,
            "locations": [custom],
            "recentFiles": [],
        });
        fs::create_dir_all(&app_root).unwrap();
        fs::write(
            app_root.join(CONFIG_FILE_NAME),
            serde_json::to_string_pretty(&legacy).unwrap(),
        )
        .unwrap();

        let library = ProjectLibrary::default();
        library.initialize_with_default_root(Ok(app_root.clone()), Some(documents_root.clone()));
        let state = library.state_with(association()).unwrap();
        assert_eq!(state.locations, vec![custom.clone()]);
        assert_eq!(
            state.default_location_id.as_deref(),
            Some(custom.id.as_str())
        );
        assert!(!documents_root.join(DEFAULT_PROJECTS_DIR_NAME).exists());

        let raw: serde_json::Value =
            serde_json::from_str(&fs::read_to_string(app_root.join(CONFIG_FILE_NAME)).unwrap())
                .unwrap();
        assert_eq!(raw["defaultLocationInitialized"], true);
        assert_eq!(raw["defaultLocationId"], custom.id);
        assert_eq!(raw["locations"][0]["name"], "Client work");

        // An existing custom library is not replaced even if the standard one
        // is later requested explicitly without removing the custom one.
        let mut core =
            LibraryCore::open_with_default_project_root(app_root, Some(documents_root.clone()))
                .unwrap();
        core.state_with_auto_init(association());
        let ensured = core.ensure_default_location().unwrap();
        assert_eq!(ensured.name, "Nect Projects");
        assert_eq!(core.config.locations.len(), 2);
        assert_eq!(
            core.config.locations[0].name, "Client work",
            "custom registration keeps its place and name"
        );
        assert_eq!(
            core.config.default_location_id.as_deref(),
            Some(ensured.id.as_str())
        );
    }

    #[test]
    fn explicit_removal_keeps_the_standard_library_removed_after_restart() {
        let (_base, app_root, documents_root) = default_root_fixture();
        let mut core = LibraryCore::open_with_default_project_root(
            app_root.clone(),
            Some(documents_root.clone()),
        )
        .unwrap();
        let state = core.state_with_auto_init(association());
        assert_eq!(state.locations.len(), 1);
        let id = state.locations[0].id.clone();
        assert_eq!(core.config.default_location_initialized, true);

        core.remove_location(&id).unwrap();
        assert!(core.config.locations.is_empty());
        assert_eq!(core.config.default_location_id, None);
        assert!(core.config.default_location_initialized);
        // Remove the folder from disk too, proving restart neither registers
        // nor recreates the standard library after explicit removal.
        fs::remove_dir_all(documents_root.join(DEFAULT_PROJECTS_DIR_NAME)).unwrap();

        let mut reopened = LibraryCore::open_with_default_project_root(
            app_root.clone(),
            Some(documents_root.clone()),
        )
        .unwrap();
        let again = reopened.state_with_auto_init(association());
        assert!(again.locations.is_empty());
        assert_eq!(again.default_location_id, None);
        assert!(!documents_root.join(DEFAULT_PROJECTS_DIR_NAME).exists());
        let raw: serde_json::Value =
            serde_json::from_str(&fs::read_to_string(app_root.join(CONFIG_FILE_NAME)).unwrap())
                .unwrap();
        assert_eq!(raw["defaultLocationInitialized"], true);
    }

    #[test]
    fn ensure_default_project_location_restores_once_and_is_idempotent() {
        let (_base, app_root, documents_root) = default_root_fixture();
        let library = ProjectLibrary::default();
        library.initialize_with_default_root(Ok(app_root.clone()), Some(documents_root.clone()));
        let ensured = library.ensure_default_location().unwrap();
        assert_eq!(ensured.name, "Nect Projects");
        assert_eq!(
            PathBuf::from(&ensured.path),
            canonical_existing(&documents_root.join(DEFAULT_PROJECTS_DIR_NAME)).unwrap()
        );
        let state = library.state_with(association()).unwrap();
        assert_eq!(state.locations.len(), 1);
        assert_eq!(
            state.default_location_id.as_deref(),
            Some(ensured.id.as_str())
        );

        let again = library.ensure_default_location().unwrap();
        assert_eq!(again.id, ensured.id);
        let state = library.state_with(association()).unwrap();
        assert_eq!(state.locations.len(), 1);

        // Removing the location and asking for it again reuses the folder and
        // creates exactly one new registration.
        library
            .access(|core| core.remove_location(&ensured.id))
            .unwrap();
        let removed = library.state_with(association()).unwrap();
        assert!(removed.locations.is_empty());
        let restored = library.ensure_default_location().unwrap();
        let state = library.state_with(association()).unwrap();
        assert_eq!(state.locations.len(), 1);
        assert_eq!(state.locations[0].name, "Nect Projects");
        assert_eq!(restored.path, ensured.path);
        assert_eq!(
            state.default_location_id.as_deref(),
            Some(restored.id.as_str())
        );
        let repeated = library.ensure_default_location().unwrap();
        assert_eq!(repeated.id, restored.id);
        assert_eq!(
            library.state_with(association()).unwrap().locations.len(),
            1
        );
    }

    #[test]
    fn project_library_state_wrapper_reports_uninitialized_and_corrupt_settings() {
        let base = tempfile::tempdir().unwrap();
        let root = base.path().join("appdata");
        let library = ProjectLibrary::default();
        assert!(library.record_recent(Path::new("x")).is_err());
        library.initialize_with_default_root(Ok(root), None);
        let state = library.state_with(association()).unwrap();
        assert!(state.locations.is_empty());
        assert_eq!(state.suggested_default_path, None);

        let corrupt_root = base.path().join("corrupt");
        fs::create_dir_all(&corrupt_root).unwrap();
        fs::write(corrupt_root.join(CONFIG_FILE_NAME), b"{not json").unwrap();
        let corrupt = ProjectLibrary::default();
        corrupt.initialize_with_default_root(Ok(corrupt_root.clone()), None);
        assert!(corrupt
            .state_with(association())
            .unwrap_err()
            .contains("unreadable"));
        fs::write(corrupt_root.join(CONFIG_FILE_NAME), b"{\"version\":99}").unwrap();
        let future = ProjectLibrary::default();
        future.initialize_with_default_root(Ok(corrupt_root), None);
        assert!(future
            .state_with(association())
            .unwrap_err()
            .contains("Unsupported project library version"));
    }
}
