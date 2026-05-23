// ─── localStorage keys ────────────────────────────────────────────────────────
export const STORAGE_KEY         = "dca_saves";
export const COMPARE_STORAGE_KEY = "dca_compare_saves";

// ─── Chart resolution ─────────────────────────────────────────────────────────
/** Number of equally-spaced price steps in the chart dataset. Do not reduce. */
export const STEPS = 140;

// ─── Compare mode colors (one per position slot, max 5) ──────────────────────
export const COMPARE_COLORS = [
  "#c8ff00",
  "#3b6fd4",
  "#e8944a",
  "#b06eff",
  "#00d4c8",
] as const;
