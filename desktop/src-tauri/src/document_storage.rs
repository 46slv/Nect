//! Filesystem bindings only. No editable graph or Undo state lives here.
use crate::acceptance_storage::RunStorage;
use crate::project_library::{path_identity, plain_path, ProjectLibrary};
use std::{
    collections::HashMap,
    path::{Path, PathBuf},
    sync::Mutex,
};

#[derive(Default)]
pub struct Documents(pub Mutex<Bindings>);
#[derive(Default)]
pub struct Bindings {
    next: u64,
    files: HashMap<String, (PathBuf, Vec<u8>)>,
}
#[derive(Default)]
pub struct CloseGuard(pub Mutex<Option<tauri::ipc::Channel<()>>>);

impl Bindings {
    pub fn bind(&mut self, path: PathBuf, contents: Vec<u8>) -> String {
        self.next += 1;
        let token = self.next.to_string();
        self.files.insert(token.clone(), (path, contents));
        token
    }

    pub fn release(&mut self, token: &str) {
        self.files.remove(token);
    }

    #[allow(dead_code)]
    pub fn bound_path(&self, token: &str) -> Option<&Path> {
        self.files.get(token).map(|(path, _)| path.as_path())
    }

    pub fn has_path(&self, path: &Path) -> bool {
        let identity = path_identity(path);
        self.files
            .values()
            .any(|(bound, _)| path_identity(bound) == identity)
    }

    /// Follows an in-place rename so token saves keep writing the same file.
    pub fn rebind_path(&mut self, old: &Path, new: &Path) -> usize {
        let old_identity = path_identity(old);
        let mut changed = 0;
        for (bound, _) in self.files.values_mut() {
            if path_identity(bound) == old_identity {
                *bound = new.to_path_buf();
                changed += 1;
            }
        }
        changed
    }

    #[allow(dead_code)]
    pub fn release_path(&mut self, path: &Path) -> usize {
        let identity = path_identity(path);
        let before = self.files.len();
        self.files
            .retain(|_, (bound, _)| path_identity(bound) != identity);
        before - self.files.len()
    }
}

#[tauri::command]
pub fn release_project(token: String, docs: tauri::State<'_, Documents>) -> Result<(), String> {
    docs.0
        .lock()
        .map_err(|_| "File binding unavailable")?
        .release(&token);
    Ok(())
}

#[tauri::command]
pub fn open_project(
    window: tauri::WebviewWindow,
    storage: tauri::State<'_, RunStorage>,
    docs: tauri::State<'_, Documents>,
    library: tauri::State<'_, ProjectLibrary>,
) -> Result<Option<(String, String, String)>, String> {
    let Some(path) = storage
        .dialog(&window)
        .add_filter("Nect project", &["nect", "json"])
        .pick_file()
    else {
        return Ok(None);
    };
    let contents = storage.read_project(&path)?;
    let display = plain_path(&path);
    let token = docs
        .0
        .lock()
        .map_err(|_| "File binding unavailable")?
        .bind(display.clone(), contents.as_bytes().to_vec());
    let display = display.to_string_lossy().into_owned();
    let _ = library.record_recent(Path::new(&display));
    Ok(Some((token, display, contents)))
}

#[tauri::command]
pub fn save_project(
    window: tauri::WebviewWindow,
    contents: String,
    token: Option<String>,
    operation: u32,
    storage: tauri::State<'_, RunStorage>,
    docs: tauri::State<'_, Documents>,
    library: tauri::State<'_, ProjectLibrary>,
) -> Result<Option<(String, String, u32)>, String> {
    if contents.len() > 50_000_000 {
        return Err("Document exceeds 50 MB".into());
    }
    // Ordinary mode opens Save As in the configured default project folder.
    // Acceptance mode keeps its isolated documents directory untouched.
    let default_directory = if storage.is_acceptance() {
        None
    } else {
        library.default_location_dir()
    };
    let saved = {
        // Serializes host writes and binding updates, including Save As dialogs.
        let mut bindings = docs.0.lock().map_err(|_| "File binding unavailable")?;
        let (path, expected) = if let Some(token) = &token {
            let (path, contents) = bindings
                .files
                .get(token)
                .ok_or("Unknown file binding; use Save As")?;
            (path.clone(), Some(contents.clone()))
        } else {
            let mut dialog = storage
                .dialog(&window)
                .set_file_name("nect-project.nect")
                .add_filter("Nect project", &["nect", "json"]);
            if let Some(directory) = &default_directory {
                dialog = dialog.set_directory(directory);
            }
            let Some(path) = dialog.save_file() else {
                return Ok(None);
            };
            let expected = storage.project_bytes_if_exists(&path)?;
            (path, expected)
        };
        storage.write_project_checked(&path, contents.as_bytes(), expected.as_deref())?;
        let display = plain_path(&path).to_string_lossy().into_owned();
        let token = match token {
            Some(token) => {
                bindings.files.insert(
                    token.clone(),
                    (PathBuf::from(&display), contents.into_bytes()),
                );
                token
            }
            None => bindings.bind(PathBuf::from(&display), contents.into_bytes()),
        };
        (token, display, operation)
    };
    let _ = library.record_recent(Path::new(&saved.1));
    Ok(Some(saved))
}

