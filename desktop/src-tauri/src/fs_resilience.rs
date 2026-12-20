//! Transient sharing-violation retries for atomic replacement and reads.
//! Google Drive for Desktop briefly holds files open while syncing; a cold
//! `MoveFileExW` or `File::open` in that window fails with sharing/lock errors.
use std::{fs, io, path::Path, time::Duration};

pub(crate) const WRITE_RETRY_DELAYS_MS: [u64; 6] = [100, 200, 400, 800, 1200, 1500];
pub(crate) const READ_RETRY_DELAYS_MS: [u64; 4] = [50, 100, 200, 400];

/// Windows sharing/lock violations (`ERROR_SHARING_VIOLATION` 32 and
/// `ERROR_LOCK_VIOLATION` 33) plus permission-denied spellings of the same
/// transient condition. Anything else is a permanent failure and is surfaced
/// immediately so existing error behavior stays intact.
pub(crate) fn is_share_violation(error: &io::Error) -> bool {
    matches!(error.raw_os_error(), Some(32) | Some(33))
        || error.kind() == io::ErrorKind::PermissionDenied
}

pub(crate) fn retry_transient<T>(
    delays: &[u64],
    mut operation: impl FnMut() -> io::Result<T>,
) -> io::Result<T> {
    let mut retry = 0;
    loop {
        match operation() {
            Ok(value) => return Ok(value),
            Err(error) if is_share_violation(&error) && retry < delays.len() => {
                std::thread::sleep(Duration::from_millis(delays[retry]));
                retry += 1;
            }
            Err(error) => return Err(error),
        }
    }
}

pub(crate) fn write_retry<T>(operation: impl FnMut() -> io::Result<T>) -> io::Result<T> {
    retry_transient(&WRITE_RETRY_DELAYS_MS, operation)
}

pub(crate) fn read_retry<T>(operation: impl FnMut() -> io::Result<T>) -> io::Result<T> {
    retry_transient(&READ_RETRY_DELAYS_MS, operation)
}

/// Replace `path` with an already written and synced staged file, retrying
/// transient sharing violations. `NamedTempFile::persist` keeps ownership of
/// the staged file on failure, so the same bytes can be retried safely and the
/// original destination stays intact until one replacement succeeds.
pub(crate) fn persist_retry(
    mut staged: tempfile::NamedTempFile,
    path: &Path,
) -> Result<(), String> {
    let mut retry = 0;
    loop {
        match staged.persist(path) {
            Ok(_) => return Ok(()),
            Err(error)
                if is_share_violation(&error.error) && retry < WRITE_RETRY_DELAYS_MS.len() =>
            {
                std::thread::sleep(Duration::from_millis(WRITE_RETRY_DELAYS_MS[retry]));
                retry += 1;
                staged = error.file;
            }
            Err(error) => return Err(error.error.to_string()),
        }
    }
}

/// Move a staged file to a destination that must not already exist, retrying
/// transient sharing violations. Returns the underlying error so callers can
/// distinguish an existence collision (`AlreadyExists`) from real failures.
pub(crate) fn persist_noclobber_retry(
    mut staged: tempfile::NamedTempFile,
    path: &Path,
) -> io::Result<()> {
    let mut retry = 0;
    loop {
        match staged.persist_noclobber(path) {
            Ok(_) => return Ok(()),
            Err(error)
                if is_share_violation(&error.error) && retry < WRITE_RETRY_DELAYS_MS.len() =>
            {
                std::thread::sleep(Duration::from_millis(WRITE_RETRY_DELAYS_MS[retry]));
                retry += 1;
                staged = error.file;
            }
            Err(error) => return Err(error.error),
        }
    }
}

pub(crate) fn stage_bytes(path: &Path, bytes: &[u8]) -> Result<tempfile::NamedTempFile, String> {
    let parent = path.parent().ok_or("Invalid destination")?;
    let mut staged = tempfile::NamedTempFile::new_in(parent).map_err(|e| e.to_string())?;
    use io::Write;
    staged.write_all(bytes).map_err(|e| e.to_string())?;
    staged.as_file().sync_all().map_err(|e| e.to_string())?;
    Ok(staged)
}

/// Atomic replacement with Google Drive sharing-violation retries.
pub(crate) fn atomic_write(path: &Path, bytes: &[u8]) -> Result<(), String> {
    let staged = stage_bytes(path, bytes)?;
    persist_retry(staged, path)
}

/// Atomic creation that never replaces an existing file.
pub(crate) fn create_new_atomic(path: &Path, bytes: &[u8]) -> io::Result<()> {
    let staged = stage_bytes(path, bytes).map_err(|message| io::Error::other(message))?;
    persist_noclobber_retry(staged, path)
}

/// Read a bounded byte range with transient read retries. `None` means the
/// file does not exist.
pub(crate) fn read_bytes_if_exists(path: &Path, limit: u64) -> io::Result<Option<Vec<u8>>> {
    use io::Read;
    read_retry(|| match fs::File::open(path) {
        Ok(file) => {
            let mut bytes = Vec::new();
            file.take(limit + 1).read_to_end(&mut bytes)?;
            Ok(Some(bytes))
        }
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(None),
        Err(error) => Err(error),
    })
}

