import { dayLabel, daysBetween } from "./dates";
import type { Num } from "./types";

export type Phase = "upcoming" | "open" | "closed" | "listed";

/** Where an issue stands on `today`, from its dates (the book's own stage can lag a day). */
export function phaseOf(i: { opens: string | null; closes: string | null; listing: string | null }, today: string): Phase {
  if (i.opens && today < i.opens) return "upcoming";
  if (i.closes && today <= i.closes) return "open";
  if (i.listing && today < i.listing) return "closed";
  return "listed";
}

/** The issue's state in a few words: "Closes today", "Opens Tue, 8 Dec", "Lists in 3 days". */
export function phaseWords(i: { phase: Phase; opens: string | null; closes: string | null; listing: string | null }, today: string) {
  const when = (d: string | null) => {
    if (!d) return "";
    const n = daysBetween(today, d);
    return n <= 1 ? dayLabel(d, today).toLowerCase() : n < 7 ? `in ${n} days` : dayLabel(d, today);
  };
  switch (i.phase) {
    case "upcoming":
      return `Opens ${when(i.opens)}`;
    case "open":
      return `Closes ${when(i.closes)}`;
    case "closed":
      return `Lists ${when(i.listing)}`;
    default:
      return "Listed";
  }
}

export const PHASE_TONE: Record<Phase, string> = {
  upcoming: "bg-foreground/[0.06] text-foreground/80",
  open: "bg-primary text-primary-foreground",
  closed: "bg-foreground/[0.06] text-foreground/80",
  listed: "bg-foreground/[0.06] text-muted-foreground",
};

/** ₹ crore from rupees. */
export const croreOf = (rupees: Num) => (rupees ? rupees / 1e7 : null);

/** Times subscribed: "2.2×", "140×". */
export function times(v: Num) {
  if (v === null || v === undefined || !Number.isFinite(v) || v === 0) return "—";
  return `${v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)}×`;
}

/** A subscription's place on a log scale from 0.1× to 300×, as a share of the track. */
export const subShare = (v: Num) => (v && v > 0 ? Math.max(0.02, Math.min(1, (Math.log10(v) + 1) / Math.log10(3000))) : 0);
