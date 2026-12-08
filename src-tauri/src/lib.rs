use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use std::time::UNIX_EPOCH;
use tauri::{Emitter, Manager};

static PRINT_PREVIEW_ACTIVE: AtomicBool = AtomicBool::new(false);
static NATIVE_DIALOG_OPEN: AtomicBool = AtomicBool::new(false);
static LAST_SELF_WRITE_CLIPBOARD: Mutex<Option<String>> = Mutex::new(None);
static CLIPBOARD_MONITOR_STARTED: AtomicBool = AtomicBool::new(false);
static PASTE_SEQUENCE_ACTIVE: AtomicBool = AtomicBool::new(false);
static PASTE_SEQUENCE: Mutex<Option<PasteSequenceState>> = Mutex::new(None);
static SESSION_VAULT_SNAPSHOT: Mutex<Option<String>> = Mutex::new(None);

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct PasteStep {
    pub label: String,
    pub value: String,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct PasteSequenceStatus {
    pub active: bool,
    pub completed: bool,
    pub index: usize,
    pub total: usize,
    pub current_label: String,
    pub next_label: String,
    pub record_label: String,
}

#[derive(Clone, Debug)]
struct PasteSequenceState {
    steps: Vec<PasteStep>,
    current_index: usize,
    record_label: String,
}

struct NativeDialogGuard;
impl NativeDialogGuard {
    fn acquire() -> Result<Self, String> {
        if NATIVE_DIALOG_OPEN
            .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
            .is_err()
        {
            return Err("DIALOG_ALREADY_OPEN".to_string());
        }
        Ok(Self)
    }
}
impl Drop for NativeDialogGuard {
    fn drop(&mut self) {
        NATIVE_DIALOG_OPEN.store(false, Ordering::SeqCst);
    }
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct FileEntry {
    pub name: String,
    pub path: String,
    pub size: u64,
    pub ext: String,
    pub mtime: u64,
    #[serde(default)]
    pub ctime: u64,
    pub dir: String,
    pub url: String,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct SubfolderEntry {
    pub name: String,
    pub path: String,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct DirectoryResult {
    pub success: bool,
    pub path: String,
    pub name: String,
    pub files: Vec<FileEntry>,
    pub subfolders: Vec<SubfolderEntry>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct RenameResult {
    pub success: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub old_path: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub new_path: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub path: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub new_name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct ImportNativeResult {
    pub success: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source_path: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub target_path: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub path: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub name: Option<String>,
    pub size: u64,
    pub ctime: u64,
    pub mtime: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub url: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct FilesResult {
    pub success: bool,
    pub files: Vec<FileEntry>,
    pub cancelled: bool,
}

fn simple_url_encode(s: &str) -> String {
    let mut encoded = String::with_capacity(s.len() * 3);
    for b in s.as_bytes() {
        match *b {
            b'a'..=b'z' | b'A'..=b'Z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' | b'/' => {
                encoded.push(*b as char);
            }
            _ => {
                encoded.push_str(&format!("%{:02X}", b));
            }
        }
    }
    encoded
}

#[tauri::command]
fn focus_main_window(window: tauri::WebviewWindow) {
    let _ = window.unminimize();
    let _ = window.show();
    let _ = window.set_focus();
}

#[tauri::command]
fn pick_native_folder(window: tauri::WebviewWindow) -> Result<Option<String>, String> {
    let _guard = NativeDialogGuard::acquire()?;
    let _ = window.unminimize();
    let _ = window.show();
    let _ = window.set_focus();
    let folder = rfd::FileDialog::new()
        .set_parent(&window)
        .set_title("Select Folder - DocMitra")
        .pick_folder();
    Ok(folder.map(|p| p.to_string_lossy().replace('\\', "/")))
}

#[tauri::command]
fn pick_native_save_file(
    window: tauri::WebviewWindow,
    default_name: String,
    extension: String,
    filter_name: String,
) -> Result<Option<String>, String> {
    let _guard = NativeDialogGuard::acquire()?;
    let _ = window.unminimize();
    let _ = window.show();
    let _ = window.set_focus();
    let ext = extension.trim_start_matches('.').to_string();
    let mut dialog = rfd::FileDialog::new()
        .set_parent(&window)
        .set_title("Save File - DocMitra")
        .set_file_name(&default_name);
    if !ext.is_empty() {
        dialog = dialog.add_filter(&filter_name, &[ext.as_str()]);
    }
    let path = dialog.save_file();
    Ok(path.map(|p| p.to_string_lossy().replace('\\', "/")))
}

#[tauri::command]
fn pick_native_files(window: tauri::WebviewWindow) -> Result<FilesResult, String> {
    let _guard = NativeDialogGuard::acquire()?;
    let _ = window.unminimize();
    let _ = window.show();
    let _ = window.set_focus();
    let selected = rfd::FileDialog::new()
        .set_parent(&window)
        .set_title("Select Documents - DocMitra")
        .add_filter(
            "Documents & Images",
            &["pdf", "jpg", "jpeg", "png", "webp", "docx", "xlsx", "csv", "txt"],
        )
        .add_filter("All Files", &["*"])
        .pick_files();

    match selected {
        Some(paths) if !paths.is_empty() => {
            let mut files = Vec::new();
            for p in paths {
                if let Ok(meta) = fs::metadata(&p) {
                    if meta.is_file() {
                        let name = p.file_name().unwrap_or_default().to_string_lossy().to_string();
                        if name.starts_with('.') || name.contains(".docmitra_id") || name.eq_ignore_ascii_case("Thumbs.db") || name.eq_ignore_ascii_case("desktop.ini") {
                            continue;
                        }
                        let ext = p.extension().map(|e| format!(".{}", e.to_string_lossy().to_lowercase())).unwrap_or_default();
                        let mtime = meta.modified().ok()
                            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
                            .map(|d| d.as_millis() as u64)
                            .unwrap_or(0);
                        let ctime = meta.created().ok()
                            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
                            .map(|d| d.as_millis() as u64)
                            .unwrap_or(mtime);
                        let dir = p.parent().unwrap_or(Path::new("")).to_string_lossy().replace('\\', "/");
                        let path_str = p.to_string_lossy().replace('\\', "/");
                        let url = String::new();
                        files.push(FileEntry {
                            name,
                            path: path_str,
                            size: meta.len(),
                            ext,
                            mtime,
                            ctime,
                            dir,
                            url,
                        });
                    }
                }
            }
            Ok(FilesResult {
                success: true,
                files,
                cancelled: false,
            })
        }
        _ => Ok(FilesResult {
            success: false,
            files: vec![],
            cancelled: true,
        }),
    }
}

#[tauri::command]
fn list_native_directory(path: String) -> Result<DirectoryResult, String> {
    let clean_path = path.replace('/', "\\");
    let dir_path = PathBuf::from(&clean_path);
    if !dir_path.exists() || !dir_path.is_dir() {
        return Ok(DirectoryResult {
            success: false,
            path: path.clone(),
            name: String::new(),
            files: vec![],
            subfolders: vec![],
            error: Some(format!("Directory '{}' does not exist", path)),
        });
    }

    let dir_name = dir_path
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| path.clone());

    let mut subfolders = Vec::new();
    let mut files = Vec::new();

    if let Ok(entries) = fs::read_dir(&dir_path) {
        for entry_res in entries {
            if let Ok(entry) = entry_res {
                let p = entry.path();
                let file_name = entry.file_name().to_string_lossy().to_string();
                if file_name.starts_with('.') 
                    || file_name.contains(".docmitra_id")
                    || file_name.eq_ignore_ascii_case("Duplicate Files") 
                    || file_name.eq_ignore_ascii_case("Thumbs.db")
                    || file_name.eq_ignore_ascii_case("desktop.ini")
                {
                    continue;
                }
                if let Ok(meta) = entry.metadata() {
                    if meta.is_dir() {
                        subfolders.push(SubfolderEntry {
                            name: file_name,
                            path: p.to_string_lossy().replace('\\', "/"),
                        });
                    } else if meta.is_file() {
                        let ext = p.extension().map(|e| format!(".{}", e.to_string_lossy().to_lowercase())).unwrap_or_default();
                        let mtime = meta.modified().ok()
                            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
                            .map(|d| d.as_millis() as u64)
                            .unwrap_or(0);
                        let ctime = meta.created().ok()
                            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
                            .map(|d| d.as_millis() as u64)
                            .unwrap_or(mtime);
                        let dir = p.parent().unwrap_or(Path::new("")).to_string_lossy().replace('\\', "/");
                        let path_str = p.to_string_lossy().replace('\\', "/");
                        let url = String::new();
                        files.push(FileEntry {
                            name: file_name,
                            path: path_str,
                            size: meta.len(),
                            ext,
                            mtime,
                            ctime,
                            dir,
                            url,
                        });
                    }
                }
            }
        }
    }

    subfolders.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    files.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));

    Ok(DirectoryResult {
        success: true,
        path: dir_path.to_string_lossy().replace('\\', "/"),
        name: dir_name,
        files,
        subfolders,
        error: None,
    })
}

fn strip_windows_file_locks(p: &Path) {
    if !p.exists() {
        return;
    }
    // 1. Clear Read-Only attribute if set
    if let Ok(meta) = fs::metadata(p) {
        let mut perms = meta.permissions();
        if perms.readonly() {
            perms.set_readonly(false);
            let _ = fs::set_permissions(p, perms);
        }
    }
    // 2. Strip Windows Mark-of-the-Web (Zone.Identifier Alternate Data Stream)
    #[cfg(windows)]
    {
        let zone_path = format!("{}:Zone.Identifier", p.to_string_lossy());
        let _ = fs::remove_file(&zone_path);
    }
}

fn safe_fs_rename<P: AsRef<Path>, Q: AsRef<Path>>(from: P, to: Q) -> Result<(), std::io::Error> {
    let mut res = fs::rename(from.as_ref(), to.as_ref());
    if let Err(ref e) = res {
        let raw = e.raw_os_error().unwrap_or(0);
        // Windows error 32 = ERROR_SHARING_VIOLATION, error 5 = ERROR_ACCESS_DENIED
        if raw == 32 || raw == 5 {
            for _ in 0..3 {
                std::thread::sleep(std::time::Duration::from_millis(300));
                res = fs::rename(from.as_ref(), to.as_ref());
                if res.is_ok() {
                    break;
                }
            }
        }
    }
    res
}

#[tauri::command]
fn rename_native_folder(old_path: String, new_name: String) -> Result<RenameResult, String> {
    rename_native_file(old_path, new_name)
}

#[tauri::command]
fn rename_native_file(old_path: String, new_name: String) -> Result<RenameResult, String> {
    let clean_old = old_path.replace('/', "\\");
    let p = PathBuf::from(&clean_old);
    if !p.exists() || (!p.is_file() && !p.is_dir()) {
        return Ok(RenameResult {
            success: false,
            old_path: Some(old_path),
            new_path: None,
            path: None,
            new_name: Some(new_name),
            error: Some("Original file or folder does not exist on disk".to_string()),
        });
    }

    strip_windows_file_locks(&p);

    let mut trimmed = new_name.trim().to_string();
    if trimmed.is_empty() || trimmed.contains(&['<', '>', ':', '"', '/', '\\', '|', '?', '*']) {
        return Ok(RenameResult {
            success: false,
            old_path: Some(old_path),
            new_path: None,
            path: None,
            new_name: Some(trimmed),
            error: Some("Filename contains invalid Windows characters".to_string()),
        });
    }

    let parent = match p.parent() {
        Some(par) => par,
        None => return Ok(RenameResult {
            success: false,
            old_path: Some(old_path),
            new_path: None,
            path: None,
            new_name: Some(trimmed),
            error: Some("Invalid parent directory".to_string()),
        }),
    };

    let mut target_path = parent.join(&trimmed);
    if clean_old.to_lowercase() == target_path.to_string_lossy().to_lowercase() {
        let temp_name = format!("{}.docmitra_tmp_{}", trimmed, std::time::SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_nanos());
        let temp_path = parent.join(&temp_name);
        if let Err(e) = safe_fs_rename(&p, &temp_path) {
            return Ok(RenameResult {
                success: false,
                old_path: Some(old_path),
                new_path: None,
                path: None,
                new_name: Some(trimmed),
                error: Some(format!("Step 1 rename failed: {}", e)),
            });
        }
        if let Err(e) = safe_fs_rename(&temp_path, &target_path) {
            let _ = safe_fs_rename(&temp_path, &p);
            return Ok(RenameResult {
                success: false,
                old_path: Some(old_path),
                new_path: None,
                path: None,
                new_name: Some(trimmed),
                error: Some(format!("Step 2 rename failed: {}", e)),
            });
        }
    } else {
        let mut final_target_path = target_path.clone();
        let mut final_name = trimmed.clone();
        if final_target_path.exists() {
            let path_obj = Path::new(&trimmed);
            let stem = match path_obj.file_stem() {
                Some(s) => s.to_string_lossy().to_string(),
                None => trimmed.clone(),
            };
            let ext = match path_obj.extension() {
                Some(e) => format!(".{}", e.to_string_lossy()),
                None => String::new(),
            };

            let mut counter = 2;
            let mut candidate_name = format!("{} {}{}", stem, counter, ext);
            let mut candidate_path = parent.join(&candidate_name);
            while candidate_path.exists() && clean_old.to_lowercase() != candidate_path.to_string_lossy().to_lowercase() {
                counter += 1;
                candidate_name = format!("{} {}{}", stem, counter, ext);
                candidate_path = parent.join(&candidate_name);
            }
            final_target_path = candidate_path;
            final_name = candidate_name;
        }

        if let Err(e) = safe_fs_rename(&p, &final_target_path) {
            return Ok(RenameResult {
                success: false,
                old_path: Some(old_path),
                new_path: None,
                path: None,
                new_name: Some(final_name),
                error: Some(format!("Rename failed: {}", e)),
            });
        }
        target_path = final_target_path;
        trimmed = final_name;
    }

    let new_path_str = target_path.to_string_lossy().replace('\\', "/");
    Ok(RenameResult {
        success: true,
        old_path: Some(old_path),
        new_path: Some(new_path_str.clone()),
        path: Some(new_path_str),
        new_name: Some(trimmed),
        error: None,
    })
}

#[tauri::command]
fn move_native_file(source_path: String, target_dir_path: String) -> Result<RenameResult, String> {
    let clean_source = source_path.replace('/', "\\");
    let src = PathBuf::from(&clean_source);
    if !src.exists() || !src.is_file() {
        return Ok(RenameResult {
            success: false,
            old_path: Some(source_path),
            new_path: None,
            path: None,
            new_name: None,
            error: Some("Source file does not exist on disk".to_string()),
        });
    }

    let clean_target_dir = target_dir_path.replace('/', "\\");
    let target_dir = PathBuf::from(&clean_target_dir);
    if !target_dir.exists() {
        if let Err(e) = fs::create_dir_all(&target_dir) {
            return Ok(RenameResult {
                success: false,
                old_path: Some(source_path),
                new_path: None,
                path: None,
                new_name: None,
                error: Some(format!("Failed to create destination folder: {}", e)),
            });
        }
    }

    let file_name = match src.file_name() {
        Some(n) => n.to_string_lossy().to_string(),
        None => return Ok(RenameResult {
            success: false,
            old_path: Some(source_path),
            new_path: None,
            path: None,
            new_name: None,
            error: Some("Invalid filename".to_string()),
        }),
    };

    let path_obj = Path::new(&file_name);
    let stem = match path_obj.file_stem() {
        Some(s) => s.to_string_lossy().to_string(),
        None => file_name.clone(),
    };
    let ext = match path_obj.extension() {
        Some(e) => format!(".{}", e.to_string_lossy()),
        None => String::new(),
    };

    let mut dest_path = target_dir.join(&file_name);
    let mut dest_name = file_name.clone();
    let mut counter = 1;
    while dest_path.exists() {
        dest_name = format!("{}_{}{}", stem, counter, ext);
        dest_path = target_dir.join(&dest_name);
        counter += 1;
    }

    if let Err(e) = fs::rename(&src, &dest_path) {
        return Ok(RenameResult {
            success: false,
            old_path: Some(source_path),
            new_path: None,
            path: None,
            new_name: Some(dest_name),
            error: Some(format!("Move failed: {}", e)),
        });
    }

    let new_path_str = dest_path.to_string_lossy().replace('\\', "/");
    Ok(RenameResult {
        success: true,
        old_path: Some(source_path),
        new_path: Some(new_path_str.clone()),
        path: Some(new_path_str),
        new_name: Some(dest_name),
        error: None,
    })
}

#[tauri::command]
fn import_native_file(
    source_path: String,
    target_dir: String,
    target_name: String,
    move_file: Option<bool>,
) -> Result<ImportNativeResult, String> {
    let clean_src = source_path.replace('/', "\\");
    let src = PathBuf::from(&clean_src);
    if !src.exists() || !src.is_file() {
        return Ok(ImportNativeResult {
            success: false,
            source_path: Some(source_path),
            target_path: None,
            path: None,
            name: None,
            size: 0,
            ctime: 0,
            mtime: 0,
            url: None,
            error: Some("Source file does not exist on disk".to_string()),
        });
    }

    let clean_target_dir = target_dir.replace('/', "\\");
    let target_dir_path = PathBuf::from(&clean_target_dir);
    if !target_dir_path.exists() {
        if let Err(e) = fs::create_dir_all(&target_dir_path) {
            return Ok(ImportNativeResult {
                success: false,
                source_path: Some(source_path),
                target_path: None,
                path: None,
                name: None,
                size: 0,
                ctime: 0,
                mtime: 0,
                url: None,
                error: Some(format!("Failed to create destination folder: {}", e)),
            });
        }
    }

    let final_name = if target_name.trim().is_empty() {
        src.file_name().unwrap_or_default().to_string_lossy().to_string()
    } else {
        target_name.trim().to_string()
    };

    let path_obj = Path::new(&final_name);
    let stem = path_obj.file_stem().unwrap_or_default().to_string_lossy().to_string();
    let ext = match path_obj.extension() {
        Some(e) => format!(".{}", e.to_string_lossy()),
        None => String::new(),
    };

    let mut dest_path = target_dir_path.join(&final_name);
    let mut actual_name = final_name.clone();
    let mut counter = 2;
    while dest_path.exists() {
        actual_name = format!("{} {}{}", stem, counter, ext);
        dest_path = target_dir_path.join(&actual_name);
        counter += 1;
    }

    let should_move = move_file.unwrap_or(true);
    if should_move {
        if let Err(_rename_err) = fs::rename(&src, &dest_path) {
            if let Err(copy_err) = fs::copy(&src, &dest_path) {
                return Ok(ImportNativeResult {
                    success: false,
                    source_path: Some(source_path),
                    target_path: None,
                    path: None,
                    name: None,
                    size: 0,
                    ctime: 0,
                    mtime: 0,
                    url: None,
                    error: Some(format!("Failed to move file to destination: {}", copy_err)),
                });
            }
            let _ = fs::remove_file(&src);
        }
    } else {
        if let Err(copy_err) = fs::copy(&src, &dest_path) {
            return Ok(ImportNativeResult {
                success: false,
                source_path: Some(source_path),
                target_path: None,
                path: None,
                name: None,
                size: 0,
                ctime: 0,
                mtime: 0,
                url: None,
                error: Some(format!("Failed to copy file to destination: {}", copy_err)),
            });
        }
    }

    strip_windows_file_locks(&dest_path);

    let meta = fs::metadata(&dest_path).ok();
    let size = meta.as_ref().map(|m| m.len()).unwrap_or(0);
    let mtime = meta.as_ref()
        .and_then(|m| m.modified().ok())
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);
    let ctime = meta.as_ref()
        .and_then(|m| m.created().ok())
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64)
        .unwrap_or(mtime);

    let target_path_str = dest_path.to_string_lossy().replace('\\', "/");
    let url = String::new();

    Ok(ImportNativeResult {
        success: true,
        source_path: Some(source_path),
        target_path: Some(target_path_str.clone()),
        path: Some(target_path_str),
        name: Some(actual_name),
        size,
        ctime,
        mtime,
        url: Some(url),
        error: None,
    })
}

#[tauri::command]
fn open_in_explorer(path: String) -> Result<bool, String> {
    #[cfg(target_os = "windows")]
    {
        let win_path = path.replace('/', "\\");
        let _ = std::process::Command::new("explorer")
            .arg(win_path)
            .spawn();
        Ok(true)
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = path;
        Ok(false)
    }
}

#[tauri::command]
fn open_file_external(path: String) -> Result<bool, String> {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        let win_path = path.replace('/', "\\");
        let mut cmd = std::process::Command::new("cmd");
        cmd.args(&["/C", "start", "", &win_path]);
        cmd.creation_flags(CREATE_NO_WINDOW);
        let _ = cmd.spawn();
        Ok(true)
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = path;
        Ok(false)
    }
}

fn hash_hardware_string(input: &str) -> String {
    let mut h1: u64 = 0xcbf29ce484222325;
    let mut h2: u64 = 0x100000001b3;
    for b in input.bytes() {
        h1 = (h1 ^ (b as u64)).wrapping_mul(0x100000001b3);
        h2 = (h2 ^ (b as u64)).wrapping_mul(0xcbf29ce484222325);
    }
    let hex1 = format!("{:08X}", (h1 >> 32) ^ (h1 & 0xFFFFFFFF));
    let hex2 = format!("{:08X}", (h2 >> 32) ^ (h2 & 0xFFFFFFFF));
    format!("DM-HW-{}-{}-{}-{}", &hex1[0..4], &hex1[4..8], &hex2[0..4], &hex2[4..8])
}

#[tauri::command]
fn get_machine_hardware_id() -> Result<String, String> {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;

        let mut raw_guid = String::new();
        let mut cmd_reg = std::process::Command::new("reg");
        cmd_reg.args(&["query", r"HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Cryptography", "/v", "MachineGuid"]);
        cmd_reg.creation_flags(CREATE_NO_WINDOW);
        if let Ok(output) = cmd_reg.output() {
            let text = String::from_utf8_lossy(&output.stdout);
            for line in text.lines() {
                if line.contains("MachineGuid") {
                    let parts: Vec<&str> = line.split_whitespace().collect();
                    if let Some(val) = parts.last() {
                        raw_guid = val.to_string();
                    }
                }
            }
        }

        let mut raw_uuid = String::new();
        let mut cmd_ps = std::process::Command::new("powershell");
        cmd_ps.args(&["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", "(Get-CimInstance Win32_ComputerSystemProduct).UUID"]);
        cmd_ps.creation_flags(CREATE_NO_WINDOW);
        if let Ok(output) = cmd_ps.output() {
            raw_uuid = String::from_utf8_lossy(&output.stdout).trim().to_string();
        }

        let combined = format!("{}:{}", raw_guid, raw_uuid);
        if combined.trim() == ":" {
            let name = std::env::var("COMPUTERNAME").unwrap_or_else(|_| "DEFAULT".to_string());
            let user = std::env::var("USERNAME").unwrap_or_else(|_| "USER".to_string());
            return Ok(hash_hardware_string(&format!("{}:{}", name, user)));
        }

        Ok(hash_hardware_string(&combined))
    }
    #[cfg(not(target_os = "windows"))]
    {
        let host = std::env::var("HOSTNAME").unwrap_or_else(|_| "DEFAULT-HOST".to_string());
        Ok(hash_hardware_string(&host))
    }
}

