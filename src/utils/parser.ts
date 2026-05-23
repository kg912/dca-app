/**
 * Parse a string or number to a float.
 * Strips commas (e.g. "1,234.56") before parsing.
 * Returns 0 on failure — never NaN.
 */
export const parse = (v: string | number): number =>
  parseFloat(String(v).replace(/,/g, "")) || 0;
