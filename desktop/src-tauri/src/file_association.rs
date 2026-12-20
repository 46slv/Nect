//! Per-user `.nect` file association for portable EXEs.
//! Only `HKCU\Software\Classes` is touched, so no administrator rights are
//! required and no machine-wide registration is changed.
use serde::{Deserialize, Serialize};

pub const PROG_ID: &str = "Nect.Project";
pub const PROG_NAME: &str = "Nect Project";
pub const EXT_KEY: &str = r"Software\Classes\.nect";
pub const PROG_KEY: &str = r"Software\Classes\Nect.Project";
pub const COMMAND_KEY: &str = r"Software\Classes\Nect.Project\shell\open\command";
pub const PLACEHOLDER: &str = "%1";

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FileAssociationStatus {
    pub registered: bool,
    pub registered_command: Option<String>,
    pub current_exe: String,
    pub matches_current_exe: bool,
}

/// Command line stored in `...\shell\open\command`, for example
/// `"C:\Apps\Nect\Nect SVG.exe" "%1"`.
pub fn registry_command(exe: &str) -> String {
    format!("\"{}\" \"{PLACEHOLDER}\"", exe.trim())
}

/// Minimal Windows-style command-line tokenizer: whitespace separates tokens
/// unless quoted, and adjacent quoted segments join the current token.
pub fn split_command_line(command: &str) -> Vec<String> {
    let mut tokens = Vec::new();
    let mut current = String::new();
    let mut quoted = false;
    let mut started = false;
    for character in command.chars() {
        match character {
            '"' => {
                quoted = !quoted;
                started = true;
            }
            character if character.is_whitespace() && !quoted => {
                if started {
                    tokens.push(std::mem::take(&mut current));
                    started = false;
                }
            }
            character => {
                current.push(character);
                started = true;
            }
        }
    }
    if started {
        tokens.push(current);
    }
    tokens
}

