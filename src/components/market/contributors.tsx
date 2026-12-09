import Link from "next/link";
import { api } from "@/lib/api";
import { getIndices } from "@/lib/data";
import type { StocksAnswer } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * What each Nifty 50 company added to or took from the index on the day,
 * in index points. A member's weight is its market cap the day before over
 * the fifty's; the exchange weighs by free float, so these are close to the
 * published contributions, not equal to them.
 */
export async function Contributors() {
  const [answer, indices] = await Promise.all([
    api<StocksAnswer>("/stocks", {
      index: "NIFTY 50",
      fields: "market_cap,change_pct",
      limit: 60,
    }),
    getIndices(),
  ]);
  const nifty = indices.find((i) => i.name.toUpperCase() === "NIFTY 50");
  const rows = (answer?.stocks ?? []).flatMap((s) => {
    const cap = s.values.market_cap;
    const r = s.values.change_pct;
    return cap && r !== null && r !== undefined
      ? [{ symbol: s.symbol, before: cap / (1 + r / 100), r }]
      : [];
  });
  if (!nifty || rows.length < 40) return null;
  const total = rows.reduce((t, x) => t + x.before, 0);
  const prev = nifty.close - (nifty.points ?? 0);
  const all = rows
    .map((x) => ({ ...x, pts: (prev * (x.before / total) * x.r) / 100 }))
    .sort((a, b) => b.pts - a.pts);
  const top = all.slice(0, 8);
  const bottom = all.slice(-8).reverse();
  const max = Math.max(...all.map((x) => Math.abs(x.pts)), 0.01);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Column title="Added the most" rows={top} max={max} />
      <Column title="Took away the most" rows={bottom} max={max} />
    </div>
  );
}

function Column({
  title,
  rows,
  max,
}: {
  title: string;
  rows: { symbol: string; pts: number; r: number }[];
  max: number;
}) {
  return (
    <div className="rounded-xl border bg-surface/60 p-4">
      <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
      <ul className="mt-3 flex flex-col">
        {rows.map((x) => (
          <li key={x.symbol}>
            <Link
              href={`/stock/${x.symbol}`}
              className="grid grid-cols-[6.5rem_minmax(0,1fr)_4rem_3.5rem] items-center gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors duration-150 hover:bg-foreground/[0.04]"
            >
              <span className="truncate font-medium">{x.symbol}</span>
              <span className="h-1.5 rounded-full bg-foreground/[0.06]">
                <span
                  className={cn(
                    "block h-full rounded-full",
                    x.pts >= 0 ? "bg-up" : "bg-down",
                  )}
                  style={{ width: `${(Math.abs(x.pts) / max) * 100}%` }}
                />
              </span>
              <span
                className={cn(
                  "tabular text-right font-mono",
                  x.pts >= 0 ? "text-up" : "text-down",
                )}
              >
                {x.pts >= 0 ? "+" : ""}
                {x.pts.toFixed(1)}
              </span>
              <span className="tabular text-right font-mono text-xs text-muted-foreground">
                {x.r >= 0 ? "+" : ""}
                {x.r.toFixed(1)}%
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
