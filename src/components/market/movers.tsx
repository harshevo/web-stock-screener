import Link from "next/link";
import { Change } from "@/components/change";
import { Sparkline } from "@/components/sparkline";
import { companyName, crore, isNum, price, ratio, tone } from "@/lib/format";
import type { Num, Ranking } from "@/lib/types";
import { cn } from "@/lib/utils";

type Col = Ranking["columns"][number];

/** A ranking cell in its own unit: a level (price, holding) or a signed move. */
function Cell({ col, v, signed }: { col: Col; v: Num; signed: boolean }) {
  if (col.id === "close") return <>{price(v)}</>;
  if (col.suffix === "%") return signed ? <Change value={v} /> : <>{isNum(v) ? `${v.toFixed(1)}%` : "—"}</>;
  if (col.suffix === " cr") return <span className={cn(signed && tone(v))}>{crore(v)}</span>;
  if (col.suffix === " d") return <>{isNum(v) ? `${v}d` : "—"}</>;
  if (col.suffix === "x") return <>{isNum(v) ? `${v.toFixed(1)}×` : "—"}</>;
  // unitless changes, like a holding's change in points
  if (col.id.endsWith("_chg_1q")) return <span className={tone(v)}>{isNum(v) ? `${v > 0 ? "+" : ""}${v.toFixed(2)} pts` : "—"}</span>;
  return <>{ratio(v)}</>;
}

/** A ranking's first rows: the first column as a level, the second as the move that ranks them. */
/** With `lines`, each row shows its stock's recent closes as a small line. */
export function MoverList({ ranking, rows = 5, ranked = false, lines }: { ranking: Ranking; rows?: number; ranked?: boolean; lines?: Record<string, number[]> }) {
  const [first, second] = ranking.columns;
  return (
    <ul className="flex flex-col">
      {ranking.rows.slice(0, rows).map((r, i) => {
        const name = companyName(r.symbol, r.name);
        return (
          <li key={r.symbol}>
            <Link href={`/stock/${r.symbol}`} className="-mx-2 flex items-center justify-between gap-4 rounded-md px-2 py-2 transition-colors hover:bg-muted/50">
              <span className="flex min-w-0 items-center gap-3">
                {ranked && <span className="tabular w-5 shrink-0 text-right font-mono text-[11px] text-subtle">{i + 1}</span>}
                <span className="flex min-w-0 flex-col">
                  <span className="text-sm font-medium">{r.symbol}</span>
                  {name && <span className="truncate text-xs text-muted-foreground">{name}</span>}
                </span>
              </span>
              {lines?.[r.symbol] && <Sparkline values={lines[r.symbol]} width={56} height={24} className="ml-auto shrink-0" />}
              <span className="tabular flex shrink-0 flex-col items-end font-mono">
                {first && (
                  <span className="text-sm">
                    <Cell col={first} v={r.values[0]} signed={false} />
                  </span>
                )}
                {second && (
                  <span className="text-xs">
                    <Cell col={second} v={r.values[1]} signed />
                  </span>
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
