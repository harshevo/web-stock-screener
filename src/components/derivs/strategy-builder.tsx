"use client";

import { PlusIcon, XIcon } from "lucide-react";
import { useMemo, useState } from "react";
import type { ChainStrike } from "@/lib/types";
import { cn } from "@/lib/utils";

type Right = "CE" | "PE";
interface Leg {
  id: number;
  side: 1 | -1; // buy, sell
  right: Right;
  strike: number;
  lots: number;
}

const whole = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const press =
  "transition-[transform,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]";

/** A ready-made position, in steps of strikes from the money. */
const PRESETS: { name: string; legs: [1 | -1, Right, number][] }[] = [
  {
    name: "Long straddle",
    legs: [
      [1, "CE", 0],
      [1, "PE", 0],
    ],
  },
  {
    name: "Short straddle",
    legs: [
      [-1, "CE", 0],
      [-1, "PE", 0],
    ],
  },
  {
    name: "Long strangle",
    legs: [
      [1, "CE", 2],
      [1, "PE", -2],
    ],
  },
  {
    name: "Short strangle",
    legs: [
      [-1, "CE", 2],
      [-1, "PE", -2],
    ],
  },
  {
    name: "Bull call spread",
    legs: [
      [1, "CE", 0],
      [-1, "CE", 2],
    ],
  },
  {
    name: "Bear put spread",
    legs: [
      [1, "PE", 0],
      [-1, "PE", -2],
    ],
  },
  {
    name: "Iron condor",
    legs: [
      [-1, "PE", -2],
      [1, "PE", -4],
      [-1, "CE", 2],
      [1, "CE", 4],
    ],
  },
];

/**
 * Legs priced at the day's closing premiums, and what the position pays at
 * expiry across prices around the spot. A closing price is the day's last
 * trade, so a thinly traded strike's premium can be stale.
 */
