import { ArrowUpRightIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Change } from "@/components/change";
import { Page, Section } from "@/components/section";
import { Segmented } from "@/components/segmented";
import { Stat } from "@/components/stat";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionNav } from "@/components/stock/section-nav";
import {
  AboutBlock,
  Block,
  Growth,
  Peers,
  ShareholdingBlock,
} from "@/components/stock/sections";
import { Statement } from "@/components/stock/statement";
import { StockChart } from "@/components/stock/stock-chart";
import {
  getAbout,
  getBars,
  getFinancials,
  getShareholding,
  getStock,
} from "@/lib/data";
import { addDays, dayLabel, istDay, shortDate } from "@/lib/dates";
import { crore, isNum, price, ratio } from "@/lib/format";
import { getNews } from "@/lib/news";
import type { Num, StockDetail } from "@/lib/types";

export async function generateMetadata(
  props: PageProps<"/stock/[symbol]">,
): Promise<Metadata> {
  const { symbol } = await props.params;
  return { title: decodeURIComponent(symbol).toUpperCase() };
}

export default function StockPage(props: PageProps<"/stock/[symbol]">) {
  return (
    <Page>
      <Suspense fallback={<StockSkeleton />}>
        <Stock params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </Page>
  );
}

const pctOf = (v: Num) => (isNum(v) ? `${v.toFixed(1)}%` : "—");