#[tauri::command]
fn read_binary_file(path: String) -> Result<Vec<u8>, String> {
    let clean_path = path.replace('/', "\\");
    let p = PathBuf::from(&clean_path);
    if !p.exists() || !p.is_file() {
        return Err(format!("File '{}' does not exist on disk", path));
    }
    match fs::read(&p) {
        Ok(bytes) => Ok(bytes),
        Err(e) => Err(format!("Failed to read file bytes: {}", e)),
    }
}

#[tauri::command]
fn write_binary_file(path: String, bytes: Vec<u8>) -> Result<bool, String> {
    let clean_path = path.replace('/', "\\");
    let p = PathBuf::from(&clean_path);
    if let Some(parent) = p.parent() {
        if !parent.exists() {
            let _ = fs::create_dir_all(parent);
        }
    }
    strip_windows_file_locks(&p);
    match fs::write(&p, bytes) {
        Ok(_) => {
            strip_windows_file_locks(&p);
            Ok(true)
        },
        Err(e) => Err(format!("Failed to write file bytes: {}", e)),
    }
}

#[tauri::command]
fn fetch_latest_github_release(repo: String) -> Result<String, String> {
    let clean_repo = repo.trim();
    if !clean_repo.contains('/') || clean_repo.contains(' ') {
        return Err("Invalid repository format".to_string());
    }
    let latest_url = format!("https://api.github.com/repos/{}/releases/latest", clean_repo);
    let fallback_url = format!("https://api.github.com/repos/{}/releases?per_page=1", clean_repo);

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;

        let fetch_url = |url: &str| -> Result<(String, String), String> {
            let mut cmd = std::process::Command::new("curl.exe");
            cmd.args(&[
                "-sSL",
                "--connect-timeout",
                "10",
                "--max-time",
                "25",
                "-w",
                "\nHTTP_CODE:%{http_code}",
                "-H",
                "Accept: application/vnd.github+json",
                "-H",
                "User-Agent: DocMitra-Updater",
                url,
            ]);
            cmd.creation_flags(CREATE_NO_WINDOW);
            let output = cmd.output().map_err(|e| format!("Failed to launch curl.exe: {}", e))?;
            let text = String::from_utf8_lossy(&output.stdout).to_string();
            if let Some((body, code_part)) = text.rsplit_once("\nHTTP_CODE:") {
                return Ok((code_part.trim().to_string(), body.trim().to_string()));
            }
            Err("Failed to parse GitHub API response".to_string())
        };

        let (code, body) = fetch_url(&latest_url)?;
        if code.starts_with('2') && !body.is_empty() {
            return Ok(body);
        }
        if code == "404" {
            let (fb_code, fb_body) = fetch_url(&fallback_url)?;
            if fb_code == "404" {
                return Ok(r#"{"_notFound":true}"#.to_string());
            }
            if fb_code.starts_with('2') && !fb_body.is_empty() {
                return Ok(fb_body);
            }
            return Err(format!("GitHub API HTTP {}", fb_code));
        }
        Err(format!("GitHub API HTTP {}", code))
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = (latest_url, fallback_url);
        Err("Auto-update native fetch only supported on Windows".to_string())
    }
}

