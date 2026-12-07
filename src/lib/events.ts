import "server-only";
import { cacheLife } from "next/cache";
import { api } from "./api";
import { addDays } from "./dates";
import { type Phase, phaseOf } from "./ipo";
import type { Ipo, IpoDetail, OptionProfile, ScreenAnswer } from "./types";


// ---- IPOs ----------------------------------------------------------------------------------

export interface Issue extends Ipo {
  phase: Phase;
  allotment: string | null;
  detail: IpoDetail | null;
}

type Book = { ipos: Ipo[]; today: string };

// shares only: debt issues, and SME bonds (their symbols start with the coupon), are left out
const equity = (i: Ipo) => (i.kind === "Mainboard" || i.kind === "SME") && !/^\d/.test(i.symbol);

/**
 * The IPO book as the site shows it: the equity issues that are open, coming
 * or between closing and listing (each with its timetable and subscription),
 * and the latest listings with how they did.
 */
export async function getIpoBook() {
  "use cache";
  cacheLife("minutes");
  const [up, open, listed] = await Promise.all([
    api<Book>("/ipos", { stage: "upcoming", limit: 60 }),
    api<Book>("/ipos", { stage: "open", limit: 60 }),
    api<Book>("/ipos", { stage: "listed", limit: 80 }),
  ]);
  const today = open?.today ?? up?.today ?? listed?.today ?? new Date().toISOString().slice(0, 10);
  const seen = new Set<string>();
  const all = [...(up?.ipos ?? []), ...(open?.ipos ?? []), ...(listed?.ipos ?? [])].filter(
    (i) => equity(i) && !seen.has(i.symbol) && seen.add(i.symbol),
  );
  const withDetail = (list: Ipo[]) =>
    Promise.all(
      list.map(async (i): Promise<Issue> => {
        const detail = await api<IpoDetail>(`/ipos/${encodeURIComponent(i.key)}`);
        return { ...i, phase: phaseOf(i, today), allotment: detail?.timetable?.allotment ?? null, detail };
      }),
    );
  const active = all.filter((i) => phaseOf(i, today) !== "listed").sort((a, b) => (a.opens ?? "").localeCompare(b.opens ?? ""));
  const recent = all
    .filter((i) => phaseOf(i, today) === "listed" && i.listing)
    .sort((a, b) => (b.listing ?? "").localeCompare(a.listing ?? ""))
    .slice(0, 24);
  const [activeIssues, recentIssues] = await Promise.all([withDetail(active), withDetail(recent)]);
  return { today, active: activeIssues, recent: recentIssues };
}

export const getIpo = (key: string) => api<IpoDetail>(`/ipos/${encodeURIComponent(key)}`);

// ---- the calendar --------------------------------------------------------------------------

export type EventKind = "results" | "dividend" | "ipo" | "expiry";

export interface MarketEvent {
  date: string;
  kind: EventKind;
  /** What happens, in a word or two. */
  what: string;
  /** To whom, by name: a company, an issue, an index. */
  who: string;
  href?: string;
}

const INDICES: Record<string, string> = { NIFTY: "Nifty", BANKNIFTY: "Bank Nifty", FINNIFTY: "Fin Nifty", MIDCPNIFTY: "Midcap Nifty" };

/** A company's name as said aloud: no "Limited", no "(India)", at most three words. */
const short = (name: string) =>
  name
    .replace(/\s+(Limited|Ltd\.?)$/i, "")
    .replace(/\s*\(.*?\)/g, "")
    .split(/\s+and\s+/i)[0]
    .split(/\s+/)
    .slice(0, 3)
    .join(" ");

/** A screen's matches with the date a days-until metric points at. */
async function dated(metric: string) {
  const a = await api<ScreenAnswer>("/screen", {
    formula: `${metric} >= 0 sort by ${metric} asc, market_cap desc`,
    fields: metric,
    limit: 300,
  });
  const asOf = a?.as_of ?? "";
  return {
    asOf,
    rows: (a?.stocks ?? []).map((s) => ({ symbol: s.symbol, name: short(s.name) || s.symbol, date: addDays(asOf, s.values[metric] ?? 0) })),
  };
}

/** What is due from today on: results, dividend ex-dates, IPO dates and index expiries, by date. */
export async function getEvents(span = 21) {
  "use cache";
  cacheLife("minutes");
  const [book, results, dividends, options] = await Promise.all([
    getIpoBook(),
    dated("days_to_results"),
    dated("ex_div_days"),
    api<{ profiles: OptionProfile[] }>("/market/derivatives"),
  ]);
  const { today } = book;
  const end = addDays(today, span);
  const events: MarketEvent[] = [];

  for (const r of results.rows) events.push({ date: r.date, kind: "results", what: "Results", who: r.name, href: `/stock/${r.symbol}` });
  for (const d of dividends.rows) events.push({ date: d.date, kind: "dividend", what: "Ex-dividend", who: d.name, href: `/stock/${d.symbol}` });
  for (const i of book.active) {
    const href = `/ipos/${encodeURIComponent(i.key)}`;
    const who = short(i.name);
    if (i.opens) events.push({ date: i.opens, kind: "ipo", what: "IPO opens", who, href });
    if (i.closes) events.push({ date: i.closes, kind: "ipo", what: "IPO closes", who, href });
    if (i.listing) events.push({ date: i.listing, kind: "ipo", what: "Listing", who, href });
  }
  const seen = new Set<string>();
  for (const p of options?.profiles ?? []) {
    if (!p.index || !INDICES[p.symbol] || seen.has(p.symbol + p.expiry)) continue;
    seen.add(p.symbol + p.expiry);
    events.push({ date: p.expiry, kind: "expiry", what: "F&O expiry", who: INDICES[p.symbol], href: `/market?u=${p.symbol}&x=${p.expiry}#options` });
  }

  const order = ["F&O expiry", "IPO opens", "IPO closes", "Listing", "Results", "Ex-dividend"];
  const indexOrder = Object.values(INDICES);
  const due = events
    .filter((e) => e.date >= today && e.date <= end)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || order.indexOf(a.what) - order.indexOf(b.what) || indexOrder.indexOf(a.who) - indexOrder.indexOf(b.who),
    );
  return { today, asOf: results.asOf || dividends.asOf || today, events: due };
}
