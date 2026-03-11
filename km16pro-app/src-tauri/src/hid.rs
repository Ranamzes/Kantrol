use hidapi::{HidApi, HidDevice};
use serde::{Deserialize, Serialize};

const VENDOR_ID_1: u16 = 0x5343; // Sinowealth variant
const PRODUCT_ID_1: u16 = 0x0080;
const VENDOR_ID_2: u16 = 0x28E9; // Draft variant
const PRODUCT_ID_2: u16 = 0x3145;

const USAGE_PAGE: u16 = 0xFF60;
const USAGE: u16 = 0x61;

pub struct HidController {
    device: HidDevice,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct DeviceStatus {
    pub connected: bool,
    pub vid: u16,
    pub pid: u16,
}

impl HidController {
    pub fn connect() -> Result<Self, String> {
        let api = HidApi::new().map_err(|e| format!("Failed to init HID API: {}", e))?;

        for d in api.device_list() {
            let is_match_1 = d.vendor_id() == VENDOR_ID_1 && d.product_id() == PRODUCT_ID_1;
            let is_match_2 = d.vendor_id() == VENDOR_ID_2 && d.product_id() == PRODUCT_ID_2;

            if is_match_1 || is_match_2 {
                if (d.usage_page() == USAGE_PAGE && d.usage() == USAGE) || d.interface_number() == 1 {
                    if let Ok(device) = d.open_device(&api) {
                        return Ok(Self { device });
                    }
                }
            }
        }
        Err("KM16 Pro device not found".into())
    }

    pub fn send_command(&self, command_id: u8, args: &[u8]) -> Result<(), String> {
        let mut data = [0u8; 33];
        // Report ID is first byte (0), command starts at data[1]
        data[1] = command_id;
        for (i, &arg) in args.iter().enumerate() {
            if i + 2 < data.len() {
                data[i + 2] = arg;
            }
        }
        self.device.write(&data).map_err(|e| format!("Write error: {}", e))?;
        Ok(())
    }

    // Command 0x11: Dynamic Keymap Set Keycode
    pub fn set_keycode(&self, layer: u8, row: u8, col: u8, keycode: u16) -> Result<(), String> {
        let kc_high = (keycode >> 8) as u8;
        let kc_low = (keycode & 0xFF) as u8;
        self.send_command(0x11, &[layer, row, col, kc_high, kc_low])
    }

    // Command 0x07: Lighting channel 1 (Underglow or general)
    pub fn get_lighting_value(&self, channel: u8, subcommand_id: u8) -> Result<u8, String> {
        self.send_command(channel, &[subcommand_id])?;
        let mut buf = [0u8; 32];
        self.device.read_timeout(&mut buf, 100).map_err(|e| e.to_string())?;
        if buf[0] == channel && buf[1] == subcommand_id {
            return Ok(buf[2]);
        }
        Err("Failed to read lighting value".into())
    }

    pub fn set_brightness(&self, channel: u8, level: u8) -> Result<(), String> {
        // cmd 0x07 or 0x08, sub 0x04 or 0x01 depending on channel layout in Python/VIA
        // For Underglow (0x07), subcommand is usually 0x04 for Brightness in Python code
        // Wait, via_protocol.py: set_brightness(level): send_command(0x07, 0x04, level)
        // Let's parameterize the subcommand as well for flexibility
        let subcommand = match channel {
            0x07 => 0x04, // Underglow brightness often 0x04?
            0x08 => 0x01, // Backlight brightness might be subcmd 0x01
            _ => 0x04,
        };
        self.send_command(channel, &[subcommand, level])
    }

    pub fn set_effect(&self, channel: u8, effect_id: u8) -> Result<(), String> {
        let subcommand = match channel {
            0x07 => 0x02,
            0x08 => 0x02,
            _ => 0x02,
        };
        self.send_command(channel, &[subcommand, effect_id])
    }

    pub fn set_color(&self, channel: u8, hue: u8, sat: u8) -> Result<(), String> {
        let subcommand = match channel {
            0x07 => 0x03,
            0x08 => 0x04, // Backlight color often subcmd 4
            _ => 0x03,
        };
        self.send_command(channel, &[subcommand, hue, sat])
    }
}
