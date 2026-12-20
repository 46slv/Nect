//! Single-instance handoff for `.nect` / `.json` file launches, implemented
//! directly on Win32 named pipes and a session-local mutex (no extra crates).
//! Acceptance runs (`NECT_SVG_ACCEPTANCE_ROOT`) skip this module completely so
//! isolated test instances never see or talk to each other.
use std::{
    ffi::OsString,
    path::{Path, PathBuf},
};

pub const OPEN_FILE_EVENT: &str = "nect://open-file";
const MAX_MESSAGE_BYTES: usize = 32_768;

fn instance_id(exe: &Path) -> String {
    use sha2::{Digest, Sha256};
    let key = crate::project_library::plain_path(exe)
        .to_string_lossy()
        .replace('/', "\\")
        .to_ascii_lowercase();
    let digest = Sha256::digest(key.as_bytes());
    digest[..8]
        .iter()
        .map(|byte| format!("{byte:02x}"))
        .collect()
}

pub fn pipe_name(exe: &Path) -> String {
    format!(r"\\.\pipe\nect-svg-open-v1-{}", instance_id(exe))
}

pub fn mutex_name(exe: &Path) -> String {
    format!(r"Local\NectSvgSingleInstance-v1-{}", instance_id(exe))
}

/// Picks the first existing `.nect` / `.json` file argument. Flags, missing
/// paths, directories and other extensions are ignored.
pub fn detect_open_path(args: impl IntoIterator<Item = OsString>) -> Option<PathBuf> {
    for arg in args {
        let text = arg.to_string_lossy();
        let trimmed = text.trim();
        if trimmed.is_empty() || trimmed.starts_with('-') {
            continue;
        }
        let path = PathBuf::from(&arg);
        let allowed = path
            .extension()
            .and_then(|extension| extension.to_str())
            .is_some_and(|extension| {
                extension.eq_ignore_ascii_case("nect") || extension.eq_ignore_ascii_case("json")
            });
        if !allowed {
            continue;
        }
        let Ok(metadata) = std::fs::metadata(&path) else {
            continue;
        };
        if !metadata.is_file() {
            continue;
        }
        let resolved = std::fs::canonicalize(&path)
            .map(|resolved| crate::project_library::plain_path(&resolved))
            .unwrap_or_else(|_| crate::project_library::plain_path(&path));
        return Some(resolved);
    }
    None
}

pub struct PrimaryGuard {
    #[cfg(windows)]
    mutex: *mut std::ffi::c_void,
}

unsafe impl Send for PrimaryGuard {}
unsafe impl Sync for PrimaryGuard {}

impl Drop for PrimaryGuard {
    fn drop(&mut self) {
        #[cfg(windows)]
        {
            if !self.mutex.is_null() {
                unsafe {
                    windows_impl::CloseHandle(self.mutex);
                }
            }
        }
    }
}

pub enum Role {
    Primary(PrimaryGuard),
    Secondary,
}

/// Creates the per-EXE session mutex. `Secondary` means another process owns
/// it and should receive the file argument through `notify_primary`.
pub fn acquire(exe: &Path) -> Role {
    #[cfg(windows)]
    {
        let name = windows_impl::wide(&mutex_name(exe));
        unsafe {
            windows_impl::SetLastError(0);
        }
        let handle = unsafe { windows_impl::CreateMutexW(std::ptr::null(), 1, name.as_ptr()) };
        if handle.is_null() {
            return Role::Primary(PrimaryGuard {
                mutex: std::ptr::null_mut(),
            });
        }
        if unsafe { windows_impl::GetLastError() } == windows_impl::ERROR_ALREADY_EXISTS {
            unsafe {
                windows_impl::CloseHandle(handle);
            }
            return Role::Secondary;
        }
        Role::Primary(PrimaryGuard { mutex: handle })
    }
    #[cfg(not(windows))]
    {
        let _ = exe;
        Role::Primary(PrimaryGuard {})
    }
}