#[tauri::command]
fn download_and_install_app_update(app: tauri::AppHandle, download_url: String) -> Result<bool, String> {
    let clean_url = download_url.trim();
    if !clean_url.starts_with("https://github.com/") && !clean_url.starts_with("https://objects.githubusercontent.com/") && !clean_url.starts_with("https://release-assets.githubusercontent.com/") {
        return Err("Blocked untrusted update download URL".to_string());
    }

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;

        let current_exe = std::env::current_exe().map_err(|e| format!("Cannot resolve current executable: {}", e))?;
        let staged_exe = current_exe.with_file_name("app.exe.new");
        let backup_exe = current_exe.with_file_name("app.exe.bak");

        let _ = fs::remove_file(&staged_exe);

        let mut cmd = std::process::Command::new("curl.exe");
        cmd.args(&[
            "-sSL",
            "--fail",
            "--connect-timeout",
            "15",
            "--max-time",
            "180",
            "-H",
            "User-Agent: DocMitra-Updater",
            "-o",
            staged_exe.to_string_lossy().as_ref(),
            clean_url,
        ]);
        cmd.creation_flags(CREATE_NO_WINDOW);
        let status = cmd.status().map_err(|e| format!("Failed to download update: {}", e))?;
        if !status.success() {
            let _ = fs::remove_file(&staged_exe);
            return Err("Download failed from GitHub Releases. Please check your internet connection.".to_string());
        }

        // Strict integrity check: minimum size (> 1 MB) + Windows PE "MZ" header
        let bytes_head = fs::read(&staged_exe).map_err(|e| format!("Cannot verify downloaded binary: {}", e))?;
        if bytes_head.len() < 1_000_000 || bytes_head[0] != b'M' || bytes_head[1] != b'Z' {
            let _ = fs::remove_file(&staged_exe);
            return Err("Downloaded update file failed executable integrity check.".to_string());
        }
        strip_windows_file_locks(&staged_exe);

        // Create silent atomic self-replacement batch helper
        let updater_cmd = std::env::temp_dir().join("docmitra_self_update.cmd");
        let cur_win = current_exe.to_string_lossy().replace('/', "\\");
        let stg_win = staged_exe.to_string_lossy().replace('/', "\\");
        let bak_win = backup_exe.to_string_lossy().replace('/', "\\");
        let script_content = format!(
            "@echo off\r\nset \"CUR={}\"\r\nset \"STG={}\"\r\nset \"BAK={}\"\r\n:retry\r\ntimeout /t 1 /nobreak >nul\r\ndel /f /q \"%BAK%\" >nul 2>&1\r\nmove /y \"%CUR%\" \"%BAK%\" >nul 2>&1\r\nif exist \"%CUR%\" goto retry\r\nmove /y \"%STG%\" \"%CUR%\" >nul 2>&1\r\nstart \"\" \"%CUR%\"\r\ndel \"%~f0\" >nul 2>&1\r\n",
            cur_win, stg_win, bak_win
        );
        fs::write(&updater_cmd, script_content).map_err(|e| format!("Failed to stage updater script: {}", e))?;

        let mut swap_proc = std::process::Command::new("cmd");
        swap_proc.args(&["/C", updater_cmd.to_string_lossy().as_ref()]);
        swap_proc.creation_flags(CREATE_NO_WINDOW);
        swap_proc.spawn().map_err(|e| format!("Failed to start updater helper: {}", e))?;

        // Exit cleanly after brief toast delay so file lock releases and new app.exe launches
        std::thread::spawn(move || {
            std::thread::sleep(std::time::Duration::from_millis(500));
            app.exit(0);
        });

        Ok(true)
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = app;
        Err("Self-update is supported on Windows desktop only".to_string())
    }
}