async function Stock({
  params,
  searchParams,
}: {
  params: PageProps<"/stock/[symbol]">["params"];
  searchParams: PageProps<"/stock/[symbol]">["searchParams"];
}) {
  const { symbol } = await params;
  const sp = await searchParams;
  const basis = typeof sp.basis === "string" ? sp.basis : undefined;
  const sym = decodeURIComponent(symbol).toUpperCase();
  const [s, bars, fin, holding, about] = await Promise.all([
    getStock(sym),
    getBars(sym, 1250),
    getFinancials(sym, basis),
    getShareholding(sym),
    getAbout(sym),
  ]);
  if (!s) notFound();
  const m = s.metrics;

  const lo = m.low_52w ?? 0;
  const hi = m.high_52w ?? 0;
  const at =
    hi > lo && isNum(m.close) ? ((m.close - lo) / (hi - lo)) * 100 : null;

  const nav = [
    { id: "chart", label: "Chart" },
    { id: "analysis", label: "Analysis" },
    { id: "peers", label: "Peers" },
    ...(fin
      ? [
          { id: "quarters", label: "Quarters" },
          { id: "profit-loss", label: "Profit & loss" },
          { id: "balance-sheet", label: "Balance sheet" },
          { id: "cash-flow", label: "Cash flow" },
        ]
      : []),
    ...(holding ? [{ id: "shareholding", label: "Shareholding" }] : []),
  ];
  const basisSwitch = fin?.other_basis ? (
    <Segmented
      options={[
        { value: "consolidated", label: "Consolidated" },
        { value: "standalone", label: "Standalone" },
      ]}
      value={fin.basis}
      href={(v) => `/stock/${s.symbol}?basis=${v}`}
    />
  ) : null;
  const unitNote = fin ? (
    <span className="text-xs text-muted-foreground">
      {fin.basis === "consolidated" ? "Consolidated" : "Standalone"} figures in
      ₹ crore
    </span>
  ) : null;

  return (
    <div className="flex flex-col gap-14">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-xs text-muted-foreground">
            {[s.sector, s.cap && `${s.cap} cap`].filter(Boolean).join(" · ")}
          </span>
          <h1 className="text-3xl font-semibold tracking-tight">{s.symbol}</h1>
          <span className="truncate text-sm text-muted-foreground">
            {s.name}
          </span>
          <Due s={s} />
        </div>
        <div className="flex items-baseline gap-3">
          <span className="tabular font-mono text-3xl font-medium">
            {price(m.close)}
          </span>
          <Change value={m.change_pct} className="text-sm" />
        </div>
      </header>
      <div className="grid gap-x-10 gap-y-14 lg:grid-cols-[11.5rem_minmax(0,1fr)]">
        <SectionNav items={nav} />
        <div className="flex min-w-0 flex-col gap-14">
          <Block id="chart" title="Price and valuation">
            <div className="rounded-xl border bg-surface/60 p-4">
              <StockChart symbol={s.symbol} bars={bars} filings={!!fin} />
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
              <Stat label="Market cap" value={crore(m.market_cap)} />
              <Stat label="P/E" value={ratio(m.pe)} />
              <Stat label="P/B" value={ratio(m.pb)} />
              <Stat label="Dividend yield" value={pctOf(m.dividend_yield)} />
              <Stat label="ROCE" value={pctOf(m.roce)} />
              <Stat label="ROE" value={pctOf(m.roe)} />
              <Stat label="Operating margin" value={pctOf(m.opm)} />
              <Stat label="Debt / equity" value={ratio(m.debt_equity, 2)} />
              <Stat label="Book value" value={price(m.book_value)} />
              <Stat label="EV / EBITDA" value={ratio(m.ev_ebitda)} />
              <Stat
                label="Piotroski"
                value={isNum(m.piotroski) ? `${m.piotroski} / 9` : "—"}
              />
              <Stat label="Quality score" value={ratio(m.quality_score, 0)} />
            </div>
            {at !== null && (
              <Section title="52-week range">
                <div className="flex items-center gap-4">
                  <span className="tabular font-mono text-xs text-muted-foreground">
                    {price(lo)}
                  </span>
                  <div className="relative h-1.5 flex-1 rounded-full bg-[linear-gradient(90deg_in_oklch,var(--down),var(--muted),var(--up))]">
                    <div
                      className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-foreground"
                      style={{ left: `${at}%` }}
                    />
                  </div>
                  <span className="tabular font-mono text-xs text-muted-foreground">
                    {price(hi)}
                  </span>
                </div>
              </Section>
            )}
          </Block>

          <Block id="analysis" title="About and analysis">
            {about ? (
              <AboutBlock about={about} />
            ) : (
              <p className="text-sm text-muted-foreground">
                The exchange’s listing for this company isn’t kept yet.
              </p>
            )}
          </Block>

          <Block id="peers" title="Peer comparison">
            <Suspense fallback={<Skeleton className="h-72 rounded-xl" />}>
              <Peers stock={s} />
            </Suspense>
          </Block>

          {fin ? (
            <>
              <Block
                id="quarters"
                title="Quarterly results"
                aside={
                  <div className="flex items-center gap-3">
                    {unitNote}
                    {basisSwitch}
                  </div>
                }
              >
                <Statement
                  data={fin.quarterly}
                  label="Quarterly results"
                  growth={{ back: 4, label: "Year on year" }}
                />
              </Block>
              <Block id="profit-loss" title="Profit and loss" aside={unitNote}>
                <Statement
                  data={fin.annual}
                  label="Profit and loss by year"
                  growth={{ back: 1, label: "Growth" }}
                />
                <Growth m={m} />
              </Block>
              <Block id="balance-sheet" title="Balance sheet" aside={unitNote}>
                <Statement
                  data={fin.balance_sheet}
                  label="Balance sheet"
                  growth={{ back: 1, label: "Change" }}
                />
              </Block>
              <Block id="cash-flow" title="Cash flows" aside={unitNote}>
                <Statement data={fin.cash_flow} label="Cash flows by year" />
              </Block>
            </>
          ) : (
            <Block id="results" title="Financial statements">
              <p className="max-w-prose text-sm text-muted-foreground">
                This company’s results filings aren’t kept yet. Statements are
                read from the exchange’s filings company by company; its
                quarterly results, profit and loss, balance sheet and cash flows
                show here once they are.
              </p>
            </Block>
          )}

          {holding && (
            <Block
              id="shareholding"
              title="Shareholding pattern"
              aside={
                <span className="text-xs text-muted-foreground">
                  Per cent of shares, by filing
                </span>
              }
            >
              <ShareholdingBlock data={holding} />
            </Block>
          )}

          <Suspense>
            <StockNews symbol={s.symbol} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

/** What the company has coming: its results and its next dividend's ex-date. */
function Due({ s }: { s: StockDetail }) {
  const due = [
    { what: "Results", days: s.metrics.days_to_results },
    { what: "Ex-dividend", days: s.metrics.ex_div_days },
  ].filter(
    (d): d is { what: string; days: number } => isNum(d.days) && d.days >= 0,
  );
  if (due.length === 0) return null;
  return (
    <span className="mt-2 flex flex-wrap gap-1.5">
      {due.map((d) => (
        <span
          key={d.what}
          className="flex items-center gap-1.5 rounded-full bg-foreground/[0.06] px-2.5 py-1 text-xs"
        >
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
          <Link
            href={`/news?s=${symbol}`}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            All {mine.length}
          </Link>
        )
      }
    >
      <ul className="flex flex-col divide-y divide-border/70">
        {mine.slice(0, 5).map((n) => (
          <li key={n.id}>
            <a
              href={n.url}
              target="_blank"
              rel="noreferrer"
              className="group flex items-baseline justify-between gap-6 py-3"
            >
              <span className="text-sm leading-snug font-medium text-foreground/90 group-hover:text-foreground">
                {n.title}
                <ArrowUpRightIcon className="ml-1 inline size-3.5 -translate-y-px text-subtle opacity-0 transition-opacity group-hover:opacity-100" />
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {shortDate(istDay(n.at))}
              </span>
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
