import type { Num } from "./types";

const inr = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const inr0 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

const ok = (v: Num | undefined): v is number => v !== null && v !== undefined && Number.isFinite(v);

/** A price or plain figure, Indian grouping. */
export function num(v: Num | undefined, digits = 2) {
  if (!ok(v)) return "—";
  return Math.abs(v) >= 1000 && digits === 2 ? inr0.format(v) : v.toFixed(digits).replace(/\.?0+$/, (m) => (m.includes(".") ? "" : m));
}

export function price(v: Num | undefined) {
  return ok(v) ? inr.format(v) : "—";
}

/** ₹ crore, shortened: 9.2L Cr, 4,512 Cr. */
export function crore(v: Num | undefined) {
  if (!ok(v)) return "—";
  const a = Math.abs(v);
  if (a >= 100_000) return `${(v / 100_000).toFixed(1)}L Cr`;
  if (a >= 1_000) return `${inr0.format(v)} Cr`;
  return `${v.toFixed(0)} Cr`;
}

export function pct(v: Num | undefined, digits = 1) {
  if (!ok(v)) return "—";
  return `${v > 0 ? "+" : ""}${v.toFixed(digits)}%`;
}

export function ratio(v: Num | undefined, digits = 1) {
  return ok(v) ? v.toFixed(digits) : "—";
}

export function compact(v: Num | undefined) {
  if (!ok(v)) return "—";
  return new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(v);
}

export function date(iso: string | null | undefined) {
  if (!iso) return "";
  return new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function tone(v: Num | undefined) {
  if (!ok(v) || v === 0) return "text-muted-foreground";
  return v > 0 ? "text-up" : "text-down";
}

/** A metric value by its unit, as the API names units. */
export function byUnit(v: Num | undefined, unit: string) {
  switch (unit) {
    case "percent":
      return ok(v) ? `${v.toFixed(1)}%` : "—";
    case "crore":
      return crore(v);
    case "price":
      return price(v);
    case "flag":
      return ok(v) ? (v ? "Yes" : "No") : "—";
    case "count":
    case "days":
      return ok(v) ? inr0.format(v) : "—";
    default:
      return ratio(v, Math.abs(v ?? 0) < 10 ? 2 : 1);
  }
}

export const isNum = ok;

/** A company's name, unless it only repeats the symbol. */
export function companyName(symbol: string, name: string) {
  return name && name.toUpperCase() !== symbol.toUpperCase() ? name : null;
}
