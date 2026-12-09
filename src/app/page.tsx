import Link from "next/link";
import { Suspense, type CSSProperties, type ReactNode } from "react";
import { ArrowRightIcon } from "lucide-react";
import { Hero } from "@/components/hero/hero-copy";
import { DaySummary } from "@/components/market/breadth";
import { Heatmap } from "@/components/market/heatmap";
import { IndexStrip } from "@/components/market/index-strip";
import { MoverList } from "@/components/market/movers";
import { Panel } from "@/components/section";
import { Skeleton } from "@/components/ui/skeleton";
import { getBars, getHeatmap, getLivePresets, getMarket, getMetrics, getPresets, getRankings, getStockCount } from "@/lib/data";

/*
 * The home page as screens: each section is exactly one screen tall (two on
 * a phone where it stacks), its h2 first, so a screen shows one section.
 *   1 hero     the screener: the formula and the figures, over the live chart
 *   2 breadth  the indices and the day's breadth
 *   3 map      the biggest companies by sector, coloured by the day's move
 *   4 movers   gainers, losers and volume spikes, each with its month as a line
 *   5 close    the presets as the way in, then the site's links
 */
export default async function Home() {
  const [market, metrics, companies, presets] = await Promise.all([getMarket(), getMetrics(), getStockCount(), getPresets()]);
  const asOf = market?.as_of ? new Date(market.as_of + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : null;

  return (
    <>
      <main id="top" className="flex flex-col">
        <Hero
          companies={companies}
          metrics={metrics.map(({ id, name }) => ({ id, name }))}
          asOf={market?.as_of ?? null}
        />

        <Screen id="breadth" title={market ? `${market.breadth.advancers.toLocaleString("en-IN")} stocks rose, ${market.breadth.decliners.toLocaleString("en-IN")} fell` : "Market breadth"}>
          <div data-ui className="flex flex-col gap-3">
            <div className="max-sm:hidden">
              <Suspense fallback={<Skeleton className="h-[98px] rounded-xl" />}>
                <IndexStrip />
              </Suspense>
            </div>
            {market && <DaySummary b={market.breadth} flows={market.flows_day} streaks={{ fii: market.fii_streak, dii: market.dii_streak }} />}
          </div>
        </Screen>

        <Screen id="map" title="Sector map by market cap" aside={<TextLink href="/market">See the market page</TextLink>}>
          <div data-ui>
            <Suspense fallback={<Skeleton className="h-[520px] rounded-xl" />}>
              <HomeHeatmap />
            </Suspense>
          </div>
        </Screen>

        <Screen id="movers" title="The 7 biggest moves at the last close" aside={<TextLink href="/market">See every ranking</TextLink>} phone={2}>
          <Suspense fallback={<Skeleton className="h-[480px] rounded-xl" />}>
            <HomeMovers />
          </Suspense>
        </Screen>
      </main>

      <footer id="contact" className="closing screen">
        <div className="wrap flex h-full flex-col justify-between gap-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-6">
          <div className="flex min-w-0 flex-col items-start gap-6">
            <h2 className="text-2xl leading-tight font-medium tracking-[-0.02em] text-balance sm:text-[2rem]">
              {presets.length || 22} ready-made screens to start from
            </h2>
            <p className="max-w-2xl text-lg text-muted-foreground">
              {presets.slice(0, 3).map((p) => p.name).join(", ")} and {Math.max(presets.length - 3, 0)} more. Each one is a formula you can open and change.
            </p>
            <Link
              href="/screener"
              className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-[15px] font-semibold text-primary-foreground transition-[filter,transform] hover:brightness-110 active:scale-[0.98] sm:w-auto"
            >
              <ArrowRightIcon className="size-4" />
              Find stocks
            </Link>
          </div>
          <Suspense fallback={<Skeleton className="h-[336px] rounded-xl" />}>
            <PresetList />
          </Suspense>
          </div>

          <div className="flex flex-col gap-4">
            <nav aria-label="Site" className="flex flex-wrap gap-x-8 gap-y-1">
              {[
                ["/screener", "Screener"],
                ["/market", "Market"],
                ["/money", "Money"],
                ["/news", "News"],
                ["/ipos", "IPOs"],
              ].map(([href, label]) => (
                <Link key={href} href={href} className="inline-flex min-h-11 items-center text-sm text-muted-foreground transition-colors hover:text-foreground">
                  {label}
                </Link>
              ))}
            </nav>
            <p className="text-[13px] text-muted-foreground">
              vresearch{market?.as_of ? `, ${market.as_of.slice(0, 4)}` : ""}. Figures from NSE&apos;s daily files{asOf ? `, as of the close on ${asOf}` : ""}.
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}

/** One section of the page: exactly `h` screens (on a phone at least `phone`), its h2 first on the page's left line. */
function Screen({ id, title, aside, h = 1, phone = 1, children }: { id: string; title: string; aside?: ReactNode; h?: number; phone?: number; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="screen" style={{ "--h": h, "--hm": phone } as CSSProperties}>
      <div className="wrap">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 sm:mb-12">
          <h2 id={`${id}-title`} className="text-2xl leading-tight font-medium tracking-[-0.02em] text-balance sm:text-[2rem]">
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
    <Link href={href} className="group inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
      <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-300 group-hover:bg-[length:100%_1px]">{children}</span>
      <ArrowRightIcon className="size-3.5 transition-transform group-hover:translate-x-[3px]" />
    </Link>
  );
}

/** Six presets that match today, as rows: the name, then what it looks for. */
async function PresetList() {
  const presets = await getLivePresets(6);
  if (presets.length === 0) return null;
  return (
    <ul className="flex min-w-0 flex-col">
      {presets.map((preset) => (
        <li key={preset.id}>
          <Link href={`/screener?preset=${preset.id}`} className="group flex min-h-14 items-center justify-between gap-6 border-b border-foreground/10 py-3">
            <span className="flex min-w-0 flex-col">
              <span className="font-medium">{preset.name}</span>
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
  return data ? <Heatmap data={data} height={520} /> : null;
}

async function HomeMovers() {
  const movers = await getRankings("movers", 7);
  const picks = ["gainers_1d", "losers_1d", "volume_spikes"].map((id) => movers.find((r) => r.id === id)).filter((r) => !!r);
  const symbols = [...new Set(picks.flatMap((r) => r.rows.slice(0, 7).map((x) => x.symbol)))];
  const bars = await Promise.all(symbols.map((s) => getBars(s, 30)));
  const lines = Object.fromEntries(symbols.map((s, i) => [s, bars[i].map((b) => b.close)]));
  return (
    <div data-ui className="grid gap-3 md:grid-cols-3">
      {picks.map((r) => (
        <Panel key={r.id} className="flex flex-col gap-2 p-4">
          <h3 className="text-[13px] font-medium text-muted-foreground">{r.name}</h3>
          <MoverList ranking={r} rows={7} lines={lines} />
        </Panel>
      ))}
    </div>
  );
}
