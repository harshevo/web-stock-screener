"use client";

import { ChartCandlestick, ChartLine, ChevronDown } from "lucide-react";
import { useId, useMemo, useState, type PointerEvent } from "react";
import { shortDate } from "@/lib/dates";
import { crore, price } from "@/lib/format";
import type { Num } from "@/lib/types";
import { Change } from "@/components/change";

type Point = readonly [date: string, close: number, turnover: Num, open: Num, high: Num, low: Num];
type Series = { name: string; points: Point[] };
const MONTHS = [1, 3, 6, 12];
const label = (months: number) => (months === 12 ? "1Y" : months + "M");

function windowStart(last: string, months: number) {
  const d = new Date(last + "T00:00:00Z");
  const day = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() - months + 1, 0);
  d.setUTCDate(Math.min(day, d.getUTCDate()));
  return d.toISOString().slice(0, 10);
}

function plot(history: Point[], months: number, candles: boolean) {
  const start = windowStart(history.at(-1)![0], months);
  const points = history.filter(([date]) => date >= start);
  const prices = points.map(([, close]) => close);
  const low = Math.min(...prices, ...(candles ? points.map((p) => p[5] ?? p[1]) : []));
  const high = Math.max(...prices, ...(candles ? points.map((p) => p[4] ?? p[1]) : []));
  const scale = (value: number) => (high === low ? 45 : +(78 - (68 * (value - low)) / (high - low)).toFixed(2));
  const peak = Math.max(1, ...points.map((p) => p[2] ?? 0));
  const step = 1000 / Math.max(1, points.length - 1);
  const coords = points.map(([, close], i) => ({ x: +(i * step).toFixed(2), y: scale(close) }));
  const line = "M" + coords.map(({ x, y }) => x + " " + y).join("L");
  const sticks = [
    { color: "var(--up)", wick: "", body: "" },
    { color: "var(--down)", wick: "", body: "" },
  ];
  let bars = "";
  points.forEach(([, close, turnover, open, high, low], i) => {
    const { x, y } = coords[i];
    if (turnover) bars += `M${x} 100v-${((17 * turnover) / peak).toFixed(2)}`;
    if (!candles || open == null || high == null || low == null) return;
    const stick = sticks[close < open ? 1 : 0];
    stick.wick += `M${x} ${scale(high)}V${scale(low)}`;
    stick.body += `M${x} ${scale(open)}V${y}`;
  });
  return { points, coords, line, bars, step, sticks };
}

