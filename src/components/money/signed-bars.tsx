import { crore } from "@/lib/format";

const inr0 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
/** ₹ crore without the unit: 12,923 or 1.2L. */
const short = (v: number) => (Math.abs(v) >= 100_000 ? `${(v / 100_000).toFixed(1)}L` : inr0.format(v));
import { cn } from "@/lib/utils";

export type Series = { name: string; values: number[]; className: string };

/**
 * Columns of signed money around a zero line, one group per label, one bar
 * per series: buying rises above the line, selling hangs below it. Plain
 * HTML, so it sizes with its box and needs no script.
 */
export function SignedBars({ labels, series, height = 180, every = 1 }: { labels: string[]; series: Series[]; height?: number; every?: number }) {
  const all = series.flatMap((s) => s.values.filter(Number.isFinite));
  const top = Math.max(0, ...all);
  const bottom = Math.max(0, ...all.map((v) => -v));
  const span = top + bottom || 1;
  const zero = (top / span) * 100;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        {series.map((s) => (
          <span key={s.name} className="flex items-center gap-1.5">
            <span className={cn("size-2 rounded-sm", s.className)} />
            {s.name}
          </span>
        ))}
      </div>
      <div className="relative flex gap-[3px]" style={{ height }}>
        <span className="absolute inset-x-0 border-t border-dashed border-foreground/15" style={{ top: `${zero}%` }} />
        {labels.map((label, i) => (
          <div key={label + i} className="group relative flex min-w-0 flex-1 justify-center gap-px">
            {series.map((s) => {
              const v = s.values[i];
              if (!Number.isFinite(v)) return <span key={s.name} className="flex-1" />;
              const h = (Math.abs(v) / span) * 100;
              return (
                <span key={s.name} className="relative max-w-6 flex-1">
                  <span
                    title={`${s.name} ${label}: ${crore(v)}`}
                    className={cn("absolute inset-x-0 rounded-[2px] opacity-85 transition-opacity group-hover:opacity-100", s.className)}
                    style={v >= 0 ? { bottom: `${100 - zero}%`, height: `${Math.max(h, 0.6)}%` } : { top: `${zero}%`, height: `${Math.max(h, 0.6)}%` }}
                  />
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex gap-[3px]">
        {labels.map((label, i) => (
          <span key={label + i} className="min-w-0 flex-1 overflow-visible text-center font-mono text-[10px] whitespace-nowrap text-subtle">
            {i % every === 0 ? label : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Rows of signed figures, each drawn as a bar from a centre line: right for
 * money in, left for money out, on one scale per column so rows compare.
 */
export function DivergeTable({
  rows,
  columns,
}: {
  rows: { label: string; values: number[] }[];
  columns: { name: string }[];
}) {
  const max = columns.map((_, c) => Math.max(1, ...rows.map((r) => Math.abs(r.values[c] ?? 0))));
  const grid = { gridTemplateColumns: `minmax(120px,1.1fr) repeat(${columns.length}, minmax(0,1fr))` };
  return (
    <div className="flex flex-col">
      <div className="grid items-center gap-x-6 px-2 pb-2 text-[11px] font-medium tracking-wide text-subtle uppercase" style={grid}>
        <span>
          Sector <span className="tracking-normal normal-case">· ₹ Cr</span>
        </span>
        {columns.map((c) => (
          <span key={c.name} className="text-center">
            {c.name}
          </span>
        ))}
      </div>
      {rows.map((r) => (
        <div key={r.label} className="grid min-h-9 items-center gap-x-6 rounded-lg px-2 transition-colors hover:bg-foreground/[0.03]" style={grid}>
          <span className="truncate text-sm" title={r.label}>
            {r.label}
          </span>
          {columns.map((c, i) => {
            const v = r.values[i] ?? 0;
            const w = (Math.abs(v) / max[i]) * 50;
            return (
              <span key={c.name} className="relative flex h-6 items-center" title={`${c.name}: ${crore(v)}`}>
                <span className="absolute inset-y-1 left-1/2 w-px bg-foreground/15" />
                <span
                  className={cn("absolute h-2.5 rounded-[2px]", v >= 0 ? "bg-up/80" : "bg-down/80")}
                  style={v >= 0 ? { left: "50%", width: `${w}%` } : { right: "50%", width: `${w}%` }}
                />
                <span className={cn("tabular relative z-10 w-full font-mono text-[11px] whitespace-nowrap", v >= 0 ? "pr-[52%] text-right" : "pl-[52%] text-left", "max-sm:hidden")}>
                  {Math.abs(v) >= 1 ? short(v) : ""}
                </span>
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}
