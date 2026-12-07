"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { FormulaBar, type MetricName } from "@/components/formula-bar";
import type { Preset } from "@/lib/types";

// typed into the empty search bar in turn; each one matches stocks today
const EXAMPLES = [
  "roce > 20 and pe < 25 and market_cap > 5000cr",
  "close > ema_200 and rsi_14 < 40",
  "roce > 25 and debt_equity < 0.5",
  "dividend_yield > 3 and roe > 15",
  "piotroski >= 8",
];

const rise = {
  hidden: { opacity: 0, y: 24, filter: "blur(8px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] as const } },
};

export function HeroCopy({ companies, metrics, asOf, presets }: { companies: number; metrics: MetricName[]; asOf: string | null; presets: Preset[] }) {
  const still = useReducedMotion();
  return (
    <motion.div
      initial={still ? false : "hidden"}
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } } }}
      className="flex w-full max-w-3xl flex-col items-center text-center"
    >
      {/* sizes and gaps step by the golden ratio: 88 / 34 / 20 px type, 21 / 34 / 55 px space */}
      <motion.h1 variants={rise} className="font-serif text-[3.4rem] leading-[0.95] font-normal tracking-[-0.02em] text-balance sm:text-[5.5rem]">
        Screen the market <em className="text-gradient pr-[0.08em]">like a quant.</em>
      </motion.h1>

      <motion.p variants={rise} className="mt-5 max-w-2xl text-lg text-balance text-muted-foreground sm:text-xl">
        Write one rule. Get every NSE stock that passes, in microseconds.
      </motion.p>

      <motion.div variants={rise} className="mt-9 w-full max-w-2xl">
        <FormulaBar size="lg" metrics={metrics} examples={EXAMPLES} />
      </motion.div>

      <motion.div variants={rise} className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <span className="mr-1 text-xs text-subtle">Try</span>
        {presets.map((p) => (
          <Link
            key={p.id}
            href={`/screener?preset=${p.id}`}
            title={p.idea}
            className="rounded-full border border-foreground/10 bg-background/60 px-3.5 py-1.5 text-[13px] text-foreground/80 backdrop-blur transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
          >
            {p.name}
          </Link>
        ))}
      </motion.div>

      <motion.dl variants={rise} className="mt-12 grid grid-cols-3 divide-x divide-foreground/10">
        {[
          [companies.toLocaleString("en-IN"), "NSE companies"],
          [String(metrics.length), "metrics each"],
          [asOf ? new Date(asOf + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—", "last close"],
        ].map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse items-center gap-1.5 px-3 sm:px-10">
            <dt className="text-xs whitespace-nowrap text-muted-foreground">{label}</dt>
            <dd className="font-serif text-3xl leading-none sm:text-[2.125rem]">{value}</dd>
          </div>
        ))}
      </motion.dl>
    </motion.div>
  );
}
