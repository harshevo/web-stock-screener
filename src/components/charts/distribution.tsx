import { crore } from "@/lib/format";
import type { StockRow } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * How the matches' returns spread: a column per band of `step` per cent,
 * losses in the down colour and gains in the up colour, with the ends
 * gathering everything beyond them. The median is marked.
 */
export function ReturnHistogram({ rows, id, step = 10, from = -50, to = 100 }: { rows: StockRow[]; id: string; step?: number; from?: number; to?: number }) {
  const values = rows.map((r) => r.values[id]).filter((v): v is number => v !== null && v !== undefined && Number.isFinite(v));
  if (values.length < 3) return <p className="py-10 text-center text-xs text-muted-foreground">Too few matches with this return</p>;

  const bands = Math.round((to - from) / step);
  const counts = new Array<number>(bands).fill(0);
  for (const v of values) counts[Math.min(bands - 1, Math.max(0, Math.floor((v - from) / step)))] += 1;
  const most = Math.max(...counts);
  const sorted = [...values].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  const at = ((Math.min(to, Math.max(from, median)) - from) / (to - from)) * 100;
  const label = (i: number) => (i === 0 ? `<${from + step}` : i === bands - 1 ? `${to - step}+` : `${from + i * step}`);

  return (
    <div className="flex flex-col gap-2 pt-5">
      <div className="relative flex h-40 items-end gap-[3px]">
        {counts.map((n, i) => (
          <div key={i} className="group relative flex h-full flex-1 items-end" title={`${label(i)}%: ${n}`}>
            <div
              className={cn("w-full rounded-t-[3px] opacity-80 transition-opacity group-hover:opacity-100", from + i * step < 0 ? "bg-down" : "bg-up")}
              style={{ height: `${(n / most) * 100}%`, minHeight: n ? 2 : 0 }}
            />
            {n > 0 && <span className="absolute -top-4 inset-x-0 text-center font-mono text-[10px] text-subtle opacity-0 group-hover:opacity-100">{n}</span>}
          </div>
        ))}
        <span className="pointer-events-none absolute -top-5 bottom-0 z-10 border-l border-dashed border-foreground/50" style={{ left: `${at}%` }}>
          <span className="absolute top-0 left-1.5 font-mono text-[10px] whitespace-nowrap text-muted-foreground">
            median {median > 0 ? "+" : ""}
            {median.toFixed(1)}%
          </span>
        </span>
      </div>
      <div className="flex gap-[3px]">
        {counts.map((_, i) => (
          <span key={i} className="flex-1 text-center font-mono text-[10px] text-subtle">
            {i % 3 === 0 ? label(i) : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

const SIZES = [
  { id: "Large", className: "bg-chart-1" },
  { id: "Mid", className: "bg-chart-3" },
  { id: "Small", className: "bg-chart-2" },
  { id: "Micro", className: "bg-chart-4" },
];

/** How many of the matches are large, mid and small companies, and their share of the matches' value. */
export function SizeMix({ rows }: { rows: StockRow[] }) {
  const by = new Map<string, { n: number; cap: number }>();
  for (const r of rows) {
    const k = r.cap ?? "Other";
    const e = by.get(k) ?? { n: 0, cap: 0 };
    by.set(k, { n: e.n + 1, cap: e.cap + (r.values.market_cap ?? 0) });
  }
  const order = [...SIZES, { id: "Other", className: "bg-subtle" }].filter((s) => by.has(s.id));
  const extra = [...by.keys()].filter((k) => !order.some((s) => s.id === k)).map((id) => ({ id, className: "bg-chart-5" }));
  const all = [...order, ...extra];
  const total = rows.length || 1;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-2.5 overflow-hidden rounded-full bg-muted">
        {all.map((s) => (
          <span key={s.id} className={cn("h-full", s.className)} style={{ width: `${(by.get(s.id)!.n / total) * 100}%` }} title={`${s.id}: ${by.get(s.id)!.n}`} />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
        {all.map((s) => (
          <span key={s.id} className="flex items-center gap-1.5 text-muted-foreground">
            <span className={cn("size-2 rounded-sm", s.className)} />
            {s.id}
            <span className="tabular font-mono text-foreground">{by.get(s.id)!.n}</span>
            <span className="tabular font-mono text-subtle">{crore(by.get(s.id)!.cap)}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