#[tauri::command]
fn resolve_docmitra_downloads_dir() -> Result<String, String> {
    let base_dl = std::env::var("USERPROFILE")
        .or_else(|_| std::env::var("HOME"))
        .map(|home| PathBuf::from(home).join("Downloads"))
        .map_err(|_| "Could not resolve user Downloads folder".to_string())?;
    let target = base_dl.join("DocMitra Receipts");
    if !target.exists() {
        fs::create_dir_all(&target)
            .map_err(|e| format!("Failed to create DocMitra Receipts folder: {}", e))?;
    }
    strip_windows_file_locks(&target);
    Ok(target.to_string_lossy().replace('/', "\\"))
}

#[tauri::command]
fn set_print_preview_active(active: bool) {
    PRINT_PREVIEW_ACTIVE.store(active, Ordering::SeqCst);
}

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct ChromeDetectResult {
    pub installed: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub executable_path: Option<String>,
}

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct ChromePrintResult {
    pub launched: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub executable_path: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub reason: Option<String>,
}

#[cfg(target_os = "windows")]
fn find_chrome_executable() -> Option<PathBuf> {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x08000000;

    let mut candidates: Vec<PathBuf> = Vec::new();
    for env_key in ["PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"] {
        if let Ok(base) = std::env::var(env_key) {
            if !base.trim().is_empty() {
                candidates.push(PathBuf::from(&base).join("Google\\Chrome\\Application\\chrome.exe"));
            }
        }
    }
    candidates.push(PathBuf::from(r"C:\Program Files\Google\Chrome\Application\chrome.exe"));
    candidates.push(PathBuf::from(r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"));

    for p in candidates {
        if p.is_file() {
            return Some(p);
        }
    }

    // Fallback: query Windows Registry App Paths for chrome.exe
    for reg_key in [
        r"HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe",
        r"HKCU\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe",
        r"HKLM\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe",
    ] {
        let mut cmd = std::process::Command::new("reg");
        cmd.args(["query", reg_key, "/ve"]);
        cmd.creation_flags(CREATE_NO_WINDOW);
        if let Ok(out) = cmd.output() {
            if out.status.success() {
                let text = String::from_utf8_lossy(&out.stdout);
                for line in text.lines() {
                    if let Some(pos) = line.find("REG_SZ") {
                        let raw = line[pos + 6..].trim().trim_matches('"');
                        if !raw.is_empty() {
                            let pb = PathBuf::from(raw);
                            if pb.is_file() {
                                return Some(pb);
                            }
                        }
                    }
                }
            }
        }
    }

    None
}

#[cfg(not(target_os = "windows"))]
fn find_chrome_executable() -> Option<PathBuf> {
    None
}

fn encode_file_url_from_path(path: &Path) -> String {
    let slash_path = path.to_string_lossy().replace('\\', "/");
    let mut encoded = String::with_capacity(slash_path.len() + 16);
    for byte in slash_path.as_bytes() {
        match *byte {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' | b'/' | b':' => {
                encoded.push(*byte as char);
            }
            _ => {
                encoded.push_str(&format!("%{:02X}", byte));
            }
        }
    }
    if encoded.starts_with('/') {
        format!("file://{}", encoded)
    } else {
        format!("file:///{}", encoded)
    }
}

#[tauri::command]
fn detect_chrome_browser() -> ChromeDetectResult {
    match find_chrome_executable() {
        Some(p) => ChromeDetectResult {
            installed: true,
            executable_path: Some(p.to_string_lossy().replace('/', "\\")),
        },
        None => ChromeDetectResult {
            installed: false,
            executable_path: None,
        },
    }
}

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct PrintWorkspaceInfo {
    pub available: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub job_dir: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub assets_dir: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub reason: Option<String>,
}

fn resolve_temp_print_root() -> (PathBuf, PathBuf) {
    let base_local = std::env::var("LOCALAPPDATA")
        .or_else(|_| std::env::var("TEMP"))
        .map(PathBuf::from)
        .unwrap_or_else(|_| std::env::temp_dir());
    let app_data_dir = base_local.join("DocMitra");
    (app_data_dir.join("temp_print"), app_data_dir.join("chrome_print_profile"))
}

fn cleanup_stale_print_entries(temp_print_dir: &Path) {
    if let Ok(entries) = fs::read_dir(temp_print_dir) {
        let now = std::time::SystemTime::now();
        for entry in entries.flatten() {
            if let Ok(meta) = entry.metadata() {
                if let Ok(modified) = meta.modified() {
                    if let Ok(age) = now.duration_since(modified) {
                        if age.as_secs() > 3600 {
                            if meta.is_dir() {
                                let _ = fs::remove_dir_all(entry.path());
                            } else {
                                let _ = fs::remove_file(entry.path());
                            }
                        }
                    }
                }
            }
        }
    }
}

fn sanitize_print_slug(raw: &str) -> String {
    let clean: String = raw
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() || c == '_' || c == '-' { c } else { '_' })
        .take(40)
        .collect();
    if clean.is_empty() { "DocMitra_Print".to_string() } else { clean }
}

