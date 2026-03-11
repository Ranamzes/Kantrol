import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { KbdConfig, AppConfig, KeyAction, AppRule } from "./types";
import { KeyGrid } from "./components/KeyGrid";
import { LayerTabs } from "./components/LayerTabs";
import { KeyEditor } from "./components/KeyEditor";
import { AppRules } from "./components/AppRules";
import { StatusBar } from "./components/StatusBar";
import "./App.css";

// Human-readable labels for 25 key/encoder slots
const KEY_LABELS: Record<number, string> = {
  16: "Knob 1 — Click",
  17: "Knob 1 — Rotate Left (CCW)",
  18: "Knob 1 — Rotate Right (CW)",
  19: "Knob 2 — Click",
  20: "Knob 2 — Rotate Left (CCW)",
  21: "Knob 2 — Rotate Right (CW)",
  22: "Knob 3 — Click",
  23: "Knob 3 — Rotate Left (CCW)",
  24: "Knob 3 — Rotate Right (CW)",
};

const DEFAULT_DEFSRC = [
  "f13","f14","f15","f16",
  "f17","f18","f19","f20",
  "f21","f22","f23","f24",
  "intl1","intl2","intl3","intl4",
  // Encoders: K1click, K1ccw, K1cw, K2click, K2ccw, K2cw, K3click, K3ccw, K3cw
  "lang1","intl5","intl6","lang2","intl7","intl8","lang3","intl9","lang4"
];

