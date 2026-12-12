import Link from "next/link";
import { hierarchy, treemap, treemapSquarify } from "d3-hierarchy";
import { pct } from "@/lib/format";
import type { Heatmap as H } from "@/lib/types";
import { cn } from "@/lib/utils";

const W = 1000;
// how far a move must go to reach full colour, by span
const FULL: Record<string, number> = { "1d": 3, "1w": 6, "1m": 10, "3m": 18, "6m": 25, "1y": 40 };

type Node = { name: string; symbol?: string; value?: number; pct?: number | null; children?: Node[] };

/**
 * A tile's colours: from a quiet tile to a strong one as the move grows, at
 * the up or down hue; lighter on white, brighter on black (--heat-l0 and
 * --heat-dl set the ramp per theme). Built in OKLCH, since mixing toward a
 * grey would swing the hue through yellow.
 */
export function heatColor(p: number | null | undefined, full: number) {
  if (p === null || p === undefined || p === 0) return { bg: "var(--heat-0)", fg: "var(--foreground)" };
  const t = Math.min(1, Math.abs(p) / full) ** 0.8;
  const hue = p > 0 ? 158 : 25;
  const bg = `oklch(calc(var(--heat-l0) - ${t.toFixed(3)} * var(--heat-dl)) ${(0.03 + t * (p > 0 ? 0.11 : 0.17)).toFixed(3)} ${hue})`;
  return { bg, fg: "var(--foreground)" };
}

/**
 * One layout of the map, `w` units wide and `height` px tall (so a unit down
 * is a pixel), drawn at `scale` px per unit across at the narrowest it shows.
 * A tile is a link only when it is 44px or more both ways on screen, and
 * says its ticker and move only when they fit; the rest is colour, with its
 * name in the tooltip.
 */
function Layout({
  data,
  w: W,
  height,
  scale,
  className,
}: {
  data: H;
  w: number;
  height: number;
  scale: number;
  className?: string;
}) {
  const full = FULL[data.measure] ?? 5;
  const root = hierarchy<Node>({
    name: "market",
    children: data.groups.map((g) => ({
      name: g.sector,
      children: g.tiles.map((t) => ({ name: t.name, symbol: t.symbol, value: t.market_cap, pct: t.pct })),
    })),
  })
    .sum((d) => d.value ?? 0)
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

  const laid = treemap<Node>()
    .size([W, height])
    .paddingOuter(0)
    .paddingTop(20)
    .paddingInner(2)
    .tile(treemapSquarify.ratio(1.2))
    .round(true)(root);

  return (
    <div className={cn("relative w-full overflow-hidden", className)} style={{ height }}>
      {laid.children?.map((g) =>
        (g.x1 - g.x0) * scale >= g.data.name.length * 6.8 + 6 ? (
          <div
            key={g.data.name}
            className="absolute overflow-hidden text-xs font-medium whitespace-nowrap text-foreground/80"
            style={{
              left: `${(g.x0 / W) * 100}%`,
              top: g.y0,
              width: `${((g.x1 - g.x0) / W) * 100}%`,
              height: 20,
              lineHeight: "18px",
            }}
          >
            {g.data.name}
          </div>
        ) : null,
      )}
      {laid.leaves().map((l) => {
        const w = l.x1 - l.x0;
        const h = l.y1 - l.y0;
        const symbol = l.data.symbol ?? "";
        const label = h >= 38 && w > 0;
        const minWidth =
          symbol.length <= 6
            ? "@[34px]:block"
            : symbol.length <= 8
              ? "@[45px]:block"
              : symbol.length === 9
                ? "@[50px]:block"
                : symbol.length === 10
                  ? "@[56px]:block"
                  : "@[84px]:block";
        const c = heatColor(l.data.pct, full);
        const box = {
          left: `${(l.x0 / W) * 100}%`,
          top: l.y0,
          width: `${(w / W) * 100}%`,
          height: h,
          background: c.bg,
          color: c.fg,
        };
        const inner = label && (
          <>
            <span
              className={cn("hidden font-mono font-semibold", minWidth)}
              style={{ fontSize: `clamp(9px, ${150 / (symbol.length + 0.5)}cqw, 13px)` }}
            >
              {symbol}
            </span>
            <span className="tabular hidden font-mono text-[10px] @[2.875rem]:inline @[5.5rem]:text-[11px]">
              {pct(l.data.pct)}
            </span>
          </>
        );
        return w * scale >= 44 && h >= 44 ? (
          <Link
            key={symbol}
            prefetch={false}
            href={`/stock/${symbol}`}
            aria-label={`${symbol} ${pct(l.data.pct)}`}
            title={`${l.data.name} ${pct(l.data.pct)}`}
            className="@container absolute flex flex-col items-center justify-center overflow-hidden rounded-md text-center transition-[filter] hover:brightness-90 focus-visible:z-10 focus-visible:outline-offset-[-2px]"
            style={box}
          >
            {inner}
          </Link>
        ) : (
          <div
            key={symbol}
            title={`${l.data.name} ${pct(l.data.pct)}`}
            className="@container absolute flex flex-col items-center justify-center overflow-hidden rounded-md text-center"
            style={box}
          >
            {inner}
          </div>
        );
      })}
    </div>
  );
}

