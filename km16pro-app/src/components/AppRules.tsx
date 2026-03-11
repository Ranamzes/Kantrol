import { useState } from "react";
import { AppRule } from "../types";
import { invoke } from "@tauri-apps/api/core";

interface AppRulesProps {
  rules: AppRule[];
  layers: string[];
  onSaveRules: (rules: AppRule[]) => void;
}

export function AppRules({ rules, layers, onSaveRules }: AppRulesProps) {
  const [draftRules, setDraftRules] = useState<AppRule[]>(rules);
  const [newProc, setNewProc] = useState("");
  const [newLayer, setNewLayer] = useState(layers[0] || "base");
  const [runningApps, setRunningApps] = useState<string[]>([]);
  const [showApps, setShowApps] = useState(false);

  const fetchRunningApps = async () => {
    try {
      const apps = await invoke<string[]>("get_running_processes");
      setRunningApps(apps);
      setShowApps(true);
    } catch (e) {
      console.error("Could not fetch running processes:", e);
    }
  };

  const addRule = (procName?: string) => {
    const proc = (procName ?? newProc).trim();
    if (proc && !draftRules.find((r) => r.process_name === proc)) {
      setDraftRules([...draftRules, { process_name: proc, layer: newLayer }]);
      setNewProc("");
      setShowApps(false);
    }
  };

  const removeRule = (idx: number) => {
    setDraftRules(draftRules.filter((_, i) => i !== idx));
  };

  const changeRuleLayer = (idx: number, layer: string) => {
    const updated = [...draftRules];
    updated[idx] = { ...updated[idx], layer };
    setDraftRules(updated);
  };

  return (
    <div className="app-rules-panel">
      <h3 style={{ margin: "0 0 6px 0", color: "var(--text-main)" }}>App Rules</h3>
      <p style={{ margin: "0 0 20px 0", color: "var(--text-dim)", fontSize: "0.85rem" }}>
        Automatically switch Kanata layer when a specific app is focused.
      </p>

      {/* Rule list */}
      <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "20px" }}>
        {draftRules.length === 0 && (
          <p style={{ color: "var(--text-dim)", textAlign: "center", fontSize: "0.9rem" }}>
            No rules yet. Add one below.
          </p>
        )}
        {draftRules.map((rule, idx) => (
          <div key={idx} className="rule-card">
            <div className="rule-proc">
              <span style={{ fontSize: "0.85rem" }}>📺</span>
              <span>{rule.process_name}</span>
            </div>
            <div className="rule-arrow">→</div>
            <select
              value={rule.layer}
              onChange={(e) => changeRuleLayer(idx, e.target.value)}
              className="rule-layer-select"
            >
              {layers.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
            <button
              style={{ background: "none", border: "none", color: "var(--text-dim)", cursor: "pointer", fontSize: "1rem" }}
              onClick={() => removeRule(idx)}
              title="Remove rule"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      {/* Add new rule */}
      <div style={{ borderTop: "1px solid var(--panel-border)", paddingTop: "16px" }}>
        <p style={{ margin: "0 0 10px 0", fontWeight: 600, fontSize: "0.9rem" }}>Add Rule</p>
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <div style={{ display: "flex", gap: "8px" }}>
            <input
              value={newProc}
              onChange={(e) => setNewProc(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addRule()}
              placeholder="process.exe or window title..."
              style={{
                flex: 1,
                background: "var(--key-active)",
                border: "1px solid var(--panel-border)",
                borderRadius: "6px",
                padding: "8px 12px",
                color: "var(--text-main)",
                outline: "none",
              }}
            />
            <button className="secondary" onClick={fetchRunningApps} title="Pick from running apps">
              Pick App…
            </button>
          </div>

          {/* Running apps dropdown */}
          {showApps && (
            <div style={{
              background: "var(--key-active)",
              border: "1px solid var(--panel-border)",
              borderRadius: "8px",
              maxHeight: "180px",
              overflowY: "auto",
            }}>
              {runningApps.map((app) => (
                <div
                  key={app}
                  style={{ padding: "8px 12px", cursor: "pointer", fontSize: "0.85rem", color: "var(--text-main)" }}
                  onClick={() => { setNewProc(app); addRule(app); }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "var(--key-bg)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "")}
                >
                  {app}
                </div>
              ))}
            </div>
          )}

          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <label style={{ color: "var(--text-dim)", fontSize: "0.85rem", whiteSpace: "nowrap" }}>→ Layer:</label>
            <select
              value={newLayer}
              onChange={(e) => setNewLayer(e.target.value)}
              style={{
                flex: 1,
                background: "var(--key-active)",
                border: "1px solid var(--panel-border)",
                borderRadius: "6px",
                padding: "8px 12px",
                color: "var(--text-main)",
              }}
            >
              {layers.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
            <button className="primary" onClick={() => addRule()}>+ Add</button>
          </div>
        </div>
      </div>

      <div style={{ marginTop: "20px" }}>
        <button className="primary" style={{ width: "100%" }} onClick={() => onSaveRules(draftRules)}>
          Save & Apply Rules
        </button>
      </div>
    </div>
  );
}
