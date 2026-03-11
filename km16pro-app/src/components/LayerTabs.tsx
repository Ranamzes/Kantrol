import { useState } from "react";

interface LayerTabsProps {
  layers: string[];
  activeLayer: string;
  onSelectLayer: (layer: string) => void;
  onAddLayer: (name: string) => void;
  onDeleteLayer: (name: string) => void;
}

export function LayerTabs({ layers, activeLayer, onSelectLayer, onAddLayer, onDeleteLayer }: LayerTabsProps) {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");

  const handleAdd = () => {
    const trimmed = newName.trim().toLowerCase().replace(/\s+/g, "_");
    if (trimmed && !layers.includes(trimmed)) {
      onAddLayer(trimmed);
      setNewName("");
      setAdding(false);
    }
  };

  return (
    <div className="layer-manager">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
        <h3 style={{ margin: 0, fontSize: "1.1rem", color: "var(--text-main)" }}>Layers</h3>
        <button
          className="secondary"
          style={{ padding: "4px 10px", fontSize: "0.85rem" }}
          onClick={() => setAdding(!adding)}
          title="Add Layer"
        >
          {adding ? "✕" : "+ Add"}
        </button>
      </div>

      {adding && (
        <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
          <input
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            placeholder="layer name..."
            style={{
              flex: 1,
              background: "var(--key-active)",
              border: "1px solid var(--panel-border)",
              borderRadius: "6px",
              padding: "6px 10px",
              color: "var(--text-main)",
              outline: "none",
            }}
          />
          <button className="primary" style={{ padding: "6px 12px" }} onClick={handleAdd}>
            Create
          </button>
        </div>
      )}

      <div className="layer-list">
        {layers.map((layer, idx) => (
          <div
            key={layer}
            className={`layer-card ${layer === activeLayer ? "active" : ""}`}
            onClick={() => onSelectLayer(layer)}
          >
            <div className="layer-header">
              <span className="layer-name">{layer}</span>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span className="layer-meta">L{idx}</span>
                {layer !== "base" && (
                  <button
                    style={{
                      background: "none",
                      border: "none",
                      color: "var(--text-dim)",
                      cursor: "pointer",
                      padding: "0 2px",
                      fontSize: "0.8rem",
                      lineHeight: 1,
                    }}
                    title="Delete layer"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm(`Delete layer "${layer}"?`)) onDeleteLayer(layer);
                    }}
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