/// Sends an optional open file path (empty message = focus existing window)
/// to the primary instance. Returns `false` when no listener answered.
pub fn notify_primary(exe: &Path, open: Option<&Path>) -> bool {
    #[cfg(windows)]
    {
        use std::time::{Duration, Instant};
        let message: Vec<u8> = open
            .map(|path| {
                crate::project_library::plain_path(path)
                    .to_string_lossy()
                    .into_owned()
                    .into_bytes()
            })
            .unwrap_or_default();
        if message.len() > MAX_MESSAGE_BYTES {
            return false;
        }
        unsafe {
            // The second process was launched by Explorer and holds foreground
            // permission; let the primary raise its window.
            windows_impl::AllowSetForegroundWindow(0xFFFF_FFFF);
        }
        let pipe = windows_impl::wide(&pipe_name(exe));
        let deadline = Instant::now() + Duration::from_secs(6);
        loop {
            let handle = unsafe {
                windows_impl::CreateFileW(
                    pipe.as_ptr(),
                    windows_impl::GENERIC_WRITE,
                    0,
                    std::ptr::null(),
                    windows_impl::OPEN_EXISTING,
                    0,
                    std::ptr::null_mut(),
                )
            };
            if !handle.is_null() && handle != windows_impl::INVALID_HANDLE_VALUE {
                let mut written_total = 0usize;
                let mut ok = true;
                while written_total < message.len() {
                    let mut written = 0u32;
                    let result = unsafe {
                        windows_impl::WriteFile(
                            handle,
                            message[written_total..].as_ptr(),
                            (message.len() - written_total) as u32,
                            &mut written,
                            std::ptr::null_mut(),
                        )
                    };
                    if result == 0 || written == 0 {
                        ok = false;
                        break;
                    }
                    written_total += written as usize;
                }
                if ok {
                    unsafe {
                        windows_impl::FlushFileBuffers(handle);
                    }
                }
                unsafe {
                    windows_impl::CloseHandle(handle);
                }
                return ok;
            }
            if Instant::now() >= deadline {
                return false;
            }
            std::thread::sleep(Duration::from_millis(50));
        }
    }
    #[cfg(not(windows))]
    {
        let _ = (exe, open);
        false
    }
}

/// Blocks a background thread accepting handoffs and invoking `on_message`.
/// A `None` message asks only to focus the existing window. This must only be
/// called by the primary instance and never in acceptance mode.
pub fn listen(exe: &Path, on_message: impl Fn(Option<PathBuf>) + Send + 'static) {
    #[cfg(windows)]
    {
        let pipe = windows_impl::wide(&pipe_name(exe));
        let spawn = std::thread::Builder::new()
            .name("nect-single-instance".into())
            .spawn(move || {
                let handle = loop {
                    let handle = unsafe {
                        windows_impl::CreateNamedPipeW(
                            pipe.as_ptr(),
                            windows_impl::PIPE_ACCESS_INBOUND
                                | windows_impl::FILE_FLAG_FIRST_PIPE_INSTANCE,
                            windows_impl::PIPE_TYPE_BYTE
                                | windows_impl::PIPE_READMODE_BYTE
                                | windows_impl::PIPE_WAIT,
                            1,
                            0,
                            65_536,
                            0,
                            std::ptr::null(),
                        )
                    };
                    if !handle.is_null() && handle != windows_impl::INVALID_HANDLE_VALUE {
                        break handle;
                    }
                    std::thread::sleep(std::time::Duration::from_millis(100));
                };
                loop {
                    let connected =
                        unsafe { windows_impl::ConnectNamedPipe(handle, std::ptr::null_mut()) };
                    if connected == 0 {
                        let error = unsafe { windows_impl::GetLastError() };
                        if error != windows_impl::ERROR_PIPE_CONNECTED {
                            unsafe {
                                windows_impl::DisconnectNamedPipe(handle);
                            }
                            if error != windows_impl::ERROR_NO_DATA {
                                std::thread::sleep(std::time::Duration::from_millis(50));
                            }
                            continue;
                        }
                    }
                    let mut bytes = Vec::new();
                    let mut buffer = [0u8; 4096];
                    loop {
                        let mut read = 0u32;
                        let ok = unsafe {
                            windows_impl::ReadFile(
                                handle,
                                buffer.as_mut_ptr(),
                                buffer.len() as u32,
                                &mut read,
                                std::ptr::null_mut(),
                            )
                        };
                        if ok == 0 || read == 0 {
                            break;
                        }
                        let remaining = MAX_MESSAGE_BYTES + 1 - bytes.len();
                        let take = remaining.min(read as usize);
                        bytes.extend_from_slice(&buffer[..take]);
                    }
                    unsafe {
                        windows_impl::DisconnectNamedPipe(handle);
                    }
                    let path = if bytes.is_empty() || bytes.len() > MAX_MESSAGE_BYTES {
                        None
                    } else {
                        String::from_utf8(bytes)
                            .ok()
                            .map(|text| text.trim().to_owned())
                            .filter(|text| {
                                !text.is_empty()
                                    && !text.contains('\0')
                                    && text.len() <= MAX_MESSAGE_BYTES
                            })
                            .map(PathBuf::from)
                    };
                    on_message(path);
                }
            });
        let _ = spawn;
    }
    #[cfg(not(windows))]
    {
        let _ = (exe, on_message);
    }
}

