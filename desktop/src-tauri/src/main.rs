#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod acceptance_storage;
mod asset_library;
#[cfg(test)]
#[path = "../build_commit.rs"]
mod build_commit;
mod build_identity;
#[cfg(test)]
#[path = "../build_identity_config.rs"]
mod build_identity_config;
#[cfg(test)]
#[path = "../build_identity_sources.rs"]
mod build_identity_sources;
mod desktop_font_layout;
mod document_storage;
mod file_association;
mod fs_resilience;
mod google_drive;
mod os_font_outlines;
mod private_fonts;
#[cfg(feature = "recovery-acceptance-test")]
mod recovery_acceptance_gate;
use desktop_font_layout::{list_desktop_font_axes, list_desktop_font_faces, shape_desktop_text};
use document_storage::{
    choose_unsaved, enable_close_guard, finish_close, open_project, release_project, save_project,
    CloseGuard, Documents,
};
use os_font_outlines::{list_os_outline_fonts, outline_os_text};
use tauri::{Emitter, Manager};
#[rustfmt::skip]
mod system_fonts;
use acceptance_storage::RunStorage;
mod project_library;
mod recovery_storage;
mod single_instance;
mod updater;
use project_library::ProjectLibrary;
use recovery_storage::{
    acknowledge_recovery, begin_recovery, list_recovery, read_recovery, write_recovery, Recovery,
};
use system_fonts::{list_system_fonts, read_system_font, Catalog};

#[tauri::command]
fn open_svg_source(
    window: tauri::WebviewWindow,
    storage: tauri::State<'_, RunStorage>,
) -> Result<Option<(String, String)>, String> {
    let Some(path) = storage
        .dialog(&window)
        .add_filter("SVG vector", &["svg"])
        .pick_file()
    else {
        return Ok(None);
    };
    let contents = storage.read_svg_source(&path)?;
    let name = path
        .file_name()
        .ok_or("Missing SVG filename")?
        .to_string_lossy()
        .into_owned();
    Ok(Some((name, contents)))
}

#[tauri::command]
fn open_document(
    window: tauri::WebviewWindow,
    storage: tauri::State<'_, RunStorage>,
) -> Result<Option<String>, String> {
    let Some(path) = storage
        .dialog(&window)
        .add_filter("Nect project", &["nect", "json"])
        .pick_file()
    else {
        return Ok(None);
    };
    storage.read_project(&path).map(Some)
}

#[tauri::command]
fn save_document(
    window: tauri::WebviewWindow,
    contents: String,
    suggested_name: String,
    kind: String,
    storage: tauri::State<'_, RunStorage>,
) -> Result<bool, String> {
    if kind != "svg" && kind != "json" {
        return Err("Unsupported document kind".into());
    }
    if contents.len() > 50_000_000 {
        return Err("Document exceeds its size limit".into());
    }
    let extension = if kind == "svg" { "svg" } else { "json" };
    let Some(path) = storage
        .dialog(&window)
        .set_file_name(&suggested_name)
        .add_filter("Nect document", &[extension])
        .save_file()
    else {
        return Ok(false);
    };
    if kind == "svg" {
        write_export(&storage, &path, contents.as_bytes(), "svg")?;
    } else {
        storage.write_bytes(&path, contents.as_bytes())?;
    }
    Ok(true)
}

#[tauri::command]
fn save_png(
    window: tauri::WebviewWindow,
    bytes: Vec<u8>,
    suggested_name: String,
    storage: tauri::State<'_, RunStorage>,
) -> Result<bool, String> {
    if bytes.len() > 64_000_000 || !bytes.starts_with(&[137, 80, 78, 71, 13, 10, 26, 10]) {
        return Err("Invalid PNG or PNG exceeds 64 MB".into());
    }
    let Some(path) = storage
        .dialog(&window)
        .set_file_name(&suggested_name)
        .add_filter("PNG image", &["png"])
        .save_file()
    else {
        return Ok(false);
    };
    write_export(&storage, &path, &bytes, "png")?;
    Ok(true)
}

fn write_export(
    storage: &RunStorage,
    path: &std::path::Path,
    bytes: &[u8],
    extension: &str,
) -> Result<(), String> {
    let matches = path
        .extension()
        .and_then(|ext| ext.to_str())
        .is_some_and(|ext| ext.eq_ignore_ascii_case(extension));
    if !matches {
        return Err(format!(
            "Choose a file name ending in .{extension} for this export"
        ));
    }
    storage.write_bytes(path, bytes)
}

