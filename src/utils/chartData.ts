import { STEPS } from "../constants";
import type { ChartPoint, ComparePosition } from "../types";
import { parse } from "./parser";

/**
 * buildChartData — generates 141 equally-spaced {price, origProfit, newProfit}
 * data points from min to max for the DCA profit projection chart.
 */
export function buildChartData(
  cb: number,
  oq: number,
  newCB: number,
  totalQty: number,
  min: number,
  max: number,
): ChartPoint[] {
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const price = min + (max - min) * (i / STEPS);
    return {
      price,
      origProfit: (price - cb) * oq,
      newProfit:  (price - newCB) * totalQty,
    };
  });
}

/**
 * buildCompareChartData — generates 141 equally-spaced data points where each
 * valid position becomes a `pos_N` key (e.g. pos_0, pos_1 …).
 */
export function buildCompareChartData(
  positions: ComparePosition[],
  min: number,
  max: number,
): Record<string, number>[] {
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const price = min + (max - min) * (i / STEPS);
    const point: Record<string, number> = { price };
    positions.forEach((pos, idx) => {
      const cb  = parse(pos.costBasis);
      const qty = parse(pos.qty);
      if (cb > 0 && qty > 0) {
        point[`pos_${idx}`] = (price - cb) * qty;
      }
    });
    return point;
  });
}
