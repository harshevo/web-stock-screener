"use client";

import Link from "next/link";
import { useState } from "react";
import { Change } from "@/components/change";
import { Sparkline } from "@/components/sparkline";
import { companyName, crore } from "@/lib/format";
import { shortDate } from "@/lib/dates";
import type { HolderMove, HoldersAnswer } from "@/lib/types";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "fii-bought", label: "FII bought", who: "fii", side: "bought" },
  { id: "fii-sold", label: "FII sold", who: "fii", side: "sold" },
  { id: "dii-bought", label: "DII bought", who: "dii", side: "bought" },
  { id: "dii-sold", label: "DII sold", who: "dii", side: "sold" },
] as const;

type SortKey = "money" | "change" | "holding" | "since";

/**
 * The companies FIIs and DIIs put the most money into, and took the most out
 * of, last quarter: one tab each way for each. Money is the holding's change
 * at today's price. The trend is the holding over the quarters kept.
 */
export function HoldersTable({ fii, dii }: { fii: HoldersAnswer | null; dii: HoldersAnswer | null }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("fii-bought");
  const [sort, setSort] = useState<SortKey>("money");
  const t = TABS.find((x) => x.id === tab)!;
  const book = t.who === "fii" ? fii : dii;
  const rows = [...(book?.[t.side] ?? [])];
  if (sort !== "money") rows.sort((a, b) => Math.abs(b[sort] ?? 0) - Math.abs(a[sort] ?? 0));
  const most = Math.max(1, ...rows.map((r) => Math.abs(r.money)));
  const total = rows.reduce((s, r) => s + r.money, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" className="inline-flex rounded-lg bg-muted p-[3px] text-xs">
          {TABS.map((x) => (
            <button
              key={x.id}
              role="tab"
              aria-selected={x.id === tab}
              onClick={() => setTab(x.id)}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium text-muted-foreground transition-colors hover:text-foreground",
                x.id === tab && "bg-background text-foreground shadow-sm",
              )}
            >
              {x.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-muted-foreground">
          {book?.quarter && <>Quarter to {shortDate(book.quarter)} · </>}
          <span className={cn("tabular font-mono", total >= 0 ? "text-up" : "text-down")}>{crore(total)}</span> across {rows.length}
        </span>
      </div>

      {rows.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">No filings to compare yet.</p>
      ) : (
        <div className="scrollbar-pill overflow-x-auto rounded-xl border bg-surface/60">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="w-10 py-2.5 pl-4 font-normal">#</th>
                <th className="py-2.5 font-normal">Company</th>
                <th className="py-2.5 font-normal max-lg:hidden">Sector</th>
                <Th k="holding" sort={sort} onSort={setSort}>
                  Holding
                </Th>
                <Th k="change" sort={sort} onSort={setSort}>
                  Change
                </Th>
                <Th k="money" sort={sort} onSort={setSort} wide>
                  Money
                </Th>
                <th className="py-2.5 pr-2 text-right font-normal max-md:hidden">Trend</th>
                <Th k="since" sort={sort} onSort={setSort} last>
                  Price since
                </Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <Row key={r.symbol} r={r} i={i} most={most} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Th({ k, sort, onSort, wide, last, children }: { k: SortKey; sort: SortKey; onSort: (k: SortKey) => void; wide?: boolean; last?: boolean; children: string }) {
  return (
    <th className={cn("py-2.5 text-right font-normal", wide && "w-[22%]", last ? "pr-4" : "pr-2")}>
      <button onClick={() => onSort(k)} className={cn("transition-colors hover:text-foreground", sort === k && "text-foreground")}>
        {children}
        {sort === k && " ↓"}
      </button>
    </th>
  );
}

function Row({ r, i, most }: { r: HolderMove; i: number; most: number }) {
  const name = companyName(r.symbol, r.name);
  const trend = r.quarters.map((q) => q.holding).filter(Number.isFinite);
  const up = r.money >= 0;
  return (
    <tr className="group border-b last:border-0 hover:bg-foreground/[0.03]">
      <td className="tabular py-2.5 pl-4 font-mono text-[11px] text-subtle">{i + 1}</td>
      <td className="max-w-[220px] py-2.5">
        <Link href={`/stock/${r.symbol}`} className="flex flex-col">
          <span className="font-medium group-hover:text-primary">{r.symbol}</span>
          {name && <span className="truncate text-xs text-muted-foreground">{name}</span>}
        </Link>
      </td>
      <td className="max-w-[160px] truncate py-2.5 text-xs text-muted-foreground max-lg:hidden">{r.sector}</td>
      <td className="tabular py-2.5 pr-2 text-right font-mono">{r.holding.toFixed(2)}%</td>
      <td className={cn("tabular py-2.5 pr-2 text-right font-mono", r.change >= 0 ? "text-up" : "text-down")}>
        {r.change > 0 ? "+" : ""}
        {r.change.toFixed(2)} pts
      </td>
      <td className="py-2.5 pr-2">
        <div className="flex items-center justify-end gap-2">
          <span className="h-1.5 w-16 overflow-hidden rounded-full bg-foreground/[0.06] max-sm:hidden">
            <span className={cn("block h-full rounded-full", up ? "bg-up/80" : "bg-down/80")} style={{ width: `${(Math.abs(r.money) / most) * 100}%` }} />
          </span>
          <span className={cn("tabular w-24 text-right font-mono", up ? "text-up" : "text-down")}>{crore(r.money)}</span>
        </div>
      </td>
      <td className="py-2.5 pr-2 max-md:hidden">
        <div className="flex justify-end" title={r.quarters.map((q) => `${shortDate(q.date)}: ${q.holding.toFixed(2)}%`).join("\n")}>
          <Sparkline values={trend} width={72} height={22} />
        </div>
      </td>
      <td className="py-2.5 pr-4 text-right">
        <Change value={r.since} digits={1} />
      </td>
    </tr>
  );
}
