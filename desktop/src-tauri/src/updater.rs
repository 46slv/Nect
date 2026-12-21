//! Portable EXE updates for published main builds.
//!
//! Network access and the download host allowlist live in native code. The
//! renderer asks for a check or an apply and never supplies a URL, checksum or
//! executable path. Metadata is fetched over HTTPS, downloaded bytes are
//! verified against the exact size and SHA-256 before any rename, and the
//! running EXE is only replaced by a hidden helper after this process exits.
use crate::build_identity::BuildIdentity;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{
    fs::{self, File, OpenOptions},
    io::{Read, Write},
    path::{Path, PathBuf},
    time::Duration,
};
use url::Url;

pub const LATEST_METADATA_URL: &str =
    "https://github.com/46slv/Nect/releases/download/latest-main/latest.json";
pub const RELEASE_PAGE_URL: &str = "https://github.com/46slv/Nect/releases/tag/latest-main";
pub const EXPECTED_ASSET_NAME: &str = "nect-svg-desktop.exe";
pub const HELPER_FLAG: &str = "--nect-apply-update";
const ALLOWED_DOWNLOAD_HOSTS: [&str; 3] = [
    "github.com",
    "objects.githubusercontent.com",
    "release-assets.githubusercontent.com",
];
const MAX_METADATA_BYTES: u64 = 1024 * 1024;
const MAX_UPDATE_BYTES: u64 = 512 * 1024 * 1024;
const MAX_REDIRECTS: usize = 6;
const PIPE_BUFFER: usize = 64 * 1024;

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CurrentBuildInfo {
    pub version: String,
    pub commit: String,
    pub short_commit: String,
    pub is_release_build: bool,
}

