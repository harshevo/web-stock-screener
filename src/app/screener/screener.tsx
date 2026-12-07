"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { BarList } from "@/components/charts/bar-list";
import { NearViewport } from "@/components/charts/near-viewport";
import { DEFAULT_FORMULA, FormulaBar } from "@/components/formula-bar";
import { Panel, Section } from "@/components/section";
import { Stat } from "@/components/stat";
import { StockTable, columnsFor } from "@/components/stock-table";
import { Skeleton } from "@/components/ui/skeleton";
import { crore, pct, ratio, tone } from "@/lib/format";
import type { Metric, Preset, ScreenAnswer, StockRow } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";

const BASE = ["close", "change_pct", "market_cap", "pe", "roce", "ret_1y"];
const MAX_EXTRA = 4;
const ScatterMap = dynamic(() => import("@/components/charts/scatter-map").then((module) => module.ScatterMap), { ssr: false });

function median(rows: StockRow[], id: string) {
  const v = rows.map((r) => r.values[id]).filter((x): x is number => x !== null && Number.isFinite(x)).sort((a, b) => a - b);
  return v.length ? v[Math.floor(v.length / 2)] : null;
}

/** Metric ids the formula names, beyond the base columns, so the table shows what was screened on. */
function named(formula: string, shown: Set<string>) {
  const seen = new Set<string>();
  for (const word of formula.match(/[a-z_][a-z0-9_]*/g) ?? []) if (shown.has(word) && !BASE.includes(word)) seen.add(word);
  return [...seen].slice(0, MAX_EXTRA);
}

export function Screener({ presets, metrics }: { presets: Preset[]; metrics: Metric[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const presetId = params.get("preset");
  const preset = presets.find((p) => p.id === presetId);
  const formula = preset?.formula ?? params.get("f") ?? DEFAULT_FORMULA;

  // flags (yes/no) are filters, not figures worth a column
  const ids = useMemo(() => new Set(metrics.filter((m) => m.unit !== "flag").map((m) => m.id)), [metrics]);
  const names = useMemo(() => metrics.map(({ id, name }) => ({ id, name })), [metrics]);
  const fieldIds = useMemo(() => [...BASE, ...named(formula, ids)], [formula, ids]);
  const columns = useMemo(() => columnsFor(fieldIds, metrics), [fieldIds, metrics]);

  const { data, error, loading } = useApi<ScreenAnswer>(
    `screen?formula=${encodeURIComponent(formula)}&fields=${fieldIds.join(",")}&limit=1000`,
  );
  // an error belongs to the formula only while it is the one shown
  const result = data && data.formula === formula ? data : null;
  const rows = useMemo(() => result?.stocks ?? [], [result]);

  const run = (f: string) => router.replace(`${path}?f=${encodeURIComponent(f)}`, { scroll: false });
  const pick = (p: Preset) => router.replace(`${path}?preset=${p.id}`, { scroll: false });

  const sectors = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of rows) counts.set(r.sector ?? "Other", (counts.get(r.sector ?? "Other") ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [rows]);

  const totalCap = rows.reduce((s, r) => s + (r.values.market_cap ?? 0), 0);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <FormulaBar value={formula} onRun={run} busy={loading} invalid={!!error && !loading} metrics={names} />
        {error && !loading && <p className="px-1 font-mono text-xs text-destructive">{error}</p>}
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {presets.map((p) => (
            <button
              key={p.id}
              title={p.idea}
              onClick={() => pick(p)}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-xs whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
                p.id === presetId && "border-primary/60 bg-primary/10 text-foreground",
              )}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {!result && loading ? (
        <ScreenerSkeleton />
      ) : result ? (
        <>
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            <Stat label="Matches" value={result.matched.toLocaleString("en-IN")} sub={<span className="text-muted-foreground">{result.micros} µs</span>} />
            <Stat label="Median P/E" value={ratio(median(rows, "pe"))} />
            <Stat label="Median ROCE" value={pct(median(rows, "roce")).replace("+", "")} />
            <Stat label="Median 1Y" value={<span className={tone(median(rows, "ret_1y"))}>{pct(median(rows, "ret_1y"))}</span>} sub={<span className="text-muted-foreground">{crore(totalCap)} total</span>} />
          </div>

          {rows.length > 0 && (
            <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
              <Panel className="p-4">
                <Section title="P/E vs ROCE">
                  <NearViewport height={288}>
                    <ScatterMap rows={rows} />
                  </NearViewport>
                </Section>
              </Panel>
              <Panel className="p-4">
                <Section title="Sectors">
                  <BarList items={sectors.map(([label, n]) => ({ label, value: n, display: String(n) }))} />
                </Section>
              </Panel>
            </div>
          )}

          {rows.length > 0 ? (
            <StockTable key={formula} rows={rows} columns={columns} score={result.has_score} />
          ) : (
            <p className="py-16 text-center text-sm text-muted-foreground">No company passes every rule.</p>
          )}
        </>
      ) : null}
    </div>
  );
}

export function ScreenerSkeleton() {
  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-14" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Skeleton className="h-[352px] rounded-xl" />
        <Skeleton className="h-[352px] rounded-xl" />
      </div>
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}
