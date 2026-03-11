export interface AppRule {
  process_name: string;
  layer: string;
}

export interface AppConfig {
  rules: AppRule[];
  colors: Record<number, [number, number]>;
}

export type KeyAction =
  | { type: "Simple"; value: string }
  | { type: "TapHold"; value: { tap: string; hold: string; timeout_ms: number } }
  | { type: "LayerSwitch"; value: string }
  | { type: "LayerToggle"; value: string }
  | { type: "Cmd"; value: string }
  | { type: "AliasReference"; value: string }
  | { type: "Custom"; value: string }
  | { type: "Empty" };

export interface KbdConfig {
  defsrc: string[];
  layers: Record<string, KeyAction[]>;
  aliases: Record<string, KeyAction>;
}
