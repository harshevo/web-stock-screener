import { ArrowUpRightIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BarList } from "@/components/charts/bar-list";
import { PriceChart } from "@/components/charts/price-chart";
import { DeferredResultsChart } from "@/components/charts/deferred-results-chart";
import type { Period } from "@/components/charts/results-chart";
import { Change } from "@/components/change";
import { Page, Panel, Section } from "@/components/section";
import { Stat } from "@/components/stat";
import { Skeleton } from "@/components/ui/skeleton";
import { getBars, getStock } from "@/lib/data";
import { addDays, dayLabel, istDay, shortDate } from "@/lib/dates";
import { crore, isNum, price, ratio } from "@/lib/format";
import { getNews } from "@/lib/news";
import type { Num, StockDetail } from "@/lib/types";

export async function generateMetadata(props: PageProps<"/stock/[symbol]">): Promise<Metadata> {
  const { symbol } = await props.params;
  return { title: decodeURIComponent(symbol).toUpperCase() };
}

export default function StockPage(props: PageProps<"/stock/[symbol]">) {
  return (
    <Page>
      <Suspense fallback={<StockSkeleton />}>
        <Stock params={props.params} />
      </Suspense>
    </Page>
  );
}

const pctOf = (v: Num) => (isNum(v) ? `${v.toFixed(1)}%` : "—");

/** Periods oldest first, labelled by how far back they are; trailing empty ones dropped. */
function periods(s: StockDetail, freq: "q" | "y"): Period[] {
  const sales = s.history?.sales?.[freq] ?? [];
  const profit = s.history?.pat?.[freq] ?? [];
  const unit = freq === "q" ? "Q" : "Y";
  return sales
    .map((v, i) => ({ label: i === 0 ? "Latest" : `−${i}${unit}`, sales: v, profit: profit[i] || null }))
    .filter((p) => isNum(p.sales) || isNum(p.profit))
    .reverse();
}

