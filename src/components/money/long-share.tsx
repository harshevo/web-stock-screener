"use client";

import { Area, AreaChart, CartesianGrid, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import { shortDate } from "@/lib/dates";

/**
 * FIIs' long share of their index futures, day by day: above half they hold
 * more longs than shorts. Traders read its extremes: very low has often come
 * near a bottom, very high near a top.
 */
export function LongShareChart({ points }: { points: [string, number][] }) {
  const data = points.map(([date, v]) => ({ date, v: v * 100 }));
  if (data.length < 2) return null;
  return (
    <ChartContainer config={{}} className="aspect-auto h-[220px] w-full">
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
        <defs>
          <linearGradient id="long-share" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--primary)" stopOpacity={0.35} />
            <stop offset="1" stopColor="var(--primary)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="2 4" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="date" tickLine={false} axisLine={false} minTickGap={48} tickFormatter={shortDate} />
        <YAxis tickLine={false} axisLine={false} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} />
        <ReferenceLine y={50} stroke="var(--subtle)" strokeDasharray="4 4" />
        <Tooltip
          cursor={{ stroke: "var(--border)" }}
          content={({ active, payload }) => {
            const p = active && (payload?.[0]?.payload as { date: string; v: number } | undefined);
            if (!p) return null;
            return (
              <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-xl">
                <div className="text-muted-foreground">{shortDate(p.date)}</div>
                <div className="tabular font-mono text-sm">{p.v.toFixed(1)}% long</div>
              </div>
            );
          }}
        />
        <Area dataKey="v" type="monotone" stroke="var(--primary)" strokeWidth={1.75} fill="url(#long-share)" isAnimationActive={false} />
      </AreaChart>
    </ChartContainer>
  );
}
