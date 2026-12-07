"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import { Change } from "@/components/change";
import { Button } from "@/components/ui/button";
import { byUnit, companyName } from "@/lib/format";
import type { Metric, StockRow } from "@/lib/types";
import { cn } from "@/lib/utils";

export type Column = { id: string; label: string; unit: string; signed: boolean; about?: string };

const SHORT: Record<string, string> = { close: "Price", change_pct: "1D", market_cap: "MCap", ret_1y: "1Y", ret_1m: "1M", ret_3m: "3M", ret_6m: "6M", ret_1w: "1W" };

/** Table columns for metric ids, named and formatted the way the catalogue says. */
export function columnsFor(ids: string[], metrics: Metric[]): Column[] {
  const byId = new Map(metrics.map((m) => [m.id, m]));
  return ids.flatMap((id) => {
    const m = byId.get(id);
    if (!m) return [];
    const signed = id === "change_pct" || id.startsWith("ret_") || id.endsWith("_chg_1q") || id.endsWith("_yoy");
    return [{ id, label: SHORT[id] ?? m.name, unit: m.unit, signed, about: m.about }];
  });
}

const PAGE = 50;

/** Companies with chosen figures; sorts on a header click, shows fifty at a time. */
export function StockTable({ rows, columns, score }: { rows: StockRow[]; columns: Column[]; score?: boolean }) {
  const [sort, setSort] = useState<{ id: string; desc: boolean } | null>(null);
  const [shown, setShown] = useState(PAGE);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const get = (r: StockRow) => (sort.id === "score" ? r.score : r.values[sort.id]) ?? null;
    return [...rows].sort((a, b) => {
      const x = get(a);
      const y = get(b);
      if (x === null) return 1;
      if (y === null) return -1;
      return sort.desc ? y - x : x - y;
    });
  }, [rows, sort]);

  const head = (id: string, label: string, title?: string) => {
    const on = sort?.id === id;
    return (
      <th key={id} className="px-3 py-2.5 text-right font-medium whitespace-nowrap first:text-left">
        <button
          title={title}
          onClick={() => setSort(on && sort.desc ? { id, desc: false } : on ? null : { id, desc: true })}
          className={cn("inline-flex items-center gap-1 transition-colors hover:text-foreground", on && "text-foreground")}
        >
          {label}
          {on && (sort.desc ? <ArrowDownIcon className="size-3" /> : <ArrowUpIcon className="size-3" />)}
        </button>
      </th>
    );
  };

  return (
    <div className="flex flex-col">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-background/95 text-xs text-muted-foreground backdrop-blur">
            <tr className="border-b">
              <th className="sticky left-0 z-10 bg-background px-3 py-2.5 text-left font-medium">Company</th>
              {score && head("score", "Score")}
              {columns.map((c) => head(c.id, c.label, c.about))}
            </tr>
          </thead>
          <tbody>
            {sorted.slice(0, shown).map((r) => (
              <tr key={r.symbol} className="group border-b border-border/50 transition-colors hover:bg-muted/40">
                <td className="sticky left-0 z-10 w-36 max-w-36 bg-background px-3 py-2 transition-colors group-hover:bg-[color-mix(in_oklch,var(--background),var(--muted)_40%)] sm:w-auto sm:max-w-64">
                  <Link href={`/stock/${r.symbol}`} className="flex flex-col">
                    <span className="font-medium group-hover:text-primary">{r.symbol}</span>
                    {companyName(r.symbol, r.name) && <span className="truncate text-xs text-muted-foreground">{r.name}</span>}
                  </Link>
                </td>
                {score && <td className="tabular px-3 py-2 text-right font-mono">{byUnit(r.score ?? null, "number")}</td>}
                {columns.map((c) => (
                  <td key={c.id} className="tabular px-3 py-2 text-right font-mono whitespace-nowrap">
                    {c.signed ? <Change value={r.values[c.id]} digits={1} /> : byUnit(r.values[c.id], c.unit)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sorted.length > shown && (
        <Button variant="ghost" className="mt-2 self-center text-muted-foreground" onClick={() => setShown((s) => s + PAGE)}>
          Show {Math.min(PAGE, sorted.length - shown)} more
        </Button>
      )}
    </div>
  );
}
