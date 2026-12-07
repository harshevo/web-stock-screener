"use client";

import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import { crore } from "@/lib/format";
import type { Num } from "@/lib/types";

export type Period = { label: string; sales: Num; profit: Num };

/** Sales and net profit by period, side by side. */
export function ResultsChart({ periods, height = 240 }: { periods: Period[]; height?: number }) {
  return (
    <ChartContainer
      config={{ sales: { label: "Sales", color: "var(--chart-1)" }, profit: { label: "Profit", color: "var(--chart-3)" } }}
      className="aspect-auto w-full"
      style={{ height }}
    >
      <BarChart data={periods} margin={{ top: 4, right: 0, bottom: 0, left: 0 }} barGap={2}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis tickLine={false} axisLine={false} width={64} tickFormatter={(v) => crore(v).replace(" Cr", "")} />
        <Tooltip
          cursor={{ fill: "var(--muted)", opacity: 0.4 }}
          content={({ active, payload, label }) =>
            active && payload?.length ? (
              <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-xl">
                <div className="mb-1 font-medium">{label}</div>
                {payload.map((p) => (
                  <div key={String(p.dataKey)} className="tabular flex justify-between gap-6 font-mono">
                    <span className="text-muted-foreground">{p.dataKey === "sales" ? "Sales" : "Profit"}</span>
                    <span>{crore(p.value as number)}</span>
                  </div>
                ))}
              </div>
            ) : null
          }
        />
        <Bar dataKey="sales" isAnimationActive={false} fill="var(--color-sales)" radius={[3, 3, 0, 0]} maxBarSize={22} />
        <Bar dataKey="profit" isAnimationActive={false} fill="var(--color-profit)" radius={[3, 3, 0, 0]} maxBarSize={22} />
      </BarChart>
    </ChartContainer>
  );
}
