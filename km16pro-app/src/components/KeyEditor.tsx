import { useState, useEffect } from "react";
import { KeyAction } from "../types";

interface KeyEditorProps {
  action: KeyAction;
  keyLabel?: string;
  layers: string[];
  onSave: (newAction: KeyAction) => void;
  onCancel: () => void;
}

// Common keys grouped by category for the Simple picker
const KEY_GROUPS: Record<string, string[]> = {
  "Media": ["volu", "vold", "mute", "mply", "mnxt", "mprv", "mstp"],
  "Function": ["f1","f2","f3","f4","f5","f6","f7","f8","f9","f10","f11","f12","f13","f14","f15","f16","f17","f18","f19","f20","f21","f22","f23","f24"],
  "Navigation": ["up","down","left","right","home","end","pgup","pgdn","ins","del"],
  "Modifiers": ["lsft","rsft","lctl","rctl","lalt","ralt","lmet","rmet"],
  "Common": ["esc","ret","spc","tab","bspc","caps","lten"],
};

type TabId = "simple" | "tap-hold" | "layer" | "macro" | "cmd" | "empty";

export function KeyEditor({ action, keyLabel, layers, onSave, onCancel }: KeyEditorProps) {
  const [tab, setTab] = useState<TabId>(getTabForAction(action));
  const [draft, setDraft] = useState<KeyAction>(action);
  const [simpleInput, setSimpleInput] = useState(action.type === "Simple" ? action.value : "");

  useEffect(() => {
    setDraft(action);
    setTab(getTabForAction(action));
    setSimpleInput(action.type === "Simple" ? action.value : "");
  }, [action]);

  function getTabForAction(a: KeyAction): TabId {
    if (a.type === "TapHold") return "tap-hold";
    if (a.type === "LayerSwitch" || a.type === "LayerToggle") return "layer";
    if (a.type === "Cmd") return "cmd";
    if (a.type === "Empty") return "empty";
    if (a.type === "Custom" || a.type === "AliasReference") return "macro";
    return "simple";
  }

  const switchTab = (t: TabId) => {
    setTab(t);
    // Reset draft to appropriate default
    if (t === "simple") setDraft({ type: "Simple", value: simpleInput });
    if (t === "tap-hold") setDraft({ type: "TapHold", value: { tap: "", hold: "", timeout_ms: 200 } });
    if (t === "layer") setDraft({ type: "LayerSwitch", value: layers[0] || "base" });
    if (t === "macro") setDraft({ type: "Custom", value: "" });
    if (t === "cmd") setDraft({ type: "Cmd", value: "" });
    if (t === "empty") setDraft({ type: "Empty" });
  };

  const tabs: { id: TabId; label: string }[] = [
    { id: "simple", label: "Key" },
    { id: "tap-hold", label: "Tap-Hold" },
    { id: "layer", label: "Layer" },
    { id: "macro", label: "Macro" },
    { id: "cmd", label: "Command" },
    { id: "empty", label: "Clear" },
  ];

  const handleSave = () => {
    if (tab === "simple") onSave({ type: "Simple", value: simpleInput.trim() });
    else onSave(draft);
  };

  const renderSimpleTab = () => (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <input
        value={simpleInput}
        onChange={(e) => { setSimpleInput(e.target.value); setDraft({ type: "Simple", value: e.target.value }); }}
        placeholder="Type a key code, e.g. 'a', 'lctl', 'f5'..."
        autoFocus
        style={inputStyle}
      />
      {Object.entries(KEY_GROUPS).map(([group, keys]) => (
        <div key={group}>
          <div style={{ fontSize: "0.75rem", color: "var(--text-dim)", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.05em" }}>{group}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {keys.map((k) => (
              <button
                key={k}
                onClick={() => { setSimpleInput(k); setDraft({ type: "Simple", value: k }); }}
                style={{
                  ...keyChipStyle,
                  background: simpleInput === k ? "var(--accent)" : "var(--key-bg)",
                  color: simpleInput === k ? "#fff" : "var(--text-main)",
                  borderColor: simpleInput === k ? "var(--accent)" : "var(--key-border)",
                }}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  const renderTapHoldTab = () => {
    const val = draft.type === "TapHold" ? draft.value : { tap: "", hold: "", timeout_ms: 200 };
    const update = (patch: Partial<typeof val>) =>
      setDraft({ type: "TapHold", value: { ...val, ...patch } });

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <div style={{ flex: 1 }}>
            <label style={labelStyle}>Tap (short press)</label>
            <input value={val.tap} onChange={(e) => update({ tap: e.target.value })} placeholder="e.g. esc" style={inputStyle} />
          </div>
          <div style={{ fontSize: "1.4rem", color: "var(--text-dim)", marginTop: "24px" }}>→</div>
          <div style={{ flex: 1 }}>
            <label style={labelStyle}>Hold (long press)</label>
            <input value={val.hold} onChange={(e) => update({ hold: e.target.value })} placeholder="e.g. lctl" style={inputStyle} />
          </div>
        </div>
        <div>
          <label style={labelStyle}>Hold threshold: <strong style={{ color: "var(--accent)" }}>{val.timeout_ms}ms</strong></label>
          <input
            type="range" min={100} max={1000} step={50}
            value={val.timeout_ms}
            onChange={(e) => update({ timeout_ms: Number(e.target.value) })}
            style={{ width: "100%", accentColor: "var(--accent)" }}
          />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "var(--text-dim)" }}>
            <span>100ms (fast)</span><span>1000ms (slow)</span>
          </div>
        </div>
        <div style={{ background: "var(--key-active)", padding: "10px 14px", borderRadius: "8px", fontSize: "0.8rem", color: "var(--text-dim)", fontFamily: "monospace" }}>
          Preview: (tap-hold {val.timeout_ms} {val.timeout_ms} {val.tap || "…"} {val.hold || "…"})
        </div>
      </div>
    );
  };

  const renderLayerTab = () => {
    const isToggle = draft.type === "LayerToggle";
    const layerVal = (draft.type === "LayerSwitch" || draft.type === "LayerToggle") ? draft.value : layers[0] || "base";

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <div>
          <label style={labelStyle}>Behavior</label>
          <div style={{ display: "flex", gap: "8px" }}>
            {([
              ["LayerSwitch", "Switch (permanent)"],
              ["LayerToggle", "Toggle (momentary while held)"],
            ] as const).map(([t, label]) => (
              <button
                key={t}
                onClick={() => setDraft({ type: t, value: layerVal })}
                style={{
                  ...keyChipStyle,
                  flex: 1,
                  padding: "10px",
                  background: draft.type === t ? "var(--accent)" : "var(--key-bg)",
                  color: draft.type === t ? "#fff" : "var(--text-main)",
                  borderColor: draft.type === t ? "var(--accent)" : "var(--key-border)",
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label style={labelStyle}>Target Layer</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {layers.map((l) => (
              <button
                key={l}
                onClick={() => setDraft({ type: isToggle ? "LayerToggle" : "LayerSwitch", value: l })}
                style={{
                  ...keyChipStyle,
                  padding: "10px 16px",
                  background: layerVal === l ? "var(--accent)" : "var(--key-bg)",
                  color: layerVal === l ? "#fff" : "var(--text-main)",
                  borderColor: layerVal === l ? "var(--accent)" : "var(--key-border)",
                }}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
        <div style={{ background: "var(--key-active)", padding: "10px 14px", borderRadius: "8px", fontSize: "0.8rem", color: "var(--text-dim)", fontFamily: "monospace" }}>
          Preview: ({isToggle ? "layer-toggle" : "layer-switch"} {layerVal})
        </div>
      </div>
    );
  };

  const renderMacroTab = () => {
    const val = draft.type === "Custom" ? draft.value : draft.type === "AliasReference" ? `@${draft.value}` : "";
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-dim)" }}>
          Enter raw Kanata syntax. Use <code style={{ color: "var(--accent)" }}>@alias</code> to reference an alias, or write any valid action.
        </p>
        <textarea
          rows={5}
          value={val}
          onChange={(e) => setDraft({ type: "Custom", value: e.target.value })}
          placeholder="e.g. (macro a b c), or @my_alias"
          style={{ ...inputStyle, resize: "vertical", fontFamily: "monospace", fontSize: "0.9rem" }}
        />
      </div>
    );
  };

  const renderCmdTab = () => {
    const val = draft.type === "Cmd" ? draft.value : "";
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-dim)" }}>
          Run a shell command when key is pressed. Requires the <code style={{ color: "var(--accent)" }}>cmd_allowed</code> Kanata build.
        </p>
        <input
          value={val}
          onChange={(e) => setDraft({ type: "Cmd", value: e.target.value })}
          placeholder='e.g. powershell -c "Start-Process notepad"'
          style={inputStyle}
        />
        <div style={{ background: "var(--key-active)", padding: "10px 14px", borderRadius: "8px", fontSize: "0.8rem", color: "var(--text-dim)", fontFamily: "monospace" }}>
          Preview: (cmd {val || "…"})
        </div>
      </div>
    );
  };

  const renderEmptyTab = () => (
    <div style={{ textAlign: "center", padding: "20px", color: "var(--text-dim)" }}>
      <div style={{ fontSize: "2.5rem", marginBottom: "12px" }}>⊘</div>
      <p>This key will be set to <code>_</code> (pass-through) — the action of the layer below will be used.</p>
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {/* Header */}
      <div style={{ marginBottom: "16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "1rem", color: "var(--text-main)" }}>
              Edit: <span style={{ color: "var(--accent)" }}>{keyLabel || "Key"}</span>
            </h3>
            <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--text-dim)" }}>Select an action type below</p>
          </div>
          <button onClick={onCancel} style={{ background: "none", border: "none", color: "var(--text-dim)", cursor: "pointer", fontSize: "1.1rem" }}>✕</button>
        </div>
      </div>

      {/* Tab Switcher */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "20px" }}>
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => switchTab(id)}
            style={{
              padding: "6px 12px",
              borderRadius: "6px",
              border: `1px solid ${tab === id ? "var(--accent)" : "var(--key-border)"}`,
              background: tab === id ? "rgba(88,166,255,0.15)" : "transparent",
              color: tab === id ? "var(--accent)" : "var(--text-dim)",
              cursor: "pointer",
              fontSize: "0.85rem",
              fontWeight: tab === id ? 600 : 400,
              transition: "all 0.15s",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        {tab === "simple" && renderSimpleTab()}
        {tab === "tap-hold" && renderTapHoldTab()}
        {tab === "layer" && renderLayerTab()}
        {tab === "macro" && renderMacroTab()}
        {tab === "cmd" && renderCmdTab()}
        {tab === "empty" && renderEmptyTab()}
      </div>

      {/* Footer Actions */}
      <div style={{ display: "flex", gap: "10px", marginTop: "20px", paddingTop: "16px", borderTop: "1px solid var(--panel-border)" }}>
        <button className="secondary" style={{ flex: 1 }} onClick={onCancel}>Cancel</button>
        <button className="primary" style={{ flex: 2 }} onClick={handleSave}>Save Action</button>
      </div>
    </div>
  );
}

// --- Shared styles ---
const inputStyle: React.CSSProperties = {
  width: "100%",
  background: "var(--key-active)",
  border: "1px solid var(--panel-border)",
  borderRadius: "8px",
  padding: "10px 12px",
  color: "var(--text-main)",
  outline: "none",
  boxSizing: "border-box",
  fontSize: "0.95rem",
};

const keyChipStyle: React.CSSProperties = {
  background: "var(--key-bg)",
  color: "var(--text-main)",
  border: "1px solid var(--key-border)",
  borderRadius: "6px",
  padding: "5px 10px",
  cursor: "pointer",
  fontSize: "0.8rem",
  fontFamily: "monospace",
  transition: "all 0.1s",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "0.8rem",
  color: "var(--text-dim)",
  marginBottom: "6px",
  textTransform: "uppercase",
  letterSpacing: "0.04em",
};
