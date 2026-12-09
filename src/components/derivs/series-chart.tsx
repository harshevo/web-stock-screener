"use client";

import {
  ColorType,
  HistogramSeries,
  LineSeries,
  createChart,
  type UTCTimestamp,
} from "lightweight-charts";
import { useEffect, useRef } from "react";
import { cssRgb, rgba, useTheme } from "@/lib/color";

export interface Series {
  name: string;
  points: [string, number | null][];
  /** Which price scale it reads against. */
  side?: "left" | "right";
  kind?: "line" | "bars";
  tone: "up" | "down" | "ink" | "accent" | "muted";
}

const ts = (d: string) => (Date.parse(d + "T00:00:00Z") / 1000) as UTCTimestamp;
const VAR = {
  up: "--up",
  down: "--down",
  ink: "--foreground",
  accent: "--primary",
  muted: "--muted-foreground",
} as const;

/** A few series over the same days, each on the left or right scale, with its legend under it. */
export function SeriesChart({
  series,
  height = 300,
}: {
  series: Series[];
  height?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const theme = useTheme();
  useEffect(() => {
    if (!box.current) return;
    const muted = rgba(cssRgb("--muted-foreground"));
    const ink = rgba(cssRgb("--foreground"));
    const chart = createChart(box.current, {
      height,
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: muted,
        fontFamily: "JetBrains Mono, ui-monospace, monospace",
        fontSize: 12,
        attributionLogo: false,
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: rgba(cssRgb("--foreground"), 0.06) },
      },
      rightPriceScale: { borderVisible: false },
      leftPriceScale: {
        borderVisible: false,
        visible: series.some((s) => s.side === "left"),
      },
      timeScale: {
        borderVisible: false,
        fixLeftEdge: true,
        fixRightEdge: true,
      },
      crosshair: {
        vertLine: { color: muted, labelBackgroundColor: ink },
        horzLine: { color: muted, labelBackgroundColor: ink },
      },
      handleScroll: false,
      handleScale: false,
    });
    for (const s of series) {
      const c = cssRgb(VAR[s.tone]);
      const data = s.points.flatMap(([d, v]) =>
        v === null || !Number.isFinite(v) ? [] : [{ time: ts(d), value: v }],
      );
      const opts = {
        priceScaleId: s.side ?? "right",
        priceLineVisible: false,
        lastValueVisible: s.kind !== "bars",
        title: "",
      };
      if (s.kind === "bars") {
        chart
          .addSeries(HistogramSeries, {
            ...opts,
            color: rgba(c, 0.2),
            priceFormat: { type: "volume" },
          })
          .setData(data);
        // bars sit under the lines, in the lower part of the chart
        chart
          .priceScale(s.side ?? "right")
          .applyOptions({ scaleMargins: { top: 0.55, bottom: 0 } });
      } else
        chart
          .addSeries(LineSeries, {
            ...opts,
            color: rgba(c),
            lineWidth: 2,
            pointMarkersVisible: data.length < 12,
          })
          .setData(data);
    }
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [series, height, theme]);
  return (
    <div className="flex flex-col gap-2">
      <div ref={box} style={{ height }} className="w-full" />
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
        {series.map((s) => (
          <li key={s.name} className="flex items-center gap-1.5">
            <span
              className={
                s.kind === "bars" ? "size-2 rounded-sm" : "h-0.5 w-3 rounded"
              }
              style={{
                background: `var(${VAR[s.tone]})`,
                opacity: s.kind === "bars" ? 0.5 : 1,
              }}
            />
            {s.name}
            {series.some((x) => x.side === "left") && (
              <span className="text-subtle">
                ({s.side === "left" ? "left" : "right"})
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
