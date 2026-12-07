"use client";

import { useRouter } from "next/navigation";
import { CartesianGrid, Cell, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import { crore, pct, ratio } from "@/lib/format";
import type { StockRow } from "@/lib/types";

type Point = { symbol: string; name: string; x: number; y: number; z: number; ret: number | null };

function quantile(sorted: number[], q: number) {
  return sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] : 0;
}

/**
 * Where the matches sit on price against quality: P/E across, ROCE up, bubble
 * by market cap, colour by the year's return. Outliers beyond the 95th
 * percentile are left off so the crowd stays readable.
 */
export function ScatterMap({ rows }: { rows: StockRow[] }) {
  const router = useRouter();
  const raw: Point[] = rows
    .map((s) => ({
      symbol: s.symbol,
      name: s.name,
      x: s.values.pe ?? NaN,
      y: s.values.roce ?? NaN,
      z: s.values.market_cap ?? 0,
      ret: s.values.ret_1y ?? null,
    }))
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && p.x > 0);
  const xs = raw.map((p) => p.x).sort((a, b) => a - b);
  const ys = raw.map((p) => p.y).sort((a, b) => a - b);
  const xMax = quantile(xs, 0.95);
  const [yMin, yMax] = [quantile(ys, 0.02), quantile(ys, 0.98)];
  const points = raw.filter((p) => p.x <= xMax && p.y >= yMin && p.y <= yMax);

  if (points.length < 3) {
    return <div className="grid h-full place-items-center text-xs text-muted-foreground">Too few matches with a P/E and ROCE</div>;
  }

  return (
    <ChartContainer config={{}} className="aspect-auto h-full w-full">
      <ScatterChart margin={{ top: 8, right: 8, bottom: 4, left: -8 }}>
        <CartesianGrid strokeDasharray="2 4" stroke="var(--border)" />
        <XAxis type="number" dataKey="x" name="P/E" tickLine={false} axisLine={false} domain={[0, "auto"]} tickFormatter={(v) => `${v}x`} />
        <YAxis type="number" dataKey="y" name="ROCE" tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
        <ZAxis type="number" dataKey="z" range={[24, 520]} />
        <Tooltip
          cursor={false}
          content={({ active, payload }) => {
            const p = active && (payload?.[0]?.payload as Point | undefined);
            if (!p) return null;
            return (
              <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-xl">
                <div className="font-medium">{p.symbol}</div>
                <div className="tabular mt-1 grid grid-cols-2 gap-x-4 font-mono text-muted-foreground">
                  <span>P/E</span>
                  <span className="text-right text-foreground">{ratio(p.x)}</span>
                  <span>ROCE</span>
                  <span className="text-right text-foreground">{ratio(p.y)}%</span>
                  <span>1Y</span>
                  <span className="text-right text-foreground">{pct(p.ret)}</span>
                  <span>MCap</span>
                  <span className="text-right text-foreground">{crore(p.z)}</span>
                </div>
              </div>
            );
          }}
        />
        <Scatter data={points} isAnimationActive={false} onClick={(p) => router.push(`/stock/${(p as unknown as Point).symbol}`)} className="cursor-pointer">
          {points.map((p) => (
            <Cell
              key={p.symbol}
              fill={p.ret === null ? "var(--subtle)" : p.ret >= 0 ? "var(--up)" : "var(--down)"}
              fillOpacity={0.55}
              stroke={p.ret === null ? "var(--subtle)" : p.ret >= 0 ? "var(--up)" : "var(--down)"}
            />
          ))}
        </Scatter>
      </ScatterChart>
    </ChartContainer>
  );
}