#[cfg(test)]
mod export_suffix_tests {
    use super::*;

    fn png_bytes() -> Vec<u8> {
        vec![137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]
    }

    #[test]
    fn svg_export_rejects_json_path_and_preserves_bytes() {
        let dir = tempfile::tempdir().unwrap();
        let target = dir.path().join("existing.json");
        std::fs::write(&target, b"keep me").unwrap();
        let storage = RunStorage::default();
        let result = write_export(&storage, &target, b"<svg/>", "svg");
        assert_eq!(
            result,
            Err("Choose a file name ending in .svg for this export".into())
        );
        assert_eq!(std::fs::read(&target).unwrap(), b"keep me");
    }

    #[test]
    fn svg_export_rejects_png_path_and_preserves_bytes() {
        let dir = tempfile::tempdir().unwrap();
        let target = dir.path().join("art.PNG");
        std::fs::write(&target, b"keep me").unwrap();
        let storage = RunStorage::default();
        assert!(write_export(&storage, &target, b"<svg/>", "svg").is_err());
        assert_eq!(std::fs::read(&target).unwrap(), b"keep me");
    }

    #[test]
    fn png_export_rejects_missing_and_mismatched_suffix() {
        let dir = tempfile::tempdir().unwrap();
        let storage = RunStorage::default();
        let bytes = png_bytes();
        for name in ["noext", "pic.svg", "pic.json"] {
            let target = dir.path().join(name);
            std::fs::write(&target, b"keep me").unwrap();
            assert!(write_export(&storage, &target, &bytes, "png").is_err());
            assert_eq!(std::fs::read(&target).unwrap(), b"keep me");
        }
    }

    #[test]
    fn uppercase_matching_suffix_overwrites_normally() {
        let dir = tempfile::tempdir().unwrap();
        let storage = RunStorage::default();
        let svg = dir.path().join("OUT.SVG");
        write_export(&storage, &svg, b"<svg>one</svg>", "svg").unwrap();
        write_export(&storage, &svg, b"<svg>two</svg>", "svg").unwrap();
        assert_eq!(std::fs::read(&svg).unwrap(), b"<svg>two</svg>");
        let png = dir.path().join("OUT.PNG");
        std::fs::write(&png, b"old png").unwrap();
        let bytes = png_bytes();
        write_export(&storage, &png, &bytes, "png").unwrap();
        assert_eq!(std::fs::read(&png).unwrap(), bytes);
    }
}

// Run before Builder::run: Tauri otherwise prepares its ordinary data directory
// for automatic windows before WebView2 sees environment overrides.
fn acceptance_window(
    config: &mut tauri::Config,
    enabled: bool,
) -> Result<Option<tauri::utils::config::WindowConfig>, String> {
    if !enabled {
        return Ok(None);
    }
    if config.app.windows.len() != 1 || !config.app.windows[0].create {
        return Err("Acceptance mode requires exactly one automatic window".into());
    }
    let window = config.app.windows[0].clone();
    config.app.windows[0].create = false;
    Ok(Some(window))
}