#[cfg(windows)]
mod windows_impl {
    use std::ffi::c_void;

    pub const ERROR_ALREADY_EXISTS: u32 = 183;
    pub const ERROR_PIPE_CONNECTED: u32 = 535;
    pub const ERROR_NO_DATA: u32 = 232;
    pub const GENERIC_WRITE: u32 = 0x4000_0000;
    pub const OPEN_EXISTING: u32 = 3;
    pub const PIPE_ACCESS_INBOUND: u32 = 0x0000_0001;
    pub const FILE_FLAG_FIRST_PIPE_INSTANCE: u32 = 0x0008_0000;
    pub const PIPE_TYPE_BYTE: u32 = 0;
    pub const PIPE_READMODE_BYTE: u32 = 0;
    pub const PIPE_WAIT: u32 = 0;
    pub const INVALID_HANDLE_VALUE: *mut c_void = -1isize as *mut c_void;

    pub fn wide(value: &str) -> Vec<u16> {
        value.encode_utf16().chain(std::iter::once(0)).collect()
    }

    #[link(name = "kernel32")]
    extern "system" {
        pub fn CloseHandle(handle: *mut c_void) -> i32;
        pub fn GetLastError() -> u32;
        pub fn SetLastError(error: u32);
        pub fn CreateMutexW(
            attributes: *const c_void,
            initial_owner: i32,
            name: *const u16,
        ) -> *mut c_void;
        pub fn CreateNamedPipeW(
            name: *const u16,
            open_mode: u32,
            pipe_mode: u32,
            max_instances: u32,
            out_buffer_size: u32,
            in_buffer_size: u32,
            default_timeout: u32,
            attributes: *const c_void,
        ) -> *mut c_void;
        pub fn ConnectNamedPipe(handle: *mut c_void, overlapped: *mut c_void) -> i32;
        pub fn DisconnectNamedPipe(handle: *mut c_void) -> i32;
        pub fn ReadFile(
            handle: *mut c_void,
            buffer: *mut u8,
            length: u32,
            read: *mut u32,
            overlapped: *mut c_void,
        ) -> i32;
        pub fn WriteFile(
            handle: *mut c_void,
            buffer: *const u8,
            length: u32,
            written: *mut u32,
            overlapped: *mut c_void,
        ) -> i32;
        pub fn FlushFileBuffers(handle: *mut c_void) -> i32;
        pub fn CreateFileW(
            name: *const u16,
            access: u32,
            share: u32,
            attributes: *const c_void,
            creation: u32,
            flags: u32,
            template: *mut c_void,
        ) -> *mut c_void;
    }