fn spawn_chrome_app_window(chrome_path: &Path, html_file: &Path, profile_dir: &Path) -> ChromePrintResult {
    use std::process::Stdio;
    let file_url = encode_file_url_from_path(html_file);
    let profile_arg = format!("--user-data-dir={}", profile_dir.to_string_lossy().replace('/', "\\"));
    let app_arg = format!("--app={}", file_url);

    match std::process::Command::new(chrome_path)
        .args([
            &app_arg,
            "--new-window",
            "--window-size=1080,820",
            &profile_arg,
            "--no-first-run",
            "--no-default-browser-check",
            "--disable-sync",
        ])
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
    {
        Ok(_) => ChromePrintResult {
            launched: true,
            executable_path: Some(chrome_path.to_string_lossy().replace('/', "\\")),
            reason: None,
        },
        Err(e) => ChromePrintResult {
            launched: false,
            executable_path: Some(chrome_path.to_string_lossy().replace('/', "\\")),
            reason: Some(format!("Failed to launch Chrome: {}", e)),
        },
    }
}

#[tauri::command]
fn prepare_chrome_print_workspace(job_title: String) -> Result<PrintWorkspaceInfo, String> {
    #[cfg(target_os = "windows")]
    {
        if find_chrome_executable().is_none() {
            return Ok(PrintWorkspaceInfo {
                available: false,
                job_dir: None,
                assets_dir: None,
                reason: Some("Google Chrome not installed".to_string()),
            });
        }
        let (temp_print_dir, profile_dir) = resolve_temp_print_root();
        fs::create_dir_all(&temp_print_dir)
            .map_err(|e| format!("Failed to create temp_print folder: {}", e))?;
        let _ = fs::create_dir_all(&profile_dir);
        cleanup_stale_print_entries(&temp_print_dir);

        let slug = sanitize_print_slug(&job_title);
        let ts = std::time::SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_millis())
            .unwrap_or(0);
        let job_dir = temp_print_dir.join(format!("job_{}_{}", slug, ts));
        let assets_dir = job_dir.join("assets");
        fs::create_dir_all(&assets_dir)
            .map_err(|e| format!("Failed to create print assets dir: {}", e))?;

        Ok(PrintWorkspaceInfo {
            available: true,
            job_dir: Some(job_dir.to_string_lossy().replace('/', "\\")),
            assets_dir: Some(assets_dir.to_string_lossy().replace('/', "\\")),
            reason: None,
        })
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = job_title;
        Ok(PrintWorkspaceInfo {
            available: false,
            job_dir: None,
            assets_dir: None,
            reason: Some("Chrome print dispatch is Windows-only".to_string()),
        })
    }
}

fn validate_under_temp_print(target_dir: &str) -> Result<PathBuf, String> {
    let (temp_root, _) = resolve_temp_print_root();
    let cand = PathBuf::from(target_dir);
    let root_norm = temp_root.to_string_lossy().replace('/', "\\").to_lowercase();
    let cand_norm = cand.to_string_lossy().replace('/', "\\").to_lowercase();
    if !cand_norm.starts_with(&root_norm) {
        return Err("Invalid print workspace path".to_string());
    }
    Ok(cand)
}

