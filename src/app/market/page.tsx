import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { DaySummary } from "@/components/market/breadth";
import { Contributors } from "@/components/market/contributors";
import { Heatmap, SectorMap } from "@/components/market/heatmap";
import { IndexStrip } from "@/components/market/index-strip";
import { MoverList } from "@/components/market/movers";
import { OiProfile } from "@/components/market/oi-profile";
import { Page, Panel, Section } from "@/components/section";
import { Stat } from "@/components/stat";
import { SPANS, Segmented } from "@/components/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { getHeatmap, getMarket, getOiChain, getRankings, getSectors } from "@/lib/data";
import { shortDate } from "@/lib/dates";
import { num, ratio } from "@/lib/format";
import type { SectorRow } from "@/lib/types";

export const metadata: Metadata = { title: "Market" };

const TOOLS = [
  { href: "/derivatives", name: "Futures and options", about: "Option chain, OI, PCR, max pain, straddles, a strategy builder and futures build-up." },
  { href: "/scans", name: "Scans", about: "Breakouts, crossovers, candles, NR7, Open = High and more on the last close." },
  { href: "/money", name: "FII and DII activity", about: "Institutions' cash and F&O flows, day by day and month by month." },
  { href: "/news", name: "Results calendar", about: "Board meetings for results, ex-dividend dates, IPOs and expiries." },
];

const LISTS = ["gainers_1w", "near_high", "fii_in", "dii_in", "breakouts", "golden_cross"];

export default function MarketPage(props: PageProps<"/market">) {
  return (
    <Page>
      <Suspense fallback={<Skeleton className="h-[98px] rounded-xl" />}>
        <IndexStrip />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-[120px] rounded-xl" />}>
        <Day />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-[600px] rounded-xl" />}>
        <MapAndSectors searchParams={props.searchParams} />
      </Suspense>
      <Section title={<span id="contributors" className="scroll-mt-28">Nifty 50 contributors, in index points</span>}>
        <Suspense fallback={<Skeleton className="h-[320px] rounded-xl" />}>
          <Contributors />
        </Suspense>
      </Section>
      <Suspense fallback={<Skeleton className="h-[480px] rounded-xl" />}>
        <Options searchParams={props.searchParams} />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-[640px] rounded-xl" />}>
        <Lists />
      </Suspense>
      <Section title="More tools">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TOOLS.map((t) => (
            <li key={t.href}>
              <Link href={t.href} className="flex h-full flex-col gap-1 panel p-4 transition-[transform,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-foreground/[0.03] active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5">
                <span className="text-sm font-medium">{t.name}</span>
                <span className="text-sm text-muted-foreground">{t.about}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </Page>
  );
}

async function Day() {
  const m = await getMarket();
  if (!m) return <p className="text-sm text-muted-foreground">The research server is offline.</p>;
  return (
    <Section title={`NSE close · ${shortDate(m.as_of)}`}>
      <DaySummary b={m.breadth} flows={m.flows_day} streaks={{ fii: m.fii_streak, dii: m.dii_streak }} />
    </Section>
  );
}

async function MapAndSectors({ searchParams }: { searchParams: PageProps<"/market">["searchParams"] }) {
  const m = (await searchParams).m;
  const span = SPANS.some((s) => s.value === m) ? (m as string) : "1d";
  const [heat, sectors] = await Promise.all([getHeatmap(span, 80), getSectors()]);
  const key = `ret_${span}` as keyof SectorRow;
  const tiles = (sectors?.sectors ?? []).map((s) => ({ ...s, pct: typeof s[key] === "number" ? (s[key] as number) : null }));

  return (
    <div className="flex flex-col gap-12">
      <Section title={<span id="map" className="scroll-mt-24">Market map</span>} aside={<Segmented options={SPANS} value={span} href={(v) => `/market?m=${v}`} />}>
        {heat && <Heatmap data={heat} height={600} />}
      </Section>
      {tiles.length > 0 && (
        <Section title="Sectors">
          <SectorMap sectors={tiles} measure={span} />
        </Section>
      )}
    </div>
  );
}

async function Lists() {
  const all = (await Promise.all([getRankings("movers", 20), getRankings("money", 20), getRankings("momentum", 20)])).flat();
  const picks = LISTS.map((id) => all.find((r) => r.id === id)).filter((r) => !!r);
  return (
    <Section title={<span id="rankings" className="scroll-mt-24">Rankings</span>}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {picks.map((r) => (
          <Panel key={r.id} className="flex flex-col">
            <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
              <h3 title={r.about} className="truncate text-sm font-medium">
                {r.name}
              </h3>
              <span className="tabular shrink-0 rounded-full bg-foreground/[0.06] px-2 py-0.5 font-mono text-[11px] text-muted-foreground">{r.matched}</span>
            </div>
            <div className="scrollbar-pill h-[19rem] overflow-y-auto px-4 py-1">
              <MoverList ranking={r} rows={20} ranked />
            </div>
          </Panel>
        ))}
      </div>
    </Section>
  );
}

const UNDERLYINGS = [
  { value: "NIFTY", label: "Nifty" },
  { value: "BANKNIFTY", label: "Bank" },
  { value: "FINNIFTY", label: "Fin" },
  { value: "MIDCPNIFTY", label: "Midcap" },
];

/** Where the option writers stand on an index: open interest by strike, for one expiry. */
async function Options({ searchParams }: { searchParams: PageProps<"/market">["searchParams"] }) {
  const sp = await searchParams;
  const u = UNDERLYINGS.some((x) => x.value === sp.u) ? (sp.u as string) : "NIFTY";
  const x = typeof sp.x === "string" ? sp.x : undefined;
  const chain = await getOiChain(u, x);
  if (!chain || chain.strikes.length === 0) return null;
  const href = (next: { u?: string; x?: string }) => {
    const q = new URLSearchParams();
    if (typeof sp.m === "string") q.set("m", sp.m);
    q.set("u", next.u ?? u);
    if (next.x) q.set("x", next.x);
    return `/market?${q}#options`;
  };
  return (
    <Section
      title={<span id="options" className="scroll-mt-28">Options</span>}
      aside={
        <div className="flex flex-wrap justify-end gap-2">
          <Segmented options={UNDERLYINGS} value={u} href={(v) => href({ u: v })} />
          <Segmented options={chain.expiries.slice(0, 4).map((e) => ({ value: e, label: shortDate(e) }))} value={chain.expiry} href={(v) => href({ x: v })} />
        </div>
      }
    >
      <Panel className="flex flex-col gap-8 p-6 sm:p-8">
        <div className="grid grid-cols-3 gap-6 sm:grid-cols-5">
          <Stat label="Spot" value={num(chain.underlying)} />
          <Stat label="Put-call ratio" value={ratio(chain.pcr, 2)} sub={<span className="text-muted-foreground">{(chain.pcr ?? 0) >= 1 ? "Puts heavier" : "Calls heavier"}</span>} />
          <Stat label="Max pain" value={<span className="text-primary">{num(chain.max_pain)}</span>} />
          <Stat label="Call wall" value={<span className="text-down">{num(chain.call_wall)}</span>} />
          <Stat label="Put wall" value={<span className="text-up">{num(chain.put_wall)}</span>} />
        </div>
        <OiProfile chain={chain} />
      </Panel>
    </Section>
  );
}
