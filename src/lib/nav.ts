import { cacheLife } from "next/cache";
import { api } from "./api";
import { getIndices, getMarket, runScreen } from "./data";
import "server-only";
import { istDay } from "./dates";
import { getEvents, getIpoBook } from "./events";
import { getNews } from "./news";
import { LIQUID, ALL_SCANS } from "./scans";
import type { OptionProfile } from "./types";

/** The scans the menu leads with: one of each kind a trader checks first. */
export const FEATURED_SCANS = [
  "bo-52w",
  "bo-volume",
  "golden",
  "bull-engulf",
  "nr7",
];

export interface NavPreview {
  asOf: string | null;
  nifty: { close: number; change: number | null } | null;
  breadth: { up: number; down: number } | null;
  flows: { fii: number; dii: number } | null;
  options: { pcr: number | null; maxPain: number | null } | null;
  scans: { id: string; name: string; count: number | null }[];
  firing: number | null;
  news: {
    today: number;
    latest: { title: string; url: string; source: string }[];
  };
  ipos: number;
  next: { date: string; what: string; who: string; href?: string } | null;
}

/**
 * The day's figures the header's menus show beside their pages, read once a
 * few minutes from what the pages themselves read, so a menu never shows a
 * number its page does not.
 */
export async function getNavPreview(): Promise<NavPreview> {
  "use cache";
  cacheLife("minutes");
  const [indices, market, options, news, events, book, ...counts] =
    await Promise.all([
      getIndices(),
      getMarket(),
      api<{ profiles: OptionProfile[] }>("/market/derivatives"),
      getNews(),
      getEvents(7),
      getIpoBook(),
      ...ALL_SCANS.map((s) =>
        runScreen(`${s.formula} and ${LIQUID} sort by ${s.sort}`, "close", 1),
      ),
    ]);
  const nifty = indices.find((i) => i.name.toUpperCase() === "NIFTY 50");
  const nOpt = options?.profiles.find((p) => p.symbol === "NIFTY");
  const count = new Map(
    ALL_SCANS.map((s, i) => [s.id, counts[i]?.matched ?? null]),
  );
  const today = events.today;
  return {
    asOf: market?.as_of ?? null,
    nifty: nifty ? { close: nifty.close, change: nifty.change_pct } : null,
    breadth: market
      ? { up: market.breadth.advancers, down: market.breadth.decliners }
      : null,
    flows: market?.flows_day
      ? { fii: market.flows_day.fii_net, dii: market.flows_day.dii_net }
      : null,
    options: nOpt ? { pcr: nOpt.pcr, maxPain: nOpt.max_pain } : null,
    scans: FEATURED_SCANS.map((id) => ({
      id,
      name: ALL_SCANS.find((s) => s.id === id)?.name ?? id,
      count: count.get(id) ?? null,
    })),
    firing: counts.some(Boolean)
      ? [...count.values()].filter((n) => n).length
      : null,
    news: {
      today: news.stories.filter((s) => istDay(s.at) === today).length,
      latest: news.stories
        .slice(0, 3)
        .map((s) => ({ title: s.title, url: s.url, source: s.source })),
    },
    ipos: book.active.filter((i) => i.phase === "open").length,
    next:
      events.events.find((e) => e.kind === "results" || e.kind === "expiry") ??
      events.events[0] ??
      null,
  };
}
