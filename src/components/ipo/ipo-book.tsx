"use client";

import { ArrowDownIcon } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Pills } from "@/components/pills";
import { addDays, dayLabel, dom, dow, weekday } from "@/lib/dates";
import { pct } from "@/lib/format";
import { type Phase, phaseWords, subShare, times } from "@/lib/ipo";
import type { Num } from "@/lib/types";
import { cn } from "@/lib/utils";

/** A share as a CSS percentage, rounded so the server and the browser print it the same. */
const pc = (n: number) => Math.round(n * 1000) / 1000;

export interface BookIssue {
  key: string;
  name: string;
  symbol: string;
  kind: string;
  phase: Phase;
  opens: string | null;
  closes: string | null;
  allotment: string | null;
  listing: string | null;
  band: [Num, Num];
  lotCost: Num;
  sizeCr: Num;
  subscribed: Num;
  /** Times subscribed by retail, non-institutional and institutional bidders. */
  demand: [Num, Num, Num];
  /** After listing: the issue price, the first day's open and the last close. */
  issue?: Num;
  open?: Num;
  last?: Num;
}

type Kind = "all" | "Mainboard" | "SME";

const short = (name: string) => name.replace(/\s+(Limited|Ltd\.?)$/i, "").replace(/\s*\(.*?\)/g, "");
const href = (i: BookIssue) => `/ipos/${encodeURIComponent(i.key)}`;

function Sme({ kind }: { kind: string }) {
  return kind === "SME" ? <span className="shrink-0 rounded-md bg-foreground/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">SME</span> : null;
}

function Heading({ children, aside }: { children: string; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h2 className="text-sm font-medium text-muted-foreground">{children}</h2>
      {aside}
    </div>
  );
}

/** The IPO book: what takes bids now, what is due, and how the latest listings did. */
export function IpoBook({ active, recent, today }: { active: BookIssue[]; recent: BookIssue[]; today: string }) {
  const [kind, setKind] = useState<Kind>("all");
  const pick = (l: BookIssue[]) => l.filter((i) => kind === "all" || i.kind === kind);
  const count = (k: Kind) => [...active, ...recent].filter((i) => k === "all" || i.kind === k).length;
  const open = pick(active).filter((i) => i.phase === "open");
  return (
    <div className="flex flex-col gap-16">
      <Pills
        options={(["all", "Mainboard", "SME"] as Kind[]).map((k) => ({ value: k, label: k === "all" ? "All" : k, count: count(k) }))}
        value={kind}
        onChange={setKind}
      />

      {open.length > 0 && (
        <section className="flex flex-col gap-5">
          <Heading>Open now</Heading>
          <OpenTable issues={open} today={today} />
        </section>
      )}

      <section className="flex flex-col gap-5">
        <Heading aside={<Legend items={[["bar", "Bidding"], ["ring", "Allotment"], ["dot", "Listing"]]} />}>Schedule</Heading>
        <Schedule issues={pick(active)} today={today} />
      </section>

      <section className="flex flex-col gap-5">
        <Heading aside={<Legend items={[["ring", "Listing day"], ["dot", "Now"]]} />}>Listing gains</Heading>
        <Gains issues={pick(recent)} />
      </section>
    </div>
  );
}

function Legend({ items }: { items: [mark: "bar" | "ring" | "dot", label: string][] }) {
  return (
    <div className="flex items-center gap-4 text-xs text-muted-foreground">
      {items.map(([mark, label]) => (
        <span key={label} className="flex items-center gap-1.5">
          <span
            className={cn(
              mark === "bar" && "h-1.5 w-4 rounded-full bg-primary",
              mark === "ring" && "size-2 rounded-full border-[1.5px] border-foreground/60",
              mark === "dot" && "size-2 rounded-full bg-foreground",
            )}
          />
          {label}
        </span>
      ))}
    </div>
  );
}

// ---- open now ------------------------------------------------------------------------------

type Col = "name" | "closes" | "price" | "min" | "retail" | "nii" | "qib" | "total";

const COLUMNS: { id: Col; label: string; num?: boolean; value: (i: BookIssue) => number | string }[] = [
  { id: "name", label: "Issue", value: (i) => short(i.name) },
  { id: "closes", label: "Closes", value: (i) => i.closes ?? "" },
  { id: "price", label: "Price", num: true, value: (i) => i.band[1] ?? 0 },
  { id: "min", label: "Minimum", num: true, value: (i) => i.lotCost ?? 0 },
  { id: "retail", label: "Retail", num: true, value: (i) => i.demand[0] ?? -1 },
  { id: "nii", label: "NII", num: true, value: (i) => i.demand[1] ?? -1 },
  { id: "qib", label: "QIB", num: true, value: (i) => i.demand[2] ?? -1 },
  { id: "total", label: "Total", num: true, value: (i) => i.subscribed ?? -1 },
];

