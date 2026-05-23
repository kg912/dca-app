import React, { useState, useEffect, useRef } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ReferenceLine, ResponsiveContainer,
} from "recharts";
import type { ComparePosition, CompareSaveEntry } from "../types";
import { COMPARE_COLORS } from "../constants";
import { parse } from "../utils/parser";
import { fmt, fmtK, fmtPrice } from "../utils/formatters";
import { buildCompareChartData } from "../utils/chartData";
import { CompareTooltip } from "./CompareTooltip";

const emptyPosition = (label = ""): ComparePosition => ({
  costBasis: "",
  qty: "",
  label,
});

interface CompareTabProps {
  compareSaves:          CompareSaveEntry[];
  setCompareSaves:       React.Dispatch<React.SetStateAction<CompareSaveEntry[]>>;
  positions:             ComparePosition[];
  setPositions:          React.Dispatch<React.SetStateAction<ComparePosition[]>>;
  loadedSymbol?:         string | null;
  onPositionsUserEdited?: () => void;
}

/**
 * CompareTab — side-by-side multi-position profit projection.
 * Owns its own positions state, chart state, and save/load modal.
 * compareSaves and setCompareSaves are lifted to App so they persist.
 */
export function CompareTab({ compareSaves, setCompareSaves, positions, setPositions, loadedSymbol, onPositionsUserEdited }: CompareTabProps) {
  const [rangeMultiplier, setRange]         = useState(4);
  const [compareModalOpen, setCompareModal] = useState(false);
  const [compareSymbol, setCompareSymbol]   = useState("");
  const [scrubberIdx, setScrubberIdx]       = useState<number | null>(null);
  const compareSymbolRef                    = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (compareModalOpen) setTimeout(() => compareSymbolRef.current?.focus(), 50);
  }, [compareModalOpen]);

  // ── Derived ────────────────────────────────────────────────────────────────
  const validPositions = positions.filter(
    (p) => parse(p.costBasis) > 0 && parse(p.qty) > 0,
  );
  const allCBs    = validPositions.map((p) => parse(p.costBasis));
  const minPrice  = allCBs.length > 0 ? Math.min(...allCBs) * 0.4 : 0;
  const maxPrice  = allCBs.length > 0 ? Math.max(...allCBs) * rangeMultiplier : 1;
  const compareChartData =
    validPositions.length > 0
      ? buildCompareChartData(positions, minPrice, maxPrice)
      : [];

  const overwriteWarning =
    compareSymbol.trim().length > 0 &&
    compareSaves.some((s) => s.symbol === compareSymbol.trim().toUpperCase());

  const canSave = validPositions.length >= 1;

  // ── Handlers ───────────────────────────────────────────────────────────────
  const setPos =
    (idx: number, key: keyof ComparePosition) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onPositionsUserEdited?.();
      setPositions((prev) =>
        prev.map((p, i) => (i === idx ? { ...p, [key]: e.target.value } : p)),
      );
    };

  const addPosition = () => {
    if (positions.length >= 5) return;
    setPositions((prev) => [
      ...prev,
      emptyPosition(`Position ${prev.length + 1}`),
    ]);
  };

  const removePosition = (idx: number) => {
    if (positions.length <= 2) return;
    setPositions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCompareSave = () => {
    const sym = compareSymbol.trim().toUpperCase();
    if (!sym) return;
    const entry: CompareSaveEntry = { symbol: sym, positions, savedAt: Date.now() };
    setCompareSaves((prev) => [entry, ...prev.filter((s) => s.symbol !== sym)]);
    setCompareModal(false);
    setCompareSymbol("");
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div>
      {/* Positions */}
      <div style={{ display: "flex", flexDirection: "column", gap: "20px", marginBottom: "32px" }}>
        {positions.map((pos, idx) => {
          const color = COMPARE_COLORS[idx % COMPARE_COLORS.length];
          const valid = parse(pos.costBasis) > 0 && parse(pos.qty) > 0;
          return (
            <div
              key={idx}
              style={{ background: "#0e0e0e", border: `1px solid ${valid ? color + "33" : "#1a1a1a"}`, borderRadius: "8px", padding: "18px 18px 14px", position: "relative", transition: "border-color 0.2s" }}
            >
              {/* Position header */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "9px" }}>
                  <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: valid ? color : "#333", transition: "background 0.2s" }} />
                  <input
                    type="text"
                    value={pos.label}
                    onChange={setPos(idx, "label")}
                    placeholder={`Position ${idx + 1}`}
                    style={{ background: "transparent", border: "none", outline: "none", color: valid ? color : "#555", fontFamily: "'IBM Plex Mono',monospace", fontSize: "10px", letterSpacing: "0.12em", textTransform: "uppercase", width: "140px", cursor: "text" }}
                  />
                </div>
                {positions.length > 2 && (
                  <button
                    onClick={() => removePosition(idx)}
                    style={{ background: "none", border: "none", color: "#333", cursor: "pointer", fontSize: "16px", padding: "2px 5px", lineHeight: 1, fontFamily: "'IBM Plex Mono',monospace", transition: "color 0.1s" }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = "#ff5050")}
                    onMouseLeave={(e) => (e.currentTarget.style.color = "#333")}
                  >
                    ×
                  </button>
                )}
              </div>

              {/* Fields */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px 24px" }}>
                {(
                  [
                    { key: "costBasis" as const, label: "Cost Basis", hint: "Avg price paid" },
                    { key: "qty"       as const, label: "Quantity",   hint: "Units held"     },
                  ]
                ).map(({ key, label, hint }) => (
                  <div key={key} className="field">
                    <div style={{ fontSize: "9px", letterSpacing: "0.15em", color: "#444", textTransform: "uppercase", marginBottom: "8px" }}>{label}</div>
                    <input
                      type="number"
                      step="any"
                      placeholder="0"
                      value={pos[key]}
                      onChange={setPos(idx, key)}
                      style={{ borderBottomColor: valid ? color + "55" : "#222" }}
                    />
                    <div style={{ fontSize: "9px", color: "#252525", marginTop: "4px" }}>{hint}</div>
                  </div>
                ))}
              </div>

              {/* Inline summary */}
              {valid && (
                <div style={{ marginTop: "12px", fontSize: "10px", color: "#3a3a3a", letterSpacing: "0.04em" }}>
                  break-even at{" "}
                  <span style={{ color }}>{fmtPrice(parse(pos.costBasis))}</span>
                  {" · "}
                  {fmt(parse(pos.qty), 2)} units · total{" "}
                  <span style={{ color: "#555" }}>
                    ${fmt(parse(pos.costBasis) * parse(pos.qty), 2)}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add position button */}
      {positions.length < 5 && (
        <button
          onClick={addPosition}
          style={{ width: "100%", background: "transparent", border: "1px dashed #1e1e1e", borderRadius: "6px", color: "#444", fontFamily: "'IBM Plex Mono',monospace", fontSize: "10px", letterSpacing: "0.12em", textTransform: "uppercase", padding: "13px", cursor: "pointer", transition: "border-color 0.15s, color 0.15s", marginBottom: "36px" }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#333"; e.currentTarget.style.color = "#888"; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#1e1e1e"; e.currentTarget.style.color = "#444"; }}
        >
          + Add Position
        </button>
      )}

      {/* Save button row */}
      {validPositions.length > 0 && (
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "32px" }}>
          <button className="save-btn" disabled={!canSave} onClick={() => setCompareModal(true)}>
            Save Comparison
          </button>
        </div>
      )}

      {/* Chart */}
      {compareChartData.length > 0 && (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "24px" }}>
            <div style={{ flex: 1, height: "1px", background: "#161616" }} />
            <span style={{ fontSize: "9px", letterSpacing: "0.2em", color: "#333", textTransform: "uppercase" }}>Profit Projection</span>
            {loadedSymbol && (
              <span style={{
                fontSize: "9px",
                letterSpacing: "0.12em",
                color: "#3b6fd4",
                opacity: 0.5,
                fontWeight: 500,
                textTransform: "uppercase",
                transition: "opacity 0.3s",
              }}>
                {loadedSymbol}
              </span>
            )}
            <div style={{ flex: 1, height: "1px", background: "#161616" }} />
          </div>

          {/* Legend + range */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "14px" }}>
              {positions.map((pos, idx) => {
                const cb  = parse(pos.costBasis);
                const qty = parse(pos.qty);
                if (!(cb > 0 && qty > 0)) return null;
                const color     = COMPARE_COLORS[idx % COMPARE_COLORS.length];
                const labelText = pos.label?.trim() || `Position ${idx + 1}`;
                return (
                  <div key={idx} style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                    <div style={{ width: "18px", height: "1.5px", background: color }} />
                    <span style={{ fontSize: "10px", color: "#3a3a3a" }}>{labelText} · {fmt(qty, 2)} units</span>
                  </div>
                );
              })}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "14px", minWidth: "180px" }}>
              <span style={{ fontSize: "9px", color: "#333", textTransform: "uppercase", letterSpacing: "0.1em", whiteSpace: "nowrap" }}>Max range</span>
              <input type="range" min={1.5} max={10} step={0.5} value={rangeMultiplier} onChange={(e) => setRange(parseFloat(e.target.value))} />
              <span style={{ fontSize: "12px", color: "#c8ff00", fontWeight: 600, minWidth: "28px" }}>{rangeMultiplier}×</span>
            </div>
          </div>

          <div style={{ background: "#0a0a0a", border: "1px solid #161616", borderRadius: "8px", padding: "20px 4px 12px 0" }}>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={compareChartData} margin={{ top: 8, right: 28, left: 8, bottom: 0 }}>
                <defs>
                  {positions.map((pos, idx) => {
                    const cb  = parse(pos.costBasis);
                    const qty = parse(pos.qty);
                    if (!(cb > 0 && qty > 0)) return null;
                    const color = COMPARE_COLORS[idx % COMPARE_COLORS.length];
                    return (
                      <linearGradient key={idx} id={`gCmp${idx}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor={color} stopOpacity={0.15} />
                        <stop offset="95%" stopColor={color} stopOpacity={0}    />
                      </linearGradient>
                    );
                  })}
                </defs>
                <CartesianGrid stroke="#121212" strokeDasharray="0" vertical={false} />
                <XAxis
                  dataKey="price"
                  type="number"
                  domain={["dataMin", "dataMax"]}
                  tickFormatter={fmtPrice}
                  tick={{ fill: "#303030", fontSize: 9, fontFamily: "IBM Plex Mono" }}
                  axisLine={{ stroke: "#181818" }}
                  tickLine={false}
                  tickCount={8}
                />
                <YAxis
                  tickFormatter={fmtK}
                  tick={{ fill: "#303030", fontSize: 9, fontFamily: "IBM Plex Mono" }}
                  axisLine={false}
                  tickLine={false}
                  tickCount={7}
                  width={58}
                />
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                <Tooltip content={(props: any) => <CompareTooltip {...props} positions={positions} />} cursor={{ stroke: "#2a2a2a", strokeWidth: 1, strokeDasharray: "3 3" }} />
                <ReferenceLine y={0} stroke="#232323" strokeWidth={1} />
                {/* Break-even reference lines */}
                {positions.map((pos, idx) => {
                  const cb  = parse(pos.costBasis);
                  const qty = parse(pos.qty);
                  if (!(cb > 0 && qty > 0)) return null;
                  const color = COMPARE_COLORS[idx % COMPARE_COLORS.length];
                  return (
                    <ReferenceLine
                      key={idx}
                      x={cb}
                      stroke={color}
                      strokeWidth={1}
                      strokeDasharray="3 4"
                      label={{ value: `BE ${idx + 1}`, position: "insideTopRight", fill: color, fontSize: 8, fontFamily: "IBM Plex Mono", dy: 4 + idx * 12, dx: -4 }}
                    />
                  );
                })}
                {/* Area series */}
                {positions.map((pos, idx) => {
                  const cb  = parse(pos.costBasis);
                  const qty = parse(pos.qty);
                  if (!(cb > 0 && qty > 0)) return null;
                  const color = COMPARE_COLORS[idx % COMPARE_COLORS.length];
                  return (
                    <Area
                      key={idx}
                      type="monotone"
                      dataKey={`pos_${idx}`}
                      stroke={color}
                      strokeWidth={1.5}
                      fill={`url(#gCmp${idx})`}
                      dot={false}
                      activeDot={{ r: 3, fill: color, strokeWidth: 0 }}
                      isAnimationActive={false}
                    />
                  );
                })}
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Price Scrubber \u2014 touch devices only */}
          {compareChartData.length > 0 && (
            <div className="chart-scrubber" style={{ marginTop: "14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <span style={{ fontSize: "9px", letterSpacing: "0.15em", color: "#333", textTransform: "uppercase" }}>Price Scrubber</span>
                <span style={{ fontSize: "11px", letterSpacing: "-0.02em", minWidth: "60px", textAlign: "right" }}>
                  {scrubberIdx !== null && compareChartData[scrubberIdx]
                    ? <span style={{ color: "#e8944a" }}>{fmtPrice(compareChartData[scrubberIdx].price)}</span>
                    : <span style={{ color: "#252525" }}>drag to scrub</span>}
                </span>
              </div>
              <input
                type="range"
                className="scrubber-range"
                min={0}
                max={compareChartData.length - 1}
                step={1}
                value={scrubberIdx ?? Math.floor((compareChartData.length - 1) / 2)}
                onChange={(e) => setScrubberIdx(parseInt(e.target.value))}
              />
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: "5px" }}>
                <span style={{ fontSize: "8px", color: "#252525", letterSpacing: "0.04em" }}>{fmtPrice(compareChartData[0].price)}</span>
                <span style={{ fontSize: "8px", color: "#252525", letterSpacing: "0.04em" }}>{fmtPrice(compareChartData[compareChartData.length - 1].price)}</span>
              </div>
              {scrubberIdx !== null && compareChartData[scrubberIdx] && (
                <div style={{ marginTop: "14px", display: "flex", flexDirection: "column", gap: "5px" }}>
                  {positions.map((pos, idx) => {
                    const cb  = parse(pos.costBasis);
                    const qty = parse(pos.qty);
                    if (!(cb > 0 && qty > 0)) return null;
                    const color     = COMPARE_COLORS[idx % COMPARE_COLORS.length];
                    const labelText = pos.label?.trim() || `Position ${idx + 1}`;
                    const pt        = compareChartData[scrubberIdx!] as Record<string, number>;
                    const val       = pt[`pos_${idx}`] ?? 0;
                    return (
                      <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "12px" }}>
                        <span style={{ fontSize: "10px", color, letterSpacing: "0.06em" }}>{labelText}</span>
                        <span style={{ fontSize: "11px", color: val >= 0 ? color : "#ff5050", fontWeight: 600, letterSpacing: "-0.02em" }}>
                          {val >= 0 ? "+" : ""}{fmtK(val)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}


      {/* Save Comparison Modal */}
      {compareModalOpen && (
        <div
          className="modal-overlay"
          onClick={(e) => { if (e.target === e.currentTarget) setCompareModal(false); }}
        >
          <div className="modal-box">
            <div style={{ fontSize: "9px", letterSpacing: "0.2em", color: "#444", textTransform: "uppercase", marginBottom: "20px" }}>Save Comparison</div>
            <div style={{ fontSize: "9px", letterSpacing: "0.12em", color: "#383838", textTransform: "uppercase", marginBottom: "10px" }}>Name</div>
            <input
              ref={compareSymbolRef}
              className="sym-input"
              type="text"
              placeholder="TECH-CMP"
              maxLength={10}
              value={compareSymbol}
              onChange={(e) => setCompareSymbol(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === "Enter"  && compareSymbol.trim()) handleCompareSave();
                if (e.key === "Escape") setCompareModal(false);
              }}
            />
            {overwriteWarning && (
              <div style={{ fontSize: "9px", color: "#664400", letterSpacing: "0.05em", marginTop: "8px" }}>
                ↺ Will overwrite existing {compareSymbol.trim()} entry
              </div>
            )}
            <div style={{ display: "flex", gap: "10px", marginTop: "24px" }}>
              <button
                className="modal-btn"
                onClick={handleCompareSave}
                disabled={!compareSymbol.trim()}
                style={{
                  flex: 1,
                  border:      compareSymbol.trim() ? "1px solid #c8ff00" : "1px solid #222",
                  background:  compareSymbol.trim() ? "#c8ff00"          : "transparent",
                  color:       compareSymbol.trim() ? "#080808"          : "#333",
                  cursor:      compareSymbol.trim() ? "pointer"          : "not-allowed",
                }}
              >
                {overwriteWarning ? "Update" : "Save"}
              </button>
              <button
                className="modal-btn"
                onClick={() => { setCompareModal(false); setCompareSymbol(""); }}
                style={{ border: "1px solid #1e1e1e", background: "transparent", color: "#444", cursor: "pointer" }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