export function IndexChart({ series }: { series: Series[] }) {
  const gradient = useId();
  const [index, setIndex] = useState(0);
  const [months, setMonths] = useState(6);
  const [showCandles, setShowCandles] = useState(false);
  const [cursor, setCursor] = useState<number | null>(null);
  const { name, points: history } = series[index] ?? series[0];
  const hasCandles = useMemo(
    () => history.every(([, , , open, high, low]) => open != null && high != null && low != null),
    [history],
  );
  const candles = showCandles && hasCandles;
  const { points, coords, line, bars, step, sticks } = useMemo(
    () => plot(history, months, candles),
    [history, months, candles],
  );
  const last = points.length - 1;
  const at = Math.min(cursor ?? last, last);
  const [iso, close, turnover] = points[at];
  const { x, y } = coords[at];
  const lastClose = points[last][1];
  const change = last && points[0][1] ? (lastClose / points[0][1] - 1) * 100 : null;
  const date = shortDate(iso) + " " + iso.slice(0, 4);

  function inspect(e: PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    setCursor(Math.max(0, Math.min(last, Math.round(((e.clientX - r.left) * last) / r.width))));
  }

  return (
    <div className="index-history" data-ui>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        <div className="flex min-h-11 flex-wrap items-center gap-x-2.5 max-[366px]:gap-x-1.5 sm:gap-x-4">
          <label className="relative flex min-h-11 items-center text-[15px] font-medium tracking-tight max-[366px]:text-sm sm:text-lg">
            <ChevronDown className="pointer-events-none absolute right-0 size-4 text-muted-foreground" />
            <select
              className="field-sizing-content h-11 cursor-pointer appearance-none rounded-md bg-transparent pr-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-[var(--ink)]"
              aria-label="Market index"
              value={name}
              onChange={(e) => {
                setIndex(e.target.selectedIndex);
                setCursor(null);
              }}
            >
              {series.map((s) => (
                <option key={s.name} className="bg-card text-foreground">
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-center gap-2 sm:gap-3 sm:before:mr-1 sm:before:h-5 sm:before:border-l sm:before:border-foreground/15">
            <span className="tabular text-lg font-semibold tracking-tight max-[366px]:text-base sm:text-2xl">{price(lastClose)}</span>
            <Change value={change} className="rounded-lg bg-current/10 px-2 py-1 text-xs font-medium sm:text-sm" />
          </div>
        </div>
        <div className="flex items-center gap-2 max-sm:w-full max-sm:justify-between">
          <div className="chart-segments" role="group" aria-label="Index history range">
            {MONTHS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={months === m}
                className="chart-period"
                onClick={() => {
                  setMonths(m);
                  setCursor(null);
                }}
              >
                {label(m)}
              </button>
            ))}
          </div>
          {hasCandles && (
            <div
              role="group"
              aria-label="Chart style"
              className="chart-segments"
            >
              {[ChartLine, ChartCandlestick].map((Icon, i) => (
                <button
                  key={i}
                  className="chart-period grid place-items-center"
                  type="button"
                  aria-label={i ? "Candlestick chart" : "Line chart"}
                  aria-pressed={candles === !!i}
                  onClick={() => {
                    setShowCandles(!!i);
                    setCursor(null);
                  }}
                >
                  <Icon className="size-[18px]" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      {last === 0 ? (
        <p className="grid flex-1 place-items-center text-muted-foreground">
          Only one close is available for this period.
        </p>
      ) : (
        <>
          <div
            className="index-plot"
            role="slider"
            aria-label={name + " closing price by trading day"}
            aria-valuemin={0}
            aria-valuemax={last}
            aria-valuenow={at}
            aria-valuetext={date + ", " + price(close)}
            tabIndex={0}
            onPointerMove={inspect}
            onPointerDown={inspect}
            onPointerCancel={() => setCursor(null)}
            onPointerLeave={(e) => {
              if (e.pointerType !== "touch") setCursor(null);
            }}
            onBlur={() => setCursor(null)}
            onKeyDown={(e) => {
              const next: Record<string, number> = {
                ArrowLeft: at - 1,
                ArrowRight: at + 1,
                ArrowDown: at - 1,
                ArrowUp: at + 1,
                Home: 0,
                End: last,
              };
              if (e.key === "Escape") setCursor(null);
              if (Object.hasOwn(next, e.key)) {
                e.preventDefault();
                setCursor(Math.min(last, Math.max(0, next[e.key])));
              }
            }}
          >
            <svg className="size-full overflow-visible" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden>
              <defs>
                <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
                  <stop stopColor="currentColor" stopOpacity=".28" />
                  <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
              </defs>
              {candles ? (
                sticks.map(({ color, wick, body }) => (
                  <g key={color} stroke={color}>
                    <path d={wick} vectorEffect="non-scaling-stroke" />
                    <path d={body} strokeWidth={Math.min(20, step * 0.68)} strokeLinecap="butt" />
                  </g>
                ))
              ) : (
                <>
                  <path className="index-area" d={line + "V100H0Z"} fill={`url(#${gradient})`} />
                  <path
                    className="index-line"
                    d={line}
                    fill="none"
                    vectorEffect="non-scaling-stroke"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                </>
              )}
              <path className="index-volume" d={bars} stroke="currentColor" strokeWidth={Math.min(10, step * 0.66)} opacity=".32" />
            </svg>
            {cursor !== null && (
              <span
                className="pointer-events-none absolute inset-y-0 border-l border-dashed border-foreground/40"
                style={{ left: x / 10 + "%" }}
              />
            )}
            {(!candles || cursor != null) && (
              <svg className="pointer-events-none size-full overflow-visible" aria-hidden>
                <circle cx={x / 10 + "%"} cy={y + "%"} r="13" fill="currentColor" opacity=".2" />
                <circle
                  cx={x / 10 + "%"}
                  cy={y + "%"}
                  r="6"
                  fill="currentColor"
                  stroke="var(--background)"
                  strokeWidth="2"
                />
              </svg>
            )}
            {cursor !== null && (
              <span
                className="index-tooltip"
                data-below={y < 45 || undefined}
                style={{ left: `clamp(5.5rem, ${x / 10}%, 100% - 5.5rem)`, top: y + "%" }}
              >
                {date} · {price(close)}
                {turnover != null && <span className="block opacity-80">Turnover ₹{crore(turnover)}</span>}
              </span>
            )}
          </div>
          <div className="index-dates font-mono text-xs text-muted-foreground">
            {(last >= 6 ? [0, 1, 2, 3, 4, 5, 6] : [0, 6]).map((i) => {
              const iso = points[Math.round((i * last) / 6)][0];
              return (
                <span
                  key={i}
                  className={i % 2 ? "max-[52rem]:hidden" : undefined}
                  style={{ left: (i * 100) / 6 + "%" }}
                >
                  {shortDate(iso)}
                  {i === 6 && " " + iso.slice(0, 4)}
                </span>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
