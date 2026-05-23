import { useEffect } from "react";
import type { Result, HoverData } from "../types";
import { fmtK, fmtPrice } from "../utils/formatters";

// Minimal shape of each Recharts payload entry we care about
interface PayloadItem {
  dataKey: string;
  value: number;
}

interface CustomTooltipProps {
  active?:  boolean;
  payload?: PayloadItem[];
  label?:   number;
  result:   Result | null;
  onHover:  (d: HoverData | null) => void;
}

const fmtPct = (pct: number | null): string =>
  pct == null ? "" : ` (${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%)`;

/**
 * CustomTooltip — Recharts custom tooltip for the DCA profit chart.
 *
 * Side-effect: calls onHover via useEffect to lift hover state up to DCATab
 * without prop-drilling through Recharts internals. The intentionally-narrow
 * dependency array [active, label] matches the original implementation.
 */
export const CustomTooltip = ({
  active,
  payload,
  label,
  result,
  onHover,
}: CustomTooltipProps) => {
  useEffect(() => {
    if (active && payload?.length) {
      const orig = payload.find((p) => p.dataKey === "origProfit");
      const next = payload.find((p) => p.dataKey === "newProfit");
      onHover({
        price:      label ?? 0,
        origProfit: orig?.value ?? 0,
        newProfit:  next?.value ?? 0,
      });
    } else {
      onHover(null);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, label]);

  if (!active || !payload?.length) return null;

  const orig = payload.find((p) => p.dataKey === "origProfit");
  const next = payload.find((p) => p.dataKey === "newProfit");
  const diff = (next?.value ?? 0) - (orig?.value ?? 0);
  const price = label ?? 0;

  const origPct = result ? ((price - result.cb)   / result.cb)   * 100 : null;
  const dcaPct  = result ? ((price - result.newCB) / result.newCB) * 100 : null;

  return (
    <div style={{ background: "#0f0f0f", border: "1px solid #252525", borderRadius: "4px", padding: "12px 16px", fontFamily: "'IBM Plex Mono',monospace", fontSize: "11px", minWidth: "200px" }}>
      <div style={{ color: "#444", letterSpacing: "0.1em", marginBottom: "10px", fontSize: "10px" }}>
        PRICE {fmtPrice(price)}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
        {(
          [
            ["Original",  orig?.value ?? 0, "#3b6fd4", origPct],
            ["After DCA", next?.value ?? 0, "#c8ff00", dcaPct],
          ] as [string, number, string, number | null][]
        ).map(([lbl, val, col, pct]) => (
          <div key={lbl} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "16px" }}>
            <span style={{ color: col, flexShrink: 0 }}>{lbl}</span>
            <span style={{ textAlign: "right" }}>
              <span style={{ color: val >= 0 ? (col === "#c8ff00" ? "#c8ff00" : "#4ade80") : "#f87171", fontWeight: 600 }}>
                {val >= 0 ? "+" : ""}{fmtK(val)}
              </span>
              <span style={{ color: pct != null && pct >= 0 ? "#555" : "#6b2222", fontSize: "9px", marginLeft: "4px" }}>
                {fmtPct(pct)}
              </span>
            </span>
          </div>
        ))}
        <div style={{ borderTop: "1px solid #1e1e1e", marginTop: "4px", paddingTop: "6px", display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "#444" }}>Δ</span>
          <span style={{ color: diff >= 0 ? "#aaa" : "#ff5050", fontWeight: 600 }}>
            {diff >= 0 ? "+" : ""}{fmtK(diff)}
          </span>
        </div>
      </div>
    </div>
  );
};
