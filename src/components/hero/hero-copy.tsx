import Link from "next/link";
import { Suspense } from "react";
import { FormulaBar, type MetricName } from "@/components/formula-bar";
import { IndexChart } from "./index-chart";
import { getCloses, HEADLINE_INDICES } from "@/lib/data";

async function MarketHistory() {
  const series = await Promise.all(
    HEADLINE_INDICES.map(async (name) => {
      const history = await getCloses(name, 270);
      return {
        name,
        points: history.map(
          ({ date, open, high, low, close, turnover_cr }) => [date, close, turnover_cr, open, high, low] as const,
        ),
      };
    }),
  );
  const available = series.filter((s) => s.points.length > 1);
  if (!available.length) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
        <p>Index history is unavailable.</p>
        <Link
          href="/market"
          className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-4"
        >
          Open market overview
        </Link>
      </div>
    );
  }
  return <IndexChart series={available} />;
}

export function Hero({ companies, metrics }: { companies: number; metrics: MetricName[] }) {
  return (
    <section id="hero" className="market-hero" data-enter>
      <div className="wrap hero-content">
        <div className="hero-text enter relative z-10 flex flex-col items-center text-center">
          <h1 className="hero-heading font-serif">
            NSE stock <em>screener</em>
          </h1>
          <p className="mt-4 max-w-xl text-base text-balance text-muted-foreground sm:text-lg">
            {companies && metrics.length ? (
              <>
                Filter {companies.toLocaleString("en-IN")} companies using {metrics.length} financial and technical metrics.
              </>
            ) : (
              "Filter companies by valuation, growth and momentum."
            )}
          </p>
          <FormulaBar
            size="lg"
            metrics={metrics}
            className="mt-7 max-w-[37rem] sm:mt-9"
            examples={[
              { label: "High ROCE", formula: "roce > 20 and pe < 25" },
              { label: "Low debt", formula: "debt_equity < 0.5 and roe > 15" },
              { label: "Dividends", formula: "dividend_yield > 3" },
              { label: "Oversold", formula: "rsi_14 < 30" },
            ]}
          />
        </div>
        <Suspense fallback={<div className="flex-1 animate-pulse rounded-2xl bg-muted/40" />}>
          <MarketHistory />
        </Suspense>
      </div>
    </section>
  );
}
