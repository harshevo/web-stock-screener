import Link from "next/link";
import { Suspense, type CSSProperties, type ReactNode } from "react";
import { ArrowRightIcon, ChartColumn, TrendingDown, TrendingUp } from "lucide-react";
import { Hero } from "@/components/hero/hero-copy";
import { DaySummary } from "@/components/market/breadth";
import { Heatmap } from "@/components/market/heatmap";
import { IndexStrip } from "@/components/market/index-strip";
import { MoverList } from "@/components/market/movers";
import { Panel } from "@/components/section";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getBars,
  getHeatmap,
  getLivePresets,
  getMarket,
  getMetrics,
  getPresets,
  getRankings,
  getStockCount,
} from "@/lib/data";

export default async function Home() {
  const [market, metrics, companies, presets] = await Promise.all([
    getMarket(),
    getMetrics(),
    getStockCount(),
    getPresets(),
  ]);
  const asOf = market?.as_of
    ? new Date(market.as_of + "T00:00:00").toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

  return (
    <>
      <main id="top" className="flex flex-col">
        <Hero companies={companies} metrics={metrics.map(({ id, name }) => ({ id, name }))} />

        {market && (
          <>
            <Screen
              id="breadth"
              title="NSE overview"
              aside={asOf ? <span className="text-sm text-muted-foreground">NSE close · {asOf}</span> : null}
            >
              <div data-ui className="flex flex-col gap-3">
                <Suspense fallback={<Skeleton className="h-[108px] rounded-xl" />}>
                  <IndexStrip />
                </Suspense>
                <DaySummary
                  b={market.breadth}
                  flows={market.flows_day}
                  streaks={{ fii: market.fii_streak, dii: market.dii_streak }}
                />
              </div>
            </Screen>

            <Screen id="map" title="Sector map" aside={<TextLink href="/market#map">Explore sectors</TextLink>}>
              <div data-ui>
                <Suspense fallback={<Skeleton className="h-[520px] rounded-xl" />}>
                  <HomeHeatmap />
                </Suspense>
              </div>
            </Screen>

            <Screen
              id="movers"
              title="Stock movers"
              aside={<TextLink href="/market#rankings">View more rankings</TextLink>}
              phone={2}
            >
              <Suspense fallback={<Skeleton className="h-[480px] rounded-xl" />}>
                <HomeMovers />
              </Suspense>
            </Screen>
          </>
        )}
      </main>

      <footer id="contact" className="closing screen flex border-t bg-card/50">
        <div className="wrap flex flex-col justify-between gap-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-6">
            <div className="flex min-w-0 flex-col items-start gap-6">
              <h2 className="font-serif text-[2.5rem] leading-none tracking-[-0.025em] text-balance sm:text-[3.5rem]">
                {presets.length ? `${presets.length} ready-made screens` : "Stock screener"}
              </h2>
              <p className="max-w-sm text-lg text-muted-foreground">
                Open a screen, adjust the formula and save your own rules.
              </p>
              <Link
                prefetch={false}
                href="/screener"
                className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-[15px] font-semibold text-primary-foreground transition-[filter,transform] hover:brightness-110 active:scale-[0.98] sm:w-auto"
              >
                Find stocks
                <ArrowRightIcon className="size-4" />
              </Link>
            </div>
            <Suspense fallback={<Skeleton className="h-[336px] rounded-xl" />}>
              <PresetList />
            </Suspense>
          </div>

          <div className="flex flex-col gap-4 border-t pt-5">
            <nav aria-label="Site" className="flex flex-wrap gap-x-8 gap-y-1">
              {[
                ["/screener", "Screener"],
                ["/market", "Market"],
                ["/derivatives", "Derivatives"],
                ["/scans", "Scans"],
                ["/money", "Money"],
                ["/news", "News"],
                ["/ipos", "IPOs"],
              ].map(([href, label]) => (
                <Link
                  prefetch={false}
                  key={href}
                  href={href}
                  className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground"
                >
                  {label}
                </Link>
              ))}
            </nav>
            <p className="text-[13px] text-muted-foreground">
              vresearch{market?.as_of ? `, ${market.as_of.slice(0, 4)}` : ""}. Figures from NSE&apos;s daily files
              {asOf ? `, as of the close on ${asOf}` : ""}.
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}

function Screen({
  id,
  title,
  aside,
  h = 1,
  phone = 1,
  children,
}: {
  id: string;
  title: string;
  aside?: ReactNode;
  h?: number;
  phone?: number;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="screen"
      style={{ "--h": h, "--hm": phone } as CSSProperties}
    >
      <div className="wrap">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 sm:mb-8">
          <h2
            id={`${id}-title`}
            className="font-serif text-[2.5rem] leading-none tracking-[-0.025em] text-balance sm:text-[3.5rem]"
          >
            {title}
          </h2>
          {aside}
        </div>
        {children}
      </div>
    </section>
  );
}

function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      prefetch={false}
      href={href}
      className="group inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
    >
      <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-300 group-hover:bg-[length:100%_1px]">
        {children}
      </span>
      <ArrowRightIcon className="size-3.5 transition-transform group-hover:translate-x-[3px]" />
    </Link>
  );
}

