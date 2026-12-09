"use client";

import {
  ColorType,
  HistogramSeries,
  LineSeries,
  LineStyle,
  createChart,
  type UTCTimestamp,
} from "lightweight-charts";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { PriceChart } from "@/components/charts/price-chart";
import { cssRgb, rgba, useTheme } from "@/lib/color";
import { useApi } from "@/lib/use-api";
import type { Bar, Valuation, ValuationMeasure } from "@/lib/types";
import { cn } from "@/lib/utils";
import { periodLabel } from "./statement";

type Mode = "price" | ValuationMeasure;

const MAIN: { id: Mode; label: string }[] = [
  { id: "price", label: "Price" },
  { id: "pe", label: "P/E" },
];

const MORE: { id: ValuationMeasure; label: string; about: string }[] = [
  {
    id: "sales_margin",
    label: "Sales and margin",
    about: "Quarterly sales with the operating margin",
  },
  {
    id: "ev_ebitda",
    label: "EV / EBITDA",
    about: "Enterprise value over twelve months' EBITDA",
  },
  {
    id: "pb",
    label: "Price to book",
    about: "Market cap over the owners' equity",
  },
  {
    id: "mcap_sales",
    label: "Market cap / sales",
    about: "Market cap over twelve months' sales",
  },
];

const ts = (d: string) => (Date.parse(d + "T00:00:00Z") / 1000) as UTCTimestamp;

/** The pressable look every control here shares: it steps down a little under the finger. */
const press =
  "transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]";

/**
 * The company's chart: its price, or one of its valuations over time against
 * what had been filed by each day. Valuations need the company's results, so
 * without them only the price shows.
 */
export function StockChart({
  symbol,
  bars,
  filings,
}: {
  symbol: string;
  bars: Bar[];
  filings: boolean;
}) {
  const [mode, setMode] = useState<Mode>("price");
  const more = MORE.find((m) => m.id === mode);
  const selector = filings ? (
    <div
      role="group"
      aria-label="What the chart shows"
      className="inline-flex items-center rounded-xl border bg-background p-1"
    >
      {MAIN.map((m) => (
        <button
          key={m.id}
          type="button"
          aria-pressed={mode === m.id}
          onClick={() => setMode(m.id)}
          className={cn(
            "h-9 rounded-lg px-3.5 text-sm font-medium text-muted-foreground hover:text-foreground",
            press,
            mode === m.id && "bg-primary/10 text-primary hover:text-primary",
          )}
        >
          {m.label}
        </button>
      ))}
      <MoreMenu value={more?.id ?? null} onPick={setMode} />
    </div>
  ) : null;
  if (mode === "price")
    return bars.length > 1 ? (
      <PriceChart bars={bars} lead={selector} />
    ) : (
      <div className="flex flex-col gap-3">
        {selector}
        <Empty text="No price history" />
      </div>
    );
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {selector}
        <span className="text-xs text-muted-foreground">
          {more?.about ?? "Market cap over twelve months' net profit"}, as filed
          by each day
        </span>
      </div>
      <ValuationChart symbol={symbol} measure={mode} />
    </div>
  );
}