fn run(
    startup_open: Option<std::path::PathBuf>,
    single_guard: Option<single_instance::PrimaryGuard>,
) -> Result<(), String> {
    if let Ok(exe) = std::env::current_exe() {
        let _ = updater::cleanup_update_leftovers(&exe);
    }
    // The replacement helper exits just after starting this fresh process;
    // remove its temporary image copy shortly after startup.
    std::thread::spawn(|| {
        std::thread::sleep(std::time::Duration::from_millis(800));
        updater::cleanup_stale_update_helpers();
    });
    let requested = std::env::var_os(acceptance_storage::ROOT_ENV);
    let single_instance_active = single_guard.is_some();
    #[cfg(feature = "recovery-acceptance-test")]
    recovery_acceptance_gate::require_isolation(requested.is_some())?;
    let mut context = tauri::generate_context!();
    let window = acceptance_window(context.config_mut(), requested.is_some())?;
    let storage = RunStorage::prepare(requested, || {
        std::env::current_exe()
            .map_err(|e| e.to_string())?
            .parent()
            .map(std::path::Path::to_path_buf)
            .ok_or_else(|| "Cannot locate acceptance executable directory".to_string())
    })?;
    if let Some(paths) = &storage.0 {
        // Process-only, before Tauri starts threads. This wins over an inherited
        // WebView2 UDF/registry override. The explicit builder directory also
        // prevents Tauri itself from creating its ordinary profile first.
        std::env::set_var("WEBVIEW2_USER_DATA_FOLDER", &paths.webview);
    }
    let window_storage = storage.clone();
    let identity = build_identity::BuildIdentity::compiled(
        &context.config().identifier,
        context.config().version.as_deref(),
        storage.0.is_some(),
    );
    tauri::Builder::default()
        .manage(identity)
        .manage(storage)
        .manage(asset_library::AssetLibrary::default())
        .manage(Documents::default())
        .manage(CloseGuard::default())
        .manage(Catalog::default())
        .manage(private_fonts::PrivateFonts::default())
        .manage(Recovery::default())
        .manage(ProjectLibrary::default())
        .manage(google_drive::GoogleDrive::default())
        .invoke_handler(tauri::generate_handler![
            build_identity::query_build_identity,
            updater::check_for_update,
            updater::apply_portable_update,
            updater::open_release_page,
            open_document,
            open_svg_source,
            asset_library::list_asset_folders,
            asset_library::register_asset_folder,
            asset_library::remove_asset_folder,
            asset_library::refresh_asset_folder,
            asset_library::open_asset_source,
            save_document,
            save_png,
            list_system_fonts,
            read_system_font,
            list_os_outline_fonts,
            outline_os_text,
            list_desktop_font_faces,
            list_desktop_font_axes,
            shape_desktop_text,
            private_fonts::open_private_font_file,
            private_fonts::list_private_font_files,
            private_fonts::list_private_font_axes,
            private_fonts::shape_private_font_text,
            open_project,
            save_project,
            release_project,
            choose_unsaved,
            enable_close_guard,
            finish_close,
            begin_recovery,
            write_recovery,
            list_recovery,
            read_recovery,
            acknowledge_recovery,
            google_drive::drive_get_state,
            google_drive::drive_import_client,
            google_drive::drive_connect,
            google_drive::drive_disconnect,
            google_drive::drive_open_picker,
            google_drive::drive_open_recent,
            google_drive::drive_save,
            google_drive::drive_save_as,
            google_drive::drive_release,
            project_library::get_project_library_state,
            project_library::ensure_default_project_location,
            project_library::pick_and_add_project_location,
            project_library::set_default_project_location,
            project_library::rename_project_location,
            project_library::remove_project_location,
            project_library::list_library_entries,
            project_library::create_library_folder,
            project_library::create_project_in_library,
            project_library::open_project_from_path,
            project_library::rename_library_project,
            project_library::duplicate_library_project,
            project_library::delete_library_project,
            project_library::reveal_in_explorer,
            project_library::save_project_thumbnail,
            project_library::consume_startup_open_file,
            file_association::get_nect_file_association_status,
            file_association::register_nect_file_association,
            file_association::unregister_nect_file_association
        ])
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                if let Ok(guard) = window.state::<CloseGuard>().0.lock() {
                    if let Some(channel) = guard.as_ref() {
                        api.prevent_close();
                        let _ = channel.send(());
                    }
                }
            }
        })
        .setup(move |app| {
            // Acceptance EXEs keep restartable recovery beside their disposable
            // profiles, wholly separate from the user's ordinary app data.
            let recovery_root = if let Some(paths) = &window_storage.0 {
                paths.check_directories().map(|_| paths.webview.parent().unwrap().parent().unwrap().join("nect-svg-acceptance-recovery"))
            } else {
                app.path().app_local_data_dir().map(|p| p.join("recovery-v1")).map_err(|e| e.to_string())
            };
            app.state::<asset_library::AssetLibrary>().0.lock().map_err(|_| "Library unavailable")?.initialize(recovery_root.clone().map(|p| p.join("graphic-library-v1.json")));
            app.state::<Recovery>().initialize(recovery_root);
            // Project library settings and thumbnails live in app data, or
            // inside the isolated acceptance root when that mode is active.
            let library_root = if window_storage.0.is_some() {
                Ok(window_storage
                    .data_root()
                    .ok_or("Missing acceptance storage root")?)
            } else {
                app.path().app_local_data_dir().map_err(|e| e.to_string())
            };
            // The standard project library lives under the OS Documents folder
            // (Windows FOLDERID_Documents). Isolated acceptance runs redirect
            // it inside their disposable root and never touch user Documents.
            let default_projects_root = if window_storage.0.is_some() {
                window_storage.data_root()
            } else {
                app.path().document_dir().ok()
            };
            let library = app.state::<ProjectLibrary>();
            library.initialize_with_default_root(library_root, default_projects_root);
            if let Some(path) = &startup_open {
                let _ = library.offer_external_path(path);
            }
            if single_instance_active {
                let handle = app.handle().clone();
                let exe = std::env::current_exe().unwrap_or_default();
                single_instance::listen(&exe, move |maybe_path| {
                    if let Some(path) = maybe_path {
                        let library = handle.state::<ProjectLibrary>();
                        if let Ok(Some(display)) = library.offer_external_path(&path) {
                            let _ = handle.emit(single_instance::OPEN_FILE_EVENT, display);
                        }
                    }
                    if let Some(window) = handle.get_webview_window("main") {
                        let _ = window.unminimize();
                        let _ = window.show();
                        let _ = window.set_focus();
                    }
                });
            }
            if let Some(config) = window {
                let paths = window_storage
                    .0
                    .as_ref()
                    .ok_or("Missing acceptance storage")?;
                paths.check_directories()?;
                let builder = tauri::WebviewWindowBuilder::from_config(app, &config)?
                    .data_directory(paths.webview.clone());
                #[cfg(feature = "recovery-acceptance-test")]
                let builder = builder.initialization_script("Object.defineProperty(window, '__NECT_RECOVERY_TEST_INSTANCE__', { value: true });");
                builder.build()?;
            }
            Ok(())
        })
        .run(context)
        .expect("Could not start Nect SVG");
    let _keep_alive = single_guard;
    Ok(())
}