    #[link(name = "user32")]
    extern "system" {
        pub fn AllowSetForegroundWindow(process_id: u32) -> i32;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn args(values: &[&str]) -> Vec<OsString> {
        values.iter().map(OsString::from).collect()
    }

    #[test]
    fn cli_arguments_pick_only_existing_project_files() {
        let dir = tempfile::tempdir().unwrap();
        let nect = dir.path().join("first.nect");
        let json = dir.path().join("second.json");
        let text = dir.path().join("notes.txt");
        let folder = dir.path().join("folder.nect");
        std::fs::write(&nect, b"{}").unwrap();
        std::fs::write(&json, b"{}").unwrap();
        std::fs::write(&text, b"text").unwrap();
        std::fs::create_dir(&folder).unwrap();

        let nect_text = nect.to_string_lossy().into_owned();
        let json_text = json.to_string_lossy().into_owned();
        let text_text = text.to_string_lossy().into_owned();
        let folder_text = folder.to_string_lossy().into_owned();
        let missing = dir.path().join("missing.nect");
        let missing_text = missing.to_string_lossy().into_owned();

        assert_eq!(
            detect_open_path(args(&["--open", nect_text.as_str()])),
            Some(crate::project_library::plain_path(
                &std::fs::canonicalize(&nect).unwrap()
            ))
        );
        assert_eq!(
            detect_open_path(args(&[
                missing_text.as_str(),
                text_text.as_str(),
                folder_text.as_str(),
                json_text.as_str()
            ])),
            Some(crate::project_library::plain_path(
                &std::fs::canonicalize(&json).unwrap()
            ))
        );
        assert_eq!(
            detect_open_path(args(&["--flag", "C:\\missing.nect"])),
            None
        );
        let upper = dir.path().join("UPPER.NECT");
        std::fs::write(&upper, b"{}").unwrap();
        let upper_text = upper.to_string_lossy().into_owned();
        assert!(detect_open_path(args(&[upper_text.as_str()])).is_some());
        assert_eq!(detect_open_path(args(&[])), None);
    }

    #[test]
    fn pipe_and_mutex_names_are_stable_per_exe_and_case_insensitive() {
        let first = Path::new(r"C:\Apps\Nect\Nect SVG.exe");
        let second = Path::new(r"c:\apps\nect\nect svg.EXE");
        let other = Path::new(r"C:\Apps\Other\Nect SVG.exe");
        assert_eq!(instance_id(first).len(), 16);
        assert!(instance_id(first)
            .chars()
            .all(|character| character.is_ascii_hexdigit()));
        assert_eq!(pipe_name(first), pipe_name(second));
        assert_eq!(mutex_name(first), mutex_name(second));
        assert!(pipe_name(first).starts_with(r"\\.\pipe\nect-svg-open-v1-"));
        assert!(mutex_name(first).starts_with(r"Local\NectSvgSingleInstance-v1-"));
        assert_ne!(pipe_name(first), pipe_name(other));
        assert_eq!(OPEN_FILE_EVENT, "nect://open-file");
    }

    #[cfg(windows)]
    #[test]
    fn named_pipe_handoff_delivers_paths_and_focus_only_messages() {
        use std::sync::mpsc;
        use std::time::Duration;
        let dir = tempfile::tempdir().unwrap();
        // A unique executable identity gives this test its own pipe.
        let fake_exe = dir.path().join("pipe-test.exe");
        let (sender, receiver) = mpsc::channel();
        listen(&fake_exe, move |path| {
            let _ = sender.send(path);
        });
        let target = dir.path().join("shared.nect");
        std::fs::write(&target, b"{}").unwrap();
        assert!(notify_primary(&fake_exe, Some(&target)));
        let received = receiver
            .recv_timeout(Duration::from_secs(5))
            .expect("first handoff");
        assert_eq!(received, Some(target.clone()));
        assert!(notify_primary(&fake_exe, None));
        let focus = receiver
            .recv_timeout(Duration::from_secs(5))
            .expect("focus-only handoff");
        assert_eq!(focus, None);
    }
}
