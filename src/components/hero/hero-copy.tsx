"use client";

import { useState } from "react";
import { PauseIcon, PlayIcon } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { FormulaBar, type MetricName } from "@/components/formula-bar";
import { HeroBackground } from "@/components/hero/hero-background";

// typed into the empty search bar in turn; each one matches stocks today
const EXAMPLES = [
  "roce > 20 and market_cap > 5000cr",
  "close > ema_200 and rsi_14 < 40",
  "roce > 25 and debt_equity < 0.5",
  "dividend_yield > 3 and roe > 15",
  "piotroski >= 8",
];

/**
 * The home page's first screen: what the site is, the formula to try it and
 * the figures behind it, over the live chart. The words enter
 * once on load (CSS, so they show without script); the chart, the typed
 * examples and the bar's light hold still under the pause button.
 */
export function Hero({
  companies,
  metrics,
  asOf,
}: {
  companies: number;
  metrics: MetricName[];
  asOf: string | null;
}) {
  const [paused, setPaused] = useState(false);
  const still = useReducedMotion() ?? false;
  const count = companies.toLocaleString("en-IN");
  return (
    <section
      id="hero"
      data-paused={paused || undefined}
      className="screen relative isolate flex flex-col justify-center"
      style={{
        paddingTop: "calc(4.25rem + 24px)",
        paddingBottom: "clamp(140px, 24svh, 260px)",
      }}
    >
      <HeroBackground paused={paused} />
      <div className="wrap relative z-[1]">
        <div
          data-enter
          className="hero-text enter flex flex-col items-center text-center"
        >
          <h1 className="max-w-[16ch] font-serif text-[2.5rem] leading-[1.02] font-normal tracking-[-0.02em] text-balance sm:text-[3.5rem] lg:text-[4rem]">
            Stock screener for{" "}
            <em className="text-gradient pr-[0.08em]">every NSE company</em>
          </h1>

          <p className="mt-4 max-w-xl text-base text-balance text-muted-foreground sm:text-lg">
            Write one rule. Get every NSE company that passes it.
          </p>

          <div className="mt-8 w-full max-w-xl">
            <FormulaBar
              size="lg"
              metrics={metrics}
              examples={EXAMPLES}
              paused={paused}
            />
          </div>

          <dl className="mt-10 grid w-full max-w-md grid-cols-3 gap-6">
            {[
              [count, "NSE companies"],
              [String(metrics.length), "metrics each"],
              [
                asOf
                  ? new Date(asOf + "T00:00:00").toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })
                  : "—",
                "last close",
              ],
            ].map(([value, label]) => (
              <div
                key={label}
                className="flex flex-col-reverse gap-1.5 text-center"
              >
                <dt className="text-[13px] whitespace-nowrap text-foreground/75">
                  {label}
                </dt>
                <dd className="font-serif text-2xl leading-none sm:text-[2rem]">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      {!still && (
        <div className="pointer-events-none absolute inset-x-0 bottom-6 z-[1]">
          <div className="wrap flex justify-end">
            <button
              type="button"
              aria-pressed={paused}
              aria-label={paused ? "Play the motion" : "Pause the motion"}
              onClick={() => setPaused((p) => !p)}
              className="pointer-events-auto inline-flex size-11 items-center justify-center rounded-full border border-foreground/15 bg-background/70 text-foreground backdrop-blur-md transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-surface active:scale-[0.97]"
            >
              {paused ? (
                <PlayIcon className="size-4" />
              ) : (
                <PauseIcon className="size-4" />
              )}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
