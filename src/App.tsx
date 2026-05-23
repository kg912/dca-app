import React, { useState, useEffect, useRef } from "react";
import type { Fields, SaveEntry, CompareSaveEntry, ComparePosition } from "./types";
import {
  loadSaves, loadCompareSaves,
  persistSaves, persistCompareSaves,
} from "./utils/storage";
import { DCATab }             from "./components/DCATab";
import { CompareTab }         from "./components/CompareTab";
import { SavedPositionsMenu } from "./components/SavedPositionsMenu";

/**
 * DCACalculator — root component.
 *
 * Owns global state: active tab, form fields, saves, and UI modals.
 * All computation (result, chartData, etc.) is delegated to DCATab.
 * All comparison logic is delegated to CompareTab.
 * The global <style> block lives here because it applies to all tabs.
 */
export default function DCACalculator() {
  const [activeTab, setActiveTab]           = useState<"dca" | "compare">("dca");
  const [fields, setFields]                 = useState<Fields>({ costBasis: "", ownedQty: "", price: "", quantity: "" });
  const [comparePositions, setComparePositions] = useState<ComparePosition[]>([
    { costBasis: "", qty: "", label: "Position 1" },
    { costBasis: "", qty: "", label: "Position 2" },
  ]);
  const [saves, setSaves]                   = useState<SaveEntry[]>(loadSaves);
  const [compareSaves, setCompareSaves]     = useState<CompareSaveEntry[]>(loadCompareSaves);
  const [menuOpen, setMenuOpen]             = useState(false);
  const [modalOpen, setModalOpen]           = useState(false);
  const [symbolInput, setSymbolInput]       = useState("");
  const [loadedSymbol, setLoadedSymbol]     = useState<string | null>(null);
  const [loadedCompareSymbol, setLoadedCompareSymbol] = useState<string | null>(null);
  const [scrolled, setScrolled]             = useState(false);

  const menuRef   = useRef<HTMLDivElement>(null);
  const symbolRef = useRef<HTMLInputElement>(null);

  // ── Effects ───────────────────────────────────────────────────────────────

  // Outside-click dismisses the saved-positions dropdown
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  // Show/hide top scroll shadow based on scroll position
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 0);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Auto-focus the ticker input when the save modal opens
  useEffect(() => {
    if (modalOpen) setTimeout(() => symbolRef.current?.focus(), 50);
  }, [modalOpen]);

  // Persist saves to localStorage whenever the array mutates
  useEffect(() => { persistSaves(saves); },        [saves]);
  useEffect(() => { persistCompareSaves(compareSaves); }, [compareSaves]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleSave = () => {
    const sym = symbolInput.trim().toUpperCase();
    if (!sym) return;
    setSaves((prev) => [
      { symbol: sym, ...fields, savedAt: Date.now() },
      ...prev.filter((s) => s.symbol !== sym),
    ]);
    setLoadedSymbol(sym);
    setModalOpen(false);
    setSymbolInput("");
  };

  const handleLoad = (entry: SaveEntry) => {
    const { costBasis, ownedQty, price, quantity } = entry;
    setFields({ costBasis, ownedQty, price, quantity });
    setLoadedSymbol(entry.symbol);
    setMenuOpen(false);
  };

  const handleLoadCompare = (entry: CompareSaveEntry) => {
    setComparePositions(entry.positions);
    setLoadedCompareSymbol(entry.symbol);
    setMenuOpen(false);
  };

  const handleDelete = (sym: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSaves((prev) => prev.filter((s) => s.symbol !== sym));
  };

  const handleDeleteCompareSave = (sym: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCompareSaves((prev) => prev.filter((s) => s.symbol !== sym));
  };

  // ── Derived ───────────────────────────────────────────────────────────────

  const overwriteWarning =
    symbolInput.trim().length > 0 &&
    saves.some((s) => s.symbol === symbolInput.trim().toUpperCase());

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div
      className="app-root"
      style={{ minHeight: "100vh", background: "#080808", fontFamily: "'IBM Plex Mono',monospace" }}
    >

      {/* ── Scroll shadow ── fixed top-edge gradient, height tracks safe-area-inset-top */}
      <div
        className="scroll-shadow"
        style={{
          opacity: scrolled ? 1 : 0,
          transition: "opacity 0.2s ease",
        }}
        aria-hidden="true"
      />

      {/*
        Global style block — applies to all tabs.
        Class-based rules, @keyframes, and pseudo-selectors must live here
        because React inline styles do not support them.
        @import for IBM Plex Mono is here per project convention (not in index.css).
      */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;500;600&display=swap');
        * { box-sizing:border-box; }
        .app-root {
          padding-top: calc(8px + env(safe-area-inset-top, 0px));
          padding-bottom: calc(80px + env(safe-area-inset-bottom, 0px));
          padding-left: 24px;
          padding-right: 24px;
        }
        .scroll-shadow {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: calc(88px + env(safe-area-inset-top, 0px));
          background: linear-gradient(to bottom, #080808 calc(env(safe-area-inset-top, 0px) + 34px), rgba(8,8,8,0.85) calc(env(safe-area-inset-top, 0px) + 58px), rgba(8,8,8,0) 100%);
          z-index: 10;
          pointer-events: none;
        }
        .field input { width:100%; background:transparent; border:none; border-bottom:1px solid #222; color:#e0e0e0; font-family:'IBM Plex Mono',monospace; font-size:20px; font-weight:500; padding:8px 0 10px; outline:none; transition:border-color 0.15s; letter-spacing:-0.02em; }
        .field input:focus { border-bottom-color:#c8ff00; }
        .field input::placeholder { color:#1e1e1e; }
        .field input::-webkit-inner-spin-button, .field input::-webkit-outer-spin-button { -webkit-appearance:none; }
        .result-val { font-size:40px; font-weight:600; letter-spacing:-0.04em; transition:color 0.3s; }
        .flash { animation:pop 0.35s ease; }
        @keyframes pop { 0%{transform:scale(1)} 50%{transform:scale(1.04)} 100%{transform:scale(1)} }
        .stat { display:flex; justify-content:space-between; align-items:baseline; padding:8px 0; border-bottom:1px solid #141414; }
        .stat:last-child { border-bottom:none; }
        .tag { display:inline-block; font-size:9px; font-weight:600; letter-spacing:0.12em; padding:2px 7px; border-radius:2px; text-transform:uppercase; }
        input[type=range] { -webkit-appearance:none; appearance:none; width:100%; height:2px; background:#222; outline:none; border-radius:2px; cursor:pointer; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance:none; width:14px; height:14px; border-radius:50%; background:#c8ff00; cursor:pointer; transition:transform 0.15s; }
        input[type=range]::-webkit-slider-thumb:hover { transform:scale(1.4); }
        input[type=range]::-moz-range-thumb { width:14px; height:14px; border-radius:50%; background:#c8ff00; border:none; cursor:pointer; }
        .save-btn { font-family:'IBM Plex Mono',monospace; font-size:10px; letter-spacing:0.15em; text-transform:uppercase; padding:9px 20px; border-radius:3px; cursor:pointer; border:1px solid #c8ff00; background:transparent; color:#c8ff00; transition:background 0.15s, color 0.15s; }
        .save-btn:hover:not(:disabled) { background:#c8ff00; color:#080808; }
        .save-btn:disabled { border-color:#222; color:#333; cursor:not-allowed; }
        .menu-btn { font-family:'IBM Plex Mono',monospace; font-size:10px; letter-spacing:0.12em; text-transform:uppercase; padding:8px 14px; border-radius:3px; cursor:pointer; border:1px solid #222; background:transparent; color:#555; transition:border-color 0.15s, color 0.15s; display:flex; align-items:center; gap:7px; }
        .menu-btn:hover { border-color:#444; color:#888; }
        .save-entry { display:flex; align-items:center; justify-content:space-between; padding:11px 14px; cursor:pointer; border-bottom:1px solid #111; transition:background 0.1s; }
        .save-entry:last-child { border-bottom:none; }
        .save-entry:hover { background:#111; }
        .del-btn { background:none; border:none; color:#333; cursor:pointer; font-size:16px; padding:2px 5px; line-height:1; transition:color 0.1s; }
        .del-btn:hover { color:#ff5050; }
        .modal-overlay { position:fixed; inset:0; background:rgba(0,0,0,0.75); z-index:100; display:flex; align-items:center; justify-content:center; padding:24px; backdrop-filter:blur(4px); }
        .modal-box { background:#0e0e0e; border:1px solid #222; border-radius:8px; padding:28px 28px 24px; width:100%; max-width:320px; animation:modalIn 0.15s ease; }
        @keyframes modalIn { from{opacity:0;transform:scale(0.96)} to{opacity:1;transform:scale(1)} }
        .sym-input { width:100%; background:transparent; border:none; border-bottom:1px solid #333; color:#e0e0e0; font-family:'IBM Plex Mono',monospace; font-size:28px; font-weight:600; padding:8px 0 10px; outline:none; letter-spacing:0.1em; text-transform:uppercase; transition:border-color 0.15s; }
        .sym-input:focus { border-bottom-color:#c8ff00; }
        .sym-input::placeholder { color:#222; }
        .modal-btn { font-family:'IBM Plex Mono',monospace; font-size:10px; letter-spacing:0.15em; text-transform:uppercase; padding:9px 18px; border-radius:3px; cursor:pointer; transition:background 0.15s, color 0.15s; }
        .tab-btn { font-family:'IBM Plex Mono',monospace; font-size:11px; letter-spacing:0.12em; text-transform:uppercase; padding:8px 16px; border-radius:4px; cursor:pointer; border:1px solid transparent; background:transparent; transition:all 0.15s; }
        .tab-btn.active { border-color:#c8ff00; color:#c8ff00; background:rgba(200,255,0,0.05); }
        .tab-btn:not(.active) { color:#333; border-color:#1a1a1a; }
        .tab-btn:not(.active):hover { color:#666; border-color:#333; }
        .compare-section-label { display:flex; align-items:center; gap:8px; font-size:9px; letter-spacing:0.2em; color:#333; text-transform:uppercase; margin-bottom:12px; }
        .compare-section-label::before { content:''; flex:0 0 1px; width:1px; height:10px; background:#1e1e1e; }
        .chart-scrubber { display:none; }
        @media (pointer: coarse) {
          .chart-scrubber { display:block; }
        }
        .scrubber-range::-webkit-slider-thumb { width:18px; height:18px; }
        .scrubber-range::-moz-range-thumb { width:18px; height:18px; }
      `}</style>

      <div style={{ maxWidth: "520px", margin: "0 auto" }}>

        {/* Header — tabs left, saved button right, all on one line */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "28px" }}>
          {/* Tab switcher */}
          <div style={{ display: "flex", gap: "6px" }}>
            <button
              className={`tab-btn${activeTab === "dca" ? " active" : ""}`}
              onClick={() => { setActiveTab("dca"); setMenuOpen(false); }}
            >
              DCA Calculator
            </button>
            <button
              className={`tab-btn${activeTab === "compare" ? " active" : ""}`}
              onClick={() => { setActiveTab("compare"); setMenuOpen(false); }}
            >
              Compare
            </button>
          </div>

          {/* Saved-positions menu — outer div holds the ref for outside-click detection */}
          <div style={{ position: "relative" }} ref={menuRef}>
            <SavedPositionsMenu
              activeTab={activeTab}
              saves={saves}
              compareSaves={compareSaves}
              menuOpen={menuOpen}
              setMenuOpen={setMenuOpen}
              onLoadSave={handleLoad}
              onLoadCompareSave={handleLoadCompare}
              onDeleteSave={handleDelete}
              onDeleteCompareSave={handleDeleteCompareSave}
            />
          </div>
        </div>

        {/* ── DCA tab ── */}
        {activeTab === "dca" && (
          <DCATab
            fields={fields}
            setFields={setFields}
            onSaveClick={() => setModalOpen(true)}
            loadedSymbol={loadedSymbol}
            onFieldsUserEdited={() => setLoadedSymbol(null)}
          />
        )}

        {/* ── Compare tab ── */}
        {activeTab === "compare" && (
          <CompareTab
            compareSaves={compareSaves}
            setCompareSaves={setCompareSaves}
            positions={comparePositions}
            setPositions={setComparePositions}
            loadedSymbol={loadedCompareSymbol}
            onPositionsUserEdited={() => setLoadedCompareSymbol(null)}
          />
        )}

      </div>

      {/* Save Modal (DCA tab) */}
      {modalOpen && (
        <div
          className="modal-overlay"
          onClick={(e) => { if (e.target === e.currentTarget) setModalOpen(false); }}
        >
          <div className="modal-box">
            <div style={{ fontSize: "9px", letterSpacing: "0.2em", color: "#444", textTransform: "uppercase", marginBottom: "20px" }}>Save Position</div>
            <div style={{ fontSize: "9px", letterSpacing: "0.12em", color: "#383838", textTransform: "uppercase", marginBottom: "10px" }}>Ticker Symbol</div>
            <input
              ref={symbolRef}
              className="sym-input"
              type="text"
              placeholder="AAPL"
              maxLength={5}
              value={symbolInput}
              onChange={(e) => setSymbolInput(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === "Enter"  && symbolInput.trim()) handleSave();
                if (e.key === "Escape") setModalOpen(false);
              }}
            />
            {overwriteWarning && (
              <div style={{ fontSize: "9px", color: "#664400", letterSpacing: "0.05em", marginTop: "8px" }}>
                ↺ Will overwrite existing {symbolInput.trim()} entry
              </div>
            )}
            <div style={{ display: "flex", gap: "10px", marginTop: "24px" }}>
              <button
                className="modal-btn"
                onClick={handleSave}
                disabled={!symbolInput.trim()}
                style={{
                  flex: 1,
                  border:     symbolInput.trim() ? "1px solid #c8ff00" : "1px solid #222",
                  background: symbolInput.trim() ? "#c8ff00"           : "transparent",
                  color:      symbolInput.trim() ? "#080808"           : "#333",
                  cursor:     symbolInput.trim() ? "pointer"           : "not-allowed",
                }}
              >
                {overwriteWarning ? "Update" : "Save"}
              </button>
              <button
                className="modal-btn"
                onClick={() => { setModalOpen(false); setSymbolInput(""); }}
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
