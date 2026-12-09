"use client";

import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  HistogramSeries,
  createChart,
  type IChartApi,
  type UTCTimestamp,
} from "lightweight-charts";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cssRgb, rgba, useTheme } from "@/lib/color";
import { cn } from "@/lib/utils";
import type { Bar } from "@/lib/types";

const RANGES = [
  { label: "1M", days: 21 },
  { label: "3M", days: 63 },
  { label: "6M", days: 126 },
  { label: "1Y", days: 250 },
  { label: "All", days: Infinity },
];

const ts = (d: string) => (Date.parse(d + "T00:00:00Z") / 1000) as UTCTimestamp;

/** One look for every toggle in the toolbar: a bordered tray, the chosen one lifted, a press that steps down. */
const tray = "inline-flex items-center rounded-xl border bg-background p-1";
const toggle =
  "h-9 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-foreground active:scale-[0.97]";
const chosen = "bg-foreground/[0.07] text-foreground";

/** Daily price as a line or candles, volume beneath, over a chosen span. `lead` sits at the start of the toolbar. */
export function PriceChart({
  bars,
  height = 360,
  lead,
}: {
  bars: Bar[];
  height?: number;
  lead?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState("1Y");
  const [candles, setCandles] = useState(false);
  const theme = useTheme();

  const shown = useMemo(() => {
    const days = RANGES.find((r) => r.label === range)?.days ?? Infinity;
    return Number.isFinite(days) ? bars.slice(-days) : bars;
  }, [bars, range]);

  useEffect(() => {
    if (!box.current || shown.length === 0) return;
    const [upC, downC] = [cssRgb("--up"), cssRgb("--down")];
    const [up, down] = [rgba(upC), rgba(downC)];
    const muted = rgba(cssRgb("--muted-foreground"));
    const grid = rgba(cssRgb("--foreground"), 0.06);
    const ink = rgba(cssRgb("--foreground"));
    const lineC = shown[shown.length - 1].close >= shown[0].close ? upC : downC;
    const line = rgba(lineC);

    const chart: IChartApi = createChart(box.current, {
      height,
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: muted,
        fontFamily: "JetBrains Mono, ui-monospace, monospace",
        fontSize: 12,
        attributionLogo: false,
      },
      grid: { vertLines: { visible: false }, horzLines: { color: grid } },
      rightPriceScale: {
        borderVisible: false,
        scaleMargins: { top: 0.08, bottom: 0.22 },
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

    if (candles) {
      chart
        .addSeries(CandlestickSeries, {
          upColor: up,
          downColor: down,
          wickUpColor: up,
          wickDownColor: down,
          borderVisible: false,
        })
        .setData(
          shown.map((b) => ({
            time: ts(b.date),
            open: b.open,
            high: b.high,
            low: b.low,
            close: b.close,
          })),
        );
    } else {
      chart
        .addSeries(AreaSeries, {
          lineColor: line,
          lineWidth: 2,
          topColor: rgba(lineC, 0.28),
          bottomColor: rgba(lineC, 0),
          priceLineVisible: false,
        })
        .setData(shown.map((b) => ({ time: ts(b.date), value: b.close })));
    }

    const vol = chart.addSeries(HistogramSeries, {
      priceScaleId: "vol",
      priceFormat: { type: "volume" },
      lastValueVisible: false,
      priceLineVisible: false,
    });
    chart
      .priceScale("vol")
      .applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    vol.setData(
      shown.map((b, i) => ({
        time: ts(b.date),
        value: b.volume,
        color: rgba(
          i === 0 || b.close >= shown[i - 1].close ? upC : downC,
          0.35,
        ),
      })),
    );

    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [shown, candles, height, theme]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {lead}
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Span" className={tray}>
            {RANGES.map((r) => (
              <button
                key={r.label}
                type="button"
                aria-pressed={r.label === range}
                onClick={() => setRange(r.label)}
                className={cn(toggle, "px-2.5", r.label === range && chosen)}
              >
                {r.label}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Chart type" className={tray}>
            {["Line", "Candles"].map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={(k === "Candles") === candles}
                onClick={() => setCandles(k === "Candles")}
                className={cn(toggle, (k === "Candles") === candles && chosen)}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div ref={box} style={{ height }} className="w-full" />
    </div>
  );
}
