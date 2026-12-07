import Link from "next/link";
import { Suspense } from "react";
import { ArrowRightIcon } from "lucide-react";
import { HeroBackground } from "@/components/hero/hero-background";
import { HeroCopy } from "@/components/hero/hero-copy";
import { DaySummary } from "@/components/market/breadth";
import { Heatmap } from "@/components/market/heatmap";
import { IndexStrip } from "@/components/market/index-strip";
import { MoverList } from "@/components/market/movers";
import { Reveal } from "@/components/reveal";
import { Page, Panel, Section } from "@/components/section";
import { Skeleton } from "@/components/ui/skeleton";
import { getHeatmap, getLivePresets, getMarket, getMetrics, getRankings, getStockCount } from "@/lib/data";

export default async function Home() {
  const [market, metrics, companies] = await Promise.all([getMarket(), getMetrics(), getStockCount()]);

  return (
    <div className="bg-home flex flex-1 flex-col">
      <section className="relative isolate flex min-h-svh items-center justify-center px-4 pt-24 pb-[20svh] sm:pt-24 sm:pb-[31svh]">
        <HeroBackground />
        <HeroCopy companies={companies} metrics={metrics.map(({ id, name }) => ({ id, name }))} asOf={market?.as_of ?? null} presets={
          <Suspense fallback={<Skeleton className="h-8 w-64 rounded-full" />}><HeroPresets /></Suspense>
        } />
      </section>

      <Page belowHeader={false} className="gap-16">
        <Reveal>
          <Suspense fallback={<Skeleton className="h-[98px] rounded-xl" />}>
            <IndexStrip />
          </Suspense>
        </Reveal>

        {market && (
          <Reveal>
            <Section title="Today">
              <DaySummary b={market.breadth} flows={market.flows_day} streaks={{ fii: market.fii_streak, dii: market.dii_streak }} />
            </Section>
          </Reveal>
        )}

        <Reveal>
          <Section
            title="Market map"
            aside={
              <Link href="/market" className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                Open <ArrowRightIcon className="size-3" />
              </Link>
            }
          >
            <Suspense fallback={<Skeleton className="h-[440px] rounded-xl" />}>
              <HomeHeatmap />
            </Suspense>
          </Section>
        </Reveal>

        <Reveal>
          <Suspense fallback={<Skeleton className="h-[320px] rounded-xl" />}>
            <HomeMovers />
          </Suspense>
        </Reveal>
      </Page>
    </div>
  );
}

async function HeroPresets() {
  const presets = await getLivePresets(4);
  if (presets.length === 0) return null;
  return (
    <>
      <span className="mr-1 text-xs text-subtle">Try</span>
      {presets.map((preset) => (
        <Link
          key={preset.id}
          href={`/screener?preset=${preset.id}`}
          title={preset.idea}
          className="rounded-full border border-foreground/10 bg-background/60 px-3.5 py-1.5 text-[13px] text-foreground/80 backdrop-blur transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
        >
          {preset.name}
        </Link>
      ))}
    </>
  );
}

async function HomeHeatmap() {
  const data = await getHeatmap("1d", 40);
  return data ? <Heatmap data={data} height={440} /> : null;
}

async function HomeMovers() {
  const movers = await getRankings("movers", 5);
  const picks = ["gainers_1d", "losers_1d", "volume_spikes"].map((id) => movers.find((r) => r.id === id)).filter((r) => !!r);
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {picks.map((r) => (
        <Panel key={r.id} className="p-4">
          <Section title={r.name}>
            <MoverList ranking={r} />
          </Section>
        </Panel>
      ))}
    </div>
  );
}