function App() {
  const [activeApp, setActiveApp] = useState<string>("");
  const [kanataRunning, setKanataRunning] = useState<boolean>(false);
  const [kbdConfig, setKbdConfig] = useState<KbdConfig | null>(null);
  const [appConfig, setAppConfig] = useState<AppConfig | null>(null);
  const [activeLayer, setActiveLayer] = useState<string>("base");
  const [editingKeyIndex, setEditingKeyIndex] = useState<number | null>(null);
  const [deviceConnected, setDeviceConnected] = useState<boolean>(false);
  const [showAppRules, setShowAppRules] = useState<boolean>(false);

  useEffect(() => {
    fetchStatus();
    fetchConfigs();
    const interval = setInterval(fetchStatus, 2000);
    return () => clearInterval(interval);
  }, []);

  async function fetchStatus() {
    try {
      const app = await invoke<string>("get_active_app");
      setActiveApp(app);
      const running = await invoke<boolean>("is_kanata_running");
      setKanataRunning(running);
    } catch (e) {
      console.error(e);
    }
    if (!deviceConnected) {
      try {
        const connected = await invoke<boolean>("connect_device");
        setDeviceConnected(connected);
      } catch {
        setDeviceConnected(false);
      }
    }
  }

  async function fetchConfigs() {
    try {
      const acfg = await invoke<AppConfig & { kbd_config: KbdConfig }>("get_app_config");
      setAppConfig(acfg);
      let kbd = acfg.kbd_config;
      if (!kbd || !kbd.layers || Object.keys(kbd.layers).length === 0 || kbd.defsrc.length < 25) {
        kbd = {
          defsrc: DEFAULT_DEFSRC,
          layers: { base: Array(25).fill({ type: "Empty" }) },
          aliases: {}
        };
      }
      setKbdConfig(kbd);
    } catch (e) {
      console.error("Failed to fetch app config", e);
    }
  }

  async function handleSaveAll() {
    if (!kbdConfig || !appConfig) return;
    try {
      await invoke("save_app_config", { config: { ...appConfig, kbd_config: kbdConfig } });
      await invoke("generate_kanata_config", { config: kbdConfig });
      alert("Saved and applied!");
    } catch (e) {
      alert("Save failed: " + e);
    }
  }

  async function saveRules(rules: AppRule[]) {
    if (!appConfig) return;
    const newConfig = { ...appConfig, rules };
    setAppConfig(newConfig);
    await invoke("save_app_config", { config: newConfig });
  }

  function handleAddLayer(name: string) {
    if (!kbdConfig || kbdConfig.layers[name]) return;
    setKbdConfig({
      ...kbdConfig,
      layers: { ...kbdConfig.layers, [name]: Array(25).fill({ type: "Empty" }) },
    });
    setActiveLayer(name);
  }

  function handleDeleteLayer(name: string) {
    if (!kbdConfig || name === "base") return;
    const { [name]: _deleted, ...rest } = kbdConfig.layers;
    setKbdConfig({ ...kbdConfig, layers: rest });
    if (activeLayer === name) setActiveLayer("base");
  }

  const handleSaveKey = (newAction: KeyAction) => {
    if (!kbdConfig || editingKeyIndex === null) return;
    const updatedLayer = [...kbdConfig.layers[activeLayer]];
    updatedLayer[editingKeyIndex] = newAction;
    setKbdConfig({
      ...kbdConfig,
      layers: { ...kbdConfig.layers, [activeLayer]: updatedLayer },
    });
    // Keep editor open for continued editing
  };

  const layers = kbdConfig ? Object.keys(kbdConfig.layers) : ["base"];
  const keyLabel = editingKeyIndex !== null
    ? (KEY_LABELS[editingKeyIndex] ?? `Key ${editingKeyIndex + 1}`)
    : undefined;

  return (
    <div className="app-container">
      <header className="app-header">
        <h2>KM16 Pro Setup</h2>
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <button className="secondary" onClick={async () => {
            try { await invoke("initialize_device_base_layer"); alert("Device initialized!"); }
            catch(e) { alert("Failed: " + e); }
          }}>
            Initialize Device
          </button>
          <button className="primary" onClick={handleSaveAll}>Save & Apply</button>
        </div>
      </header>

      <div className="main-dashboard">
        {/* Left Sidebar: Layer Manager */}
        <aside className="left-sidebar glass-panel">
          <LayerTabs
            layers={layers}
            activeLayer={activeLayer}
            onSelectLayer={setActiveLayer}
            onAddLayer={handleAddLayer}
            onDeleteLayer={handleDeleteLayer}
          />
          <div style={{ marginTop: "auto", paddingTop: "20px" }}>
            <button
              className="secondary"
              style={{ width: "100%", textAlign: "left" }}
              onClick={() => { setShowAppRules(!showAppRules); setEditingKeyIndex(null); }}
            >
              {showAppRules ? "◀ Back to Keymap" : "⚙ App Rules…"}
            </button>
          </div>
        </aside>

        {/* Center Workspace */}
        <main className="center-workspace">
          {showAppRules && appConfig ? (
            <div className="glass-panel" style={{ width: "100%", maxWidth: "700px" }}>
              <AppRules
                rules={appConfig.rules}
                layers={layers}
                onSaveRules={saveRules}
              />
            </div>
          ) : kbdConfig ? (
            <KeyGrid
              keys={kbdConfig.layers[activeLayer] || []}
              onSelectKey={(idx) => { setEditingKeyIndex(idx); setShowAppRules(false); }}
              selectedIndex={editingKeyIndex}
            />
          ) : (
            <p style={{ color: "var(--text-dim)" }}>Loading…</p>
          )}
        </main>

        {/* Right Sidebar: Action Editor */}
        <aside className="right-sidebar glass-panel">
          {editingKeyIndex !== null && kbdConfig && !showAppRules ? (
            <KeyEditor
              action={kbdConfig.layers[activeLayer][editingKeyIndex]}
              keyLabel={keyLabel}
              layers={layers}
              onSave={handleSaveKey}
              onCancel={() => setEditingKeyIndex(null)}
            />
          ) : (
            <div style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", color: "var(--text-dim)", textAlign: "center", padding: "20px" }}>
              <div>
                <div style={{ fontSize: "2rem", marginBottom: "12px" }}>👆</div>
                <p style={{ margin: 0, lineHeight: 1.5 }}>Click any key or encoder on the device to configure its action.</p>
              </div>
            </div>
          )}
        </aside>
      </div>

      <StatusBar activeApp={activeApp} isKanataRunning={kanataRunning} isDeviceConnected={deviceConnected} />
    </div>
  );
}

export default App;
