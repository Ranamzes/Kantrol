import { KeyAction } from "../types";

export function formatKeyAction(action: KeyAction): string {
  switch (action.type) {
    case "Simple":
      return action.value;
    case "LayerSwitch":
      return `TO(${action.value})`;
    case "LayerToggle":
      return `MO(${action.value})`;
    case "TapHold":
      return `T/H(${action.value.tap})`;
    case "Cmd":
      return `CMD`;
    case "AliasReference":
      return `@${action.value}`;
    case "Custom":
      return action.value;
    case "Empty":
      return "___";
    default:
      return "?";
  }
}

interface KeyGridProps {
  keys: KeyAction[];
  onSelectKey: (index: number) => void;
}

export function KeyGrid({ keys, onSelectKey, selectedIndex }: KeyGridProps & { selectedIndex?: number | null }) {
  // 16 main keys + 9 encoders actions (3 knobs * (click, ccw, cw))
  // indices: 16=K1_Click, 17=K1_CCW, 18=K1_CW
  // indices: 19=K2_Click, 20=K2_CCW, 21=K2_CW
  // indices: 22=K3_Click, 23=K3_CCW, 24=K3_CW
  const matrixKeys = keys.slice(0, 16);

  return (
    <div className="device-layout">
      <div className="device-left">
        <div className="matrix-4x4">
          {matrixKeys.map((action, i) => (
            <button 
              key={i} 
              className={`key-btn ${selectedIndex === i ? 'selected' : ''}`} 
              onClick={() => onSelectKey(i)}
              title={`Key ${i+1}`}
            >
              {formatKeyAction(action)}
            </button>
          ))}
        </div>
      </div>
      <div className="device-right">
        <div className="knobs-section">
          <div className="top-knobs">
            {/* Knob 1 */}
            <div className="knob-container">
              <div className="knob-rotates">
                <button className={`rotate-btn ${selectedIndex === 17 ? 'selected' : ''}`} onClick={() => onSelectKey(17)} title="Knob 1 CCW (Left)">↺</button>
                <button className={`rotate-btn ${selectedIndex === 18 ? 'selected' : ''}`} onClick={() => onSelectKey(18)} title="Knob 1 CW (Right)">↻</button>
              </div>
              <button 
                className={`knob-btn small-knob ${selectedIndex === 16 ? 'selected' : ''}`} 
                onClick={() => onSelectKey(16)} 
                title="Knob 1 Click"
              >
                <span>{keys[16] && keys[16].type !== "Empty" ? "⚙" : "K1"}</span>
              </button>
            </div>
            
            {/* Knob 2 */}
            <div className="knob-container">
              <div className="knob-rotates">
                <button className={`rotate-btn ${selectedIndex === 20 ? 'selected' : ''}`} onClick={() => onSelectKey(20)} title="Knob 2 CCW (Left)">↺</button>
                <button className={`rotate-btn ${selectedIndex === 21 ? 'selected' : ''}`} onClick={() => onSelectKey(21)} title="Knob 2 CW (Right)">↻</button>
              </div>
              <button 
                className={`knob-btn small-knob ${selectedIndex === 19 ? 'selected' : ''}`} 
                onClick={() => onSelectKey(19)} 
                title="Knob 2 Click"
              >
                <span>{keys[19] && keys[19].type !== "Empty" ? "⚙" : "K2"}</span>
              </button>
            </div>
          </div>

          <div className="bottom-knob">
            {/* Knob 3 */}
            <div className="knob-container">
              <div className="knob-rotates">
                <button className={`rotate-btn ${selectedIndex === 23 ? 'selected' : ''}`} onClick={() => onSelectKey(23)} title="Knob 3 CCW (Left)">↺</button>
                <button className={`rotate-btn ${selectedIndex === 24 ? 'selected' : ''}`} onClick={() => onSelectKey(24)} title="Knob 3 CW (Right)">↻</button>
              </div>
              <button 
                className={`knob-btn big-knob ${selectedIndex === 22 ? 'selected' : ''}`} 
                onClick={() => onSelectKey(22)} 
                title="Knob 3 Click"
              >
                <span>{keys[22] && keys[22].type !== "Empty" ? "⚙" : "K3"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