#[tauri::command]
fn stage_print_asset_bytes(assets_dir: String, file_name: String, bytes: Vec<u8>) -> Result<String, String> {
    let dir_path = validate_under_temp_print(&assets_dir)?;
    let safe_name = Path::new(&file_name)
        .file_name()
        .and_then(|n| n.to_str())
        .ok_or_else(|| "Invalid asset filename".to_string())?;
    let dest = dir_path.join(safe_name);
    fs::write(&dest, &bytes).map_err(|e| format!("Failed to write print asset {}: {}", safe_name, e))?;
    Ok(format!("assets/{}", safe_name))
}

#[tauri::command]
fn stage_print_asset_copy(assets_dir: String, file_name: String, source_path: String) -> Result<String, String> {
    let dir_path = validate_under_temp_print(&assets_dir)?;
    let safe_name = Path::new(&file_name)
        .file_name()
        .and_then(|n| n.to_str())
        .ok_or_else(|| "Invalid asset filename".to_string())?;
    let src = PathBuf::from(&source_path);
    if !src.is_file() {
        return Err("Source file missing".to_string());
    }
    let dest = dir_path.join(safe_name);
    fs::copy(&src, &dest).map_err(|e| format!("Failed to copy print asset {}: {}", safe_name, e))?;
    Ok(format!("assets/{}", safe_name))
}

#[tauri::command]
fn launch_staged_chrome_print(job_dir: String, html_content: String) -> Result<ChromePrintResult, String> {
    #[cfg(target_os = "windows")]
    {
        let chrome_path = match find_chrome_executable() {
            Some(p) => p,
            None => {
                return Ok(ChromePrintResult {
                    launched: false,
                    executable_path: None,
                    reason: Some("Google Chrome not installed".to_string()),
                });
            }
        };
        let dir_path = validate_under_temp_print(&job_dir)?;
        let (_, profile_dir) = resolve_temp_print_root();
        let html_file = dir_path.join("print_job.html");
        fs::write(&html_file, html_content.as_bytes())
            .map_err(|e| format!("Failed to write print HTML: {}", e))?;
        Ok(spawn_chrome_app_window(&chrome_path, &html_file, &profile_dir))
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = (job_dir, html_content);
        Ok(ChromePrintResult {
            launched: false,
            executable_path: None,
            reason: Some("Chrome print dispatch is Windows-only".to_string()),
        })
    }
}

#[tauri::command]
fn launch_chrome_print_job(html_content: String, job_title: String) -> Result<ChromePrintResult, String> {
    #[cfg(target_os = "windows")]
    {
        let chrome_path = match find_chrome_executable() {
            Some(p) => p,
            None => {
                return Ok(ChromePrintResult {
                    launched: false,
                    executable_path: None,
                    reason: Some("Google Chrome not installed".to_string()),
                });
            }
        };

        let (temp_print_dir, profile_dir) = resolve_temp_print_root();
        fs::create_dir_all(&temp_print_dir)
            .map_err(|e| format!("Failed to create temp_print folder: {}", e))?;
        let _ = fs::create_dir_all(&profile_dir);
        cleanup_stale_print_entries(&temp_print_dir);

        let slug = sanitize_print_slug(&job_title);
        let ts = std::time::SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_millis())
            .unwrap_or(0);
        let file_path = temp_print_dir.join(format!("{}_{}.html", slug, ts));

        fs::write(&file_path, html_content.as_bytes())
            .map_err(|e| format!("Failed to write print HTML: {}", e))?;

        Ok(spawn_chrome_app_window(&chrome_path, &file_path, &profile_dir))
    }

    #[cfg(not(target_os = "windows"))]
    {
        let _ = (html_content, job_title);
        Ok(ChromePrintResult {
            launched: false,
            executable_path: None,
            reason: Some("Chrome print dispatch is Windows-only".to_string()),
        })
    }
}

#[cfg(target_os = "windows")]
mod win_clipboard {
    const CF_UNICODETEXT: u32 = 13;
    const GMEM_MOVEABLE: u32 = 0x0002;

    #[link(name = "user32")]
    unsafe extern "system" {
        fn GetClipboardSequenceNumber() -> u32;
        fn IsClipboardFormatAvailable(format: u32) -> i32;
        fn OpenClipboard(h_wnd_new_owner: isize) -> i32;
        fn CloseClipboard() -> i32;
        fn EmptyClipboard() -> i32;
        fn GetClipboardData(u_format: u32) -> isize;
        fn SetClipboardData(u_format: u32, h_mem: isize) -> isize;
        fn GetAsyncKeyState(v_key: i32) -> i16;
        fn GetWindowLongW(h_wnd: isize, n_index: i32) -> i32;
        fn SetWindowLongW(h_wnd: isize, n_index: i32, dw_new_long: i32) -> i32;
        fn SetLayeredWindowAttributes(hwnd: isize, cr_key: u32, b_alpha: u8, dw_flags: u32) -> i32;
    }

    pub fn set_window_alpha(hwnd_raw: isize, alpha: u8) {
        const GWL_EXSTYLE: i32 = -20;
        const WS_EX_LAYERED: i32 = 0x00080000;
        const LWA_ALPHA: u32 = 0x00000002;
        unsafe {
            let ex = GetWindowLongW(hwnd_raw, GWL_EXSTYLE);
            if (ex & WS_EX_LAYERED) == 0 {
                let _ = SetWindowLongW(hwnd_raw, GWL_EXSTYLE, ex | WS_EX_LAYERED);
            }
            let _ = SetLayeredWindowAttributes(hwnd_raw, 0, alpha, LWA_ALPHA);
        }
    }

    pub fn is_alt_minus_down() -> bool {
        unsafe {
            let alt = (GetAsyncKeyState(0x12) as u16 & 0x8000) != 0;
            let minus = ((GetAsyncKeyState(0xBD) as u16 & 0x8000) != 0)
                || ((GetAsyncKeyState(0x6D) as u16 & 0x8000) != 0);
            alt && minus
        }
    }

    pub fn is_alt_plus_down() -> bool {
        unsafe {
            let alt = (GetAsyncKeyState(0x12) as u16 & 0x8000) != 0;
            let plus = ((GetAsyncKeyState(0xBB) as u16 & 0x8000) != 0)
                || ((GetAsyncKeyState(0x6B) as u16 & 0x8000) != 0);
            alt && plus
        }
    }

    pub fn is_ctrl_v_down() -> bool {
        unsafe {
            let ctrl = (GetAsyncKeyState(0x11) as u16 & 0x8000) != 0;
            let v_key = (GetAsyncKeyState(0x56) as u16 & 0x8000) != 0;
            ctrl && v_key
        }
    }

    pub fn is_v_down() -> bool {
        unsafe { (GetAsyncKeyState(0x56) as u16 & 0x8000) != 0 }
    }

    #[link(name = "kernel32")]
    unsafe extern "system" {
        fn GlobalAlloc(u_flags: u32, dw_bytes: usize) -> isize;
        fn GlobalFree(h_mem: isize) -> isize;
        fn GlobalLock(h_mem: isize) -> *mut u8;
        fn GlobalUnlock(h_mem: isize) -> i32;
        fn GlobalSize(h_mem: isize) -> usize;
    }

    pub fn sequence_number() -> u32 {
        unsafe { GetClipboardSequenceNumber() }
    }

    fn open_clipboard_with_retry() -> bool {
        for _ in 0..4 {
            if unsafe { OpenClipboard(0) } != 0 {
                return true;
            }
            std::thread::sleep(std::time::Duration::from_millis(12));
        }
        false
    }

