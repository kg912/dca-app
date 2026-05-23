import React, { useState, useEffect } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ReferenceLine, ResponsiveContainer,
} from "recharts";
import type { Fields, Result, ChartPoint, HoverData } from "../types";
import { parse } from "../utils/parser";
import { fmt, fmtK, fmtPrice } from "../utils/formatters";
import { buildChartData } from "../utils/chartData";
import { CustomTooltip } from "./CustomTooltip";

interface DCATabProps {
  fields:              Fields;
  setFields:           React.Dispatch<React.SetStateAction<Fields>>;
  onSaveClick:         () => void;
  loadedSymbol?:       string | null;
  onFieldsUserEdited?: () => void;
}


/**
 * DCATab — the main DCA Calculator tab.
 *
 * Owns all computation state (result, flash, rangeMultiplier, chartData, hoverData)
 * and the two effects that drive them. App.tsx keeps only the input fields state
 * so the save modal can serialize the field values.
 */
export function DCATab({ fields, setFields, onSaveClick, loadedSymbol, onFieldsUserEdited }: DCATabProps) {
  const [result, setResult]               = useState<Result | null>(null);
  const [flash, setFlash]                 = useState(false);
  const [rangeMultiplier, setRange]       = useState(4);
  const [chartData, setChartData]         = useState<ChartPoint[]>([]);
  const [hoverData, setHoverData]         = useState<HoverData | null>(null);
  const [scrubberIdx, setScrubberIdx]     = useState<number | null>(null);

  // ── Curried input setter ────────────────────────────────────────────────
  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement>) => {
    onFieldsUserEdited?.();
    setFields((f) => ({ ...f, [k]: e.target.value }));
  };

  // ── Derived ────────────────────────────────────────────────────────────────
  const allFilled = Object.values(fields).every((v) => parse(v) > 0);

  const improving      = result !== null && parse(fields.price) < result.newCB;
  const crossoverPrice = result
    ? (result.cb * result.oq - result.newCB * result.totalQty) / (result.oq - result.totalQty)
    : null;

  // ── Effect: recalculate result when fields change ──────────────────────────
  // Intentional pattern: setState inside an effect that syncs derived state.
  useEffect(() => {
    const cb = parse(fields.costBasis);
    const oq = parse(fields.ownedQty);
    const p  = parse(fields.price);
    const q  = parse(fields.quantity);

    if (cb > 0 && oq > 0 && p > 0 && q > 0) {
      const totalCost = cb * oq + p * q;
      const totalQty  = oq + q;
      const newCB     = totalCost / totalQty;
      /* eslint-disable react-hooks/set-state-in-effect */
      setResult({
        newCB, totalQty, totalCost,
        totalSpend: p * q,
        pnlPct: ((p - newCB) / newCB) * 100,
        cb, oq, p, q,
      });
      setFlash(true);
      /* eslint-enable react-hooks/set-state-in-effect */
      setTimeout(() => setFlash(false), 400);
    } else {
      setResult(null);
      setChartData([]);
    }
  }, [fields]);

  // ── Effect: rebuild chart when result or range changes ────────────────────
  useEffect(() => {
    if (!result) return;
    /* eslint-disable-next-line react-hooks/set-state-in-effect */
    setChartData(
      buildChartData(
        result.cb, result.oq, result.newCB, result.totalQty,
        Math.min(result.cb, result.newCB) * 0.4,
        result.newCB * rangeMultiplier,
      ),
    );
  }, [result, rangeMultiplier]);

  // ── Effect: sync scrubber position into hoverData ────────────────────────
  useEffect(() => {
    if (scrubberIdx === null || !chartData.length) return;
    const pt = chartData[Math.min(scrubberIdx, chartData.length - 1)];
    if (pt) setHoverData({ price: pt.price, origProfit: pt.origProfit, newProfit: pt.newProfit });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrubberIdx, chartData]);

  // Guard: when scrubber is active don't let Recharts tooltip clear hoverData
  const handleChartHover = (d: HoverData | null) => {
    if (scrubberIdx !== null && d === null) return;
    setHoverData(d);
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <>
      {/* Inputs */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "28px 32px", marginBottom: "40px" }}>
        {(
          [
            { key: "costBasis" as const, label: "Cost Basis", hint: "Avg price paid so far"  },
            { key: "ownedQty"  as const, label: "Owned Qty",  hint: "Units currently held"   },
            { key: "price"     as const, label: "Buy Price",  hint: "Price of new purchase"  },
            { key: "quantity"  as const, label: "Buy Qty",    hint: "Units to purchase"      },
          ]
        ).map(({ key, label, hint }) => (
          <div key={key} className="field">
            <div style={{ fontSize: "9px", letterSpacing: "0.15em", color: "#444", textTransform: "uppercase", marginBottom: "10px" }}>{label}</div>
            <input type="number" step="any" placeholder="0" value={fields[key]} onChange={set(key)} />
            <div style={{ fontSize: "9px", color: "#252525", marginTop: "5px" }}>{hint}</div>
          </div>
        ))}
      </div>

      {/* Result */}
      <div style={{ borderTop: "1px solid #161616", paddingTop: "32px", marginBottom: "48px" }}>
        <div style={{ height: "1px", background: "linear-gradient(90deg, #c8ff00, transparent 80%)", marginBottom: "24px" }} />
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: "16px", marginBottom: "10px" }}>
          <div>
            <div style={{ display: "flex", alignItems: "baseline", gap: "10px", marginBottom: "10px" }}>
              <div style={{ fontSize: "9px", letterSpacing: "0.15em", color: "#444", textTransform: "uppercase" }}>New Cost Basis</div>
              {loadedSymbol && (
                <div style={{
                  fontSize: "9px",
                  letterSpacing: "0.14em",
                  color: "#c8ff00",
                  opacity: 0.45,
                  fontWeight: 500,
                  textTransform: "uppercase",
                  transition: "opacity 0.3s",
                }}>
                  {loadedSymbol}
                </div>
              )}
            </div>
            <div className={flash ? "result-val flash" : "result-val"} style={{ color: result ? "#c8ff00" : "#1e1e1e" }}>
              {result ? `$${fmt(result.newCB)}` : "$—"}
            </div>
          </div>
          <button className="save-btn" disabled={!allFilled} onClick={onSaveClick}>Save</button>
        </div>

        {result && (
          <>
            <div style={{ marginTop: "12px", display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                className="tag"
                style={{ background: improving ? "rgba(200,255,0,0.08)" : "rgba(255,80,80,0.08)", color: improving ? "#c8ff00" : "#ff5050" }}
              >
                {improving ? "▼ Averaging Down" : "▲ Averaging Up"}
              </span>
              <span style={{ fontSize: "11px", color: improving ? "#7a9900" : "#883333" }}>
                {result.pnlPct > 0 ? "+" : ""}{result.pnlPct.toFixed(2)}%
              </span>
            </div>
            <div style={{ background: "#0e0e0e", border: "1px solid #181818", borderRadius: "5px", padding: "14px 16px", marginTop: "24px" }}>
              {(
                [
                  ["Total Units",     fmt(result.totalQty, 4)],
                  ["Total Invested",  `$${fmt(result.totalCost)}`],
                  ["This Purchase",   `$${fmt(result.totalSpend)}`],
                ] as [string, string][]
              ).map(([label, val]) => (
                <div key={label} className="stat">
                  <span style={{ fontSize: "9px", color: "#383838", letterSpacing: "0.1em", textTransform: "uppercase" }}>{label}</span>
                  <span style={{ fontSize: "12px", color: "#666" }}>{val}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Chart */}
      {result && chartData.length > 0 && (
        <div>
          {/* Section label */}
          <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "32px" }}>
            <div style={{ flex: 1, height: "1px", background: "#161616" }} />
            <span style={{ fontSize: "9px", letterSpacing: "0.2em", color: "#333", textTransform: "uppercase" }}>Profit Projection</span>
            <div style={{ flex: 1, height: "1px", background: "#161616" }} />
          </div>

          {/* Legend + range slider */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "24px", flexWrap: "wrap", gap: "16px" }}>
            <div style={{ display: "flex", gap: "20px" }}>
              {(
                [
                  ["#3b6fd4", `Original · ${fmt(result.oq, 2)} units`],
                  ["#c8ff00", `After DCA · ${fmt(result.totalQty, 2)} units`],
                ] as [string, string][]
              ).map(([color, label]) => (
                <div key={label} style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                  <div style={{ width: "18px", height: "1.5px", background: color }} />
                  <span style={{ fontSize: "10px", color: "#3a3a3a" }}>{label}</span>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "14px", minWidth: "200px" }}>
              <span style={{ fontSize: "9px", color: "#333", textTransform: "uppercase", letterSpacing: "0.1em", whiteSpace: "nowrap" }}>Max range</span>
              <input type="range" min={1.5} max={10} step={0.5} value={rangeMultiplier} onChange={(e) => setRange(parseFloat(e.target.value))} />
              <span style={{ fontSize: "12px", color: "#c8ff00", fontWeight: 600, minWidth: "28px" }}>{rangeMultiplier}×</span>
            </div>
          </div>

          {/* AreaChart */}
          <div style={{ background: "#0a0a0a", border: "1px solid #161616", borderRadius: "8px", padding: "20px 4px 12px 0" }}>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={chartData} margin={{ top: 8, right: 28, left: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="gOrig" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#3b6fd4" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#3b6fd4" stopOpacity={0}    />
                  </linearGradient>
                  <linearGradient id="gNew" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#c8ff00" stopOpacity={0.13} />
                    <stop offset="95%" stopColor="#c8ff00" stopOpacity={0}    />
                  </linearGradient>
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
                <Tooltip content={(props: any) => <CustomTooltip {...props} result={result} onHover={handleChartHover} />} cursor={{ stroke: "#2a2a2a", strokeWidth: 1, strokeDasharray: "3 3" }} />
                <ReferenceLine y={0} stroke="#232323" strokeWidth={1} />
                <ReferenceLine x={result.cb}   stroke="#3b6fd4" strokeWidth={1} strokeDasharray="3 4" label={{ value: "BE orig", position: "insideTopRight", fill: "#3b6fd4", fontSize: 8, fontFamily: "IBM Plex Mono", dy: 4,  dx: -4 }} />
                <ReferenceLine x={result.newCB} stroke="#c8ff00" strokeWidth={1} strokeDasharray="3 4" label={{ value: "BE dca",  position: "insideTopLeft",  fill: "#8aaf00", fontSize: 8, fontFamily: "IBM Plex Mono", dy: 4,  dx:  4 }} />
                <ReferenceLine x={result.p}     stroke="#2e2e2e" strokeWidth={1}                        label={{ value: "buy",     position: "insideTopLeft",  fill: "#404040", fontSize: 8, fontFamily: "IBM Plex Mono", dy: 4,  dx:  4 }} />
                {crossoverPrice !== null && crossoverPrice > 0 && improving && (
                  <ReferenceLine x={crossoverPrice} stroke="#555" strokeWidth={1} strokeDasharray="2 5" label={{ value: "×over", position: "insideTopRight", fill: "#555", fontSize: 8, fontFamily: "IBM Plex Mono", dy: 4, dx: -4 }} />
                )}
                <Area type="monotone" dataKey="origProfit" stroke="#3b6fd4" strokeWidth={1.5} fill="url(#gOrig)" dot={false} activeDot={{ r: 3, fill: "#3b6fd4", strokeWidth: 0 }} isAnimationActive={false} />
                <Area type="monotone" dataKey="newProfit"  stroke="#c8ff00" strokeWidth={1.5} fill="url(#gNew)"  dot={false} activeDot={{ r: 3, fill: "#c8ff00", strokeWidth: 0 }} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/*
            Price Scrubber — touch devices only (hidden on pointer:fine via CSS).
            Drives hoverData directly so the hover summary sentence responds
            without the user needing to trace their finger over the chart.
          */}
          {chartData.length > 0 && (
            <div className="chart-scrubber" style={{ marginTop: "14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <span style={{ fontSize: "9px", letterSpacing: "0.15em", color: "#333", textTransform: "uppercase" }}>Price Scrubber</span>
                <span style={{ fontSize: "11px", letterSpacing: "-0.02em", minWidth: "60px", textAlign: "right" }}>
                  {scrubberIdx !== null && chartData[scrubberIdx]
                    ? <span style={{ color: "#e8944a" }}>{fmtPrice(chartData[scrubberIdx].price)}</span>
                    : <span style={{ color: "#252525" }}>drag to scrub</span>}
                </span>
              </div>
              <input
                type="range"
                className="scrubber-range"
                min={0}
                max={chartData.length - 1}
                step={1}
                value={scrubberIdx ?? Math.floor((chartData.length - 1) / 2)}
                onChange={(e) => setScrubberIdx(parseInt(e.target.value))}
              />
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: "5px" }}>
                <span style={{ fontSize: "8px", color: "#252525", letterSpacing: "0.04em" }}>{fmtPrice(chartData[0].price)}</span>
                <span style={{ fontSize: "8px", color: "#252525", letterSpacing: "0.04em" }}>{fmtPrice(chartData[chartData.length - 1].price)}</span>
              </div>
            </div>
          )}

          {/*
            Hover summary — always in DOM, toggled via opacity only.
            The minHeight guard prevents layout shift when data appears/disappears.
          */}
          <div style={{ marginTop: "16px", minHeight: "44px", opacity: hoverData ? 1 : 0, transition: "opacity 0.18s ease", pointerEvents: "none" }}>
            {hoverData && (() => {
              const dcaReturn = hoverData.newProfit - hoverData.origProfit;
              const returnPct = result.totalSpend ? (dcaReturn / result.totalSpend) * 100 : 0;
              const positive  = dcaReturn >= 0;
              return (
                <p style={{ fontSize: "11px", color: "#606060", lineHeight: 1.7, margin: 0 }}>
                  Your return on the new{" "}
                  <span style={{ color: "#c8ff00" }}>${fmt(result.totalSpend, 2)}</span>
                  {" "}invested is{" "}
                  <span style={{ color: positive ? "#c8ff00" : "#ff5050", fontWeight: 600 }}>
                    {positive ? "+" : ""}{fmtK(dcaReturn)}
                  </span>
                  {" "}at a price of{" "}
                  <span style={{ color: "#e8944a" }}>{fmtPrice(hoverData.price)}</span>
                  {" "}—{" "}return{" "}
                  <span style={{ color: positive ? "#c8ff00" : "#ff5050", fontWeight: 600 }}>
                    {positive ? "+" : ""}{returnPct.toFixed(2)}%
                  </span>
                </p>
              );
            })()}
          </div>

          {/* Crossover note */}
          {crossoverPrice !== null && crossoverPrice > 0 && improving && (
            <div style={{ marginTop: "14px", display: "flex", alignItems: "center", gap: "10px", padding: "11px 16px", background: "rgba(200,255,0,0.03)", border: "1px solid #1e1e1e", borderRadius: "5px" }}>
              <div style={{ width: "3px", height: "3px", borderRadius: "50%", background: "#c8ff00", flexShrink: 0 }} />
              <span style={{ fontSize: "10px", color: "#484848", lineHeight: 1.6 }}>
                DCA position overtakes original above{" "}
                <span style={{ color: "#8aaf00" }}>{fmtPrice(crossoverPrice)}</span>
                {" "}— extra units offset the lower per-unit gain
              </span>
            </div>
          )}
        </div>
      )}

      {/* Formula footer */}
      <div style={{ marginTop: "52px", fontSize: "9px", color: "#1e1e1e", letterSpacing: "0.06em" }}>
        (Cost Basis × Owned Qty + Buy Price × Buy Qty) ÷ Total Units
      </div>
    </>
  );
}
