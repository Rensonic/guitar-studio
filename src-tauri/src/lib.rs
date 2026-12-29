use serde_json::{json, Value};
use std::collections::HashMap;
use std::io::{BufRead, BufReader, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::mpsc::{sync_channel, SyncSender};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager, State};

struct HostBridge {
    stdin: Mutex<Option<ChildStdin>>,
    child: Mutex<Option<Child>>,
    pending: Arc<Mutex<HashMap<u64, SyncSender<Value>>>>,
    next_id: AtomicU64,
}

impl HostBridge {
    fn new() -> Self {
        Self {
            stdin: Mutex::new(None),
            child: Mutex::new(None),
            pending: Arc::new(Mutex::new(HashMap::new())),
            next_id: AtomicU64::new(1),
        }
    }

    fn resolve_host_binary() -> Option<PathBuf> {
        if let Ok(exe) = std::env::current_exe() {
            if let Some(dir) = exe.parent() {
                let bundled = dir.join("guitar-studio-host");
                if bundled.exists() {
                    return Some(bundled);
                }
                let triple = dir.join("guitar-studio-host-aarch64-apple-darwin");
                if triple.exists() {
                    return Some(triple);
                }
            }
        }
        let dev_path = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("binaries")
            .join("guitar-studio-host");
        if dev_path.exists() {
            return Some(dev_path);
        }
        let dev_triple = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("binaries")
            .join("guitar-studio-host-aarch64-apple-darwin");
        if dev_triple.exists() {
            return Some(dev_triple);
        }
        None
    }

    fn ensure_started(&self, app: &AppHandle) -> Result<(), String> {
        let mut stdin_guard = self.stdin.lock().map_err(|_| "Mutex poisoned")?;
        if stdin_guard.is_some() {
            return Ok(());
        }

        let bin = Self::resolve_host_binary()
            .ok_or_else(|| "guitar-studio-host binary not found".to_string())?;

        let mut child = Command::new(&bin)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|e| format!("Failed to spawn guitar-studio-host: {}", e))?;

        let stdin = child
            .stdin
            .take()
            .ok_or_else(|| "Failed to open host stdin".to_string())?;
        let stdout = child
            .stdout
            .take()
            .ok_or_else(|| "Failed to open host stdout".to_string())?;

        let pending_clone = Arc::clone(&self.pending);
        let app_clone = app.clone();

        std::thread::spawn(move || {
            let reader = BufReader::new(stdout);
            for line in reader.lines().map_while(Result::ok) {
                if line.trim().is_empty() {
                    continue;
                }
                if let Ok(val) = serde_json::from_str::<Value>(&line) {
                    let msg_type = val.get("type").and_then(|v| v.as_str()).unwrap_or("");
                    if msg_type == "response" {
                        if let Some(id) = val.get("id").and_then(|v| v.as_u64()) {
                            if let Ok(mut map) = pending_clone.lock() {
                                if let Some(tx) = map.remove(&id) {
                                    let _ = tx.send(val);
                                }
                            }
                        }
                    } else {
                        let _ = app_clone.emit("studio-host-event", val);
                    }
                }
            }
        });

        *stdin_guard = Some(stdin);
        if let Ok(mut c_guard) = self.child.lock() {
            *c_guard = Some(child);
        }
        Ok(())
    }

    fn send_request(&self, app: &AppHandle, mut payload: Value) -> Result<Value, String> {
        self.ensure_started(app)?;
        let id = self.next_id.fetch_add(1, Ordering::SeqCst);
        if let Some(obj) = payload.as_object_mut() {
            obj.insert("id".to_string(), json!(id));
        } else {
            return Err("Payload must be a JSON object".to_string());
        }

        let (tx, rx) = sync_channel::<Value>(1);
        {
            let mut map = self.pending.lock().map_err(|_| "Pending lock error")?;
            map.insert(id, tx);
        }

        let serialized = format!("{}\n", payload);
        {
            let mut stdin_guard = self.stdin.lock().map_err(|_| "Stdin lock error")?;
            if let Some(stdin) = stdin_guard.as_mut() {
                if let Err(e) = stdin.write_all(serialized.as_bytes()).and_then(|_| stdin.flush()) {
                    *stdin_guard = None;
                    return Err(format!("Failed writing to audio host: {}", e));
                }
            } else {
                return Err("Audio host stdin unavailable".to_string());
            }
        }

        match rx.recv_timeout(Duration::from_secs(18)) {
            Ok(resp) => {
                let ok = resp.get("ok").and_then(|v| v.as_bool()).unwrap_or(false);
                if ok {
                    Ok(resp.get("result").cloned().unwrap_or_else(|| json!({})))
                } else {
                    let err_msg = resp
                        .get("error")
                        .and_then(|v| v.as_str())
                        .unwrap_or("Host command failed")
                        .to_string();
                    Err(err_msg)
                }
            }
            Err(_) => {
                if let Ok(mut map) = self.pending.lock() {
                    map.remove(&id);
                }
                Err("Timed out waiting for native audio/PDF host".to_string())
            }
        }
    }

    fn shutdown(&self) {
        if let Ok(mut stdin_guard) = self.stdin.lock() {
            if let Some(mut stdin) = stdin_guard.take() {
                let _ = stdin.write_all(b"{\"id\":0,\"cmd\":\"quit\"}\n");
                let _ = stdin.flush();
            }
        }
        if let Ok(mut child_guard) = self.child.lock() {
            if let Some(mut child) = child_guard.take() {
                let _ = child.kill();
            }
        }
    }
}

#[tauri::command]
async fn studio_host_cmd(
    app: AppHandle,
    bridge: State<'_, Arc<HostBridge>>,
    payload: Value,
) -> Result<Value, String> {
    let bridge_arc = Arc::clone(&bridge);
    tauri::async_runtime::spawn_blocking(move || bridge_arc.send_request(&app, payload))
        .await
        .map_err(|e| format!("Task join error: {}", e))?
}

#[tauri::command]
fn open_bibliography_file(file_path: String, page: Option<u32>) -> Result<String, String> {
    let path = Path::new(&file_path);
    if !path.exists() {
        return Err(format!("File not found: {}", file_path));
    }
    // Open in macOS Preview; if a page is specified for a PDF, jump via AppleScript or open directly
    Command::new("open")
        .arg(&file_path)
        .spawn()
        .map_err(|e| format!("Failed to open file: {}", e))?;
    let _ = page;
    Ok("Opened".to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let bridge = Arc::new(HostBridge::new());
    let bridge_for_exit = Arc::clone(&bridge);

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(bridge)
        .setup(|app| {
            let handle = app.handle().clone();
            let b = app.state::<Arc<HostBridge>>().inner().clone();
            std::thread::spawn(move || {
                let _ = b.ensure_started(&handle);
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            studio_host_cmd,
            open_bibliography_file
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(move |_app_handle, event| {
            if matches!(event, tauri::RunEvent::Exit) {
                bridge_for_exit.shutdown();
            }
        });
}
