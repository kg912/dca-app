// ─── Core form inputs ────────────────────────────────────────────────────────
export interface Fields {
  costBasis: string;
  ownedQty: string;
  price: string;
  quantity: string;
}

// ─── DCA calculation result ───────────────────────────────────────────────────
export interface Result {
  newCB: number;      // new cost basis
  totalQty: number;   // ownedQty + buyQty
  totalCost: number;  // costBasis × ownedQty + buyPrice × buyQty
  totalSpend: number; // buyPrice × buyQty (this purchase only)
  pnlPct: number;     // ((buyPrice - newCB) / newCB) * 100
  cb: number;         // original cost basis (parsed)
  oq: number;         // original owned qty (parsed)
  p: number;          // buy price (parsed)
  q: number;          // buy qty (parsed)
}

// ─── Chart data ───────────────────────────────────────────────────────────────
export interface ChartPoint {
  price: number;
  origProfit: number;
  newProfit: number;
}

// ─── Persistence schemas ──────────────────────────────────────────────────────
export interface SaveEntry {
  symbol: string;
  costBasis: string;
  ownedQty: string;
  price: string;
  quantity: string;
  savedAt: number;
}

export interface ComparePosition {
  costBasis: string;
  qty: string;
  label: string;
}

export interface CompareSaveEntry {
  symbol: string;
  positions: ComparePosition[];
  savedAt: number;
}

// ─── Hover state ──────────────────────────────────────────────────────────────
export interface HoverData {
  price: number;
  origProfit: number;
  newProfit: number;
}
