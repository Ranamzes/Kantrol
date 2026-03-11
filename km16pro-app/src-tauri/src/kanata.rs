use std::path::PathBuf;
use std::process::{Child, Command};

pub struct KanataManager {
    process: Option<Child>,
    exe_path: PathBuf,
}

impl KanataManager {
    pub fn new(exe_path: PathBuf) -> Self {
        Self {
            process: None,
            exe_path,
        }
    }

    pub fn start(&mut self, cfg_path: &std::path::Path) -> Result<(), String> {
        self.stop();

        let mut cmd = Command::new(&self.exe_path);
        cmd.arg("--cfg").arg(cfg_path);

        // Hide the console window on Windows
        #[cfg(target_os = "windows")]
        {
            use std::os::windows::process::CommandExt;
            const CREATE_NO_WINDOW: u32 = 0x08000000;
            cmd.creation_flags(CREATE_NO_WINDOW);
        }

        match cmd.spawn() {
            Ok(child) => {
                self.process = Some(child);
                Ok(())
            }
            Err(e) => Err(format!("Failed to start Kanata: {}", e)),
        }
    }

    pub fn stop(&mut self) {
        if let Some(mut child) = self.process.take() {
            let _ = child.kill();
            let _ = child.wait();
        }
    }

    pub fn reload(&mut self, cfg_path: &std::path::Path) -> Result<(), String> {
        self.stop();
        self.start(cfg_path)
    }

    pub fn is_running(&mut self) -> bool {
        if let Some(ref mut child) = self.process {
            match child.try_wait() {
                Ok(Some(_)) => false, // Process has exited
                Ok(None) => true,     // Process is still running
                Err(_) => false,      // Error getting status
            }
        } else {
            false
        }
    }
}

impl Drop for KanataManager {
    fn drop(&mut self) {
        self.stop();
    }
}