    pub fn read_text() -> Option<String> {
        unsafe {
            if IsClipboardFormatAvailable(CF_UNICODETEXT) == 0 {
                return None;
            }
            if !open_clipboard_with_retry() {
                return None;
            }
            let mut result: Option<String> = None;
            let h_data = GetClipboardData(CF_UNICODETEXT);
            if h_data != 0 {
                let byte_len = GlobalSize(h_data);
                let max_u16 = byte_len / 2;
                let ptr = GlobalLock(h_data);
                if !ptr.is_null() && max_u16 > 0 {
                    let slice = std::slice::from_raw_parts(ptr as *const u16, max_u16);
                    let len = slice.iter().position(|&c| c == 0).unwrap_or(slice.len());
                    result = Some(String::from_utf16_lossy(&slice[..len]));
                    let _ = GlobalUnlock(h_data);
                }
            }
            let _ = CloseClipboard();
            result
        }
    }

    pub fn write_text(text: &str) -> Result<(), String> {
        let mut utf16: Vec<u16> = text.encode_utf16().collect();
        utf16.push(0);
        let byte_len = utf16.len() * 2;

        unsafe {
            let h_mem = GlobalAlloc(GMEM_MOVEABLE, byte_len);
            if h_mem == 0 {
                return Err("GlobalAlloc failed".to_string());
            }
            let ptr = GlobalLock(h_mem);
            if ptr.is_null() {
                let _ = GlobalFree(h_mem);
                return Err("GlobalLock failed".to_string());
            }
            std::ptr::copy_nonoverlapping(utf16.as_ptr() as *const u8, ptr, byte_len);
            let _ = GlobalUnlock(h_mem);

            if !open_clipboard_with_retry() {
                let _ = GlobalFree(h_mem);
                return Err("Clipboard is busy".to_string());
            }
            let _ = EmptyClipboard();
            let set_res = SetClipboardData(CF_UNICODETEXT, h_mem);
            let _ = CloseClipboard();
            if set_res == 0 {
                let _ = GlobalFree(h_mem);
                return Err("SetClipboardData failed".to_string());
            }
        }
        Ok(())
    }
}

fn build_paste_status(seq: &Option<PasteSequenceState>, completed: bool) -> PasteSequenceStatus {
    match seq {
        Some(s) if !s.steps.is_empty() && s.current_index < s.steps.len() => {
            let cur = s.steps[s.current_index].label.clone();
            let nxt = s
                .steps
                .get(s.current_index + 1)
                .map(|x| x.label.clone())
                .unwrap_or_default();
            PasteSequenceStatus {
                active: true,
                completed: false,
                index: s.current_index,
                total: s.steps.len(),
                current_label: cur,
                next_label: nxt,
                record_label: s.record_label.clone(),
            }
        }
        _ => PasteSequenceStatus {
            active: false,
            completed,
            index: 0,
            total: 0,
            current_label: String::new(),
            next_label: String::new(),
            record_label: String::new(),
        },
    }
}

fn advance_paste_sequence_internal(app_handle: &tauri::AppHandle) -> PasteSequenceStatus {
    let mut next_to_write: Option<String> = None;
    let mut status_out: Option<PasteSequenceStatus> = None;

    if let Ok(mut guard) = PASTE_SEQUENCE.lock() {
        if let Some(ref mut seq) = *guard {
            if seq.current_index + 1 < seq.steps.len() {
                seq.current_index += 1;
                next_to_write = Some(seq.steps[seq.current_index].value.clone());
                status_out = Some(build_paste_status(&Some(seq.clone()), false));
            } else {
                let done_label = seq.record_label.clone();
                let tot = seq.steps.len();
                *guard = None;
                PASTE_SEQUENCE_ACTIVE.store(false, Ordering::SeqCst);
                status_out = Some(PasteSequenceStatus {
                    active: false,
                    completed: true,
                    index: tot,
                    total: tot,
                    current_label: String::new(),
                    next_label: String::new(),
                    record_label: done_label,
                });
            }
        }
    }

    if let Some(txt) = next_to_write {
        #[cfg(target_os = "windows")]
        {
            if let Ok(mut self_guard) = LAST_SELF_WRITE_CLIPBOARD.lock() {
                *self_guard = Some(txt.clone());
            }
            let _ = win_clipboard::write_text(&txt);
        }
    }

    let final_status = status_out.unwrap_or_else(|| build_paste_status(&None, false));
    let _ = app_handle.emit("docmitra-paste-step-changed", final_status.clone());
    final_status
}

fn start_clipboard_monitor(app_handle: tauri::AppHandle) {
    if CLIPBOARD_MONITOR_STARTED
        .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
        .is_err()
    {
        return;
    }

    #[cfg(target_os = "windows")]
    std::thread::spawn(move || {
        let mut last_seq = win_clipboard::sequence_number();
        let mut tick: u32 = 0;
        let mut paste_key_armed = false;
        let mut alt_minus_was_down = false;
        let mut alt_plus_was_down = false;

        loop {
            let seq_active = PASTE_SEQUENCE_ACTIVE.load(Ordering::SeqCst);
            std::thread::sleep(std::time::Duration::from_millis(if seq_active { 35 } else { 110 }));
            tick = tick.wrapping_add(1);

            // Global Hotkeys for Always-On-Top Floating Dock: Alt+- (Minimize) / Alt+= (Restore)
            let minus_down = win_clipboard::is_alt_minus_down();
            if minus_down && !alt_minus_was_down {
                if let Some(float_win) = app_handle.get_webview_window("copy_paste_float") {
                    let _ = float_win.minimize();
                }
            }
            alt_minus_was_down = minus_down;

            let plus_down = win_clipboard::is_alt_plus_down();
            if plus_down && !alt_plus_was_down {
                if let Some(float_win) = app_handle.get_webview_window("copy_paste_float") {
                    let _ = float_win.unminimize();
                    let _ = float_win.show();
                    let _ = float_win.set_always_on_top(true);
                }
            }
            alt_plus_was_down = plus_down;

            if seq_active {
                if win_clipboard::is_ctrl_v_down() {
                    paste_key_armed = true;
                } else if paste_key_armed && !win_clipboard::is_v_down() {
                    paste_key_armed = false;
                    // Wait 120ms so target app completes reading current clipboard before advancing
                    std::thread::sleep(std::time::Duration::from_millis(120));
                    advance_paste_sequence_internal(&app_handle);
                    last_seq = win_clipboard::sequence_number();
                    continue;
                }
            } else {
                paste_key_armed = false;
            }

            if seq_active && (tick % 10 != 0) {
                continue;
            }

            let seq = win_clipboard::sequence_number();
            if seq == last_seq {
                continue;
            }
            last_seq = seq;

            if let Some(text) = win_clipboard::read_text() {
                if text.trim().is_empty() {
                    continue;
                }
                let mut skip_emit = false;
                if let Ok(mut guard) = LAST_SELF_WRITE_CLIPBOARD.lock() {
                    if guard.as_deref() == Some(text.as_str()) {
                        *guard = None;
                        skip_emit = true;
                    }
                }
                if !skip_emit {
                    let _ = app_handle.emit("docmitra-clipboard-captured", text);
                }
            }
        }
    });
}

#[tauri::command]
fn start_smart_paste_sequence(
    app: tauri::AppHandle,
    steps: Vec<PasteStep>,
    record_label: String,
) -> Result<PasteSequenceStatus, String> {
    let clean_steps: Vec<PasteStep> = steps
        .into_iter()
        .filter(|s| !s.value.is_empty())
        .collect();

    if clean_steps.is_empty() {
        return Err("No fields available to copy".to_string());
    }

    let first_val = clean_steps[0].value.clone();
    #[cfg(target_os = "windows")]
    {
        if let Ok(mut guard) = LAST_SELF_WRITE_CLIPBOARD.lock() {
            *guard = Some(first_val.clone());
        }
        win_clipboard::write_text(&first_val)?;
    }

    let state = PasteSequenceState {
        steps: clean_steps,
        current_index: 0,
        record_label,
    };
    let status = build_paste_status(&Some(state.clone()), false);

    if let Ok(mut guard) = PASTE_SEQUENCE.lock() {
        *guard = Some(state);
    }
    PASTE_SEQUENCE_ACTIVE.store(true, Ordering::SeqCst);
    let _ = app.emit("docmitra-paste-step-changed", status.clone());
    Ok(status)
}