async function Stock({ params }: { params: PageProps<"/stock/[symbol]">["params"] }) {
  const { symbol } = await params;
  const sym = decodeURIComponent(symbol).toUpperCase();
  const [s, bars] = await Promise.all([getStock(sym), getBars(sym)]);
  if (!s) notFound();
  const m = s.metrics;

  const lo = m.low_52w ?? 0;
  const hi = m.high_52w ?? 0;
  const at = hi > lo && isNum(m.close) ? ((m.close - lo) / (hi - lo)) * 100 : null;

  const promoter = m.promoter ?? 0;
  const fii = m.fii ?? 0;
  const dii = m.dii ?? 0;
  const holders = [
    { label: "Promoters", value: promoter, color: "var(--chart-1)" },
    { label: "FII", value: fii, color: "var(--chart-2)" },
    { label: "DII", value: dii, color: "var(--chart-3)" },
    { label: "Public", value: Math.max(0, 100 - promoter - fii - dii), color: "var(--subtle)" },
  ];
  const hasHolding = isNum(m.promoter);

  const quarters = periods(s, "q");
  const years = periods(s, "y");

  return (
    <div className="flex flex-col gap-12">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-xs text-muted-foreground">
            {[s.sector, s.cap && `${s.cap} cap`].filter(Boolean).join(" · ")}
          </span>
          <h1 className="text-3xl font-semibold tracking-tight">{s.symbol}</h1>
          <span className="truncate text-sm text-muted-foreground">{s.name}</span>
          <Due s={s} />
        </div>
        <div className="flex items-baseline gap-3">
          <span className="tabular font-mono text-3xl font-medium">{price(m.close)}</span>
          <Change value={m.change_pct} className="text-sm" />
        </div>
      </header>

      <Panel className="p-4">{bars.length > 1 ? <PriceChart bars={bars} /> : <p className="py-24 text-center text-sm text-muted-foreground">No price history</p>}</Panel>

      <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
        <Stat label="Market cap" value={crore(m.market_cap)} />
        <Stat label="P/E" value={ratio(m.pe)} />
        <Stat label="P/B" value={ratio(m.pb)} />
        <Stat label="Dividend yield" value={pctOf(m.dividend_yield)} />
        <Stat label="ROCE" value={pctOf(m.roce)} />
        <Stat label="ROE" value={pctOf(m.roe)} />
        <Stat label="Operating margin" value={pctOf(m.opm)} />
        <Stat label="Debt / equity" value={ratio(m.debt_equity, 2)} />
      </div>

      {at !== null && (
        <Section title="52-week range">
          <div className="flex items-center gap-4">
            <span className="tabular font-mono text-xs text-muted-foreground">{price(lo)}</span>
            <div className="relative h-1.5 flex-1 rounded-full bg-[linear-gradient(90deg_in_oklch,var(--down),var(--muted),var(--up))]">
              <div className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-foreground" style={{ left: `${at}%` }} />
            </div>
            <span className="tabular font-mono text-xs text-muted-foreground">{price(hi)}</span>
          </div>
        </Section>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Panel className="p-4">
          <Section title="Quarterly sales and profit">
            {quarters.length ? <DeferredResultsChart periods={quarters} /> : <p className="text-sm text-muted-foreground">No results filed</p>}
          </Section>
        </Panel>
        <Panel className="flex flex-col gap-8 p-4">
          {hasHolding && (
            <Section title="Shareholding">
              <div className="flex h-2.5 overflow-hidden rounded-full">
                {holders.map((h) => (
                  <div key={h.label} style={{ width: `${h.value}%`, background: h.color }} />
                ))}
              </div>
              <ul className="grid grid-cols-2 gap-2 text-xs">
                {holders.map((h) => (
                  <li key={h.label} className="flex items-center gap-2">
                    <span className="size-2 rounded-full" style={{ background: h.color }} />
                    <span className="text-muted-foreground">{h.label}</span>
                    <span className="tabular ml-auto font-mono">{h.value.toFixed(1)}%</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}
          <Section title="Scores">
            <BarList
              max={100}
              items={[
                { label: "Quality", value: m.quality_score ?? 0, display: ratio(m.quality_score, 0) },
                { label: "Value", value: m.value_score ?? 0, display: ratio(m.value_score, 0) },
                { label: "Momentum", value: m.momentum_score ?? 0, display: ratio(m.momentum_score, 0) },
                { label: "Piotroski", value: ((m.piotroski ?? 0) / 9) * 100, display: isNum(m.piotroski) ? `${m.piotroski}/9` : "—" },
              ]}
            />
          </Section>
        </Panel>
      </div>

      {years.length > 1 && (
        <Panel className="p-4">
          <Section title="Yearly sales and profit">
            <DeferredResultsChart periods={years} height={200} />
          </Section>
        </Panel>
      )}

      <Suspense>
        <StockNews symbol={s.symbol} />
      </Suspense>
    </div>
  );
}

/** What the company has coming: its results and its next dividend's ex-date. */
function Due({ s }: { s: StockDetail }) {
  const due = [
    { what: "Results", days: s.metrics.days_to_results },
    { what: "Ex-dividend", days: s.metrics.ex_div_days },
  ].filter((d): d is { what: string; days: number } => isNum(d.days) && d.days >= 0);
  if (due.length === 0) return null;
  return (
    <span className="mt-2 flex flex-wrap gap-1.5">
      {due.map((d) => (
        <span key={d.what} className="flex items-center gap-1.5 rounded-full bg-foreground/[0.06] px-2.5 py-1 text-xs">
          <span className="size-1.5 rounded-full bg-primary" />
          {d.what} · {dayLabel(addDays(s.as_of, d.days), s.as_of)}
        </span>
      ))}
    </span>
  );
}

/** The latest headlines that name the company. */
async function StockNews({ symbol }: { symbol: string }) {
  const news = await getNews();
  const mine = news.stories.filter((n) => n.symbols.includes(symbol));
  if (mine.length === 0) return null;
  return (
    <Section
      title="In the news"
      aside={
        mine.length > 5 && (
          <Link href={`/news?s=${symbol}`} className="text-xs text-muted-foreground hover:text-foreground">
            All {mine.length}
          </Link>
        )
      }
    >
      <ul className="flex flex-col divide-y divide-border/70">
        {mine.slice(0, 5).map((n) => (
          <li key={n.id}>
            <a href={n.url} target="_blank" rel="noreferrer" className="group flex items-baseline justify-between gap-6 py-3">
              <span className="text-sm leading-snug font-medium text-foreground/90 group-hover:text-foreground">
                {n.title}
                <ArrowUpRightIcon className="ml-1 inline size-3.5 -translate-y-px text-subtle opacity-0 transition-opacity group-hover:opacity-100" />
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">{shortDate(istDay(n.at))}</span>
            </a>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function StockSkeleton() {
  return (
    <div className="flex flex-col gap-12">
      <Skeleton className="h-20 w-72" />
      <Skeleton className="h-[420px] rounded-xl" />
      <Skeleton className="h-32 rounded-xl" />
    </div>
  );
}
