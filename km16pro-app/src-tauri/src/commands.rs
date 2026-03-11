use crate::hid::HidController;
use crate::kanata::KanataManager;
use crate::kbd_gen::{generate_kbd, KbdConfig};
use crate::window_mon;
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use sysinfo::System;

pub struct AppState {
    pub hid: Mutex<Option<HidController>>,
    pub kanata: Mutex<KanataManager>,
    pub sysinfo: Mutex<System>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct AppRule {
    pub process_name: String,
    pub layer: String,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct AppConfig {
    pub rules: Vec<AppRule>,
    // layer index -> [hue, sat]
    pub colors: std::collections::HashMap<u8, (u8, u8)>,
    pub kbd_config: KbdConfig,
}

#[tauri::command]
pub fn get_active_app(state: tauri::State<AppState>) -> String {
    let mut sys = state.sysinfo.lock().unwrap();
    window_mon::get_active_process_name(&mut sys)
}

#[tauri::command]
pub fn connect_device(state: tauri::State<AppState>) -> Result<bool, String> {
    let mut hid_guard = state.hid.lock().unwrap();
    match HidController::connect() {
        Ok(device) => {
            *hid_guard = Some(device);
            Ok(true)
        }
        Err(e) => Err(e),
    }
}

#[tauri::command]
pub fn set_layer_color(state: tauri::State<AppState>, channel: u8, hue: u8, sat: u8) -> Result<(), String> {
    let hid_guard = state.hid.lock().unwrap();
    if let Some(device) = &*hid_guard {
        device.set_color(channel, hue, sat)?;
        Ok(())
    } else {
        Err("Device not connected".into())
    }
}

#[tauri::command]
pub fn save_and_reload(state: tauri::State<AppState>, config_path: String, config: KbdConfig) -> Result<(), String> {
    let path = std::path::Path::new(&config_path);
    generate_kbd(&config, path)?;

    let mut kanata_guard = state.kanata.lock().unwrap();
    kanata_guard.reload(path)?;
    Ok(())
}

#[tauri::command]
pub fn is_kanata_running(state: tauri::State<AppState>) -> bool {
    let mut kanata_guard = state.kanata.lock().unwrap();
    kanata_guard.is_running()
}

#[tauri::command]
pub fn get_app_config() -> Result<AppConfig, String> {
    let path = std::path::Path::new("app_config.json");
    if path.exists() {
        let data = std::fs::read_to_string(path).map_err(|e| e.to_string())?;
        serde_json::from_str(&data).map_err(|e| e.to_string())
    } else {
        Ok(AppConfig {
            rules: vec![],
            colors: std::collections::HashMap::new(),
            kbd_config: KbdConfig {
                defsrc: vec!["kp0".to_string(); 16],
                layers: std::collections::HashMap::new(),
                aliases: std::collections::HashMap::new(),
            },
        })
    }
}

#[tauri::command]
pub fn save_app_config(config: AppConfig) -> Result<(), String> {
    let data = serde_json::to_string_pretty(&config).map_err(|e| e.to_string())?;
    std::fs::write("app_config.json", data).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn initialize_device_base_layer(state: tauri::State<AppState>) -> Result<(), String> {
    let hid_guard = state.hid.lock().unwrap();
    if let Some(device) = &*hid_guard {
        // We need 25 unique codes.
        // F13-F24: 0x68-0x73 (12)
        // Intl 1-9: 0x87-0x8F (9)
        // Lang 1-4: 0x90-0x93 (4)
        // Total = 12 + 9 + 4 = 25.
        
        let mut scancodes = Vec::new();
        for code in 0x68..=0x73 { scancodes.push(code); } // F13-F24
        for code in 0x87..=0x8F { scancodes.push(code); } // Intl 1-9 
        for code in 0x90..=0x93 { scancodes.push(code); } // Lang 1-4

        // 1. Matrix Grid (0-15)
        let mut idx = 0;
        for row in 0..4 {
            for col in 0..4 {
                if idx < scancodes.len() {
                    device.set_keycode(0, row, col, scancodes[idx])?;
                    idx += 1;
                }
            }
        }

        // 2. Encoder Clicks (16, 17, 18 in matrix Row 4, Col 1-3)
        // Based on "5 rows x 4 cols" definition where the last row handles encoder buttons.
        // Note: Slot indices for app logic are 16 (K1), 19 (K2), 22 (K3).
        // Device matrix indices: Row 4, Col 1=K2, Col 2=K1, Col 3=K3 (as per km16 vendor json)
        device.set_keycode(0, 4, 1, scancodes[idx])?; // Knob 2 click (idx 16)
        idx += 1;
        device.set_keycode(0, 4, 2, scancodes[idx])?; // Knob 1 click (idx 17)
        idx += 1;
        device.set_keycode(0, 4, 3, scancodes[idx])?; // Knob 3 click (idx 18)
        idx += 1;

        // Note: 25 unique codes are set. Rotations might need separate eeprom logic 
        // if not in matrix, but we at least initialize the physical buttons uniquely.
        
        Ok(())
    } else {
        Err("Device not connected".into())
    }
}

#[tauri::command]
pub fn get_running_processes(state: tauri::State<AppState>) -> Vec<String> {
    let mut sys = state.sysinfo.lock().unwrap();
    sys.refresh_processes(sysinfo::ProcessesToUpdate::All, false);
    let mut names: Vec<String> = sys
        .processes()
        .values()
        .map(|p| p.name().to_string_lossy().to_string())
        .collect();
    names.sort();
    names.dedup();
    names
}

#[tauri::command]
pub fn generate_kanata_config(config: KbdConfig) -> Result<(), String> {
    let path = std::path::Path::new("kanata.kbd");
    generate_kbd(&config, path)
}
