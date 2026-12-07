"use client";

import { useState } from "react";
import { compact } from "@/lib/format";
import type { OiChain, OiStrike } from "@/lib/types";
import { cn } from "@/lib/utils";

/** A share as a CSS percentage, rounded so the server and the browser print it the same. */
const pc = (n: number) => Math.round(n * 1000) / 1000;

const WINDOW = 13; // strikes each side of the money

const grouped = (v: number) => v.toLocaleString("en-IN", { maximumFractionDigits: 0 });
const signed = (v: number) => `${v > 0 ? "+" : ""}${compact(v)}`;

/** The strikes around the money, widened to take in the walls and max pain when they sit near. */
function around(chain: OiChain) {
  const s = chain.strikes;
  const spot = chain.underlying ?? 0;
  const atm = s.reduce((best, x, i) => (Math.abs(x.strike - spot) < Math.abs(s[best].strike - spot) ? i : best), 0);
  let lo = Math.max(0, atm - WINDOW);
  let hi = Math.min(s.length - 1, atm + WINDOW);
  for (const mark of [chain.call_wall, chain.put_wall, chain.max_pain]) {
    const i = s.findIndex((x) => x.strike === mark);
    if (i >= 0 && Math.abs(i - atm) <= WINDOW + 8) {
      lo = Math.min(lo, i - 1);
      hi = Math.max(hi, i + 1);
    }
  }
  return s.slice(Math.max(0, lo), hi + 1);
}

/**
 * Open interest by strike: puts (green) and calls (red) side by side at each
 * strike, today's spot as a rule between them, max pain marked under its
 * strike. The tallest call is where writers expect a ceiling, the tallest put
 * a floor. Hover a strike for its figures.
 */
export function OiProfile({ chain }: { chain: OiChain }) {
  const rows = around(chain);
  const [hover, setHover] = useState<OiStrike | null>(null);
  const max = Math.max(1, ...rows.map((r) => Math.max(r.call_oi, r.put_oi)));
  const spot = chain.underlying ?? 0;
  // the spot's place between strikes, as a share of the width
  const k = rows.findIndex((r) => r.strike >= spot);
  const spotAt =
    k <= 0 ? (k === 0 ? 0 : 1) : (k - 1 + (spot - rows[k - 1].strike) / (rows[k].strike - rows[k - 1].strike) + 0.5) / rows.length;
  const every = Math.ceil(rows.length / 9);
  const shown = hover ?? null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-5 items-center justify-between gap-4 text-xs">
        <span className="flex items-center gap-4 text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-up" /> Put OI
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-down" /> Call OI
          </span>
        </span>
        {shown && (
          <span className="tabular flex items-center gap-3 font-mono">
            <span className="font-medium">{grouped(shown.strike)}</span>
            <span className="text-up">
              P {compact(shown.put_oi)} <span className="text-muted-foreground">{signed(shown.put_change)}</span>
            </span>
            <span className="text-down">
              C {compact(shown.call_oi)} <span className="text-muted-foreground">{signed(shown.call_change)}</span>
            </span>
          </span>
        )}
      </div>

      <div className="relative" onMouseLeave={() => setHover(null)}>
        <div className="flex h-64 items-end sm:h-72">
          {rows.map((r) => {
            return (
              <div
                key={r.strike}
                onMouseEnter={() => setHover(r)}
                className={cn("flex h-full flex-1 items-end justify-center gap-px rounded-t-md px-px transition-colors", hover?.strike === r.strike && "bg-foreground/[0.05]")}
              >
                <span
                  className={cn("w-full max-w-2.5 rounded-t-[3px] bg-up transition-[height] duration-500", r.strike === chain.put_wall ? "opacity-100" : "opacity-60")}
                  style={{ height: `${pc((r.put_oi / max) * 100)}%` }}
                />
                <span
                  className={cn("w-full max-w-2.5 rounded-t-[3px] bg-down transition-[height] duration-500", r.strike === chain.call_wall ? "opacity-100" : "opacity-60")}
                  style={{ height: `${pc((r.call_oi / max) * 100)}%` }}
                />
              </div>
            );
          })}
        </div>

        {/* the spot */}
        <div className="pointer-events-none absolute inset-y-0 -translate-x-1/2" style={{ left: `${pc(spotAt * 100)}%` }}>
          <div className="h-full border-l border-dashed border-foreground/50" />
          <span className="tabular absolute -top-1 left-1.5 rounded-full bg-foreground px-2 py-0.5 font-mono text-[10px] whitespace-nowrap text-background">
            {grouped(spot)}
          </span>
        </div>
      </div>

      <div className="flex border-t pt-2">
        {rows.map((r, i) => {
          const pain = r.strike === chain.max_pain;
          return (
            <span key={r.strike} className="relative flex flex-1 justify-center">
              {pain ? (
                <span className="tabular absolute flex flex-col items-center font-mono text-[10px] font-medium whitespace-nowrap text-primary">
                  <span className="size-0 border-x-4 border-b-[5px] border-x-transparent border-b-primary" />
                  {grouped(r.strike)}
                </span>
              ) : (
                i % every === 0 &&
                Math.abs(rows.findIndex((x) => x.strike === chain.max_pain) - i) > 1 && (
                  <span className="tabular font-mono text-[10px] text-subtle">{grouped(r.strike)}</span>
                )
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}