/** How many times over a category is bid: the figure, and a short bar with 1× marked. */
function Demand({ v, strong = false }: { v: Num; strong?: boolean }) {
  const one = subShare(1) * 100;
  const has = (v ?? 0) > 0;
  return (
    <span className="flex items-center justify-end gap-2.5">
      <span className="relative hidden h-1 w-10 rounded-full bg-foreground/[0.07] lg:block">
        {has && (
          <span className={cn("absolute inset-y-0 left-0 rounded-full", (v ?? 0) >= 1 ? "bg-primary" : "bg-foreground/30")} style={{ width: `${pc(subShare(v) * 100)}%` }} />
        )}
        <span className="absolute -inset-y-0.5 w-px bg-foreground/30" style={{ left: `${pc(one)}%` }} />
      </span>
      <span className={cn("tabular w-12 text-right font-mono", !has && "text-subtle", strong && has && "font-semibold", strong && (v ?? 0) >= 1 && "text-primary")}>
        {has ? times(v) : "—"}
      </span>
    </span>
  );
}

/**
 * The issues taking bids, as a table: sorted by demand to begin with, any
 * column sorts on a click (again to reverse), and a row opens the issue.
 */
function OpenTable({ issues, today }: { issues: BookIssue[]; today: string }) {
  const [sort, setSort] = useState<{ col: Col; desc: boolean }>({ col: "total", desc: true });
  const col = COLUMNS.find((c) => c.id === sort.col)!;
  const rows = [...issues].sort((a, b) => {
    const [x, y] = [col.value(a), col.value(b)];
    const d = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
    return sort.desc ? -d : d;
  });
  const by = (c: Col) => setSort((s) => (s.col === c ? { col: c, desc: !s.desc } : { col: c, desc: COLUMNS.find((k) => k.id === c)!.num === true }));

  return (
    <div className="overflow-hidden rounded-2xl border bg-surface">
      <div className="scrollbar-pill overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b">
              {COLUMNS.map((c, k) => {
                const on = sort.col === c.id;
                return (
                  <th
                    key={c.id}
                    aria-sort={on ? (sort.desc ? "descending" : "ascending") : undefined}
                    className={cn("h-11 px-3 text-left font-normal first:pl-6 last:pr-6", k === 0 && "sticky left-0 z-10 bg-surface")}
                  >
                    <button
                      onClick={() => by(c.id)}
                      className={cn(
                        "group/h inline-flex items-center gap-1 text-xs transition-colors hover:text-foreground",
                        on ? "font-medium text-foreground" : "text-muted-foreground",
                        c.num ? "w-full flex-row-reverse" : "",
                      )}
                    >
                      {c.label}
                      <ArrowDownIcon
                        className={cn("size-3 transition-all", on ? "opacity-100" : "opacity-0 group-hover/h:opacity-40", on && !sort.desc && "rotate-180")}
                      />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((i) => (
              <tr key={i.key} className="group relative border-b border-border/60 transition-colors last:border-b-0 hover:bg-foreground/[0.03]">
                <td className="sticky left-0 z-10 bg-surface py-3.5 pr-3 pl-5 sm:pl-6 lg:static">
                  <Link href={href(i)} className="flex items-center gap-2 after:absolute after:inset-0">
                    <span className="max-w-[8.5rem] truncate font-medium transition-colors group-hover:text-primary sm:max-w-[15rem]">{short(i.name)}</span>
                    <span className="max-sm:hidden">
                      <Sme kind={i.kind} />
                    </span>
                  </Link>
                </td>
                <td className={cn("px-3 whitespace-nowrap", i.closes === today ? "font-medium text-primary" : "text-muted-foreground")}>
                  {i.closes ? (i.closes === today ? "Today" : dayLabel(i.closes, today)) : "—"}
                </td>
                <td className="tabular px-3 text-right font-mono whitespace-nowrap">
                  {i.band[0] && i.band[1] && i.band[0] !== i.band[1] ? `${i.band[0]}–${i.band[1]}` : (i.band[1] ?? "—")}
                </td>
                <td className="tabular px-3 text-right font-mono whitespace-nowrap text-muted-foreground">{i.lotCost ? i.lotCost.toLocaleString("en-IN") : "—"}</td>
                <td className="px-3">
                  <Demand v={i.demand[0]} />
                </td>
                <td className="px-3">
                  <Demand v={i.demand[1]} />
                </td>
                <td className="px-3">
                  <Demand v={i.demand[2]} />
                </td>
                <td className="py-3.5 pr-6 pl-3">
                  <Demand v={i.subscribed} strong />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---- schedule ------------------------------------------------------------------------------

/** The market days a schedule spans: from a day before the first opening to past the last listing. */
function marketDays(issues: BookIssue[], today: string) {
  const dates = issues.flatMap((i) => [i.opens, i.listing]).filter((d): d is string => !!d);
  const from = addDays([today, ...dates].sort()[0], -1);
  const to = [addDays(today, 7), ...dates].sort().at(-1)!;
  const out: string[] = [];
  for (let d = from; d <= to && out.length < 20; d = addDays(d, 1)) if (dow(d) % 6 !== 0) out.push(d);
  return out;
}

function Schedule({ issues, today }: { issues: BookIssue[]; today: string }) {
  if (issues.length === 0) return <p className="py-10 text-sm text-muted-foreground">Nothing open or due.</p>;
  return <Timeline issues={issues} today={today} />;
}

/**
 * Every issue open or due on one time axis: bidding as a bar, then a faint
 * run to allotment (a ring) and listing (a dot); today is a soft column.
 */
function Timeline({ issues, today }: { issues: BookIssue[]; today: string }) {
  const days = marketDays(issues, today);
  // a weekend date sits on the next market day
  const at = (d: string | null) => {
    if (!d) return -1;
    const i = days.findIndex((x) => x >= d);
    return i < 0 ? days.length - 1 : i;
  };
  const col = 100 / days.length;
  const t = at(today);

  // on a narrow screen the axis scrolls: start it a day before today
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    const cell = el?.querySelector<HTMLElement>("[data-today]");
    if (!el || !cell || el.scrollWidth <= el.clientWidth) return;
    const lead = el.querySelector<HTMLElement>("[data-lead]")?.offsetWidth ?? 0;
    el.scrollLeft = cell.offsetLeft - lead - cell.offsetWidth * 1.5;
  }, [today, issues.length]);

  return (
    <div className="overflow-hidden rounded-2xl border bg-surface">
      <div ref={box} className="scrollbar-pill overflow-x-auto">
        <div className="relative min-w-[640px] px-6 py-5 [--lead:9rem] sm:[--lead:13rem]">
          <div className="pointer-events-none absolute inset-y-3 right-6 left-[calc(var(--lead)+1.5rem)]">
            <div className="absolute inset-y-0 rounded-xl bg-primary/[0.08]" style={{ left: `${pc(t * col)}%`, width: `${pc(col)}%` }} />
          </div>

          <div className="relative grid grid-cols-[var(--lead)_1fr] pb-3">
            <span data-lead className="sticky left-0 z-10 bg-surface sm:static sm:bg-transparent" />
            <div className="flex">
              {days.map((d) => (
                <span
                  key={d}
                  data-today={d === today || undefined}
                  className={cn("flex flex-1 flex-col items-center gap-1", d === today ? "text-primary" : "text-subtle")}
                >
                  <span className="text-[10px] uppercase">{weekday(d).slice(0, 1)}</span>
                  <span className="tabular text-xs font-medium">{dom(d)}</span>
                </span>
              ))}
            </div>
          </div>

          <ul className="relative flex flex-col">
            {issues.map((i) => {
              const [o, c, a, l] = [at(i.opens), at(i.closes), at(i.allotment), at(i.listing)];
              return (
                <li key={i.key} className="border-t border-border/60">
                  <Link href={href(i)} className="group grid h-14 grid-cols-[var(--lead)_1fr] items-center">
                    <span className="sticky left-0 z-10 flex h-full min-w-0 flex-col justify-center gap-0.5 bg-surface pr-4 sm:static sm:bg-transparent">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="truncate text-sm font-medium transition-colors group-hover:text-primary">{short(i.name)}</span>
                        <Sme kind={i.kind} />
                      </span>
                      <span className={cn("text-[11px]", i.phase === "open" ? "text-primary" : "text-muted-foreground")}>{phaseWords(i, today)}</span>
                    </span>

                    <span className="relative h-full">
                      {l > c && (
                        <span className="absolute top-1/2 h-px bg-foreground/15" style={{ left: `${pc((c + 0.9) * col)}%`, width: `${pc((l - c - 0.4) * col)}%` }} />
                      )}
                      <span
                        className={cn(
                          "absolute top-1/2 h-2 -translate-y-1/2 rounded-full",
                          i.phase === "open" ? "bg-primary" : i.phase === "upcoming" ? "bg-primary/35" : "bg-foreground/25",
                        )}
                        style={{ left: `calc(${pc(o * col)}% + 6px)`, width: `calc(${pc((c - o + 1) * col)}% - 12px)` }}
                      />
                      {a > c && <Mark at={(a + 0.5) * col} ring />}
                      {l >= 0 && <Mark at={(l + 0.5) * col} />}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

function Mark({ at, ring = false }: { at: number; ring?: boolean }) {
  return (
    <span
      className={cn(
        "absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full",
        ring ? "border-[1.5px] border-foreground/60 bg-background" : "bg-foreground",
      )}
      style={{ left: `${pc(at)}%` }}
    />
  );
}

// ---- listing gains -------------------------------------------------------------------------

const gain = (to: Num | undefined, from: Num | undefined) => (to && from ? ((to - from) / from) * 100 : null);

/**
 * How the latest listings did against their issue price: a dumbbell per
 * issue from the listing day (ring) to now (dot), on one axis through 0.
 */
function Gains({ issues }: { issues: BookIssue[] }) {
  const rows = issues
    .map((i) => ({ i, first: gain(i.open, i.issue), now: gain(i.last, i.issue) }))
    .filter((r): r is { i: BookIssue; first: number; now: number } => r.now !== null && r.first !== null)
    .slice(0, 14);
  if (rows.length === 0) return <p className="py-10 text-sm text-muted-foreground">No listings yet.</p>;
  // the scale fits most listings; the odd runaway is pinned to the edge (its figure still says how far)
  const sizes = rows.flatMap((r) => [Math.abs(r.first), Math.abs(r.now)]).sort((a, b) => a - b);
  const reach = Math.max(20, sizes[Math.floor(sizes.length * 0.85)] ?? 0);
  const step = reach > 120 ? 100 : reach > 60 ? 50 : reach > 30 ? 25 : 10;
  const top = Math.ceil(reach / step) * step;
  const x = (v: number) => 50 + (Math.max(-top, Math.min(top, v)) / top) * 50;
  const ticks = Array.from({ length: (2 * top) / step + 1 }, (_, k) => -top + k * step);
  const grid = "grid grid-cols-[6.5rem_1fr_3rem] gap-3 sm:grid-cols-[13rem_1fr_4.5rem] sm:gap-4";

  return (
    <div className="rounded-2xl border bg-surface px-5 py-5 sm:px-6">
      <div className={cn(grid, "pb-3")}>
        <span />
        <div className="relative h-4">
          {ticks.map((v) => (
            <span
              key={v}
              className={cn("tabular absolute -translate-x-1/2 text-[10px] text-subtle", v !== 0 && Math.abs(v) !== top && "max-sm:hidden")}
              style={{ left: `${pc(x(v))}%` }}
            >
              {v > 0 ? `+${v}` : v}%
            </span>
          ))}
        </div>
        <span />
      </div>
      <ul className="flex flex-col">
        {rows.map(({ i, first, now }) => {
          const [a, b] = [x(first), x(now)];
          const up = now >= 0;
          return (
            <li key={i.key} className="border-t border-border/60">
              <Link href={href(i)} className={cn(grid, "group h-12 items-center")}>
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-sm font-medium transition-colors group-hover:text-primary">{short(i.name)}</span>
                  <span className="max-sm:hidden">
                    <Sme kind={i.kind} />
                  </span>
                </span>
                <span className="relative h-full">
                  {ticks.map((v) => (
                    <span key={v} className={cn("absolute inset-y-0 w-px", v === 0 ? "bg-foreground/25" : "bg-foreground/[0.05]")} style={{ left: `${pc(x(v))}%` }} />
                  ))}
                  <span
                    className={cn("absolute top-1/2 h-0.5 -translate-y-1/2 rounded-full", up ? "bg-up/50" : "bg-down/50")}
                    style={{ left: `${pc(Math.min(a, b))}%`, width: `${pc(Math.abs(b - a))}%` }}
                  />
                  <span
                    className={cn("absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] bg-background", up ? "border-up" : "border-down")}
                    style={{ left: `${pc(a)}%` }}
                  />
                  <span className={cn("absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full", up ? "bg-up" : "bg-down")} style={{ left: `${pc(b)}%` }} />
                </span>
                <span className={cn("tabular text-right font-mono text-sm", Math.round(now) === 0 ? "text-muted-foreground" : up ? "text-up" : "text-down")}>
                  {pct(Math.round(now) || 0, 0)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
