import type { ReactNode } from "react";
import { crore, pct } from "@/lib/format";
import type { Breadth as B, FlowDay } from "@/lib/types";
import { cn } from "@/lib/utils";

/** The day's mood from the share of risers among stocks that moved. */
function mood(up: number, down: number): { label: string; side: "up" | "down" | "flat" } {
  if (!up && !down) return { label: "Unchanged", side: "flat" };
  const r = up / (up + down);
  if (r >= 0.6) return { label: "Broad buying", side: "up" };
  if (r >= 0.52) return { label: "Buyers ahead", side: "up" };
  if (r > 0.48) return { label: "Evenly split", side: "flat" };
  if (r > 0.4) return { label: "Sellers ahead", side: "down" };
  return { label: "Broad selling", side: "down" };
}

const TONE = { up: "text-up", down: "text-down", flat: "text-muted-foreground" };
const DOT = { up: "bg-up", down: "bg-down", flat: "bg-muted-foreground" };

/** Risers against fallers as a tug of war: the counts at either end, the split between. */
export function BreadthBar({ b }: { b: B }) {
  const total = b.advancers + b.decliners + b.unchanged || 1;
  const [up, flat, down] = [b.advancers, b.unchanged, b.decliners].map((n) => (n / total) * 100);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-4">
        <Count n={b.advancers} label="rising" className="text-up" />
        <Count n={b.decliners} label="falling" className="items-end text-down" />
      </div>
      <svg
        className="h-3 w-full rounded-sm [mask-image:repeating-linear-gradient(90deg,black_0_6px,transparent_6px_8px)]"
        role="img"
        aria-label={`${b.advancers} rising, ${b.unchanged} unchanged, ${b.decliners} falling`}
      >
        <rect width={up + "%"} height="100%" fill="var(--up)" />
        <rect x={up + "%"} width={flat + "%"} height="100%" fill="var(--subtle)" />
        <rect x={up + flat + "%"} width={down + "%"} height="100%" fill="var(--down)" />
      </svg>
      <div className="tabular flex flex-wrap justify-between gap-1 font-mono text-[11px] sm:text-xs text-muted-foreground">
        <span>{up.toFixed(0)}%</span>
        <span>
          {b.unchanged.toLocaleString("en-IN")} flat · median {pct(b.median_change)}
        </span>
        <span>{down.toFixed(0)}%</span>
      </div>
    </div>
  );
}

function Count({ n, label, className }: { n: number; label: string; className?: string }) {
  return (
    <span className={cn("flex flex-col", className)}>
      <span className="tabular text-2xl font-semibold tracking-tight sm:text-[2rem]">{n.toLocaleString("en-IN")}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </span>
  );
}

/** One column of the lower row: a small label, then its picture. */
function Cell({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("panel flex min-w-0 flex-col justify-between gap-4 p-3.5 sm:p-5 lg:p-6", className)}>
      <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

/** A share as a bar, with a tick at the halfway mark it is read against. */
function ShareBar({ value }: { value: number }) {
  return (
    <div className="relative h-1.5 rounded-full bg-foreground/10">
      <div
        className={cn("h-full rounded-full", value >= 50 ? "bg-up" : "bg-down")}
        style={{ width: `${Math.min(100, value)}%` }}
      />
      <div className="absolute -top-1 left-1/2 h-3.5 w-px bg-foreground/40" />
    </div>
  );
}

/** One institution's net money: a bar from the centre, left for selling, right for buying. */
function FlowRow({
  who,
  net,
  max,
  streak,
}: {
  who: string;
  net: number | null | undefined;
  max: number;
  streak: number;
}) {
  const v = net ?? 0;
  const w = max ? (Math.abs(v) / max) * 50 : 0;
  const days = Math.abs(streak);
  return (
    <div className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-3">
      <span className="text-sm font-medium">{who}</span>
      <div className="relative h-1.5 rounded-full bg-foreground/10">
        <div
          className={cn("absolute inset-y-0 rounded-full", v >= 0 ? "left-1/2 bg-up" : "right-1/2 bg-down")}
          style={{ width: `${w}%` }}
        />
        <div className="absolute -top-1 left-1/2 h-3.5 w-px bg-foreground/40" />
      </div>
      <span className="flex flex-col items-end">
        <span className={cn("tabular font-mono text-sm", v >= 0 ? "text-up" : "text-down")}>
          {v > 0 ? "+" : ""}
          {crore(net)}
        </span>
        {days > 0 && (
          <span className="text-[11px] text-muted-foreground">
            {streak > 0 ? "buying" : "selling"} {days} {days === 1 ? "day" : "days"}
          </span>
        )}
      </span>
    </div>
  );
}

/**
 * The day at a glance, in one panel: the mood and the split of risers to
 * fallers on top; below, new highs against new lows, how many stocks hold
 * above their long average, and what the institutions did with their money.
 */
export function DaySummary({
  b,
  flows,
  streaks,
}: {
  b: B;
  flows: FlowDay | null;
  streaks?: { fii: number; dii: number };
}) {
  const m = mood(b.advancers, b.decliners);
  const hl = b.new_highs + b.new_lows || 1;
  const max = Math.max(Math.abs(flows?.fii_net ?? 0), Math.abs(flows?.dii_net ?? 0));
  return (
    <div className="flex flex-col gap-3">
      <div className="panel flex flex-col gap-3 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Market breadth</h3>
          <span
            className={cn(
              "inline-flex w-fit items-center gap-2 rounded-full bg-foreground/[0.05] px-3 py-1 text-xs font-medium",
              TONE[m.side],
            )}
          >
            <span className={cn("size-1.5 rounded-full", DOT[m.side])} />
            {m.label}
          </span>
        </div>
        <BreadthBar b={b} />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Cell label="52-week highs vs lows">
          <div className="flex flex-wrap items-baseline justify-between gap-x-1">
            <span className="tabular text-2xl font-semibold text-up">{b.new_highs}</span>
            <span className="tabular text-2xl font-semibold text-down">{b.new_lows}</span>
          </div>
          <div className="flex h-1.5 gap-1">
            <div className="rounded-full bg-up" style={{ width: `${(b.new_highs / hl) * 100}%` }} />
            <div className="rounded-full bg-down" style={{ width: `${(b.new_lows / hl) * 100}%` }} />
          </div>
        </Cell>

        <Cell label="Above 200-day EMA">
          <div className="flex flex-wrap items-baseline justify-between gap-x-1">
            <span className="tabular text-xl font-semibold sm:text-2xl">{b.above_ema_200.toFixed(0)}%</span>
            <span className="tabular font-mono text-xs text-muted-foreground">50d {b.above_ema_50.toFixed(0)}%</span>
          </div>
          <ShareBar value={b.above_ema_200} />
        </Cell>

        <Cell label="Net institutional flows" className="max-md:col-span-2">
          {flows ? (
            <div className="flex flex-col gap-3">
              <FlowRow who="FII" net={flows.fii_net} max={max} streak={streaks?.fii ?? 0} />
              <FlowRow who="DII" net={flows.dii_net} max={max} streak={streaks?.dii ?? 0} />
            </div>
          ) : (
            <span className="text-sm text-muted-foreground">No figures yet</span>
          )}
        </Cell>
      </div>
    </div>
  );
}