impl From<&BuildIdentity> for CurrentBuildInfo {
    fn from(identity: &BuildIdentity) -> Self {
        let info = identity.portable_build_info();
        Self {
            version: info.version.to_string(),
            commit: info.commit_text(),
            short_commit: info.short_commit(),
            is_release_build: info.is_release_build,
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LatestMetadata {
    pub schema_version: u64,
    pub channel: String,
    pub version: String,
    pub commit: String,
    pub short_commit: String,
    pub commit_subject: String,
    pub published_at: String,
    pub asset_name: String,
    pub download_url: String,
    pub release_url: String,
    pub sha256: String,
    pub size: u64,
}

impl LatestMetadata {
    pub fn parse_strict(text: &str) -> Result<Self, String> {
        let metadata: Self = serde_json::from_str(text)
            .map_err(|error| format!("Invalid update metadata JSON: {error}"))?;
        metadata.validate()?;
        Ok(metadata)
    }

    pub fn validate(&self) -> Result<(), String> {
        if self.schema_version != 1 {
            return Err("Unsupported update metadata schema".into());
        }
        if self.channel != "main" {
            return Err("Unsupported update channel".into());
        }
        if self.version.is_empty()
            || self.version.len() > 64
            || self.version.trim() != self.version
            || self.version.chars().any(char::is_control)
        {
            return Err("Invalid update version".into());
        }
        if !is_lower_hex(&self.commit, 40) {
            return Err("Invalid update commit".into());
        }
        if self.short_commit != self.commit[..8] {
            return Err("Update shortCommit does not match commit".into());
        }
        if self.commit_subject.is_empty()
            || self.commit_subject.len() > 512
            || self.commit_subject.chars().any(char::is_control)
        {
            return Err("Invalid update commit subject".into());
        }
        if !is_utc_timestamp(&self.published_at) {
            return Err("Invalid update publishedAt".into());
        }
        if self.asset_name != EXPECTED_ASSET_NAME {
            return Err("Unexpected update asset name".into());
        }
        validate_download_url(&self.download_url)?;
        validate_release_url(&self.release_url)?;
        validate_sha256(&self.sha256)?;
        if self.size == 0 || self.size > MAX_UPDATE_BYTES {
            return Err("Invalid update size".into());
        }
        Ok(())
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateCheckResult {
    pub status: &'static str,
    pub current: CurrentBuildInfo,
    pub latest: Option<LatestMetadata>,
    pub reason: Option<&'static str>,
    pub message: Option<String>,
}

impl UpdateCheckResult {
    fn new(
        status: &'static str,
        current: CurrentBuildInfo,
        latest: Option<LatestMetadata>,
        reason: Option<&'static str>,
        message: Option<String>,
    ) -> Self {
        Self {
            status,
            current,
            latest,
            reason,
            message,
        }
    }

    fn unavailable(
        current: CurrentBuildInfo,
        reason: &'static str,
        message: impl Into<String>,
    ) -> Self {
        Self::new(
            "unavailable",
            current,
            None,
            Some(reason),
            Some(message.into()),
        )
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ApplyResult {
    pub applied: bool,
    pub status: String,
    pub reason: Option<String>,
    pub message: Option<String>,
    pub release_url: Option<String>,
}

impl ApplyResult {
    fn restarting() -> Self {
        Self {
            applied: true,
            status: "restarting".into(),
            reason: None,
            message: Some("Update verified. Restarting Nect…".into()),
            release_url: None,
        }
    }

    fn not_applied(
        status: &str,
        reason: &str,
        message: impl Into<String>,
        with_release: bool,
    ) -> Self {
        Self {
            applied: false,
            status: status.into(),
            reason: Some(reason.into()),
            message: Some(message.into()),
            release_url: with_release.then(|| RELEASE_PAGE_URL.to_string()),
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateProgress {
    pub stage: String,
    pub message: String,
    pub downloaded: Option<u64>,
    pub total: Option<u64>,
    pub percent: Option<u8>,
}

impl UpdateProgress {
    fn stage(stage: &str, message: impl Into<String>) -> Self {
        Self {
            stage: stage.into(),
            message: message.into(),
            downloaded: None,
            total: None,
            percent: None,
        }
    }

    fn downloading(downloaded: u64, total: u64) -> Self {
        let percent = if total == 0 {
            0
        } else {
            downloaded
                .saturating_mul(100)
                .min(total.saturating_mul(100))
                / total
        };
        Self {
            stage: "downloading".into(),
            message: format!("Downloading update… {percent}%"),
            downloaded: Some(downloaded),
            total: Some(total),
            percent: Some(percent.min(100) as u8),
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum FetchFailure {
    Offline(String),
    NotFound,
    HttpStatus(u32),
    InvalidMetadata(String),
}

impl FetchFailure {
    pub fn reason(&self) -> &'static str {
        match self {
            Self::Offline(_) => "offline",
            Self::NotFound => "not-published",
            Self::HttpStatus(_) => "http-error",
            Self::InvalidMetadata(_) => "invalid-metadata",
        }
    }

    pub fn message(&self) -> String {
        match self {
            Self::Offline(message) => {
                format!("Update server is unavailable (offline or network error: {message})")
            }
            Self::NotFound => "No published main build is available yet.".into(),
            Self::HttpStatus(status) => {
                format!("Update server returned HTTP status {status}")
            }
            Self::InvalidMetadata(message) => format!("Update metadata is invalid: {message}"),
        }
    }
}

fn is_lower_hex(value: &str, length: usize) -> bool {
    value.len() == length
        && value
            .bytes()
            .all(|byte| byte.is_ascii_digit() || (b'a'..=b'f').contains(&byte))
}

pub fn validate_sha256(value: &str) -> Result<(), String> {
    if is_lower_hex(value, 64) {
        Ok(())
    } else {
        Err("Invalid update SHA-256: expected 64 lowercase hexadecimal characters".into())
    }
}

fn is_utc_timestamp(value: &str) -> bool {
    let bytes = value.as_bytes();
    if bytes.len() < 20
        || bytes.get(4) != Some(&b'-')
        || bytes.get(7) != Some(&b'-')
        || bytes.get(10) != Some(&b'T')
        || bytes.get(13) != Some(&b':')
        || bytes.get(16) != Some(&b':')
        || bytes.last() != Some(&b'Z')
    {
        return false;
    }
    if bytes.len() > 20 {
        if bytes.get(19) != Some(&b'.') {
            return false;
        }
        let fraction = &bytes[20..bytes.len() - 1];
        if fraction.is_empty() || fraction.len() > 9 || !fraction.iter().all(u8::is_ascii_digit) {
            return false;
        }
    }
    let number = |range: std::ops::Range<usize>| -> Option<u32> {
        let slice = bytes.get(range)?;
        if !slice.iter().all(u8::is_ascii_digit) {
            return None;
        }
        std::str::from_utf8(slice).ok()?.parse().ok()
    };
    let year = match number(0..4) {
        Some(value) => value,
        None => return false,
    };
    let month = match number(5..7) {
        Some(value) => value,
        None => return false,
    };
    let day = match number(8..10) {
        Some(value) => value,
        None => return false,
    };
    let hour = match number(11..13) {
        Some(value) => value,
        None => return false,
    };
    let minute = match number(14..16) {
        Some(value) => value,
        None => return false,
    };
    let second = match number(17..19) {
        Some(value) => value,
        None => return false,
    };
    year >= 2000
        && (1..=12).contains(&month)
        && (1..=31).contains(&day)
        && hour <= 23
        && minute <= 59
        && second <= 59
}

pub fn validate_download_url(input: &str) -> Result<Url, String> {
    let url = Url::parse(input).map_err(|_| "Invalid update download URL".to_string())?;
    if url.scheme() != "https" {
        return Err("Update downloads must use HTTPS".into());
    }
    if !url.username().is_empty() || url.password().is_some() {
        return Err("Update download URL must not include credentials".into());
    }
    if let Some(port) = url.port() {
        if port != 443 {
            return Err("Update download URL must use the default HTTPS port".into());
        }
    }
    let host = url
        .host_str()
        .ok_or_else(|| "Update download URL has no host".to_string())?;
    if !ALLOWED_DOWNLOAD_HOSTS.contains(&host) {
        return Err(format!("Update download host is not allowlisted: {host}"));
    }
    if url.fragment().is_some() {
        return Err("Update download URL must not include a fragment".into());
    }
    Ok(url)
}

pub fn validate_release_url(input: &str) -> Result<Url, String> {
    let url = Url::parse(input).map_err(|_| "Invalid release page URL".to_string())?;
    if url.scheme() != "https"
        || url.host_str() != Some("github.com")
        || !url.username().is_empty()
        || url.password().is_some()
        || url.port().is_some()
        || url.query().is_some()
        || url.fragment().is_some()
    {
        return Err("Release page URL must be an HTTPS github.com Nect URL".into());
    }
    let path = url.path();
    let root = "/46slv/Nect/releases";
    if !(path == root || path.starts_with(&format!("{root}/"))) {
        return Err("Release page URL must point to the Nect releases".into());
    }
    if !path
        .bytes()
        .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'/' | b'-' | b'_' | b'.'))
    {
        return Err("Release page URL contains unsupported characters".into());
    }
    Ok(url)
}

pub fn compare_update_status(current: &CurrentBuildInfo, latest: &LatestMetadata) -> &'static str {
    if !current.is_release_build {
        return "dev_build";
    }
    if current.commit == latest.commit {
        "up_to_date"
    } else {
        "update_available"
    }
}

pub fn check_update(current: CurrentBuildInfo) -> UpdateCheckResult {
    if !current.is_release_build {
        return UpdateCheckResult::new(
            "dev_build",
            current,
            None,
            Some("dev-build"),
            Some("Development build: automatic updates apply to published main builds.".into()),
        );
    }
    match fetch_latest_metadata() {
        Ok(latest) => {
            let status = compare_update_status(&current, &latest);
            UpdateCheckResult::new(status, current, Some(latest), None, None)
        }
        Err(failure) => {
            UpdateCheckResult::unavailable(current, failure.reason(), failure.message())
        }
    }
}

pub fn update_temp_path(exe: &Path) -> PathBuf {
    sibling_path(exe, ".update-tmp")
}

pub fn update_backup_path(exe: &Path) -> PathBuf {
    sibling_path(exe, ".bak")
}

fn sibling_path(exe: &Path, suffix: &str) -> PathBuf {
    let name = exe
        .file_name()
        .map(|name| name.to_string_lossy().into_owned())
        .unwrap_or_else(|| EXPECTED_ASSET_NAME.to_string());
    exe.with_file_name(format!("{name}{suffix}"))
}

/// Remove temporary or backup files left by an interrupted or completed swap.
/// If the app itself is missing while a backup exists, restore the backup.
pub fn cleanup_update_leftovers(exe: &Path) -> Result<(), String> {
    let mut errors = Vec::new();
    let backup = update_backup_path(exe);
    let temp = update_temp_path(exe);
    if backup.exists() && !exe.exists() {
        if let Err(error) = fs::rename(&backup, exe) {
            errors.push(format!("{}: {error}", backup.display()));
        }
    } else if let Err(error) = remove_file_if_present(&backup) {
        errors.push(format!("{}: {error}", backup.display()));
    }
    if let Err(error) = remove_file_if_present(&temp) {
        errors.push(format!("{}: {error}", temp.display()));
    }
    if errors.is_empty() {
        Ok(())
    } else {
        Err(errors.join("; "))
    }
}

fn remove_file_if_present(path: &Path) -> std::io::Result<()> {
    match fs::remove_file(path) {
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(()),
        other => other,
    }
}

/// Verify a downloaded candidate strictly. Any empty, wrong-size, unreadable
/// or checksum-mismatched file is deleted; a verified file is left in place.
pub fn verify_update_file(
    path: &Path,
    expected_size: u64,
    expected_sha256: &str,
) -> Result<(), String> {
    let result = verify_update_file_inner(path, expected_size, expected_sha256);
    if result.is_err() {
        let _ = fs::remove_file(path);
    }
    result
}

fn verify_update_file_inner(
    path: &Path,
    expected_size: u64,
    expected_sha256: &str,
) -> Result<(), String> {
    validate_sha256(expected_sha256)?;
    let metadata =
        fs::symlink_metadata(path).map_err(|error| format!("Cannot inspect update: {error}"))?;
    if !metadata.is_file() {
        return Err("Downloaded update is not a regular file".into());
    }
    let actual_size = metadata.len();
    if actual_size == 0 {
        return Err("Downloaded update is empty".into());
    }
    if actual_size != expected_size {
        return Err(format!(
            "Downloaded update size mismatch: expected {expected_size}, got {actual_size}"
        ));
    }
    let mut file =
        File::open(path).map_err(|error| format!("Cannot open downloaded update: {error}"))?;
    let mut hasher = Sha256::new();
    let mut buffer = [0u8; PIPE_BUFFER];
    loop {
        let read = file
            .read(&mut buffer)
            .map_err(|error| format!("Cannot read downloaded update: {error}"))?;
        if read == 0 {
            break;
        }
        hasher.update(&buffer[..read]);
    }
    let actual = hex_lower(&hasher.finalize());
    if actual != expected_sha256 {
        return Err(format!(
            "Downloaded update SHA-256 mismatch: expected {expected_sha256}, got {actual}"
        ));
    }
    Ok(())
}

fn hex_lower(bytes: &[u8]) -> String {
    const HEX: &[u8; 16] = b"0123456789abcdef";
    let mut output = String::with_capacity(bytes.len() * 2);
    for byte in bytes {
        output.push(HEX[(byte >> 4) as usize] as char);
        output.push(HEX[(byte & 0x0f) as usize] as char);
    }
    output
}

/// Download a verified metadata file into the sibling temp path. The current
/// executable is never touched here. On failure the temp file is removed.
#[cfg(test)]
pub fn download_and_verify_update(
    metadata: &LatestMetadata,
    exe: &Path,
) -> Result<PathBuf, (String, String)> {
    download_and_verify_update_with_progress(metadata, exe, &mut |_| {})
}

fn download_and_verify_update_with_progress(
    metadata: &LatestMetadata,
    exe: &Path,
    on_progress: &mut dyn FnMut(UpdateProgress),
) -> Result<PathBuf, (String, String)> {
    metadata
        .validate()
        .map_err(|message| ("invalid-metadata".to_string(), message))?;
    let temp_path = update_temp_path(exe);
    let mut file = match OpenOptions::new()
        .write(true)
        .create(true)
        .truncate(true)
        .open(&temp_path)
    {
        Ok(file) => file,
        Err(error) => {
            return Err((
                "folder-not-writable".into(),
                format!(
                    "The Nect app folder is not writable, so the update cannot be installed here: {error}"
                ),
            ));
        }
    };
    on_progress(UpdateProgress::stage("downloading", "Downloading update…"));
    let mut last_percent: Option<u8> = None;
    let download = {
        let mut report_progress = |downloaded: u64| {
            let update = UpdateProgress::downloading(downloaded, metadata.size);
            if update.percent != last_percent {
                last_percent = update.percent;
                on_progress(update);
            }
        };
        http_download_to_writer(
            &metadata.download_url,
            metadata.size,
            &mut file,
            &mut report_progress,
        )
    };
    let flush = file.flush();
    drop(file);
    if let Err(error) = download {
        let _ = fs::remove_file(&temp_path);
        return Err(match error {
            DownloadError::Http(failure) => (
                match failure {
                    FetchFailure::Offline(_) => "download-failed".to_string(),
                    FetchFailure::NotFound => "download-failed".to_string(),
                    FetchFailure::HttpStatus(_) => "download-failed".to_string(),
                    FetchFailure::InvalidMetadata(_) => "invalid-metadata".to_string(),
                },
                failure.message(),
            ),
            DownloadError::TooLarge => (
                "size-mismatch".into(),
                "Downloaded update exceeds the expected size".into(),
            ),
            DownloadError::Write(error) => (
                "folder-not-writable".into(),
                format!("Cannot write the update beside the app: {error}"),
            ),
        });
    }
    if let Err(error) = flush {
        let _ = fs::remove_file(&temp_path);
        return Err((
            "folder-not-writable".into(),
            format!("Cannot finish writing the update: {error}"),
        ));
    }
    on_progress(UpdateProgress::stage(
        "verifying",
        "Verifying update size and SHA-256…",
    ));
    if let Err(message) = verify_update_file(&temp_path, metadata.size, &metadata.sha256) {
        let reason = if message.contains("SHA-256") {
            "checksum-mismatch"
        } else if message.contains("empty") {
            "empty-download"
        } else if message.contains("size mismatch") {
            "size-mismatch"
        } else {
            "download-failed"
        };
        return Err((reason.into(), message));
    }
    Ok(temp_path)
}

/// Move the current exe aside, install the verified temp file, and roll back
/// from the backup if either rename fails.
pub fn perform_swap(target: &Path, temp: &Path, backup: &Path) -> Result<(), String> {
    if !temp.is_file() {
        return Err("Downloaded update file is missing".into());
    }
    if backup.exists() {
        fs::remove_file(backup).map_err(|error| format!("Cannot remove stale backup: {error}"))?;
    }
    let had_target = target.exists();
    if had_target {
        fs::rename(target, backup)
            .map_err(|error| format!("Cannot move the current app aside: {error}"))?;
    }
    if let Err(error) = fs::rename(temp, target) {
        if had_target {
            let _ = fs::rename(backup, target);
        }
        return Err(format!("Cannot install the updated app: {error}"));
    }
    Ok(())
}

pub fn rollback_swap(target: &Path, backup: &Path) -> Result<(), String> {
    if !backup.exists() {
        return Err("No backup is available for rollback".into());
    }
    if target.exists() {
        fs::remove_file(target)
            .map_err(|error| format!("Cannot remove the failed update: {error}"))?;
    }
    fs::rename(backup, target).map_err(|error| format!("Cannot restore the previous app: {error}"))
}

fn finish_swap<F>(target: &Path, backup: &Path, launch: F) -> Result<(), String>
where
    F: FnOnce(&Path) -> Result<(), String>,
{
    match launch(target) {
        Ok(()) => {
            let _ = fs::remove_file(backup);
            Ok(())
        }
        Err(error) => match rollback_swap(target, backup) {
            Ok(()) => Err(format!("The updated app did not start: {error}")),
            Err(rollback) => Err(format!(
                "The updated app did not start: {error}; rollback failed: {rollback}"
            )),
        },
    }
}

#[cfg(test)]
pub fn complete_swap<F>(target: &Path, temp: &Path, backup: &Path, launch: F) -> Result<(), String>
where
    F: FnOnce(&Path) -> Result<(), String>,
{
    perform_swap(target, temp, backup)?;
    finish_swap(target, backup, launch)
}

fn retry_with_backoff<F, S>(max_retries: usize, mut op: F, mut sleep: S) -> Result<(), String>
where
    F: FnMut() -> Result<(), String>,
    S: FnMut(usize),
{
    let mut attempt = 0;
    loop {
        match op() {
            Ok(()) => return Ok(()),
            Err(_) if attempt < max_retries => {
                attempt += 1;
                sleep(attempt);
            }
            Err(error) => return Err(error),
        }
    }
}

pub fn run_apply_update_helper(args: &[std::ffi::OsString]) -> Result<(), String> {
    if args.len() != 4 {
        return Err("Invalid update helper arguments".into());
    }
    let pid: u32 = args[0]
        .to_string_lossy()
        .parse()
        .map_err(|_| "Invalid update helper process id".to_string())?;
    let target = PathBuf::from(&args[1]);
    let temp = PathBuf::from(&args[2]);
    let backup = PathBuf::from(&args[3]);
    if !wait_for_process_exit(pid, Duration::from_secs(30)) {
        let _ = fs::remove_file(&temp);
        return Err("Timed out waiting for the running app to exit".into());
    }
    if !temp.is_file() {
        return Err("Downloaded update file is missing".into());
    }
    if let Err(error) = retry_with_backoff(
        10,
        || perform_swap(&target, &temp, &backup),
        |_| std::thread::sleep(Duration::from_millis(150)),
    ) {
        let _ = fs::remove_file(&temp);
        return Err(error);
    }
    finish_swap(&target, &backup, |path| launch_executable(path))
}

fn launch_executable(path: &Path) -> Result<(), String> {
    use std::process::{Command, Stdio};
    let mut command = Command::new(path);
    command
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null());
    if let Some(parent) = path.parent() {
        command.current_dir(parent);
    }
    command
        .spawn()
        .map(|_| ())
        .map_err(|error| format!("Cannot start the updated app: {error}"))
}

const HELPER_TEMP_PREFIX: &str = "nect-svg-desktop-update-helper-";

fn helper_copy_path() -> PathBuf {
    std::env::temp_dir().join(format!("{HELPER_TEMP_PREFIX}{}.exe", std::process::id()))
}

/// Best-effort removal of helper copies left in the temp folder after updates.
pub fn cleanup_stale_update_helpers_in(dir: &Path) {
    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        let name = entry.file_name();
        let name = name.to_string_lossy();
        if name.starts_with(HELPER_TEMP_PREFIX) && name.ends_with(".exe") {
            if entry.file_type().is_ok_and(|kind| kind.is_file()) {
                let _ = fs::remove_file(entry.path());
            }
        }
    }
}

pub fn cleanup_stale_update_helpers() {
    cleanup_stale_update_helpers_in(&std::env::temp_dir());
}

fn spawn_swap_helper(exe: &Path, temp: &Path, backup: &Path) -> Result<(), String> {
    use std::process::{Command, Stdio};
    // A running EXE's image is locked against rename on Windows, so the helper
    // runs from a temporary copy and can move the original path once the old
    // process has exited.
    let helper = helper_copy_path();
    let _ = fs::remove_file(&helper);
    fs::copy(exe, &helper)
        .map_err(|error| format!("Cannot prepare the update helper in the temp folder: {error}"))?;
    let mut command = Command::new(&helper);
    command
        .arg(HELPER_FLAG)
        .arg(std::process::id().to_string())
        .arg(exe)
        .arg(temp)
        .arg(backup)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        command.creation_flags(CREATE_NO_WINDOW);
    }
    if let Err(error) = command.spawn() {
        let _ = fs::remove_file(&helper);
        return Err(format!("Cannot start the update helper: {error}"));
    }
    Ok(())
}

/// Download, verify, and launch the hidden replacement helper. The caller is
/// responsible for exiting the current app after the helper has been spawned.
#[cfg(test)]
pub fn apply_update_blocking(current: &CurrentBuildInfo) -> ApplyResult {
    apply_update_blocking_with_progress(current, &mut |_| {})
}

pub fn apply_update_blocking_with_progress(
    current: &CurrentBuildInfo,
    on_progress: &mut dyn FnMut(UpdateProgress),
) -> ApplyResult {
    if !current.is_release_build {
        return ApplyResult::not_applied(
            "dev_build",
            "dev-build",
            "Development build: automatic updates apply to published main builds.",
            true,
        );
    }
    let latest = match fetch_latest_metadata() {
        Ok(latest) => latest,
        Err(failure) => {
            return ApplyResult::not_applied(
                "unavailable",
                failure.reason(),
                failure.message(),
                true,
            );
        }
    };
    if current.commit == latest.commit {
        return ApplyResult::not_applied(
            "up_to_date",
            "up-to-date",
            "Nect is already running the latest published main build.",
            false,
        );
    }
    let exe = match std::env::current_exe() {
        Ok(exe) => exe,
        Err(error) => {
            return ApplyResult::not_applied(
                "failed",
                "current-exe-unavailable",
                format!("Cannot locate the running Nect app: {error}"),
                true,
            );
        }
    };
    let temp = match download_and_verify_update_with_progress(&latest, &exe, on_progress) {
        Ok(path) => path,
        Err((reason, message)) => {
            return ApplyResult::not_applied("failed", &reason, message, true);
        }
    };
    on_progress(UpdateProgress::stage(
        "restarting",
        "Update verified. Restarting Nect…",
    ));
    let backup = update_backup_path(&exe);
    if let Err(error) = spawn_swap_helper(&exe, &temp, &backup) {
        let _ = fs::remove_file(&temp);
        return ApplyResult::not_applied("failed", "restart-failed", error, true);
    }
    ApplyResult::restarting()
}

pub fn fetch_latest_metadata() -> Result<LatestMetadata, FetchFailure> {
    let bytes = match http_get_bytes(LATEST_METADATA_URL, MAX_METADATA_BYTES) {
        Ok(bytes) => bytes,
        Err(HttpGetError::HttpStatus(status)) => return Err(status_failure(status)),
        Err(HttpGetError::Transport(message)) => return Err(FetchFailure::Offline(message)),
        Err(HttpGetError::TooLarge) => {
            return Err(FetchFailure::InvalidMetadata(
                "Update metadata exceeds its size limit".into(),
            ));
        }
        Err(HttpGetError::Rejected(message)) => {
            return Err(FetchFailure::InvalidMetadata(message));
        }
    };
    let text = String::from_utf8(bytes)
        .map_err(|_| FetchFailure::InvalidMetadata("Update metadata is not UTF-8".into()))?;
    LatestMetadata::parse_strict(&text).map_err(FetchFailure::InvalidMetadata)
}

fn status_failure(status: u32) -> FetchFailure {
    if status == 404 {
        FetchFailure::NotFound
    } else {
        FetchFailure::HttpStatus(status)
    }
}

#[tauri::command]
pub async fn check_for_update(
    identity: tauri::State<'_, BuildIdentity>,
) -> Result<UpdateCheckResult, String> {
    let current = CurrentBuildInfo::from(identity.inner());
    let result =
        match tauri::async_runtime::spawn_blocking(move || check_update(current.clone())).await {
            Ok(result) => result,
            Err(error) => {
                let current = CurrentBuildInfo::from(identity.inner());
                UpdateCheckResult::unavailable(
                    current,
                    "internal-error",
                    format!("Update check could not run: {error}"),
                )
            }
        };
    Ok(result)
}

#[tauri::command]
pub async fn apply_portable_update(
    app: tauri::AppHandle,
    identity: tauri::State<'_, BuildIdentity>,
    on_progress: tauri::ipc::Channel<UpdateProgress>,
) -> Result<ApplyResult, String> {
    let current = CurrentBuildInfo::from(identity.inner());
    let progress = on_progress.clone();
    let result = match tauri::async_runtime::spawn_blocking(move || {
        apply_update_blocking_with_progress(&current, &mut |update| {
            let _ = progress.send(update);
        })
    })
    .await
    {
        Ok(result) => result,
        Err(error) => ApplyResult::not_applied(
            "failed",
            "internal-error",
            format!("The update could not run: {error}"),
            true,
        ),
    };
    if result.applied {
        std::thread::spawn(move || {
            std::thread::sleep(Duration::from_millis(600));
            app.exit(0);
        });
    }
    Ok(result)
}

#[tauri::command]
pub fn open_release_page(url: String) -> Result<(), String> {
    let url = validate_release_url(&url)?;
    open_external_url(url.as_str())
}

#[cfg(windows)]
fn open_external_url(url: &str) -> Result<(), String> {
    use windows_sys::Win32::UI::Shell::ShellExecuteW;
    let operation: Vec<u16> = "open\0".encode_utf16().collect();
    let target: Vec<u16> = url.encode_utf16().chain([0]).collect();
    let result = unsafe {
        ShellExecuteW(
            std::ptr::null_mut(),
            operation.as_ptr(),
            target.as_ptr(),
            std::ptr::null(),
            std::ptr::null(),
            1,
        )
    };
    if (result as isize) <= 32 {
        Err("Windows could not open the release page".into())
    } else {
        Ok(())
    }
}

#[cfg(not(windows))]
fn open_external_url(_url: &str) -> Result<(), String> {
    Err("Opening the release page is supported only on Windows".into())
}

#[cfg(windows)]
fn wait_for_process_exit(pid: u32, timeout: Duration) -> bool {
    use windows_sys::Win32::Foundation::{CloseHandle, WAIT_OBJECT_0};
    use windows_sys::Win32::System::Threading::{
        OpenProcess, WaitForSingleObject, PROCESS_SYNCHRONIZE,
    };
    let handle = unsafe { OpenProcess(PROCESS_SYNCHRONIZE, 0, pid) };
    if handle.is_null() {
        // The old process already exited.
        return true;
    }
    let milliseconds = timeout.as_millis().min(u32::MAX as u128) as u32;
    let result = unsafe { WaitForSingleObject(handle, milliseconds) };
    unsafe { CloseHandle(handle) };
    result == WAIT_OBJECT_0
}

#[cfg(not(windows))]
fn wait_for_process_exit(_pid: u32, _timeout: Duration) -> bool {
    true
}

#[derive(Debug, Clone, PartialEq, Eq)]
enum HttpGetError {
    HttpStatus(u32),
    Transport(String),
    TooLarge,
    Rejected(String),
}

#[derive(Debug, Clone, PartialEq, Eq)]
enum DownloadError {
    Http(FetchFailure),
    TooLarge,
    Write(String),
}

#[cfg(windows)]
mod winhttp {
    use super::*;
    use windows_sys::Win32::Networking::WinHttp::{
        WinHttpCloseHandle, WinHttpConnect, WinHttpOpen, WinHttpOpenRequest, WinHttpQueryHeaders,
        WinHttpReadData, WinHttpReceiveResponse, WinHttpSendRequest, WinHttpSetOption,
        WinHttpSetTimeouts, INTERNET_DEFAULT_HTTPS_PORT, WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY,
        WINHTTP_ACCESS_TYPE_DEFAULT_PROXY, WINHTTP_FLAG_SECURE, WINHTTP_OPTION_REDIRECT_POLICY,
        WINHTTP_OPTION_REDIRECT_POLICY_NEVER, WINHTTP_QUERY_FLAG_NUMBER,
        WINHTTP_QUERY_RAW_HEADERS_CRLF, WINHTTP_QUERY_STATUS_CODE,
    };

    struct Handle(*mut core::ffi::c_void);
    impl Drop for Handle {
        fn drop(&mut self) {
            if !self.0.is_null() {
                unsafe {
                    WinHttpCloseHandle(self.0);
                }
            }
        }
    }

    fn wide(value: &str) -> Vec<u16> {
        value.encode_utf16().chain([0]).collect()
    }

    /// Raw header constant value (-1) selects a known header/status query.
    fn header_name_by_index() -> *const u16 {
        usize::MAX as *const u16
    }

    fn transport_error(context: &str) -> HttpGetError {
        let error = std::io::Error::last_os_error();
        HttpGetError::Transport(format!("{context}: {error}"))
    }

    pub struct Response {
        request: Handle,
        _connect: Handle,
        _session: Handle,
        status: u32,
        location: Option<String>,
    }

    impl Response {
        pub fn status(&self) -> u32 {
            self.status
        }

        pub fn location(&self) -> Option<&str> {
            self.location.as_deref()
        }

        pub fn read_into(
            &mut self,
            limit: u64,
            mut write: impl FnMut(&[u8]) -> Result<(), DownloadError>,
        ) -> Result<u64, DownloadError> {
            let mut total: u64 = 0;
            let mut buffer = vec![0u8; PIPE_BUFFER];
            loop {
                let mut read: u32 = 0;
                let ok = unsafe {
                    WinHttpReadData(
                        self.request.0,
                        buffer.as_mut_ptr() as *mut core::ffi::c_void,
                        buffer.len() as u32,
                        &mut read,
                    )
                };
                if ok == 0 {
                    return Err(DownloadError::Http(FetchFailure::Offline(format!(
                        "WinHTTP read failed: {}",
                        std::io::Error::last_os_error()
                    ))));
                }
                if read == 0 {
                    break;
                }
                let chunk = &buffer[..read as usize];
                total = total.saturating_add(read as u64);
                if total > limit {
                    return Err(DownloadError::TooLarge);
                }
                write(chunk)?;
            }
            Ok(total)
        }
    }

    fn query_status(request: *mut core::ffi::c_void) -> Result<u32, HttpGetError> {
        let mut status: u32 = 0;
        let mut length = std::mem::size_of::<u32>() as u32;
        let mut index: u32 = 0;
        let ok = unsafe {
            WinHttpQueryHeaders(
                request,
                WINHTTP_QUERY_STATUS_CODE | WINHTTP_QUERY_FLAG_NUMBER,
                header_name_by_index(),
                &mut status as *mut u32 as *mut core::ffi::c_void,
                &mut length,
                &mut index,
            )
        };
        if ok == 0 {
            return Err(transport_error("WinHTTP status query failed"));
        }
        Ok(status)
    }

    fn query_raw_headers(request: *mut core::ffi::c_void) -> Result<String, HttpGetError> {
        let mut length: u32 = 0;
        let mut index: u32 = 0;
        unsafe {
            WinHttpQueryHeaders(
                request,
                WINHTTP_QUERY_RAW_HEADERS_CRLF,
                header_name_by_index(),
                std::ptr::null_mut(),
                &mut length,
                &mut index,
            );
        }
        if length == 0 {
            return Ok(String::new());
        }
        let mut buffer = vec![0u16; (length as usize / 2) + 2];
        let mut written = (buffer.len() * 2) as u32;
        index = 0;
        let ok = unsafe {
            WinHttpQueryHeaders(
                request,
                WINHTTP_QUERY_RAW_HEADERS_CRLF,
                header_name_by_index(),
                buffer.as_mut_ptr() as *mut core::ffi::c_void,
                &mut written,
                &mut index,
            )
        };
        if ok == 0 {
            return Err(transport_error("WinHTTP header query failed"));
        }
        let units = ((written as usize) / 2).min(buffer.len()).saturating_sub(1);
        Ok(String::from_utf16_lossy(&buffer[..units]))
    }

    fn location_from_headers(headers: &str) -> Option<String> {
        headers.lines().find_map(|line| {
            let (name, value) = line.split_once(':')?;
            if name.trim().eq_ignore_ascii_case("location") {
                let value = value.trim();
                (!value.is_empty()).then(|| value.to_string())
            } else {
                None
            }
        })
    }

    pub fn get(url: &Url) -> Result<Response, HttpGetError> {
        let host = url
            .host_str()
            .ok_or_else(|| HttpGetError::Rejected("Update URL has no host".into()))?;
        let host_w = wide(host);
        let agent_w = wide("NectSVG-PortableUpdater/1");
        let session_ptr = unsafe {
            let automatic = WinHttpOpen(
                agent_w.as_ptr(),
                WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY,
                std::ptr::null(),
                std::ptr::null(),
                0,
            );
            if automatic.is_null() {
                WinHttpOpen(
                    agent_w.as_ptr(),
                    WINHTTP_ACCESS_TYPE_DEFAULT_PROXY,
                    std::ptr::null(),
                    std::ptr::null(),
                    0,
                )
            } else {
                automatic
            }
        };
        let session = Handle(session_ptr);
        if session.0.is_null() {
            return Err(transport_error("WinHTTP session could not be opened"));
        }
        let timeout_ok = unsafe { WinHttpSetTimeouts(session.0, 5_000, 10_000, 15_000, 30_000) };
        if timeout_ok == 0 {
            return Err(transport_error("WinHTTP timeouts could not be set"));
        }
        let policy: u32 = WINHTTP_OPTION_REDIRECT_POLICY_NEVER;
        let policy_ok = unsafe {
            WinHttpSetOption(
                session.0,
                WINHTTP_OPTION_REDIRECT_POLICY,
                &policy as *const u32 as *const core::ffi::c_void,
                std::mem::size_of::<u32>() as u32,
            )
        };
        if policy_ok == 0 {
            return Err(transport_error("WinHTTP redirect policy failed"));
        }
        let port = url.port().unwrap_or(INTERNET_DEFAULT_HTTPS_PORT);
        let connect = Handle(unsafe { WinHttpConnect(session.0, host_w.as_ptr(), port, 0) });
        if connect.0.is_null() {
            return Err(transport_error("WinHTTP connection handle failed"));
        }
        let path = {
            let mut path = url.path().to_string();
            if path.is_empty() {
                path.push('/');
            }
            if let Some(query) = url.query() {
                path.push('?');
                path.push_str(query);
            }
            path
        };
        let path_w = wide(&path);
        let verb_w = wide("GET");
        let request = Handle(unsafe {
            WinHttpOpenRequest(
                connect.0,
                verb_w.as_ptr(),
                path_w.as_ptr(),
                std::ptr::null(),
                std::ptr::null(),
                std::ptr::null(),
                WINHTTP_FLAG_SECURE,
            )
        });
        if request.0.is_null() {
            return Err(transport_error("WinHTTP request handle failed"));
        }
        let send_ok = unsafe {
            WinHttpSendRequest(request.0, std::ptr::null(), 0, std::ptr::null(), 0, 0, 0)
        };
        if send_ok == 0 {
            return Err(transport_error("WinHTTP request failed"));
        }
        let receive_ok = unsafe { WinHttpReceiveResponse(request.0, std::ptr::null_mut()) };
        if receive_ok == 0 {
            return Err(transport_error("WinHTTP response failed"));
        }
        let status = query_status(request.0)?;
        let location = if matches!(status, 301 | 302 | 303 | 307 | 308) {
            let headers = query_raw_headers(request.0)?;
            location_from_headers(&headers)
        } else {
            None
        };
        Ok(Response {
            request,
            _connect: connect,
            _session: session,
            status,
            location,
        })
    }
}

#[cfg(windows)]
fn resolve_redirect(current: &Url, location: &str) -> Result<Url, HttpGetError> {
    let next = current
        .join(location)
        .map_err(|_| HttpGetError::Rejected("Update redirect location is invalid".into()))?;
    validate_download_url(next.as_str()).map_err(HttpGetError::Rejected)
}

#[cfg(windows)]
fn http_get_bytes(url: &str, max_bytes: u64) -> Result<Vec<u8>, HttpGetError> {
    let mut current = validate_download_url(url).map_err(HttpGetError::Rejected)?;
    for redirect in 0..=MAX_REDIRECTS {
        let mut response = winhttp::get(&current)?;
        let status = response.status();
        if matches!(status, 301 | 302 | 303 | 307 | 308) {
            let location = response
                .location()
                .ok_or_else(|| HttpGetError::Rejected("Update redirect has no location".into()))?
                .to_string();
            if redirect == MAX_REDIRECTS {
                return Err(HttpGetError::Rejected("Too many update redirects".into()));
            }
            current = resolve_redirect(&current, &location)?;
            continue;
        }
        if status != 200 {
            return Err(HttpGetError::HttpStatus(status));
        }
        let mut body = Vec::new();
        response
            .read_into(max_bytes, |chunk| {
                body.extend_from_slice(chunk);
                Ok(())
            })
            .map_err(|error| match error {
                DownloadError::Http(FetchFailure::Offline(message)) => {
                    HttpGetError::Transport(message)
                }
                DownloadError::TooLarge => HttpGetError::TooLarge,
                DownloadError::Write(_) => HttpGetError::Transport("Body read failed".into()),
                DownloadError::Http(other) => HttpGetError::Transport(other.message()),
            })?;
        return Ok(body);
    }
    Err(HttpGetError::Rejected("Too many update redirects".into()))
}

#[cfg(not(windows))]
fn http_get_bytes(_url: &str, _max_bytes: u64) -> Result<Vec<u8>, HttpGetError> {
    Err(HttpGetError::Transport(
        "HTTPS updates are supported only on Windows".into(),
    ))
}

#[cfg(windows)]
fn http_download_to_writer(
    url: &str,
    max_bytes: u64,
    writer: &mut impl Write,
    on_progress: &mut dyn FnMut(u64),
) -> Result<(), DownloadError> {
    let mut current = validate_download_url(url)
        .map_err(|message| DownloadError::Http(FetchFailure::InvalidMetadata(message)))?;
    for redirect in 0..=MAX_REDIRECTS {
        let mut response = winhttp::get(&current).map_err(|error| match error {
            HttpGetError::HttpStatus(status) => DownloadError::Http(status_failure(status)),
            HttpGetError::Transport(message) => DownloadError::Http(FetchFailure::Offline(message)),
            HttpGetError::TooLarge => DownloadError::TooLarge,
            HttpGetError::Rejected(message) => {
                DownloadError::Http(FetchFailure::InvalidMetadata(message))
            }
        })?;
        let status = response.status();
        if matches!(status, 301 | 302 | 303 | 307 | 308) {
            let location = response
                .location()
                .ok_or_else(|| {
                    DownloadError::Http(FetchFailure::InvalidMetadata(
                        "Update redirect has no location".into(),
                    ))
                })?
                .to_string();
            if redirect == MAX_REDIRECTS {
                return Err(DownloadError::Http(FetchFailure::InvalidMetadata(
                    "Too many update redirects".into(),
                )));
            }
            current = resolve_redirect(&current, &location).map_err(|error| {
                DownloadError::Http(FetchFailure::InvalidMetadata(match error {
                    HttpGetError::Rejected(message) => message,
                    other => format!("Update redirect rejected: {other:?}"),
                }))
            })?;
            continue;
        }
        if status != 200 {
            return Err(DownloadError::Http(status_failure(status)));
        }
        let mut downloaded: u64 = 0;
        response.read_into(max_bytes, |chunk| {
            writer
                .write_all(chunk)
                .map_err(|error| DownloadError::Write(error.to_string()))?;
            downloaded = downloaded.saturating_add(chunk.len() as u64);
            on_progress(downloaded);
            Ok(())
        })?;
        return Ok(());
    }
    Err(DownloadError::Http(FetchFailure::InvalidMetadata(
        "Too many update redirects".into(),
    )))
}

#[cfg(not(windows))]
fn http_download_to_writer(
    _url: &str,
    _max_bytes: u64,
    _writer: &mut impl Write,
    _on_progress: &mut dyn FnMut(u64),
) -> Result<(), DownloadError> {
    Err(DownloadError::Http(FetchFailure::Offline(
        "HTTPS updates are supported only on Windows".into(),
    )))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicU64, Ordering};

    static COUNTER: AtomicU64 = AtomicU64::new(0);

    const COMMIT_A: &str = "1111111111111111111111111111111111111111";
    const COMMIT_B: &str = "2222222222222222222222222222222222222222";
    const VALID_SHA: &str = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";

    fn test_root() -> PathBuf {
        let preferred = std::env::var_os("NECT_UPDATER_TEST_DIR")
            .map(PathBuf::from)
            .unwrap_or_else(|| PathBuf::from(r"E:\CodexCache\Temp\nect-build\updater-test"));
        if fs::create_dir_all(&preferred).is_ok() {
            return preferred;
        }
        let fallback = std::env::temp_dir().join("nect-updater-test");
        fs::create_dir_all(&fallback).expect("create fallback updater test directory");
        fallback
    }

    struct TestDir(PathBuf);
    impl TestDir {
        fn new(name: &str) -> Self {
            let id = COUNTER.fetch_add(1, Ordering::Relaxed);
            let path = test_root().join(format!("{name}-{}-{id}", std::process::id()));
            let _ = fs::remove_dir_all(&path);
            fs::create_dir_all(&path).expect("create updater test dir");
            Self(path)
        }
    }
    impl Drop for TestDir {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    fn metadata_json(commit: &str, sha256: &str) -> String {
        format!(
            r#"{{
              "schemaVersion": 1,
              "channel": "main",
              "version": "0.1.0",
              "commit": "{commit}",
              "shortCommit": "{}",
              "commitSubject": "Merge the latest editor changes",
              "publishedAt": "2026-12-18T09:30:00.000Z",
              "assetName": "nect-svg-desktop.exe",
              "downloadUrl": "https://github.com/46slv/Nect/releases/download/latest-main/nect-svg-desktop.exe",
              "releaseUrl": "https://github.com/46slv/Nect/releases/tag/latest-main",
              "sha256": "{sha256}",
              "size": 42
            }}"#,
            &commit[..8]
        )
    }

    fn valid_metadata() -> LatestMetadata {
        LatestMetadata::parse_strict(&metadata_json(COMMIT_A, VALID_SHA)).expect("valid metadata")
    }

    fn current(commit: &str, release: bool) -> CurrentBuildInfo {
        CurrentBuildInfo {
            version: "0.1.0".into(),
            commit: commit.into(),
            short_commit: commit.get(..8).unwrap_or("").into(),
            is_release_build: release,
        }
    }

    fn sha256_of(bytes: &[u8]) -> String {
        hex_lower(&Sha256::digest(bytes))
    }

    #[test]
    fn latest_metadata_parses_strict_schema() {
        let metadata = valid_metadata();
        assert_eq!(metadata.schema_version, 1);
        assert_eq!(metadata.channel, "main");
        assert_eq!(metadata.commit, COMMIT_A);
        assert_eq!(metadata.short_commit, &COMMIT_A[..8]);
        assert_eq!(metadata.size, 42);
        assert_eq!(metadata.sha256, VALID_SHA);
    }

    #[test]
    fn latest_metadata_rejects_invalid_json_sha_and_fields() {
        for text in ["", "{", "null", "[]", "not json"] {
            assert!(LatestMetadata::parse_strict(text).is_err(), "{text:?}");
        }
        for sha in [
            "",
            "abc",
            "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
            "zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz",
            "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
            "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        ] {
            assert!(
                LatestMetadata::parse_strict(&metadata_json(COMMIT_A, sha)).is_err(),
                "sha {sha:?}"
            );
        }
        let base: serde_json::Value =
            serde_json::from_str(&metadata_json(COMMIT_A, VALID_SHA)).unwrap();
        for (key, value) in [
            ("schemaVersion", serde_json::json!(2)),
            ("channel", serde_json::json!("stable")),
            ("commit", serde_json::json!("not-a-commit")),
            ("shortCommit", serde_json::json!("deadbeef")),
            ("commitSubject", serde_json::json!("bad\nsubject")),
            ("publishedAt", serde_json::json!("yesterday")),
            ("assetName", serde_json::json!("other.exe")),
            (
                "downloadUrl",
                serde_json::json!(
                    "http://github.com/46slv/Nect/releases/download/latest-main/a.exe"
                ),
            ),
            (
                "downloadUrl",
                serde_json::json!("https://example.com/a.exe"),
            ),
            (
                "releaseUrl",
                serde_json::json!("https://example.com/releases"),
            ),
            ("size", serde_json::json!(0)),
            ("size", serde_json::json!(-1)),
        ] {
            let mut changed = base.clone();
            changed[key] = value;
            assert!(
                LatestMetadata::parse_strict(&changed.to_string()).is_err(),
                "field {key} should reject"
            );
        }
    }

    #[test]
    fn commit_comparison_reports_up_to_date_update_available_and_dev_build() {
        let latest = valid_metadata();
        assert_eq!(
            compare_update_status(&current(COMMIT_A, true), &latest),
            "up_to_date"
        );
        assert_eq!(
            compare_update_status(&current(COMMIT_B, true), &latest),
            "update_available"
        );
        assert_eq!(
            compare_update_status(&current(COMMIT_B, false), &latest),
            "dev_build"
        );
    }

    #[test]
    fn dev_build_check_returns_structured_dev_build_without_network() {
        let result = check_update(current(COMMIT_B, false));
        assert_eq!(result.status, "dev_build");
        assert_eq!(result.reason, Some("dev-build"));
        assert!(result.latest.is_none());
        assert_eq!(result.current.commit, COMMIT_B);
        assert_eq!(result.current.short_commit, &COMMIT_B[..8]);
        assert!(!result.current.is_release_build);
    }

    #[test]
    fn download_url_allowlist_accepts_only_https_allowed_hosts() {
        for allowed in [
            "https://github.com/46slv/Nect/releases/download/latest-main/nect-svg-desktop.exe",
            "https://objects.githubusercontent.com/github-production-release-asset/123/456",
            "https://release-assets.githubusercontent.com/github-production-release-asset/123/456",
        ] {
            assert!(validate_download_url(allowed).is_ok(), "{allowed}");
        }
        for rejected in [
            "http://github.com/46slv/Nect/releases/download/latest-main/nect-svg-desktop.exe",
            "https://example.com/nect-svg-desktop.exe",
            "https://github.com.evil.example/nect-svg-desktop.exe",
            "https://evilgithub.com/nect-svg-desktop.exe",
            "https://github.com@evil.example/nect-svg-desktop.exe",
            "https://user:pass@github.com/nect-svg-desktop.exe",
            "https://raw.githubusercontent.com/46slv/Nect/main/README.md",
            "https://objects.githubusercontent.com:8443/file",
            "file:///C:/Windows/System32/calc.exe",
            "ftp://github.com/file",
            "not a url",
        ] {
            assert!(validate_download_url(rejected).is_err(), "{rejected}");
        }
    }

    #[test]
    fn release_page_url_is_restricted_to_nect_releases() {
        for allowed in [
            "https://github.com/46slv/Nect/releases",
            "https://github.com/46slv/Nect/releases/tag/latest-main",
            "https://github.com/46slv/Nect/releases/download/latest-main/latest.json",
        ] {
            assert!(validate_release_url(allowed).is_ok(), "{allowed}");
        }
        for rejected in [
            "http://github.com/46slv/Nect/releases/tag/latest-main",
            "https://github.com/46slv/Nect/releases-other/tag/latest-main",
            "https://github.com/46slv/Other/releases/tag/latest-main",
            "https://github.com/46slv/Nect/issues",
            "https://github.com.evil.example/46slv/Nect/releases",
            "javascript:alert(1)",
            "https://github.com/46slv/Nect/releases?x=1",
        ] {
            assert!(validate_release_url(rejected).is_err(), "{rejected}");
        }
    }

    #[test]
    fn sha256_verification_passes_matching_file_and_keeps_it() {
        let dir = TestDir::new("verify-pass");
        let file = dir.0.join("nect-svg-desktop.exe.update-tmp");
        let bytes = b"verified portable update bytes";
        fs::write(&file, bytes).unwrap();
        verify_update_file(&file, bytes.len() as u64, &sha256_of(bytes)).unwrap();
        assert_eq!(fs::read(&file).unwrap(), bytes);
    }

    #[test]
    fn sha256_mismatch_and_empty_or_wrong_size_delete_temp_only() {
        let dir = TestDir::new("verify-fail");
        let target = dir.0.join("nect-svg-desktop.exe");
        fs::write(&target, b"current executable remains untouched").unwrap();
        let temp = dir.0.join("nect-svg-desktop.exe.update-tmp");
        let bytes = b"tampered portable update bytes";
        fs::write(&temp, bytes).unwrap();
        let error = verify_update_file(&temp, bytes.len() as u64, VALID_SHA).unwrap_err();
        assert!(error.contains("SHA-256 mismatch"), "{error}");
        assert!(!temp.exists(), "mismatched temp must be deleted");
        assert_eq!(
            fs::read(&target).unwrap(),
            b"current executable remains untouched"
        );

        for write in [Vec::new(), b"short".to_vec()] {
            fs::write(&temp, &write).unwrap();
            let expected = if write.is_empty() { 0 } else { 42 };
            assert!(verify_update_file(&temp, expected, VALID_SHA).is_err());
            assert!(!temp.exists(), "rejected temp must be deleted");
        }
        assert!(verify_update_file(&temp, 10, "not-a-sha256").is_err());
    }

    #[test]
    fn swap_moves_backup_and_installs_new_then_cleans_backup() {
        let dir = TestDir::new("swap-success");
        let target = dir.0.join("nect-svg-desktop.exe");
        let temp = dir.0.join("nect-svg-desktop.exe.update-tmp");
        let backup = dir.0.join("nect-svg-desktop.exe.bak");
        fs::write(&target, b"old app").unwrap();
        fs::write(&temp, b"new app").unwrap();
        let launched = std::cell::Cell::new(false);
        complete_swap(&target, &temp, &backup, |path| {
            assert_eq!(path, target.as_path());
            assert_eq!(fs::read(path).unwrap(), b"new app");
            assert_eq!(fs::read(&backup).unwrap(), b"old app");
            launched.set(true);
            Ok(())
        })
        .unwrap();
        assert!(launched.get());
        assert_eq!(fs::read(&target).unwrap(), b"new app");
        assert!(!temp.exists());
        assert!(!backup.exists());
    }

    #[test]
    fn swap_rolls_back_from_backup_when_new_app_launch_fails() {
        let dir = TestDir::new("swap-rollback");
        let target = dir.0.join("nect-svg-desktop.exe");
        let temp = dir.0.join("nect-svg-desktop.exe.update-tmp");
        let backup = dir.0.join("nect-svg-desktop.exe.bak");
        fs::write(&target, b"old app").unwrap();
        fs::write(&temp, b"broken new app").unwrap();
        let error = complete_swap(&target, &temp, &backup, |_| {
            Err("simulated launch failure".into())
        })
        .unwrap_err();
        assert!(error.contains("simulated launch failure"), "{error}");
        assert_eq!(fs::read(&target).unwrap(), b"old app");
        assert!(!backup.exists());
        assert!(!temp.exists());
    }

    #[test]
    fn second_rename_failure_rolls_back_to_previous_app() {
        let dir = TestDir::new("rename-rollback");
        let target = dir.0.join("nect-svg-desktop.exe");
        let backup = dir.0.join("nect-svg-desktop.exe.bak");
        fs::write(&target, b"old app").unwrap();
        let missing_temp = dir.0.join("missing.update-tmp");
        assert!(perform_swap(&target, &missing_temp, &backup).is_err());
        assert_eq!(fs::read(&target).unwrap(), b"old app");
        assert!(!backup.exists());
    }

    #[test]
    fn startup_cleanup_removes_only_leftover_bak_and_update_tmp() {
        let dir = TestDir::new("cleanup");
        let exe = dir.0.join("nect-svg-desktop.exe");
        let backup = dir.0.join("nect-svg-desktop.exe.bak");
        let temp = dir.0.join("nect-svg-desktop.exe.update-tmp");
        let other = dir.0.join("user-file.txt");
        fs::write(&exe, b"app").unwrap();
        fs::write(&backup, b"old").unwrap();
        fs::write(&temp, b"partial").unwrap();
        fs::write(&other, b"keep").unwrap();
        cleanup_update_leftovers(&exe).unwrap();
        assert!(exe.exists());
        assert!(other.exists());
        assert!(!backup.exists());
        assert!(!temp.exists());
        cleanup_update_leftovers(&exe).unwrap();
    }

    #[test]
    fn startup_cleanup_restores_backup_when_app_missing() {
        let dir = TestDir::new("cleanup-restore");
        let exe = dir.0.join("nect-svg-desktop.exe");
        let backup = dir.0.join("nect-svg-desktop.exe.bak");
        fs::write(&backup, b"last good app").unwrap();
        cleanup_update_leftovers(&exe).unwrap();
        assert_eq!(fs::read(&exe).unwrap(), b"last good app");
        assert!(!backup.exists());
    }

    #[test]
    fn helper_cleanup_removes_only_its_own_temp_copies() {
        let dir = TestDir::new("helper-cleanup");
        let helper = dir.0.join("nect-svg-desktop-update-helper-1234.exe");
        let other = dir.0.join("someone-else.exe");
        let text = dir.0.join("nect-svg-desktop-update-helper-notes.txt");
        fs::write(&helper, b"helper copy").unwrap();
        fs::write(&other, b"keep").unwrap();
        fs::write(&text, b"keep").unwrap();
        cleanup_stale_update_helpers_in(&dir.0);
        assert!(!helper.exists());
        assert!(other.exists());
        assert!(text.exists());
    }

    #[test]
    fn unwritable_folder_returns_structured_failure_without_touching_current_exe() {
        let dir = TestDir::new("unwritable");
        let file_as_parent = dir.0.join("not-a-directory");
        fs::write(&file_as_parent, b"plain file").unwrap();
        let fake_exe = file_as_parent.join("nect-svg-desktop.exe");
        let metadata = valid_metadata();
        let (reason, message) = download_and_verify_update(&metadata, &fake_exe).unwrap_err();
        assert_eq!(reason, "folder-not-writable");
        assert!(message.contains("not writable"), "{message}");
        assert_eq!(fs::read(&file_as_parent).unwrap(), b"plain file");
    }

    #[test]
    fn apply_rejects_dev_build_before_download() {
        let mut progress = Vec::new();
        let result =
            apply_update_blocking_with_progress(&current(COMMIT_B, false), &mut |update| {
                progress.push(update)
            });
        assert!(!result.applied);
        assert_eq!(result.reason.as_deref(), Some("dev-build"));
        assert_eq!(result.status, "dev_build");
        assert!(progress.is_empty());
    }

    #[test]
    fn progress_payload_reports_download_percentage_and_stages() {
        let downloading = UpdateProgress::downloading(512, 1024);
        assert_eq!(downloading.stage, "downloading");
        assert_eq!(downloading.message, "Downloading update… 50%");
        assert_eq!(downloading.downloaded, Some(512));
        assert_eq!(downloading.total, Some(1024));
        assert_eq!(downloading.percent, Some(50));
        assert_eq!(
            serde_json::to_string(&downloading).unwrap(),
            r#"{"stage":"downloading","message":"Downloading update… 50%","downloaded":512,"total":1024,"percent":50}"#
        );

        let verifying = UpdateProgress::stage("verifying", "Verifying update size and SHA-256…");
        assert_eq!(verifying.percent, None);
        assert_eq!(verifying.message, "Verifying update size and SHA-256…");
        let restarting = UpdateProgress::stage("restarting", "Update verified. Restarting Nect…");
        assert_eq!(restarting.stage, "restarting");
        assert_eq!(UpdateProgress::downloading(200, 100).percent, Some(100));
        assert_eq!(UpdateProgress::downloading(1, 0).percent, Some(0));
    }

    #[test]
    fn retry_with_backoff_recovers_after_transient_errors_and_stops_at_limit() {
        let mut attempts = 0;
        let mut sleeps = Vec::new();
        retry_with_backoff(
            3,
            || {
                attempts += 1;
                if attempts < 3 {
                    Err("locked".into())
                } else {
                    Ok(())
                }
            },
            |n| sleeps.push(n),
        )
        .unwrap();
        assert_eq!(attempts, 3);
        assert_eq!(sleeps, vec![1, 2]);

        let mut fail_attempts = 0;
        let error = retry_with_backoff(
            2,
            || {
                fail_attempts += 1;
                Err(format!("locked-{fail_attempts}"))
            },
            |_| {},
        )
        .unwrap_err();
        assert_eq!(fail_attempts, 3);
        assert_eq!(error, "locked-3");
    }
}
