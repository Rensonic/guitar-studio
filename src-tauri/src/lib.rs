use std::path::Path;
use std::process::Command;

#[tauri::command]
fn open_bibliography_file(file_path: String) -> Result<String, String> {
    let path = Path::new(&file_path);
    if !path.exists() {
        return Err(format!("File not found: {}", file_path));
    }
    Command::new("open")
        .arg(&file_path)
        .spawn()
        .map_err(|e| format!("Failed to open file: {}", e))?;
    Ok("Opened".to_string())
}

#[tauri::command]
fn launch_external_rig(app_name: String) -> Result<String, String> {
    Command::new("open")
        .arg("-a")
        .arg(&app_name)
        .spawn()
        .map_err(|e| format!("Failed to launch {}: {}", app_name, e))?;
    Ok(format!("Launched {}", app_name))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            open_bibliography_file,
            launch_external_rig
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
