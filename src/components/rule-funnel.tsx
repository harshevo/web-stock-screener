"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronDownIcon, XIcon } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useStored } from "@/lib/stored";
import { cn } from "@/lib/utils";

type Counts = { key: string; universe: number; steps: number[]; without: number[] };

const fmt = (n: number) => n.toLocaleString("en-IN");
const join = (rules: string[]) => rules.map((r) => `(${r})`).join(" and ");

async function matched(formula: string, signal: AbortSignal) {
  const r = await fetch(`/api/vr/screen?formula=${encodeURIComponent(formula)}&fields=close&limit=1`, { signal });
  if (!r.ok) throw new Error("count failed");
  return ((await r.json()) as { matched: number }).matched;
}

async function universe(signal: AbortSignal) {
  const r = await fetch(`/api/vr/stocks?fields=close&limit=1`, { signal });
  if (!r.ok) throw new Error("count failed");
  return ((await r.json()) as { total: number }).total;
}

/**
 * How many companies are left after each rule, in order (the last is the
 * screen's own count), and how many would match with each rule taken out.
 * Each is one count-only run of the screen. Null until the first answer;
 * then the last answer, until the next one arrives.
 */
function useCounts(formula: string, rules: string[], last: number) {
  const [counts, setCounts] = useState<Counts | null>(null);
  const key = JSON.stringify([formula, rules]);

  useEffect(() => {
    const [, rs] = JSON.parse(key) as [string, string[]];
    if (!rs.length) return;
    const ctrl = new AbortController();
    const s = ctrl.signal;
    const all = universe(s);
    Promise.all([
      all,
      Promise.all(rs.slice(0, -1).map((_, i) => matched(join(rs.slice(0, i + 1)), s))),
      rs.length === 1 ? all.then((u) => [u]) : Promise.all(rs.map((_, i) => matched(join(rs.filter((_, j) => j !== i)), s))),
    ])
      .then(([u, steps, without]) => setCounts({ key, universe: u, steps: [...steps, last], without }))
      .catch(() => {});
    return () => ctrl.abort();
  }, [key, last]);

  return counts;
}

/**
 * The formula with one top-level rule taken out (and the `and` joining it),
 * or null when it cannot be found as written.
 */
export function withoutRule(formula: string, rule: string) {
  const at = formula.indexOf(rule);
  if (at < 0) return null;
  let before = formula.slice(0, at);
  let after = formula.slice(at + rule.length);
  if (/\(\s*$/.test(before) && /^\s*\)/.test(after)) {
    before = before.replace(/\(\s*$/, "");
    after = after.replace(/^\s*\)/, "");
  }
  if (/\band\s*$/i.test(before)) before = before.replace(/\s*\band\s*$/i, " ");
  else after = after.replace(/^\s*and\b\s*/i, " ");
  return (before + after).replace(/\s+/g, " ").trim() || null;
}

/**
 * The screen as a funnel: every company, then what each rule leaves, with a
 * bar for the share of the step before it that the rule keeps. "Without"
 * shows how many more would match with that rule gone; the rule that holds
 * back the most is marked. × runs the screen without it.
 */