fn main() {
    let mut args = std::env::args_os();
    let _program = args.next();
    let rest: Vec<std::ffi::OsString> = args.collect();
    if rest.first().map(std::ffi::OsString::as_os_str)
        == Some(std::ffi::OsStr::new(updater::HELPER_FLAG))
    {
        if let Err(error) = updater::run_apply_update_helper(&rest[1..]) {
            eprintln!("Nect SVG update helper failed: {error}");
            std::process::exit(3);
        }
        return;
    }
    let acceptance = std::env::var_os(acceptance_storage::ROOT_ENV).is_some();
    // Double-clicked `.nect`/`.json` files or `Nect.exe <project path>` arrive
    // as ordinary command-line arguments.
    let startup_open = single_instance::detect_open_path(rest);
    let mut guard = None;
    if !acceptance {
        let exe = std::env::current_exe().unwrap_or_default();
        match single_instance::acquire(&exe) {
            single_instance::Role::Secondary => {
                single_instance::notify_primary(&exe, startup_open.as_deref());
                return;
            }
            single_instance::Role::Primary(primary) => guard = Some(primary),
        }
    }
    if let Err(error) = run(startup_open, guard) {
        eprintln!("Nect SVG startup failed: {error}");
        std::process::exit(2);
    }
}

#[cfg(test)]
mod startup_tests {
    use super::*;

    #[test]
    fn normal_windows_are_unchanged_and_acceptance_disables_auto_creation() {
        let mut config = tauri::Config::default();
        config.app.windows = vec![Default::default()];
        let before = config.app.windows[0].clone();
        assert!(acceptance_window(&mut config, false).unwrap().is_none());
        assert_eq!(config.app.windows[0].create, before.create);
        assert_eq!(config.app.windows[0].data_directory, before.data_directory);
        let manual = acceptance_window(&mut config, true).unwrap().unwrap();
        assert!(manual.create);
        assert!(!config.app.windows[0].create);
    }

    #[test]
    fn ambiguous_window_configuration_fails_without_mutation() {
        for count in [0, 2] {
            let mut config = tauri::Config::default();
            config.app.windows = vec![Default::default(); count];
            assert!(acceptance_window(&mut config, true).is_err());
            assert!(config.app.windows.iter().all(|window| window.create));
        }
        let mut config = tauri::Config::default();
        config.app.windows = vec![Default::default()];
        config.app.windows[0].create = false;
        assert!(acceptance_window(&mut config, true).is_err());
    }
}
