import type { Metric } from "./types";

export type Column = {
  id: string;
  label: string;
  unit: string;
  signed: boolean;
  about?: string;
};

const SHORT: Record<string, string> = {
  close: "Price",
  change_pct: "1D",
  market_cap: "MCap",
  ret_1y: "1Y",
  ret_1m: "1M",
  ret_3m: "3M",
  ret_6m: "6M",
  ret_1w: "1W",
};

/** Table columns for metric ids, named and formatted the way the catalogue says. */
export function columnsFor(ids: string[], metrics: Metric[]): Column[] {
  const byId = new Map(metrics.map((m) => [m.id, m]));
  return ids.flatMap((id) => {
    const m = byId.get(id);
    if (!m) return [];
    const signed =
      id === "change_pct" ||
      id.startsWith("ret_") ||
      id.endsWith("_chg_1q") ||
      id.endsWith("_yoy");
    return [
      { id, label: SHORT[id] ?? m.name, unit: m.unit, signed, about: m.about },
    ];
  });
}
