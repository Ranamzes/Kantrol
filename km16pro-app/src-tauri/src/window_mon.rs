use sysinfo::System;

#[cfg(target_os = "windows")]
pub fn get_active_process_name(sys: &mut System) -> String {
    use windows::Win32::UI::WindowsAndMessaging::{GetForegroundWindow, GetWindowThreadProcessId};

    unsafe {
        let hwnd = GetForegroundWindow();
        if hwnd.0 == std::ptr::null_mut() {
            return String::new();
        }
        let mut pid: u32 = 0;
        GetWindowThreadProcessId(hwnd, Some(&mut pid));
        if pid == 0 {
            return String::new();
        }

        sys.refresh_processes(sysinfo::ProcessesToUpdate::Some(&[sysinfo::Pid::from_u32(pid)]), true);
        
        if let Some(process) = sys.process(sysinfo::Pid::from_u32(pid)) {
            // sysinfo process.name() returns &OsStr in sysinfo > 0.30
            let name = process.name();
            return name.to_string_lossy().to_lowercase();
        }
    }
    String::new()
}

#[cfg(not(target_os = "windows"))]
pub fn get_active_process_name(_sys: &mut System) -> String {
    // macOS / Linux stub for future implementation
    String::new()
}
