import type { ComparePosition } from "../types";
import { COMPARE_COLORS } from "../constants";
import { fmtK, fmtPrice } from "../utils/formatters";

interface PayloadItem {
  dataKey: string;
  value:   number;
}

interface CompareTooltipProps {
  active?:    boolean;
  payload?:   PayloadItem[];
  label?:     number;
  positions:  ComparePosition[];
}

/**
 * CompareTooltip — Recharts custom tooltip for the Compare profit chart.
 * Renders one row per visible position, color-coded by COMPARE_COLORS index.
 */
export const CompareTooltip = ({
  active,
  payload,
  label,
  positions,
}: CompareTooltipProps) => {
  if (!active || !payload?.length) return null;

  return (
    <div style={{ background: "#0f0f0f", border: "1px solid #252525", borderRadius: "4px", padding: "12px 16px", fontFamily: "'IBM Plex Mono',monospace", fontSize: "11px", minWidth: "180px" }}>
      <div style={{ color: "#444", letterSpacing: "0.1em", marginBottom: "10px", fontSize: "10px" }}>
        PRICE {fmtPrice(label ?? 0)}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
        {payload.map((entry) => {
          const idx       = parseInt(entry.dataKey.replace("pos_", ""), 10);
          const pos       = positions[idx];
          const labelText = pos?.label?.trim() || `Position ${idx + 1}`;
          const val       = entry.value ?? 0;
          const color     = COMPARE_COLORS[idx % COMPARE_COLORS.length];
          return (
            <div key={entry.dataKey} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "16px" }}>
              <span style={{ color, flexShrink: 0 }}>{labelText}</span>
              <span style={{ color: val >= 0 ? color : "#ff5050", fontWeight: 600 }}>
                {val >= 0 ? "+" : ""}{fmtK(val)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
