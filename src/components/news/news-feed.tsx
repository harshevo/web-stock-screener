"use client";

import { ArrowUpRightIcon, SearchIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { Pills } from "@/components/pills";
import {
  dayLabel,
  dom,
  istDay,
  istTime,
  shortDate,
  weekday,
} from "@/lib/dates";
import type { NewsSection } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface FeedStory {
  id: string;
  title: string;
  source: string;
  url: string;
  section: NewsSection;
  symbols: string[];
  at: number;
  timed: boolean;
}

type Tab = "all" | NewsSection;

const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "stocks", label: "Companies" },
  { value: "institutions", label: "FII/DII" },
  { value: "policy", label: "Policy" },
];

/** Each kind's colour, the same in the chart and on each row. */
const KIND: Record<NewsSection, { label: string; fill: string }> = {
  stocks: { label: "Companies", fill: "bg-foreground/70" },
  institutions: { label: "FII/DII", fill: "bg-primary" },
  policy: { label: "Policy", fill: "bg-foreground/30" },
};
const ORDER: NewsSection[] = ["policy", "institutions", "stocks"];

/** A publisher, as the provider column names it. */
function provider(source: string) {
  if (source.startsWith("RBI")) return "RBI";
  if (source.startsWith("NSE")) return "NSE";
  if (source === "Zerodha Pulse") return "Pulse";
  return source;
}

/** Keeps the filter in the address, so a filtered feed can be shared or reloaded. */
function remember(tab: Tab, symbol: string | null) {
  const url = new URL(window.location.href);
  url.searchParams.delete("s");
  url.searchParams.delete("t");
  if (tab !== "all") url.searchParams.set("t", tab);
  if (symbol) url.searchParams.set("s", symbol);
  window.history.replaceState(null, "", url);
}

const COLS = "md:grid-cols-[3.5rem_minmax(0,1fr)_4.5rem]";

/**
 * The news as a table, newest first: time, the headline (led by the stocks
 * it names) and its publisher, under a filter bar (kind, and a box that finds
 * a stock or a word). Over the table, a bar a day stacked by kind: tap a day
 * to see only it.
 */
