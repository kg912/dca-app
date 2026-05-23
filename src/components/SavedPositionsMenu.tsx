import React from "react";
import type { SaveEntry, CompareSaveEntry } from "../types";
import { parse } from "../utils/parser";

interface SavedPositionsMenuProps {
  activeTab:              "dca" | "compare";
  saves:                  SaveEntry[];
  compareSaves:           CompareSaveEntry[];
  menuOpen:               boolean;
  setMenuOpen:            React.Dispatch<React.SetStateAction<boolean>>;
  onLoadSave:             (entry: SaveEntry) => void;
  onLoadCompareSave:      (entry: CompareSaveEntry) => void;
  onDeleteSave:           (sym: string, e: React.MouseEvent) => void;
  onDeleteCompareSave:    (sym: string, e: React.MouseEvent) => void;
}

/**
 * SavedPositionsMenu — the bookmark button + dropdown menu.
 *
 * The outer container div (with the menuRef for outside-click detection) stays
 * in App.tsx. This component renders only the button and the dropdown panel.
 */
export function SavedPositionsMenu({
  activeTab,
  saves,
  compareSaves,
  menuOpen,
  setMenuOpen,
  onLoadSave,
  onLoadCompareSave,
  onDeleteSave,
  onDeleteCompareSave,
}: SavedPositionsMenuProps) {
  const activeSaveCount = activeTab === "dca" ? saves.length : compareSaves.length;

  return (
    <>
      <button className="menu-btn" onClick={() => setMenuOpen((o) => !o)}>
        <svg width="12" height="14" viewBox="0 0 12 14" fill="none">
          <path d="M1 1h10v12L6 9.5 1 13V1z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
        Saved
        {activeSaveCount > 0 && (
          <span style={{ background: "#c8ff00", color: "#080808", borderRadius: "10px", padding: "1px 6px", fontSize: "9px", fontWeight: 700, marginLeft: "2px" }}>
            {activeSaveCount}
          </span>
        )}
      </button>

      {menuOpen && (
        <div style={{ position: "absolute", right: 0, top: "calc(100% + 8px)", zIndex: 50, background: "#0e0e0e", border: "1px solid #1e1e1e", borderRadius: "6px", minWidth: "260px", overflow: "hidden", boxShadow: "0 8px 32px rgba(0,0,0,0.6)", animation: "modalIn 0.12s ease" }}>
          {activeTab === "dca" && (
            saves.length === 0
              ? <div style={{ padding: "20px 16px", fontSize: "10px", color: "#333", textAlign: "center" }}>No saved positions</div>
              : saves.map((entry) => (
                  <div key={entry.symbol} className="save-entry" onClick={() => onLoadSave(entry)}>
                    <div>
                      <div style={{ fontSize: "13px", fontWeight: 600, color: "#c8ff00", letterSpacing: "0.08em", marginBottom: "3px" }}>{entry.symbol}</div>
                      <div style={{ fontSize: "9px", color: "#383838" }}>
                        {parse(entry.ownedQty)} @ ${parse(entry.costBasis).toFixed(2)} · buy ${parse(entry.price).toFixed(2)}
                      </div>
                    </div>
                    <button className="del-btn" onClick={(e) => onDeleteSave(entry.symbol, e)}>×</button>
                  </div>
                ))
          )}

          {activeTab === "compare" && (
            compareSaves.length === 0
              ? <div style={{ padding: "20px 16px", fontSize: "10px", color: "#333", textAlign: "center" }}>No saved comparisons</div>
              : compareSaves.map((entry) => (
                  <div key={entry.symbol} className="save-entry" onClick={() => onLoadCompareSave(entry)}>
                    <div>
                      <div style={{ fontSize: "13px", fontWeight: 600, color: "#3b6fd4", letterSpacing: "0.08em", marginBottom: "3px" }}>{entry.symbol}</div>
                      <div style={{ fontSize: "9px", color: "#383838" }}>{entry.positions?.length ?? 0} positions</div>
                    </div>
                    <button className="del-btn" onClick={(e) => onDeleteCompareSave(entry.symbol, e)}>×</button>
                  </div>
                ))
          )}
        </div>
      )}
    </>
  );
}