export function RuleFunnel({
  formula,
  rules,
  matched: last,
  kept,
  onRun,
}: {
  formula: string;
  rules: string[];
  /** The screen's count with every rule. */
  matched: number;
  /** What a `limit` leaves of it, when one does. */
  kept: number;
  onRun: (formula: string) => void;
}) {
  const [open, setOpen] = useStored("screener.funnel", true);
  const counts = useCounts(formula, rules, last);
  const fresh = counts?.key === JSON.stringify([formula, rules]);
  // last answer's numbers only while they line up with these rules
  const c = counts && counts.steps.length === rules.length ? counts : null;

  if (!rules.length) return null;

  const gains = c ? c.without.map((w) => w - last) : [];
  const top = gains.length ? Math.max(...gains) : 0;
  const neck = top > 0 && rules.length > 1 ? gains.indexOf(top) : -1;

  return (
    <section className="flex flex-col gap-2">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex h-8 items-center gap-2 self-start text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        Funnel
        <ChevronDownIcon className={cn("size-4 transition-transform duration-200", !open && "-rotate-90")} />
        {!open && c && (
          <span className="font-mono text-xs font-normal text-subtle tabular">
            {fmt(c.universe)} → {fmt(last)}
          </span>
        )}
      </button>

      {open && (
        <div className={cn("flex flex-col transition-opacity duration-200", !fresh && "opacity-60")}>
          <div className="grid grid-cols-[minmax(0,1fr)_72px_28px] items-center gap-x-4 px-2 pb-1 text-[11px] font-medium tracking-wide text-subtle uppercase sm:grid-cols-[minmax(0,1fr)_minmax(96px,200px)_72px_88px_28px]">
            <span>Rule</span>
            <span className="max-sm:hidden" />
            <span className="text-right">Left</span>
            <span className="text-right max-sm:hidden">Without</span>
            <span />
          </div>

          <Row label="All companies" muted left={c?.universe} share={1} />
          {rules.map((rule, i) => {
            const prev = i === 0 ? c?.universe : c?.steps[i - 1];
            const left = c?.steps[i];
            const drop = withoutRule(formula, rule);
            return (
              <Row
                key={rule}
                label={<span className="font-mono text-[13px]">{rule}</span>}
                title={rule}
                left={left}
                share={prev && left !== undefined ? left / prev : undefined}
                gain={c ? gains[i] : undefined}
                neck={i === neck}
                onDrop={rules.length > 1 && drop ? () => onRun(drop) : undefined}
              />
            );
          })}
          {kept < last && <Row label={`Top ${fmt(kept)}`} muted left={kept} share={kept / last} />}
        </div>
      )}
    </section>
  );
}

function Row({
  label,
  title,
  left,
  share,
  gain,
  neck,
  muted,
  onDrop,
}: {
  label: ReactNode;
  title?: string;
  left?: number;
  share?: number;
  gain?: number;
  neck?: boolean;
  muted?: boolean;
  onDrop?: () => void;
}) {
  return (
    <div className="group grid min-h-9 grid-cols-[minmax(0,1fr)_72px_28px] items-center gap-x-4 rounded-lg px-2 transition-colors hover:bg-foreground/[0.03] sm:grid-cols-[minmax(0,1fr)_minmax(96px,200px)_72px_88px_28px]">
      <span title={title} className={cn("flex min-w-0 items-center gap-2 truncate text-sm", muted ? "text-muted-foreground" : "text-foreground")}>
        {neck && <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />}
        <span className="truncate">{label}</span>
      </span>

      <span className="relative h-1.5 overflow-hidden rounded-full bg-foreground/[0.07] max-sm:hidden">
        {share !== undefined && (
          <span
            className={cn("absolute inset-y-0 left-0 rounded-full transition-[width] duration-500 ease-out", muted ? "bg-foreground/25" : "bg-primary")}
            style={{ width: `${Math.max(share * 100, share > 0 ? 1.5 : 0)}%` }}
          />
        )}
      </span>

      <span className="text-right font-mono text-sm tabular">{left === undefined ? <Dash /> : fmt(left)}</span>

      <span className="text-right font-mono text-xs tabular max-sm:hidden">
        {gain === undefined ? (
          muted ? null : <Dash />
        ) : neck ? (
          <Tooltip>
            <TooltipTrigger render={<span className="cursor-default text-primary" />}>+{fmt(gain)}</TooltipTrigger>
            <TooltipContent>Holds back the most</TooltipContent>
          </Tooltip>
        ) : (
          <span className="text-subtle">{gain > 0 ? `+${fmt(gain)}` : "0"}</span>
        )}
      </span>

      <span className="flex justify-end">
        {onDrop && (
          <button
            onClick={onDrop}
            aria-label={`Run without ${title}`}
            title="Run without this rule"
            className="grid size-7 place-items-center rounded-md text-subtle opacity-0 transition-opacity group-hover:opacity-100 hover:bg-foreground/5 hover:text-foreground focus-visible:opacity-100 max-sm:opacity-100"
          >
            <XIcon className="size-3.5" />
          </button>
        )}
      </span>
    </div>
  );
}

function Dash() {
  return <span className="inline-block h-3 w-8 animate-pulse rounded bg-foreground/[0.07] align-middle" />;
}
