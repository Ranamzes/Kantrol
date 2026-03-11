interface StatusBarProps {
  activeApp: string;
  isKanataRunning: boolean;
  isDeviceConnected: boolean;
}

export function StatusBar({ activeApp, isKanataRunning, isDeviceConnected }: StatusBarProps) {
  return (
    <div className="status-bar">
      <div className="status-item">
        <span className={isKanataRunning ? "status-dot ok" : "status-dot error"}></span>
        Kanata: {isKanataRunning ? "Running" : "Stopped"}
      </div>
      <div className="status-item">
        <span className={isDeviceConnected ? "status-dot ok" : "status-dot error"}></span>
        KM16 Pro: {isDeviceConnected ? "Connected" : "Disconnected"}
      </div>
      <div className="status-item">
        Active App: <strong>{activeApp || "None"}</strong>
      </div>
    </div>
  );
}