/** The `n` biggest tiles by market cap, still in their sectors. */
function biggest(data: H, n: number): H {
  const caps = data.groups.flatMap((g) => g.tiles.map((t) => t.market_cap)).sort((a, b) => b - a);
  if (caps.length <= n) return data;
  const cut = caps[n - 1];
  return {
    ...data,
    groups: data.groups
      .map((g) => ({ ...g, tiles: g.tiles.filter((t) => t.market_cap >= cut) }))
      .filter((g) => g.tiles.length > 0),
  };
}

/**
 * The biggest companies as tiles sized by market cap and coloured by their
 * move, grouped by sector. Laid out on the server: plain links, no script.
 * From 768px wide the whole map; on a phone the 20 biggest, laid out for its
 * width, so no tile is a sliver and no label is cut.
 */
export function Heatmap({ data, height = 520 }: { data: H; height?: number }) {
  return (
    <>
      <Layout data={data} w={1000} height={height} scale={0.7} className="max-md:hidden" />
      <Layout data={biggest(data, 20)} w={360} height={height} scale={0.75} className="md:hidden" />
    </>
  );
}

type SectorTile = {
  sector: string;
  market_cap: number;
  pct: number | null;
  advancers: number;
  decliners: number;
  leaders: string[];
};

/**
 * Sectors as tiles: sized by their market cap, coloured by their move over
 * the span, with how many rose and fell. Laid out on the server.
 */
export function SectorMap({
  sectors,
  measure,
  height = 380,
}: {
  sectors: SectorTile[];
  measure: string;
  height?: number;
}) {
  const full = (FULL[measure] ?? 5) * 0.6; // a sector's move is an average: it reaches full colour sooner
  const root = hierarchy<{ children?: SectorTile[] } & Partial<SectorTile>>({
    children: sectors.filter((s) => s.market_cap > 0),
  })
    .sum((d) => d.market_cap ?? 0)
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
  const h_ = (W * height) / 1150; // laid out near the shape it is shown at
  const laid = treemap<{ children?: SectorTile[] } & Partial<SectorTile>>()
    .size([W, h_])
    .paddingInner(3)
    .tile(treemapSquarify.ratio(1.4))
    .round(true)(root);

  return (
    <div className="relative w-full overflow-hidden rounded-xl" style={{ height }}>
      {laid.leaves().map((l) => {
        const s = l.data as SectorTile;
        const w = l.x1 - l.x0;
        const h = l.y1 - l.y0;
        const c = heatColor(s.pct, full);
        const roomy = w > 150 && h > 80;
        return (
          <div
            key={s.sector}
            title={`${s.sector} ${pct(s.pct)} · ${s.advancers} up, ${s.decliners} down`}
            className="absolute flex flex-col justify-between overflow-hidden rounded-md p-2.5"
            style={{
              left: `${(l.x0 / W) * 100}%`,
              top: `${(l.y0 / h_) * 100}%`,
              width: `${(w / W) * 100}%`,
              height: `${(h / h_) * 100}%`,
              background: c.bg,
              color: c.fg,
            }}
          >
            {w > 60 && h > 36 && (
              <span className="flex flex-col gap-0.5">
                <span className="line-clamp-2 text-xs leading-tight font-medium">{s.sector}</span>
                <span className="tabular font-mono text-sm font-semibold">{pct(s.pct)}</span>
              </span>
            )}
            {roomy && (
              <span className="flex items-end justify-between gap-2 text-[11px] opacity-80">
                <span className="truncate">{s.leaders.slice(0, 3).join(" · ")}</span>
                <span className="tabular shrink-0 font-mono">
                  ▲{s.advancers} ▼{s.decliners}
                </span>
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
