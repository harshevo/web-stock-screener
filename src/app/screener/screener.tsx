"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PanelLeftIcon } from "lucide-react";
import { BarList } from "@/components/charts/bar-list";
import { ReturnHistogram, SizeMix } from "@/components/charts/distribution";
import { NearViewport } from "@/components/charts/near-viewport";
import { DEFAULT_FORMULA, FormulaBar } from "@/components/formula-bar";
import { RuleFunnel } from "@/components/rule-funnel";
import { Panel, Section } from "@/components/section";
import { Stat } from "@/components/stat";
import { StockTable, columnsFor } from "@/components/stock-table";
import { Skeleton } from "@/components/ui/skeleton";
import { crore, pct, ratio, tone } from "@/lib/format";
import type { Metric, Preset, ScreenAnswer, StockRow } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useStored } from "@/lib/stored";
import { cn } from "@/lib/utils";
import { SaveScreen } from "./save-screen";
import { ScreenerDrawer, ScreenerSidebar, type SavedScreen, type SidebarProps } from "./sidebar";

const BASE = ["close", "change_pct", "market_cap", "pe", "roce", "ret_1y"];
const MAX_EXTRA = 4;
const MAX_RECENT = 8;
/** What the charts read, beyond the table's columns. */
const CHARTED = ["market_cap", "ret_1m", "ret_3m", "ret_1y"];
const SPANS = [
  { id: "ret_1m", label: "1M" },
  { id: "ret_3m", label: "3M" },
  { id: "ret_1y", label: "1Y" },
] as const;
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

  // the scatter's axes, any two figures, kept in this browser
  const [axes, setAxes] = useStored<{ x: string; y: string }>("screener.axes", { x: "pe", y: "roce" });
  const [span, setSpan] = useState<(typeof SPANS)[number]["id"]>("ret_1y");
  const axis = (id: string) => metrics.find((m) => m.id === id) ?? { id, name: id, unit: "number" };
  const fetched = [...new Set([...fieldIds, ...CHARTED, axes.x, axes.y])];

  const { data, error, loading } = useApi<ScreenAnswer>(
    `screen?formula=${encodeURIComponent(formula)}&fields=${fetched.join(",")}&limit=1000`,
  );
  // an error belongs to the formula only while it is the one shown
  const result = data && data.formula === formula ? data : null;
  const rows = useMemo(() => result?.stocks ?? [], [result]);

  const run = (f: string) => router.replace(`${path}?f=${encodeURIComponent(f)}`, { scroll: false });
  const pick = (p: Preset) => router.replace(`${path}?preset=${p.id}`, { scroll: false });

  // the sidebar's lists, kept in this browser
  const [saved, setSaved] = useStored<SavedScreen[]>("screener.saved", []);
  const [recent, setRecent] = useStored<string[]>("screener.recent", []);
  const [drawer, setDrawer] = useState(false);
  const [insert, setInsert] = useState<{ text: string; key: number }>();
  const ran = result?.formula;
  useEffect(() => {
    if (ran) setRecent((r) => [ran, ...r.filter((f) => f !== ran)].slice(0, MAX_RECENT));
  }, [ran, setRecent]);
  const closeDrawer = useCallback(() => setDrawer(false), []);
  const mine = saved.find((s) => s.formula === formula);

  const sidebar: SidebarProps = {
    presets,
    metrics,
    formula,
    presetId,
    saved,
    recent,
    onPreset: pick,
    onRun: run,
    onMetric: (id) => setInsert((i) => ({ text: id, key: (i?.key ?? 0) + 1 })),
    onForget: (id) => setSaved((s) => s.filter((x) => x.id !== id)),
    onClearRecent: () => setRecent([]),
  };

  const sectors = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of rows) counts.set(r.sector ?? "Other", (counts.get(r.sector ?? "Other") ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [rows]);

  const totalCap = rows.reduce((s, r) => s + (r.values.market_cap ?? 0), 0);

  return (
    <div className="grid gap-6 transition-[grid-template-columns] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:grid-cols-[280px_minmax(0,1fr)] lg:folded:grid-cols-[64px_minmax(0,1fr)]">
      <ScreenerSidebar {...sidebar} />
      <ScreenerDrawer {...sidebar} open={drawer} onClose={closeDrawer} />

      <div className="flex min-w-0 flex-col gap-8">
        <div className="flex flex-col gap-3">
          <div className="flex items-start gap-2">
            <button
              onClick={() => setDrawer(true)}
              aria-label="Screens"
              className="liquid-glass grid size-11 shrink-0 place-items-center rounded-xl text-muted-foreground lg:hidden"
            >
              <PanelLeftIcon className="size-[18px]" />
            </button>
            <FormulaBar value={formula} onRun={run} busy={loading} invalid={!!error && !loading} metrics={names} insert={insert} />
            <SaveScreen
              saved={!!mine}
              suggest={preset?.name ?? `Screen ${saved.length + 1}`}
              onSave={(name) => setSaved((s) => [...s, { id: crypto.randomUUID(), name, formula }])}
              onForget={() => mine && setSaved((s) => s.filter((x) => x.id !== mine.id))}
            />
          </div>
          {error && !loading && <p className="px-1 font-mono text-xs text-destructive">{error}</p>}
          {preset && <p className="px-1 text-sm text-muted-foreground">{preset.idea}</p>}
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

            <RuleFunnel formula={formula} rules={result.rules} matched={result.matched} kept={result.total} onRun={run} />

            {rows.length > 0 && (
              <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
                <Panel className="p-4">
                  <Section
                    title={
                      <span className="flex flex-wrap items-center gap-1.5">
                        <AxisPick metrics={metrics} value={axes.x} onChange={(x) => setAxes({ ...axes, x })} label="Across" />
                        <span className="text-subtle">vs</span>
                        <AxisPick metrics={metrics} value={axes.y} onChange={(y) => setAxes({ ...axes, y })} label="Up" />
                      </span>
                    }
                  >
                    <NearViewport height={288}>
                      <ScatterMap rows={rows} x={axis(axes.x)} y={axis(axes.y)} />
                    </NearViewport>
                  </Section>
                </Panel>
                <Panel className="flex flex-col gap-6 p-4">
                  <Section title="Size">
                    <SizeMix rows={rows} />
                  </Section>
                  <Section title="Sectors">
                    <BarList items={sectors.map(([label, n]) => ({ label, value: n, display: String(n) }))} />
                  </Section>
                </Panel>
              </div>
            )}

            {rows.length > 2 && (
              <Panel className="p-4">
                <Section
                  title="Returns"
                  aside={
                    <div className="inline-flex rounded-lg bg-muted p-[3px] text-xs">
                      {SPANS.map((s) => (
                        <button
                          key={s.id}
                          onClick={() => setSpan(s.id)}
                          aria-pressed={span === s.id}
                          className={cn("rounded-md px-2.5 py-1 font-medium text-muted-foreground transition-colors hover:text-foreground", span === s.id && "bg-background text-foreground shadow-sm")}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  }
                >
                  <ReturnHistogram rows={rows} id={span} step={span === "ret_1m" ? 5 : 10} from={span === "ret_1m" ? -25 : -50} to={span === "ret_1m" ? 50 : 100} />
                </Section>
              </Panel>
            )}

            {rows.length > 0 ? (
              <StockTable key={formula} rows={rows} columns={columns} score={result.has_score} />
            ) : (
              <p className="py-16 text-center text-sm text-muted-foreground">No company passes every rule.</p>
            )}
          </>
        ) : null}
        </div>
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

/** A metric for one of the scatter's axes: every figure but yes/no flags, by group. */
function AxisPick({ metrics, value, onChange, label }: { metrics: Metric[]; value: string; onChange: (id: string) => void; label: string }) {
  const groups = new Map<string, Metric[]>();
  for (const m of metrics) if (m.unit !== "flag") groups.set(m.group, [...(groups.get(m.group) ?? []), m]);
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      className="field-sizing-content max-w-[14rem] cursor-pointer truncate rounded-md bg-transparent py-0.5 pr-1 text-sm font-medium text-foreground outline-none hover:bg-foreground/[0.05] focus-visible:ring-2 focus-visible:ring-ring/40"
    >
      {[...groups.entries()].map(([g, list]) => (
        <optgroup key={g} label={g}>
          {list.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