/** Six presets that match today, as rows: the name, then what it looks for. */
async function PresetList() {
  const presets = await getLivePresets(6);
  if (presets.length === 0) return null;
  return (
    <ul className="panel flex min-w-0 flex-col divide-y overflow-hidden">
      {presets.map((preset) => (
        <li key={preset.id}>
          <Link
            prefetch={false}
            href={`/screener?preset=${preset.id}`}
            className="group flex min-h-14 items-center justify-between gap-6 px-5 py-3 transition-[background-color] hover:bg-primary/[.06]"
          >
            <span className="flex min-w-0 flex-col">
              <span className="font-semibold">{preset.name}</span>
              <span className="text-sm text-muted-foreground">{preset.idea}</span>
            </span>
            <ArrowRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-[3px] group-hover:text-foreground" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function HomeHeatmap() {
  const data = await getHeatmap("1d", 40);
  return data?.groups.length ? (
    <Panel className="p-2 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
        <span>Size by market cap</span>
        <div className="flex items-center gap-2">
          Daily change
          <span className="text-down">−3%</span>
          <svg width="64" height="8" aria-hidden>
            <defs>
              <linearGradient id="day-change">
                <stop stopColor="var(--down)" />
                <stop offset=".5" stopColor="var(--heat-0)" />
                <stop offset="1" stopColor="var(--up)" />
              </linearGradient>
            </defs>
            <rect width="64" height="8" rx="2" fill="url(#day-change)" />
          </svg>
          <span className="text-up">+3%</span>
        </div>
      </div>
      <Heatmap data={data} height={510} />
    </Panel>
  ) : (
    <p>Sector data is unavailable.</p>
  );
}

async function HomeMovers() {
  const movers = await getRankings("movers", 7);
  const picks = ["gainers_1d", "losers_1d", "volume_spikes"]
    .map((id) => movers.find((r) => r.id === id))
    .filter((r) => !!r);
  if (!picks.length) return <p>Rankings are unavailable.</p>;
  const symbols = [...new Set(picks.flatMap((r) => r.rows.slice(0, 7).map((x) => x.symbol)))];
  const bars = await Promise.all(symbols.map((s) => getBars(s, 30)));
  const lines = Object.fromEntries(symbols.map((s, i) => [s, bars[i].map((b) => b.close)]));
  return (
    <div data-ui className="grid gap-3 md:grid-cols-3">
      {picks.map((r) => {
        const Icon = r.id === "gainers_1d" ? TrendingUp : r.id === "losers_1d" ? TrendingDown : ChartColumn;
        return (
          <Panel key={r.id} className="@container flex flex-col px-4 pb-2">
            <h3 className="flex items-center gap-2 border-b py-4 text-[15px] font-semibold">
              <Icon
                className={r.id === "gainers_1d" ? "text-up" : r.id === "losers_1d" ? "text-down" : "text-primary"}
                size={18}
              />
              {r.name}
            </h3>
            <MoverList ranking={r} rows={7} lines={lines} />
          </Panel>
        );
      })}
    </div>
  );
}
