"use client";

import { useRouter } from "next/navigation";
import { CartesianGrid, Cell, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import { byUnit, compact, crore, pct } from "@/lib/format";
import type { StockRow } from "@/lib/types";

type Point = { symbol: string; name: string; x: number; y: number; z: number; ret: number | null };
export type Axis = { id: string; name: string; unit: string };

function quantile(sorted: number[], q: number) {
  return sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] : 0;
}

/**
 * The range a crowd keeps: three times the middle half's spread beyond its
 * quartiles, which leaves off a lone P/E of 700 among twenties at any count.
 */
function fence(values: number[]): [number, number] {
  const v = [...values].sort((a, b) => a - b);
  const [q1, q3] = [quantile(v, 0.25), quantile(v, 0.75)];
  const iqr = q3 - q1;
  return iqr > 0 ? [q1 - 3 * iqr, q3 + 3 * iqr] : [-Infinity, Infinity];
}

/** An axis tick in the metric's unit, kept short. */
function tick(unit: string) {
  return (v: number) => {
    if (unit === "percent") return `${v}%`;
    if (unit === "ratio") return `${v}x`;
    if (unit === "crore" || unit === "price" || unit === "count") return compact(v);
    return String(v);
  };
}

/**
 * Where the matches sit on any two metrics (P/E across and ROCE up unless
 * chosen otherwise), bubble by market cap, colour by the year's return. Far
 * outliers on either axis are left off so the crowd stays readable.
 */
export function ScatterMap({ rows, x, y }: { rows: StockRow[]; x: Axis; y: Axis }) {
  const router = useRouter();
  const raw: Point[] = rows
    .map((s) => ({
      symbol: s.symbol,
      name: s.name,
      x: s.values[x.id] ?? NaN,
      y: s.values[y.id] ?? NaN,
      z: s.values.market_cap ?? 0,
      ret: s.values.ret_1y ?? null,
    }))
    // a P/E or P/B below zero is a loss, not a price: off the chart
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && !(x.unit === "ratio" && p.x < 0));
  const [xMin, xMax] = fence(raw.map((p) => p.x));
  const [yMin, yMax] = fence(raw.map((p) => p.y));
  const points = raw.filter((p) => p.x >= xMin && p.x <= xMax && p.y >= yMin && p.y <= yMax);

  if (points.length < 3) {
    return <div className="grid h-full place-items-center text-xs text-muted-foreground">Too few matches with both figures</div>;
  }

  return (
    <ChartContainer config={{}} className="aspect-auto h-full w-full">
      <ScatterChart margin={{ top: 8, right: 8, bottom: 4, left: -4 }}>
        <CartesianGrid strokeDasharray="2 4" stroke="var(--border)" />
        <XAxis type="number" dataKey="x" name={x.name} tickLine={false} axisLine={false} domain={["auto", "auto"]} tickFormatter={tick(x.unit)} />
        <YAxis type="number" dataKey="y" name={y.name} tickLine={false} axisLine={false} domain={["auto", "auto"]} tickFormatter={tick(y.unit)} />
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
                  <span className="truncate">{x.name}</span>
                  <span className="text-right text-foreground">{byUnit(p.x, x.unit)}</span>
                  <span className="truncate">{y.name}</span>
                  <span className="text-right text-foreground">{byUnit(p.y, y.unit)}</span>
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