export function StrategyBuilder({
  strikes,
  spot,
  lot,
}: {
  strikes: ChainStrike[];
  spot: number;
  lot: number;
}) {
  const priced = useMemo(
    () => strikes.filter((s) => s.call_close !== null || s.put_close !== null),
    [strikes],
  );
  const atm = useMemo(
    () =>
      priced.reduce(
        (b, s, i) =>
          Math.abs(s.strike - spot) < Math.abs(priced[b].strike - spot) ? i : b,
        0,
      ),
    [priced, spot],
  );
  const at = (step: number) =>
    priced[Math.min(priced.length - 1, Math.max(0, atm + step))]?.strike ??
    spot;
  const [legs, setLegs] = useState<Leg[]>(() =>
    PRESETS[1].legs.map(([side, right, step], i) => ({
      id: i,
      side,
      right,
      strike: at(step),
      lots: 1,
    })),
  );
  const [preset, setPreset] = useState(PRESETS[1].name);

  const premium = (l: Leg) => {
    const s = priced.find((x) => x.strike === l.strike);
    return (l.right === "CE" ? s?.call_close : s?.put_close) ?? null;
  };
  const usable = legs.filter((l) => premium(l) !== null);
  const pay = (price: number) =>
    usable.reduce((sum, l) => {
      const intrinsic =
        l.right === "CE"
          ? Math.max(0, price - l.strike)
          : Math.max(0, l.strike - price);
      return sum + l.side * (intrinsic - (premium(l) as number)) * l.lots * lot;
    }, 0);

  const lo = Math.min(spot * 0.9, ...usable.map((l) => l.strike * 0.97));
  const hi = Math.max(spot * 1.1, ...usable.map((l) => l.strike * 1.03));
  const xs = Array.from({ length: 161 }, (_, i) => lo + ((hi - lo) * i) / 160);
  const ys = xs.map(pay);
  const net = usable.reduce(
    (s, l) => s - l.side * (premium(l) as number) * l.lots * lot,
    0,
  );
  // beyond the last strike the payoff runs on in a straight line: its slope says whether it is capped
  const right = usable.reduce(
    (s, l) => s + (l.right === "CE" ? l.side * l.lots * lot : 0),
    0,
  );
  const left = usable.reduce(
    (s, l) => s + (l.right === "PE" ? -l.side * l.lots * lot : 0),
    0,
  );
  const maxProfit = right > 0 || left < 0 ? null : Math.max(...ys);
  const maxLoss = right < 0 || left > 0 ? null : Math.min(...ys);
  const breakevens = xs.flatMap((x, i) =>
    i > 0 && Math.sign(ys[i]) !== Math.sign(ys[i - 1])
      ? [x - (ys[i] * (x - xs[i - 1])) / (ys[i] - ys[i - 1])]
      : [],
  );

  const choose = (name: string) => {
    const p = PRESETS.find((x) => x.name === name);
    if (!p) return;
    setPreset(name);
    setLegs(
      p.legs.map(([side, right, step], i) => ({
        id: Date.now() + i,
        side,
        right,
        strike: at(step),
        lots: 1,
      })),
    );
  };
  const change = (id: number, patch: Partial<Leg>) => {
    setPreset("");
    setLegs((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  // the payoff drawn in a box 640 by 240
  const W = 640,
    H = 240,
    pad = 8;
  const yMax = Math.max(1, ...ys.map(Math.abs));
  const px = (x: number) => ((x - lo) / (hi - lo)) * W;
  const py = (y: number) => H / 2 - (y / yMax) * (H / 2 - pad);
  const line = xs
    .map(
      (x, i) => `${i ? "L" : "M"}${px(x).toFixed(1)},${py(ys[i]).toFixed(1)}`,
    )
    .join("");
  const area = `${line}L${W},${H / 2}L0,${H / 2}Z`;

  return (
    <div className="flex flex-col gap-5">
      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Ready-made positions"
      >
        {PRESETS.map((p) => (
          <button
            key={p.name}
            type="button"
            aria-pressed={preset === p.name}
            onClick={() => choose(p.name)}
            className={cn(
              "h-9 rounded-lg border px-3 text-sm text-muted-foreground hover:text-foreground",
              press,
              preset === p.name &&
                "border-primary/40 bg-primary/10 text-primary hover:text-primary",
            )}
          >
            {p.name}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="flex flex-col gap-2">
          {legs.map((l) => (
            <div
              key={l.id}
              className="grid grid-cols-[auto_auto_minmax(0,1fr)_4.5rem_auto_auto] items-center gap-2 rounded-xl border bg-surface/60 p-2 text-sm"
            >
              <button
                type="button"
                onClick={() => change(l.id, { side: l.side === 1 ? -1 : 1 })}
                className={cn(
                  "h-9 w-14 rounded-lg font-medium",
                  press,
                  l.side === 1 ? "bg-up/15 text-up" : "bg-down/15 text-down",
                )}
                aria-label={`${l.side === 1 ? "Buy" : "Sell"}, switch`}
              >
                {l.side === 1 ? "Buy" : "Sell"}
              </button>
              <button
                type="button"
                onClick={() =>
                  change(l.id, { right: l.right === "CE" ? "PE" : "CE" })
                }
                className={cn(
                  "h-9 w-12 rounded-lg bg-foreground/[0.06] font-mono",
                  press,
                )}
                aria-label={`${l.right === "CE" ? "Call" : "Put"}, switch`}
              >
                {l.right}
              </button>
              <select
                value={l.strike}
                onChange={(e) =>
                  change(l.id, { strike: Number(e.target.value) })
                }
                aria-label="Strike"
                className="h-9 min-w-0 rounded-lg border bg-background px-2 font-mono"
              >
                {priced.map((s) => (
                  <option key={s.strike} value={s.strike}>
                    {whole.format(s.strike)}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={500}
                value={l.lots}
                onChange={(e) =>
                  change(l.id, {
                    lots: Math.max(
                      1,
                      Math.min(500, Number(e.target.value) || 1),
                    ),
                  })
                }
                aria-label="Lots"
                className="h-9 rounded-lg border bg-background px-2 font-mono"
              />
              <span className="tabular w-16 text-right font-mono text-muted-foreground">
                {premium(l) === null ? "no trade" : premium(l)?.toFixed(2)}
              </span>
              <button
                type="button"
                onClick={() => setLegs((ls) => ls.filter((x) => x.id !== l.id))}
                aria-label="Remove the leg"
                className={cn(
                  "grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground",
                  press,
                )}
              >
                <XIcon className="size-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setLegs((ls) => [
                ...ls,
                {
                  id: Date.now(),
                  side: 1,
                  right: "CE",
                  strike: at(0),
                  lots: 1,
                },
              ])
            }
            className={cn(
              "inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-dashed text-sm text-muted-foreground hover:text-foreground",
              press,
            )}
          >
            <PlusIcon className="size-4" />
            Add a leg
          </button>
          <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            <Fact
              k={net >= 0 ? "Premium received" : "Premium paid"}
              v={`₹${whole.format(Math.abs(net))}`}
            />
            <Fact k="Lot size" v={whole.format(lot)} />
            <Fact
              k="Most it can make"
              v={
                maxProfit === null ? "Unlimited" : `₹${whole.format(maxProfit)}`
              }
              tone="up"
            />
            <Fact
              k="Most it can lose"
              v={
                maxLoss === null
                  ? "Unlimited"
                  : `₹${whole.format(Math.abs(maxLoss))}`
              }
              tone="down"
            />
            <Fact
              k="Breaks even at"
              v={
                breakevens.length
                  ? breakevens.map((b) => whole.format(b)).join(" and ")
                  : "—"
              }
              wide
            />
          </dl>
        </div>

        <figure className="flex flex-col gap-2 rounded-xl border bg-surface/60 p-4">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full overflow-visible"
            role="img"
            aria-label="Profit and loss at expiry by the underlying's price"
          >
            <defs>
              <clipPath id="above">
                <rect x="0" y="0" width={W} height={H / 2} />
              </clipPath>
              <clipPath id="below">
                <rect x="0" y={H / 2} width={W} height={H / 2} />
              </clipPath>
            </defs>
            <path
              d={area}
              clipPath="url(#above)"
              fill="var(--up)"
              opacity="0.15"
            />
            <path
              d={area}
              clipPath="url(#below)"
              fill="var(--down)"
              opacity="0.15"
            />
            <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="var(--border)" />
            <line
              x1={px(spot)}
              x2={px(spot)}
              y1="0"
              y2={H}
              stroke="var(--muted-foreground)"
              strokeDasharray="3 4"
            />
            <path
              d={line}
              fill="none"
              stroke="var(--foreground)"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <figcaption className="flex justify-between font-mono text-xs text-muted-foreground">
            <span>{whole.format(lo)}</span>
            <span>Spot {whole.format(spot)}</span>
            <span>{whole.format(hi)}</span>
          </figcaption>
        </figure>
      </div>
    </div>
  );
}

function Fact({
  k,
  v,
  tone,
  wide,
}: {
  k: string;
  v: string;
  tone?: "up" | "down";
  wide?: boolean;
}) {
  return (
    <div className={cn("flex flex-col gap-0.5", wide && "col-span-2")}>
      <dt className="text-xs text-muted-foreground">{k}</dt>
      <dd
        className={cn(
          "tabular font-mono",
          tone === "up" && "text-up",
          tone === "down" && "text-down",
        )}
      >
        {v}
      </dd>
    </div>
  );
}