fn normalized_exe(value: &str) -> String {
    value
        .trim()
        .trim_matches('"')
        .strip_prefix(r"\\?\")
        .unwrap_or(value.trim().trim_matches('"'))
        .replace('/', "\\")
        .to_ascii_lowercase()
}

/// True when the stored command launches `exe` with the `%1` file argument.
pub fn command_matches_exe(command: &str, exe: &str) -> bool {
    let tokens = split_command_line(command);
    let Some((program, arguments)) = tokens.split_first() else {
        return false;
    };
    if normalized_exe(program) != normalized_exe(exe) {
        return false;
    }
    arguments.iter().any(|argument| argument == PLACEHOLDER)
}

/// Pure status calculation from the two registry default values.
pub fn status_from_values(
    extension_default: Option<&str>,
    command_default: Option<&str>,
    current_exe: &str,
) -> FileAssociationStatus {
    let command = command_default
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(str::to_owned);
    let extension_matches = extension_default
        .map(str::trim)
        .is_some_and(|value| value.eq_ignore_ascii_case(PROG_ID));
    let registered = extension_matches && command.is_some();
    let matches_current_exe = registered
        && command
            .as_deref()
            .is_some_and(|value| command_matches_exe(value, current_exe));
    FileAssociationStatus {
        registered,
        registered_command: command,
        current_exe: current_exe.to_owned(),
        matches_current_exe,
    }
}

pub fn current_exe_string() -> String {
    std::env::current_exe()
        .map(|path| path.to_string_lossy().into_owned())
        .unwrap_or_default()
}

fn plain_exe(value: &str) -> String {
    let trimmed = value.trim().trim_matches('"');
    trimmed.strip_prefix(r"\\?\").unwrap_or(trimmed).to_owned()
}

#[cfg(windows)]
mod registry {
    use super::{plain_exe, COMMAND_KEY, EXT_KEY, PROG_ID, PROG_KEY, PROG_NAME};
    use std::{ffi::c_void, ptr};

    const HKEY_CURRENT_USER: isize = -2_147_483_647;
    const KEY_READ: u32 = 0x20019;
    const KEY_ALL_ACCESS: u32 = 0x000F_003F;
    const REG_SZ: u32 = 1;
    const REG_EXPAND_SZ: u32 = 2;
    const ERROR_FILE_NOT_FOUND: i32 = 2;
    const SHCNE_ASSOCCHANGED: i32 = 0x0800_0000;
    const SHCNF_IDLIST: u32 = 0;

    #[link(name = "advapi32")]
    extern "system" {
        fn RegCreateKeyExW(
            hkey: *mut c_void,
            sub_key: *const u16,
            reserved: u32,
            class: *mut u16,
            options: u32,
            sam: u32,
            security: *mut c_void,
            result: *mut *mut c_void,
            disposition: *mut u32,
        ) -> i32;
        fn RegSetValueExW(
            hkey: *mut c_void,
            value_name: *const u16,
            reserved: u32,
            value_type: u32,
            data: *const u8,
            data_size: u32,
        ) -> i32;
        fn RegOpenKeyExW(
            hkey: *mut c_void,
            sub_key: *const u16,
            options: u32,
            sam: u32,
            result: *mut *mut c_void,
        ) -> i32;
        fn RegQueryValueExW(
            hkey: *mut c_void,
            value_name: *const u16,
            reserved: *mut u32,
            value_type: *mut u32,
            data: *mut u8,
            data_size: *mut u32,
        ) -> i32;
        fn RegDeleteTreeW(hkey: *mut c_void, sub_key: *const u16) -> i32;
        fn RegDeleteKeyW(hkey: *mut c_void, sub_key: *const u16) -> i32;
        fn RegCloseKey(hkey: *mut c_void) -> i32;
    }

    #[link(name = "shell32")]
    extern "system" {
        fn SHChangeNotify(event: i32, flags: u32, item1: *const c_void, item2: *const c_void);
    }

    fn hkcu() -> *mut c_void {
        HKEY_CURRENT_USER as *mut c_void
    }

    fn wide(value: &str) -> Vec<u16> {
        value.encode_utf16().chain(std::iter::once(0)).collect()
    }

    fn create_key(path: &str) -> Result<*mut c_void, String> {
        let mut current = hkcu();
        let mut owned = false;
        for part in path.split('\\') {
            let sub = wide(part);
            let mut next: *mut c_void = ptr::null_mut();
            let status = unsafe {
                RegCreateKeyExW(
                    current,
                    sub.as_ptr(),
                    0,
                    ptr::null_mut(),
                    0,
                    KEY_ALL_ACCESS,
                    ptr::null_mut(),
                    &mut next,
                    ptr::null_mut(),
                )
            };
            if owned {
                unsafe {
                    RegCloseKey(current);
                }
            }
            if status != 0 {
                return Err(format!(
                    "Cannot create registry key {path} (error {status})"
                ));
            }
            current = next;
            owned = true;
        }
        Ok(current)
    }

    pub(super) fn write_default(path: &str, value: &str) -> Result<(), String> {
        let key = create_key(path)?;
        let data = wide(value);
        let bytes = (data.len() * std::mem::size_of::<u16>()) as u32;
        let status = unsafe {
            RegSetValueExW(
                key,
                ptr::null(),
                0,
                REG_SZ,
                data.as_ptr() as *const u8,
                bytes,
            )
        };
        unsafe {
            RegCloseKey(key);
        }
        if status != 0 {
            return Err(format!("Cannot write registry key {path} (error {status})"));
        }
        Ok(())
    }

    pub(super) fn read_default(path: &str) -> Option<String> {
        let sub = wide(path);
        let mut key: *mut c_void = ptr::null_mut();
        let status = unsafe { RegOpenKeyExW(hkcu(), sub.as_ptr(), 0, KEY_READ, &mut key) };
        if status != 0 {
            return None;
        }
        let mut value_type = 0u32;
        let mut size = 0u32;
        let status = unsafe {
            RegQueryValueExW(
                key,
                ptr::null(),
                ptr::null_mut(),
                &mut value_type,
                ptr::null_mut(),
                &mut size,
            )
        };
        if status != 0
            || (value_type != REG_SZ && value_type != REG_EXPAND_SZ)
            || size == 0
            || size > 65_536
        {
            unsafe {
                RegCloseKey(key);
            }
            return None;
        }
        let mut buffer = vec![0u8; size as usize + 2];
        let mut actual = size;
        let status = unsafe {
            RegQueryValueExW(
                key,
                ptr::null(),
                ptr::null_mut(),
                &mut value_type,
                buffer.as_mut_ptr(),
                &mut actual,
            )
        };
        unsafe {
            RegCloseKey(key);
        }
        if status != 0 {
            return None;
        }
        buffer.truncate(actual as usize);
        let mut units: Vec<u16> = buffer
            .chunks_exact(2)
            .map(|pair| u16::from_le_bytes([pair[0], pair[1]]))
            .collect();
        while units.last() == Some(&0) {
            units.pop();
        }
        Some(String::from_utf16_lossy(&units))
    }

    pub(super) fn delete_tree(path: &str) {
        let sub = wide(path);
        unsafe {
            RegDeleteTreeW(hkcu(), sub.as_ptr());
        }
    }

    pub(super) fn delete_key_if_default(path: &str, expected: &str) {
        if read_default(path).is_some_and(|value| value.eq_ignore_ascii_case(expected)) {
            let sub = wide(path);
            let status = unsafe { RegDeleteKeyW(hkcu(), sub.as_ptr()) };
            if status != 0 && status != ERROR_FILE_NOT_FOUND {
                // A leftover value is harmless; status reporting stays honest.
            }
        }
    }

    pub(super) fn notify_association_changed() {
        unsafe {
            SHChangeNotify(SHCNE_ASSOCCHANGED, SHCNF_IDLIST, ptr::null(), ptr::null());
        }
    }

    pub(super) fn read_values() -> (Option<String>, Option<String>) {
        (read_default(EXT_KEY), read_default(COMMAND_KEY))
    }

    pub(super) fn register(exe: &str) -> Result<(), String> {
        let exe = plain_exe(exe);
        if exe.is_empty() {
            return Err("Cannot locate the running executable".into());
        }
        write_default(EXT_KEY, PROG_ID)?;
        write_default(PROG_KEY, PROG_NAME)?;
        write_default(COMMAND_KEY, &super::registry_command(&exe))?;
        notify_association_changed();
        Ok(())
    }

    pub(super) fn unregister() {
        delete_tree(PROG_KEY);
        delete_key_if_default(EXT_KEY, PROG_ID);
        notify_association_changed();
    }
}

/// Current per-user association status. Read-only.
pub fn current_status() -> FileAssociationStatus {
    let exe = plain_exe(&current_exe_string());
    #[cfg(windows)]
    {
        let (extension, command) = registry::read_values();
        status_from_values(extension.as_deref(), command.as_deref(), &exe)
    }
    #[cfg(not(windows))]
    {
        status_from_values(None, None, &exe)
    }
}

#[cfg(windows)]
fn register_current_exe() -> Result<FileAssociationStatus, String> {
    registry::register(&current_exe_string())?;
    Ok(current_status())
}

#[cfg(windows)]
fn unregister_current_exe() -> Result<FileAssociationStatus, String> {
    registry::unregister();
    Ok(current_status())
}

#[tauri::command]
pub fn get_nect_file_association_status() -> FileAssociationStatus {
    current_status()
}

#[tauri::command]
pub fn register_nect_file_association() -> Result<FileAssociationStatus, String> {
    #[cfg(windows)]
    {
        register_current_exe()
    }
    #[cfg(not(windows))]
    {
        Err("File association is supported on Windows only".into())
    }
}

#[tauri::command]
pub fn unregister_nect_file_association() -> Result<FileAssociationStatus, String> {
    #[cfg(windows)]
    {
        unregister_current_exe()
    }
    #[cfg(not(windows))]
    {
        Err("File association is supported on Windows only".into())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const EXE: &str = r"C:\Applications\Nect\Nect SVG.exe";

    #[test]
    fn registry_command_quotes_the_exe_and_file_placeholder() {
        assert_eq!(
            registry_command(EXE),
            r#""C:\Applications\Nect\Nect SVG.exe" "%1""#
        );
        assert_eq!(
            registry_command(r" D:\Tools\Nect.exe "),
            r#""D:\Tools\Nect.exe" "%1""#
        );
    }

    #[test]
    fn command_parsing_handles_quotes_spaces_and_plain_exe_paths() {
        assert_eq!(
            split_command_line(r#""C:\Program Files\Nect\Nect SVG.exe" "%1""#),
            vec![r"C:\Program Files\Nect\Nect SVG.exe", "%1"]
        );
        assert_eq!(
            split_command_line(r"C:\Tools\Nect.exe %1"),
            vec![r"C:\Tools\Nect.exe", "%1"]
        );
        assert_eq!(
            split_command_line(r#""C:\Tools\nect.exe" --open "%1""#),
            vec![r"C:\Tools\nect.exe", "--open", "%1"]
        );
        assert!(split_command_line("   ").is_empty());
    }

    #[test]
    fn command_matching_requires_the_current_exe_and_the_file_placeholder() {
        let command = registry_command(EXE);
        assert!(command_matches_exe(&command, EXE));
        assert!(command_matches_exe(
            &command,
            r"c:\applications\nect\NECT SVG.EXE"
        ));
        assert!(command_matches_exe(
            &command,
            r"\\?\C:\Applications\Nect\Nect SVG.exe"
        ));
        assert!(!command_matches_exe(&command, r"C:\Other\Nect SVG.exe"));
        assert!(!command_matches_exe(
            r#""C:\Applications\Nect\Nect SVG.exe""#,
            EXE
        ));
        assert!(!command_matches_exe(
            r#""C:\Applications\Nect\Nect SVG.exe" "%2""#,
            EXE
        ));
        assert!(!command_matches_exe("", EXE));
    }

    #[test]
    fn status_requires_our_prog_id_and_a_command() {
        let command = registry_command(EXE);
        let registered = status_from_values(Some(PROG_ID), Some(&command), EXE);
        assert!(registered.registered);
        assert!(registered.matches_current_exe);
        assert_eq!(
            registered.registered_command.as_deref(),
            Some(command.as_str())
        );
        assert_eq!(registered.current_exe, EXE);

        let other_exe =
            status_from_values(Some("nect.project"), Some(r#""D:\Old\Nect.exe" "%1""#), EXE);
        assert!(other_exe.registered);
        assert!(!other_exe.matches_current_exe);

        for (extension, command) in [
            (Some("Other.Project"), Some(command.as_str())),
            (None, Some(command.as_str())),
            (Some(PROG_ID), None),
            (Some(PROG_ID), Some("   ")),
        ] {
            let status = status_from_values(extension, command, EXE);
            assert!(!status.registered, "{extension:?} {command:?}");
            assert!(!status.matches_current_exe, "{extension:?} {command:?}");
        }
        assert_eq!(
            status_from_values(Some(PROG_ID), Some("  "), EXE).registered_command,
            None
        );
    }

    #[test]
    fn registry_paths_are_per_user_classes_only() {
        assert_eq!(EXT_KEY, r"Software\Classes\.nect");
        assert_eq!(PROG_KEY, r"Software\Classes\Nect.Project");
        assert_eq!(
            COMMAND_KEY,
            r"Software\Classes\Nect.Project\shell\open\command"
        );
        assert_eq!(PLACEHOLDER, "%1");
        assert_eq!(PROG_ID, "Nect.Project");
    }
}