/** The rest of the measures, in a menu that opens from its button. */
function MoreMenu({
  value,
  onPick,
}: {
  value: ValuationMeasure | null;
  onPick: (m: ValuationMeasure) => void;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const label = MORE.find((m) => m.id === value)?.label ?? "More";

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    const at = Math.max(
      0,
      MORE.findIndex((m) => m.id === value),
    );
    items.current[at]?.focus();
    return () => document.removeEventListener("pointerdown", away);
  }, [open, value]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      setOpen(false);
      root.current?.querySelector<HTMLButtonElement>("button")?.focus();
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const i = items.current.findIndex((b) => b === document.activeElement);
      const n = MORE.length;
      items.current[(i + (e.key === "ArrowDown" ? 1 : n - 1)) % n]?.focus();
    }
  };

  return (
    <div ref={root} className="relative" onKeyDown={onKey}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium text-muted-foreground hover:text-foreground",
          press,
          value && "bg-primary/10 text-primary hover:text-primary",
        )}
      >
        {label}
        <ChevronDownIcon
          className={cn(
            "size-4 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
            open && "rotate-180",
          )}
        />
      </button>
      {open && (
        <div
          id={id}
          role="menu"
          aria-label="More measures"
          className="animate-in fade-in zoom-in-95 absolute top-full left-0 z-30 mt-2 w-60 origin-top-left rounded-xl border bg-popover p-1.5 shadow-xl duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:animate-none"
        >
          {MORE.map((m, i) => (
            <button
              key={m.id}
              ref={(el) => {
                items.current[i] = el;
              }}
              type="button"
              role="menuitemradio"
              aria-checked={m.id === value}
              onClick={() => {
                onPick(m.id);
                setOpen(false);
              }}
              className="flex h-11 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-sm text-foreground/85 outline-none hover:bg-foreground/[0.05] focus-visible:bg-foreground/[0.06]"
            >
              {m.label}
              {m.id === value && <CheckIcon className="size-4 text-primary" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <p className="grid h-[360px] place-items-center text-sm text-muted-foreground">
      {text}
    </p>
  );
}

/** A valuation as a line with its median dashed across, or sales as bars with the margin over them. */
function ValuationChart({
  symbol,
  measure,
}: {
  symbol: string;
  measure: ValuationMeasure;
}) {
  const { data, error, loading } = useApi<Valuation>(
    `stocks/${encodeURIComponent(symbol)}/valuation?measure=${measure}`,
  );
  const box = useRef<HTMLDivElement>(null);
  const theme = useTheme();
  const ready = data && data.measure === measure && !loading;
  const empty =
    ready &&
    (measure === "sales_margin" ? !data.periods?.length : !data.points?.length);

  useEffect(() => {
    if (!box.current || !ready || empty) return;
    const muted = rgba(cssRgb("--muted-foreground"));
    const grid = rgba(cssRgb("--foreground"), 0.06);
    const ink = rgba(cssRgb("--foreground"));
    const accent = cssRgb("--primary");
    const chart = createChart(box.current, {
      height: 360,
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: muted,
        fontFamily: "JetBrains Mono, ui-monospace, monospace",
        fontSize: 12,
        attributionLogo: false,
      },
      grid: { vertLines: { visible: false }, horzLines: { color: grid } },
      rightPriceScale: { borderVisible: false },
      leftPriceScale: {
        borderVisible: false,
        visible: measure === "sales_margin",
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
    if (measure === "sales_margin") {
      const periods = data.periods ?? [];
      chart
        .addSeries(HistogramSeries, {
          priceScaleId: "left",
          color: rgba(accent, 0.45),
          priceLineVisible: false,
          lastValueVisible: false,
          priceFormat: { type: "volume" },
        })
        .setData(
          periods.flatMap((p, i) =>
            data.sales?.[i] != null
              ? [{ time: ts(p), value: data.sales[i] as number }]
              : [],
          ),
        );
      chart
        .addSeries(LineSeries, {
          color: ink,
          lineWidth: 2,
          priceLineVisible: false,
          priceFormat: {
            type: "custom",
            formatter: (v: number) => `${v.toFixed(0)}%`,
          },
        })
        .setData(
          periods.flatMap((p, i) =>
            data.margin?.[i] != null
              ? [{ time: ts(p), value: data.margin[i] as number }]
              : [],
          ),
        );
    } else {
      const line = chart.addSeries(LineSeries, {
        color: rgba(accent),
        lineWidth: 2,
        priceLineVisible: false,
      });
      line.setData(
        (data.points ?? []).map(([d, v]) => ({ time: ts(d), value: v })),
      );
      if (data.median != null)
        line.createPriceLine({
          price: data.median,
          color: muted,
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: `Median ${data.median.toFixed(1)}`,
        });
    }
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [ready, empty, data, measure, theme]);

  if (error && !data) return <Empty text={error} />;
  if (!ready)
    return (
      <div
        className="h-[360px] animate-pulse rounded-lg bg-foreground/[0.03]"
        aria-busy="true"
      />
    );
  if (empty) return <Empty text="Not enough filings for this measure" />;
  return (
    <div className="flex flex-col gap-2">
      <div ref={box} className="h-[360px] w-full" />
      {measure === "sales_margin" ? (
        <p className="flex gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-primary/45" />
            Sales, ₹ crore (left)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-3 rounded bg-foreground" />
            Operating margin (right)
          </span>
          <span className="ml-auto">
            {data.periods?.length
              ? `${periodLabel(data.periods[0])} to ${periodLabel(data.periods[data.periods.length - 1])}`
              : ""}
          </span>
        </p>
      ) : null}
    </div>
  );
}
