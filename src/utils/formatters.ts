/**
 * fmt — locale-formatted number with configurable decimal places.
 * Returns "—" for null / NaN values.
 */
export const fmt = (val: number | null | undefined, d = 6): string => {
  if (val == null || isNaN(val)) return "—";
  return Number(val).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: d,
  });
};

/**
 * fmtK — compact dollar format.
 * $1.2K · $3.4M · $123
 */
export const fmtK = (v: number): string => {
  if (Math.abs(v) >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (Math.abs(v) >= 1_000)     return `$${(v / 1_000).toFixed(1)}K`;
  return `$${v.toFixed(0)}`;
};

/**
 * fmtPrice — price-aware formatting.
 * 4dp for micro-caps · 3dp for sub-$1 · 2dp for normal · 0dp for large.
 */
export const fmtPrice = (v: number): string => {
  if (v < 0.01) return `$${v.toFixed(4)}`;
  if (v < 1)    return `$${v.toFixed(3)}`;
  if (v < 100)  return `$${v.toFixed(2)}`;
  return `$${v.toFixed(0)}`;
};