#[tauri::command]
pub fn choose_unsaved(window: tauri::WebviewWindow, action: String) -> String {
    use rfd::{MessageButtons, MessageDialog, MessageLevel};
    unsaved_choice(
        MessageDialog::new()
            .set_parent(&window)
            .set_title("Unsaved changes")
            .set_description(format!("Save the current document before {action}?"))
            .set_level(MessageLevel::Warning)
            .set_buttons(MessageButtons::YesNoCancelCustom(
                "Save".into(),
                "Discard".into(),
                "Cancel".into(),
            ))
            .show(),
    )
    .into()
}

fn unsaved_choice(result: rfd::MessageDialogResult) -> &'static str {
    use rfd::MessageDialogResult;
    match result {
        MessageDialogResult::Yes => "save",
        MessageDialogResult::No => "discard",
        MessageDialogResult::Custom(label) if label == "Save" => "save",
        MessageDialogResult::Custom(label) if label == "Discard" => "discard",
        _ => "cancel",
    }
}

#[tauri::command]
pub fn enable_close_guard(
    channel: tauri::ipc::Channel<()>,
    guard: tauri::State<'_, CloseGuard>,
) -> Result<(), String> {
    *guard.0.lock().map_err(|_| "Close guard unavailable")? = Some(channel);
    Ok(())
}

#[tauri::command]
pub fn finish_close(window: tauri::WebviewWindow) -> Result<(), String> {
    window.destroy().map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn named_unsaved_choices_preserve_save_discard_cancel_and_refuse_unknown_results() {
        use rfd::MessageDialogResult;
        assert_eq!(
            unsaved_choice(MessageDialogResult::Custom("Save".into())),
            "save"
        );
        assert_eq!(
            unsaved_choice(MessageDialogResult::Custom("Discard".into())),
            "discard"
        );
        for result in [
            MessageDialogResult::Cancel,
            MessageDialogResult::Ok,
            MessageDialogResult::Custom("Cancel".into()),
            MessageDialogResult::Custom("Unknown".into()),
        ] {
            assert_eq!(unsaved_choice(result), "cancel");
        }
    }

    #[test]
    fn repeated_replacement_releases_buffers_and_preserves_current_token() {
        let mut bindings = Bindings::default();
        let mut current = bindings.bind(PathBuf::from("first.json"), vec![1; 1_000_000]);
        for index in 0..32 {
            let next = bindings.bind(PathBuf::from(format!("{index}.json")), vec![2; 1_000_000]);
            bindings.release(&current);
            bindings.release(&current); // Idempotent retry must not affect the new token.
            assert_eq!(bindings.files.len(), 1);
            assert_eq!(bindings.files[&next].1.len(), 1_000_000);
            assert!(!bindings.files.contains_key(&current));
            current = next;
        }
        bindings.release("unknown");
        assert_eq!(bindings.files.len(), 1);
        bindings.release(&current);
        assert!(bindings.files.is_empty());
    }

    #[test]
    fn rename_rebinds_open_tokens_and_release_path_matches_case_insensitively() {
        let mut bindings = Bindings::default();
        let first = bindings.bind(PathBuf::from(r"C:\Projects\One.nect"), b"one".to_vec());
        let second = bindings.bind(
            PathBuf::from(r"C:\Projects\Other\One.nect"),
            b"other".to_vec(),
        );
        assert!(bindings.has_path(Path::new(r"c:\projects\one.NECT")));
        assert_eq!(
            bindings.bound_path(&first),
            Some(Path::new(r"C:\Projects\One.nect"))
        );
        let renamed = PathBuf::from(r"C:\Projects\Renamed.nect");
        assert_eq!(
            bindings.rebind_path(Path::new(r"c:\projects\ONE.nect"), &renamed),
            1
        );
        assert_eq!(bindings.bound_path(&first), Some(renamed.as_path()));
        assert_eq!(
            bindings.bound_path(&second),
            Some(Path::new(r"C:\Projects\Other\One.nect"))
        );
        assert_eq!(
            bindings.release_path(Path::new(r"C:\Projects\Other\One.NECT")),
            1
        );
        assert!(!bindings.has_path(Path::new(r"C:\Projects\Other\One.nect")));
        assert!(bindings.has_path(&renamed));
        assert_eq!(bindings.bound_path(&second), None);
        assert_eq!(bindings.bound_path(&first), Some(renamed.as_path()));
        assert_eq!(bindings.release_path(&renamed), 1);
        assert!(bindings.files.is_empty());
    }
}
