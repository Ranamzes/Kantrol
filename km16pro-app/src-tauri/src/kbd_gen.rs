use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs::File;
use std::io::Write;
use std::path::Path;

#[derive(Serialize, Deserialize, Default, Clone, Debug)]
pub struct KbdConfig {
    pub defsrc: Vec<String>,
    pub layers: HashMap<String, Vec<KeyAction>>,
    pub aliases: HashMap<String, KeyAction>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(tag = "type", content = "value")]
pub enum KeyAction {
    Simple(String),
    TapHold {
        tap: String,
        hold: String,
        timeout_ms: u32,
    },
    LayerSwitch(String),
    LayerToggle(String),
    Cmd(String),
    AliasReference(String),
    Custom(String),
    Empty,
}

impl KeyAction {
    pub fn to_kbd_string(&self) -> String {
        match self {
            KeyAction::Simple(val) => val.clone(),
            KeyAction::TapHold { tap, hold, timeout_ms } => {
                format!("(tap-hold {} {} {} {})", timeout_ms, timeout_ms, tap, hold)
            }
            KeyAction::LayerSwitch(layer) => format!("(layer-switch {})", layer),
            KeyAction::LayerToggle(layer) => format!("(layer-toggle {})", layer),
            KeyAction::Cmd(cmd) => format!("(cmd {})", cmd),
            KeyAction::AliasReference(alias) => format!("@{}", alias),
            KeyAction::Custom(val) => val.clone(),
            KeyAction::Empty => "_".to_string(),
        }
    }
}

pub fn generate_kbd(config: &KbdConfig, output_path: &Path) -> Result<(), String> {
    let mut file = File::create(output_path).map_err(|e| format!("Failed to create file: {}", e))?;

    // defcfg
    writeln!(file, "(defcfg\n  process-unmapped-keys yes\n  log-layer-changes no\n  danger-enable-cmd yes\n)\n").unwrap();

    // defsrc
    writeln!(file, "(defsrc").unwrap();
    let mut src_formatted = String::new();
    for (i, key) in config.defsrc.iter().enumerate() {
        src_formatted.push_str(key);
        src_formatted.push(' ');
        if (i + 1) % 4 == 0 {
            src_formatted.push('\n');
            src_formatted.push_str("  ");
        }
    }
    writeln!(file, "  {}\n)\n", src_formatted.trim()).unwrap();

    // defalias
    if !config.aliases.is_empty() {
        writeln!(file, "(defalias").unwrap();
        for (name, action) in &config.aliases {
            writeln!(file, "  {} {}", name, action.to_kbd_string()).unwrap();
        }
        writeln!(file, ")\n").unwrap();
    }

    // deflayer
    for (layer_name, keys) in &config.layers {
        writeln!(file, "(deflayer {}", layer_name).unwrap();
        let mut row_formatted = String::new();
        for (i, key) in keys.iter().enumerate() {
            row_formatted.push_str(&key.to_kbd_string());
            row_formatted.push(' ');
            if (i + 1) % 4 == 0 {
                row_formatted.push('\n');
                row_formatted.push_str("  ");
            }
        }
        writeln!(file, "  {}\n)\n", row_formatted.trim()).unwrap();
    }

    Ok(())
}