export function NewsFeed({
  stories,
  names,
  today,
  initialTab = "all",
  initialSymbol = null,
}: {
  stories: FeedStory[];
  names: Record<string, string>;
  today: string;
  initialTab?: Tab;
  initialSymbol?: string | null;
}) {
  const [tab, setTabState] = useState<Tab>(initialTab);
  const [symbol, setSymbolState] = useState<string | null>(initialSymbol);
  const [day, setDay] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const setTab = (t: Tab) => {
    setTabState(t);
    remember(t, symbol);
  };
  const setSymbol = (s: string | null) => {
    setSymbolState(s);
    setQuery("");
    setOpen(false);
    input.current?.blur();
    remember(tab, s);
  };

  const counts = useMemo(() => {
    const c: Record<Tab, number> = {
      all: stories.length,
      stocks: 0,
      institutions: 0,
      policy: 0,
    };
    for (const s of stories) c[s.section]++;
    return c;
  }, [stories]);

  // the stocks the feed names, most named first
  const named = useMemo(() => {
    const n = new Map<string, number>();
    for (const s of stories)
      for (const sym of s.symbols) n.set(sym, (n.get(sym) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]);
  }, [stories]);

  const q = query.trim().toLowerCase();
  const offers = (
    q
      ? named.filter(
          ([s]) =>
            s.toLowerCase().startsWith(q) ||
            names[s]?.toLowerCase().includes(q),
        )
      : named
  ).slice(0, 6);

  // every filter but the day: what the chart shows
  const matching = stories.filter(
    (s) =>
      (tab === "all" || s.section === tab) &&
      (!symbol || s.symbols.includes(symbol)) &&
      (!q || s.title.toLowerCase().includes(q)),
  );
  const shown = day ? matching.filter((s) => istDay(s.at) === day) : matching;
  const groups: { day: string; items: FeedStory[] }[] = [];
  for (const s of shown) {
    const d = istDay(s.at);
    if (groups.at(-1)?.day !== d) groups.push({ day: d, items: [] });
    groups.at(-1)!.items.push(s);
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Pills
          options={TABS.map((t) => ({ ...t, count: counts[t.value] }))}
          value={tab}
          onChange={setTab}
        />

        <div className="relative sm:w-72">
          <label className="flex h-10 items-center gap-2 rounded-full border bg-background px-4 transition-[border-color,box-shadow] duration-150 focus-within:border-foreground/30 focus-within:ring-4 focus-within:ring-foreground/[0.04]">
            <SearchIcon className="size-3.5 shrink-0 text-muted-foreground" />
            {symbol && (
              <button
                onClick={() => setSymbol(null)}
                className="flex shrink-0 items-center gap-1 rounded-full bg-foreground py-0.5 pr-1.5 pl-2 font-mono text-[11px] text-background"
                aria-label={`Clear ${symbol}`}
              >
                {symbol}
                <XIcon className="size-3" />
              </button>
            )}
            <input
              ref={input}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setOpen(true)}
              onBlur={() => setOpen(false)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && offers.length && q)
                  setSymbol(offers[0][0]);
                if (e.key === "Backspace" && !query && symbol) setSymbol(null);
                if (e.key === "Escape") input.current?.blur();
              }}
              placeholder={symbol ? "" : "Stock or keyword"}
              aria-label="Find a stock or a word"
              className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </label>
          {open && offers.length > 0 && (
            <div className="absolute top-11 right-0 left-0 z-30 origin-top animate-in rounded-2xl border bg-popover p-1.5 shadow-xl duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] fade-in zoom-in-95 motion-reduce:animate-none">
              {!q && (
                <p className="px-2.5 pt-1.5 pb-1 text-[11px] text-muted-foreground">
                  Most in the news
                </p>
              )}
              <ul>
                {offers.map(([s, n]) => (
                  <li key={s}>
                    <button
                      // keep the box focused, so the click lands before the list closes
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setSymbol(s)}
                      className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-foreground/[0.05]"
                    >
                      <span className="w-20 shrink-0 font-mono text-xs font-medium">
                        {s}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                        {names[s]}
                      </span>
                      <span className="tabular font-mono text-[11px] text-subtle">
                        {n}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {named.length > 0 && (
        <div className="flex flex-col gap-2.5">
          <span className="text-xs text-muted-foreground">
            Most in the news
          </span>
          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {named.slice(0, 10).map(([sym, n]) => (
              <button
                key={sym}
                onClick={() => setSymbol(sym === symbol ? null : sym)}
                aria-pressed={sym === symbol}
                title={names[sym]}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-xl border bg-surface/60 py-2 pr-2.5 pl-3 text-left transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-foreground/20 active:scale-[0.97]",
                  sym === symbol && "border-primary/40 bg-primary/10",
                )}
              >
                <span className="flex flex-col leading-tight">
                  <span
                    className={cn(
                      "font-mono text-xs font-medium",
                      sym === symbol && "text-primary",
                    )}
                  >
                    {sym}
                  </span>
                  <span className="max-w-32 truncate text-[11px] text-muted-foreground">
                    {names[sym] ?? ""}
                  </span>
                </span>
                <span className="tabular grid min-w-6 place-items-center rounded-md bg-foreground/[0.06] px-1.5 py-0.5 font-mono text-[11px]">
                  {n}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="overflow-clip rounded-2xl border bg-surface/80">
        <Pulse
          stories={matching}
          today={today}
          day={day}
          onDay={(d) => setDay((x) => (x === d ? null : d))}
        />

        {symbol && (
          <div className="flex items-center justify-between gap-4 border-t px-5 py-4">
            <span className="flex min-w-0 items-baseline gap-3">
              <span className="truncate font-medium">
                {names[symbol] ?? symbol}
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                {symbol}
              </span>
            </span>
            <Link
              href={`/stock/${symbol}`}
              className="flex shrink-0 items-center gap-1 rounded-full bg-foreground/[0.06] px-3 py-1.5 text-xs font-medium transition-colors hover:bg-foreground/10"
            >
              Stock <ArrowUpRightIcon className="size-3.5" />
            </Link>
          </div>
        )}

        <div role="table" aria-label="News" className="border-t">
          <div
            role="row"
            className={cn(
              "hidden h-10 items-center gap-4 border-b px-5 text-xs text-muted-foreground md:grid",
              COLS,
            )}
          >
            <span role="columnheader">Time</span>
            <span role="columnheader">Headline</span>
            <span role="columnheader" className="text-right">
              Source
            </span>
          </div>

          <div>
            {groups.length === 0 && (
              <p className="py-20 text-center text-sm text-muted-foreground">
                Nothing matches.
              </p>
            )}
            {groups.map((g) => (
              <div key={g.day} role="rowgroup">
                <div
                  role="row"
                  className="sticky top-[4.5rem] z-10 flex h-10 items-center gap-2 border-b bg-surface/80 px-5 text-xs backdrop-blur-xl backdrop-saturate-150"
                >
                  <span className="font-semibold">
                    {dayLabel(g.day, today)}
                  </span>
                  {Math.abs(Date.parse(g.day) - Date.parse(today)) <= 864e5 && (
                    <span className="text-muted-foreground">
                      {shortDate(g.day)}
                    </span>
                  )}
                  <span className="tabular ml-auto font-mono text-subtle">
                    {g.items.length}
                  </span>
                </div>
                {g.items.map((s) => (
                  <Row
                    key={s.id}
                    story={s}
                    onSymbol={setSymbol}
                    active={symbol}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({
  story: s,
  onSymbol,
  active,
}: {
  story: FeedStory;
  onSymbol: (s: string) => void;
  active: string | null;
}) {
  // only some stories name a stock, so the stocks lead the headline rather than fill a column
  const chips = s.symbols.slice(0, 2).map((sym) => (
    <button
      key={sym}
      onClick={() => onSymbol(sym)}
      title={sym}
      className={cn(
        "relative z-10 shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[11px] leading-none transition-colors",
        sym === active
          ? "bg-foreground text-background"
          : "bg-primary/10 text-primary hover:bg-primary/20",
      )}
    >
      {sym}
    </button>
  ));
  return (
    <div
      role="row"
      className={cn(
        "group relative grid grid-cols-[minmax(0,1fr)] gap-x-4 gap-y-1.5 border-b border-border/50 px-5 py-3 transition-colors duration-150 last:border-b-0 hover:bg-foreground/[0.03] md:items-center md:py-3",
        COLS,
      )}
    >
      <span
        role="cell"
        className="tabular flex items-center gap-2 font-mono text-xs text-muted-foreground max-md:order-2"
      >
        <span
          className={cn("size-1.5 shrink-0 rounded-full", KIND[s.section].fill)}
          title={KIND[s.section].label}
        />
        {s.timed && istTime(s.at)}
        <span className="font-sans md:hidden">
          {s.timed && "· "}
          {provider(s.source)}
        </span>
        <span className="flex gap-1 md:hidden">{chips}</span>
      </span>
      <span
        role="cell"
        className="flex min-w-0 items-center gap-2 max-md:order-1"
      >
        <span className="flex gap-1 max-md:hidden">{chips}</span>
        <a
          href={s.url}
          target="_blank"
          rel="noreferrer"
          title={s.title}
          className="min-w-0 text-[15px] leading-snug text-foreground/90 underline-offset-4 after:absolute after:inset-0 group-hover:text-foreground [@media(hover:hover)_and_(pointer:fine)]:group-hover:underline max-md:line-clamp-2 md:truncate"
        >
          {s.title}
        </a>
      </span>
      <span role="cell" className="hidden justify-end md:flex" title={s.source}>
        <span className="max-w-full truncate rounded-md bg-foreground/[0.05] px-1.5 py-0.5 text-[11px] text-muted-foreground">
          {provider(s.source)}
        </span>
      </span>
    </div>
  );
}

/**
 * The feed's last days as bars, each stacked by kind of news; a tap picks
 * that day (again to let it go), and the legend names the kinds.
 */
function Pulse({
  stories,
  today,
  day,
  onDay,
}: {
  stories: FeedStory[];
  today: string;
  day: string | null;
  onDay: (d: string) => void;
}) {
  const byDay = new Map<string, Record<NewsSection, number>>();
  for (const s of stories) {
    const d = istDay(s.at);
    const c = byDay.get(d) ?? { stocks: 0, institutions: 0, policy: 0 };
    c[s.section]++;
    byDay.set(d, c);
  }
  const days = [...byDay].sort((a, b) => a[0].localeCompare(b[0])).slice(-10);
  if (days.length === 0) return null;
  const most = Math.max(
    ...days.map(([, c]) => c.stocks + c.institutions + c.policy),
  );

  return (
    <div className="flex flex-col gap-4 px-5 pt-5 pb-4">
      <div className="flex items-center justify-between gap-4 text-xs">
        <span className="text-muted-foreground">
          Stories a day · tap a day to see only it
        </span>
        <span className="flex items-center gap-3 text-muted-foreground">
          {[...ORDER].reverse().map((k) => (
            <span key={k} className="flex items-center gap-1.5">
              <span className={cn("size-1.5 rounded-full", KIND[k].fill)} />
              {KIND[k].label}
            </span>
          ))}
        </span>
      </div>
      <div className="flex items-end gap-2">
        {days.map(([d, c]) => {
          const total = c.stocks + c.institutions + c.policy;
          const on = day === d;
          return (
            <button
              key={d}
              onClick={() => onDay(d)}
              aria-pressed={on}
              title={`${dayLabel(d, today)} · ${total}`}
              className={cn(
                "group/bar flex flex-1 flex-col items-center gap-2 rounded-lg py-1 transition-[opacity,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-foreground/[0.03] active:scale-[0.97]",
                day && !on && "opacity-35 hover:opacity-70",
              )}
            >
              <span className="flex h-28 w-full flex-col items-center justify-end gap-1">
                <span
                  className={cn(
                    "tabular font-mono text-[10px] transition-colors",
                    on
                      ? "text-foreground"
                      : "text-subtle group-hover/bar:text-foreground",
                  )}
                >
                  {total}
                </span>
                <span
                  className="flex w-full max-w-10 flex-col-reverse gap-px overflow-hidden rounded-md"
                  style={{
                    height: Math.max(4, Math.round((total / most) * 92)),
                  }}
                >
                  {ORDER.map((k) =>
                    c[k] ? (
                      <span
                        key={k}
                        className={KIND[k].fill}
                        style={{
                          height: `${Math.round((c[k] / total) * 100)}%`,
                        }}
                      />
                    ) : null,
                  )}
                </span>
              </span>
              <span
                className={cn(
                  "flex flex-col items-center text-[10px] leading-tight",
                  d === today || on
                    ? "text-foreground"
                    : "text-muted-foreground",
                )}
              >
                <span className="tabular font-medium">{dom(d)}</span>
                <span className="uppercase">{weekday(d).slice(0, 2)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