#[tauri::command]
fn advance_smart_paste_sequence(app: tauri::AppHandle) -> Result<PasteSequenceStatus, String> {
    Ok(advance_paste_sequence_internal(&app))
}

#[tauri::command]
fn cancel_smart_paste_sequence(app: tauri::AppHandle) -> Result<bool, String> {
    if let Ok(mut guard) = PASTE_SEQUENCE.lock() {
        *guard = None;
    }
    PASTE_SEQUENCE_ACTIVE.store(false, Ordering::SeqCst);
    let _ = app.emit("docmitra-paste-step-changed", build_paste_status(&None, false));
    Ok(true)
}

#[tauri::command]
fn get_smart_paste_status() -> Result<PasteSequenceStatus, String> {
    if let Ok(guard) = PASTE_SEQUENCE.lock() {
        return Ok(build_paste_status(&guard, false));
    }
    Ok(build_paste_status(&None, false))
}

#[tauri::command]
fn set_session_vault_snapshot(app: tauri::AppHandle, payload: Option<String>) -> Result<bool, String> {
    if let Ok(mut guard) = SESSION_VAULT_SNAPSHOT.lock() {
        *guard = payload;
    }
    let _ = app.emit("docmitra-vault-sync", ());
    Ok(true)
}

#[tauri::command]
fn get_session_vault_snapshot() -> Result<Option<String>, String> {
    if let Ok(guard) = SESSION_VAULT_SNAPSHOT.lock() {
        return Ok(guard.clone());
    }
    Ok(None)
}

#[tauri::command]
fn get_native_clipboard_text() -> Result<Option<String>, String> {
    #[cfg(target_os = "windows")]
    {
        Ok(win_clipboard::read_text())
    }
    #[cfg(not(target_os = "windows"))]
    {
        Ok(None)
    }
}

#[tauri::command]
fn set_native_clipboard_text(text: String) -> Result<bool, String> {
    #[cfg(target_os = "windows")]
    {
        if let Ok(mut guard) = LAST_SELF_WRITE_CLIPBOARD.lock() {
            *guard = Some(text.clone());
        }
        win_clipboard::write_text(&text)?;
        Ok(true)
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = text;
        Ok(false)
    }
}

#[tauri::command]
async fn open_copy_paste_float_window(app: tauri::AppHandle) -> Result<bool, String> {
    if let Some(float_win) = app.get_webview_window("copy_paste_float") {
        let _ = float_win.unminimize();
        let _ = float_win.show();
        let _ = float_win.set_always_on_top(true);
        let _ = float_win.set_focus();
        if let Some(main_win) = app.get_webview_window("main") {
            let _ = main_win.minimize();
        }
        return Ok(true);
    }

    let mut pos_x = 960.0_f64;
    let pos_y = 64.0_f64;
    if let Ok(Some(mon)) = app.primary_monitor() {
        let scale = mon.scale_factor();
        let logical_w = (mon.size().width as f64) / scale.max(1.0);
        pos_x = (logical_w - 365.0).max(20.0);
    }

    let win = tauri::WebviewWindowBuilder::new(
        &app,
        "copy_paste_float",
        tauri::WebviewUrl::App("copy_paste_float.html".into()),
    )
    .title("DocMitra Copy-Paste Dock")
    .inner_size(340.0, 480.0)
    .min_inner_size(290.0, 340.0)
    .position(pos_x, pos_y)
    .decorations(false)
    .always_on_top(true)
    .resizable(true)
    .build()
    .map_err(|e| format!("Failed to create floating dock: {}", e))?;

    let _ = win.set_focus();
    if let Some(main_win) = app.get_webview_window("main") {
        let _ = main_win.minimize();
    }
    Ok(true)
}

#[tauri::command]
async fn set_copy_paste_float_ghost_mode(app: tauri::AppHandle, ghost: bool) -> Result<bool, String> {
    #[cfg(target_os = "windows")]
    if let Some(float_win) = app.get_webview_window("copy_paste_float") {
        if let Ok(hwnd) = float_win.hwnd() {
            win_clipboard::set_window_alpha(hwnd.0 as isize, if ghost { 95 } else { 255 });
            return Ok(ghost);
        }
    }
    Ok(false)
}

#[tauri::command]
async fn minimize_copy_paste_float_window(app: tauri::AppHandle) -> Result<bool, String> {
    if let Some(float_win) = app.get_webview_window("copy_paste_float") {
        let _ = float_win.minimize();
        return Ok(true);
    }
    Ok(false)
}

#[tauri::command]
async fn restore_main_from_float_window(app: tauri::AppHandle) -> Result<bool, String> {
    if let Some(float_win) = app.get_webview_window("copy_paste_float") {
        let _ = float_win.hide();
    }
    if let Some(main_win) = app.get_webview_window("main") {
        let _ = main_win.unminimize();
        let _ = main_win.show();
        let _ = main_win.set_focus();
    }
    Ok(true)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      start_clipboard_monitor(app.handle().clone());
      Ok(())
    })
    .on_window_event(|window, event| {
      if let tauri::WindowEvent::CloseRequested { api, .. } = event {
        if window.label() == "copy_paste_float" {
          api.prevent_close();
          let _ = window.hide();
          if let Some(main_win) = window.app_handle().get_webview_window("main") {
            let _ = main_win.unminimize();
            let _ = main_win.show();
            let _ = main_win.set_focus();
          }
          return;
        }
        if PRINT_PREVIEW_ACTIVE.load(Ordering::SeqCst) {
          api.prevent_close();
          PRINT_PREVIEW_ACTIVE.store(false, Ordering::SeqCst);
          let _ = window.emit("docreg-close-print-preview", ());
          return;
        }
        if window.label() == "main" {
          if let Ok(mut guard) = SESSION_VAULT_SNAPSHOT.lock() {
            *guard = None;
          }
          if let Ok(mut guard) = PASTE_SEQUENCE.lock() {
            *guard = None;
          }
          PASTE_SEQUENCE_ACTIVE.store(false, Ordering::SeqCst);
          if let Some(float_win) = window.app_handle().get_webview_window("copy_paste_float") {
            let _ = float_win.destroy();
          }
        }
      }
    })
    .invoke_handler(tauri::generate_handler![
      focus_main_window,
      get_native_clipboard_text,
      set_native_clipboard_text,
      start_smart_paste_sequence,
      advance_smart_paste_sequence,
      cancel_smart_paste_sequence,
      get_smart_paste_status,
      set_session_vault_snapshot,
      get_session_vault_snapshot,
      open_copy_paste_float_window,
      set_copy_paste_float_ghost_mode,
      minimize_copy_paste_float_window,
      restore_main_from_float_window,
      pick_native_folder,
      pick_native_save_file,
      pick_native_files,
      resolve_docmitra_downloads_dir,
      set_print_preview_active,
      detect_chrome_browser,
      prepare_chrome_print_workspace,
      stage_print_asset_bytes,
      stage_print_asset_copy,
      launch_staged_chrome_print,
      launch_chrome_print_job,
      list_native_directory,
      rename_native_file,
      rename_native_folder,
      move_native_file,
      import_native_file,
      open_in_explorer,
      open_file_external,
      read_binary_file,
      write_binary_file,
      get_machine_hardware_id,
      fetch_latest_github_release,
      download_and_install_app_update
    ])
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