/// Rename with transient sharing-violation retries.
pub(crate) fn rename_retry(from: &Path, to: &Path) -> Result<(), String> {
    write_retry(|| fs::rename(from, to)).map_err(|e| e.to_string())
}

/// Remove a file with transient sharing-violation retries.
pub(crate) fn remove_retry(path: &Path) -> Result<(), String> {
    write_retry(|| fs::remove_file(path)).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn share_violations_are_recognized_and_permanent_errors_are_not_retried() {
        assert!(is_share_violation(&io::Error::from_raw_os_error(32)));
        assert!(is_share_violation(&io::Error::from_raw_os_error(33)));
        assert!(is_share_violation(&io::Error::from(
            io::ErrorKind::PermissionDenied
        )));
        assert_eq!(
            io::Error::from_raw_os_error(5).kind(),
            io::ErrorKind::PermissionDenied
        );
        assert!(!is_share_violation(&io::Error::from(
            io::ErrorKind::NotFound
        )));
        assert!(!is_share_violation(&io::Error::from_raw_os_error(123)));
    }

    #[test]
    fn retry_uses_backoff_then_succeeds_and_stops_after_the_last_delay() {
        let mut attempts = 0;
        let value = retry_transient(&[1, 2, 3], || {
            attempts += 1;
            if attempts < 3 {
                Err(io::Error::from_raw_os_error(32))
            } else {
                Ok("ok")
            }
        })
        .unwrap();
        assert_eq!(value, "ok");
        assert_eq!(attempts, 3);

        let mut attempts = 0;
        let result = retry_transient(&[1, 1], || {
            attempts += 1;
            Err::<(), _>(io::Error::from_raw_os_error(33))
        });
        assert_eq!(result.unwrap_err().raw_os_error(), Some(33));
        assert_eq!(attempts, 3);

        let mut attempts = 0;
        let result = retry_transient(&[1, 2], || {
            attempts += 1;
            Err::<(), _>(io::Error::from(io::ErrorKind::InvalidInput))
        });
        assert_eq!(result.unwrap_err().kind(), io::ErrorKind::InvalidInput);
        assert_eq!(attempts, 1);
    }

    #[test]
    fn write_delays_match_the_google_drive_policy() {
        assert_eq!(WRITE_RETRY_DELAYS_MS, [100, 200, 400, 800, 1200, 1500]);
        assert_eq!(READ_RETRY_DELAYS_MS.len(), 4);
    }

    #[test]
    fn atomic_write_replaces_bytes_and_create_new_never_overwrites() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("project.nect");
        atomic_write(&path, b"first").unwrap();
        assert_eq!(fs::read(&path).unwrap(), b"first");
        atomic_write(&path, b"second").unwrap();
        assert_eq!(fs::read(&path).unwrap(), b"second");
        let error = create_new_atomic(&path, b"third").unwrap_err();
        assert_eq!(error.kind(), io::ErrorKind::AlreadyExists);
        assert_eq!(fs::read(&path).unwrap(), b"second");
        let fresh = dir.path().join("fresh.nect");
        create_new_atomic(&fresh, b"fourth").unwrap();
        assert_eq!(fs::read(&fresh).unwrap(), b"fourth");
        assert_eq!(
            read_bytes_if_exists(&fresh, 100).unwrap().unwrap(),
            b"fourth"
        );
        assert_eq!(
            read_bytes_if_exists(&dir.path().join("missing"), 100).unwrap(),
            None
        );
    }

    #[cfg(windows)]
    #[test]
    fn write_and_read_retry_while_another_handle_holds_a_share_violation() {
        use std::os::windows::fs::OpenOptionsExt;
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("project.nect");
        fs::write(&path, b"original").unwrap();
        let locked_path = path.clone();
        let handle = std::thread::spawn(move || {
            let file = fs::OpenOptions::new()
                .read(true)
                .share_mode(0)
                .open(&locked_path)
                .unwrap();
            std::thread::sleep(Duration::from_millis(350));
            drop(file);
        });
        std::thread::sleep(Duration::from_millis(40));
        atomic_write(&path, b"replacement").unwrap();
        handle.join().unwrap();
        assert_eq!(fs::read(&path).unwrap(), b"replacement");

        let locked_path = path.clone();
        let handle = std::thread::spawn(move || {
            let file = fs::OpenOptions::new()
                .read(true)
                .share_mode(0)
                .open(&locked_path)
                .unwrap();
            std::thread::sleep(Duration::from_millis(120));
            drop(file);
        });
        std::thread::sleep(Duration::from_millis(20));
        assert_eq!(
            read_bytes_if_exists(&path, 100).unwrap().unwrap(),
            b"replacement"
        );
        handle.join().unwrap();
    }
}
