import type {
  Num,
  Statement as StatementData,
  StatementRow,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { ScrollEnd } from "./scroll-end";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const whole = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const two = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** "2026-09-30" as "Sep 2026"; anything else as it is. */
export function periodLabel(p: string) {
  const m = /^(\d{4})-(\d{2})-\d{2}$/.exec(p);
  return m ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : p;
}

/** A period as two lines for a column head: the month small, the year under it. */
function Head({ p }: { p: string }) {
  const m = /^(\d{4})-(\d{2})-\d{2}$/.exec(p);
  return (
    <span className="flex flex-col items-end leading-tight">
      <span className="text-[11px] font-normal text-muted-foreground">
        {m ? MONTHS[Number(m[2]) - 1] : "Last"}
      </span>
      <span className="font-medium">
        {m ? m[1] : p === "TTM" ? "12 mo" : p}
      </span>
    </span>
  );
}

const ok = (v: Num | undefined): v is number =>
  v !== null && v !== undefined && Number.isFinite(v);

function cell(row: StatementRow, v: Num) {
  if (!ok(v)) return "";
  if (row.percent)
    return `${Math.abs(v) < 10 && !Number.isInteger(v) && row.id.includes("npa") ? v.toFixed(2) : v.toFixed(0)}%`;
  if (row.id === "eps") return two.format(v);
  return whole.format(v);
}

/** The row's periods as little bars, the newest drawn in the accent; a loss hangs below the line. */
function Trend({ values }: { values: Num[] }) {
  const vs = values.slice(-12);
  const nums = vs.filter(ok);
  if (nums.length < 2) return null;
  const W = 84,
    H = 24;
  const hi = Math.max(0, ...nums);
  const lo = Math.min(0, ...nums);
  const span = hi - lo || 1;
  const zero = H * (hi / span);
  const w = W / vs.length;
  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      aria-hidden
      className="ml-auto block overflow-visible"
    >
      {vs.map((v, i) => {
        if (!ok(v)) return null;
        const h = Math.max(1, (Math.abs(v) / span) * H);
        const last = i === vs.length - 1;
        return (
          <rect
            key={i}
            x={i * w + w * 0.15}
            y={v >= 0 ? zero - h : zero}
            width={w * 0.7}
            height={h}
            rx={1}
            className={
              v < 0
                ? "fill-down/70"
                : last
                  ? "fill-primary"
                  : "fill-foreground/25"
            }
          />
        );
      })}
    </svg>
  );
}

/**
 * A statement as a table: periods across with the newest at the right and
 * tinted, the line names in a column that stays put while the figures
 * scroll. Totals sit on a band; ratios are set smaller under the line they
 * come from. With `growth`, the newest period is set against the one that
 * many periods earlier (4 for quarters: the same quarter a year before).
 */
export function Statement({
  data,
  label,
  growth,
}: {
  data: StatementData;
  label: string;
  growth?: { back: number; label: string };
}) {
  if (data.rows.length === 0 || data.periods.length === 0)
    return <p className="text-sm text-muted-foreground">Nothing filed yet.</p>;
  const last = data.periods.length - 1;
  const change = (r: StatementRow) => {
    if (!growth || r.percent) return null;
    const now = r.values[last];
    const then = r.values[last - growth.back];
    return ok(now) && ok(then) && then > 0 ? ((now - then) / then) * 100 : null;
  };
  const edge =
    "sticky left-0 z-[1] after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-border";
  return (
    <ScrollEnd label={label} className="rounded-2xl border bg-surface/60">
      <table className="w-full min-w-max border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            <th
              scope="col"
              className={cn(
                edge,
                "min-w-44 border-b bg-surface px-5 py-3 text-left text-xs font-medium text-muted-foreground",
              )}
            >
              ₹ crore
            </th>
            {data.periods.map((p, i) => (
              <th
                key={p}
                scope="col"
                className={cn(
                  "border-b px-4 py-3 text-right whitespace-nowrap",
                  i === last && "bg-primary/[0.07] text-primary",
                )}
              >
                <Head p={p} />
              </th>
            ))}
            {growth && (
              <th
                scope="col"
                className="border-b px-4 py-3 text-right text-xs font-medium whitespace-nowrap text-muted-foreground"
              >
                {growth.label}
              </th>
            )}
            <th
              scope="col"
              className="border-b py-3 pr-5 pl-4 text-right text-xs font-medium text-muted-foreground"
            >
              Trend
            </th>
          </tr>
        </thead>
        <tbody>
          {data.rows.map((r) => {
            const g = change(r);
            const band = r.total && "bg-foreground/[0.035]";
            return (
              <tr key={r.id} className="group">
                <th
                  scope="row"
                  className={cn(
                    edge,
                    "bg-surface px-5 text-left whitespace-nowrap transition-colors duration-150 group-hover:bg-[color-mix(in_oklch,var(--surface),var(--foreground)_4%)]",
                    r.total
                      ? "py-3 font-semibold"
                      : r.percent
                        ? "py-1.5 pl-8 text-xs font-normal text-muted-foreground"
                        : "py-2.5 font-normal text-foreground/85",
                    r.total &&
                      "bg-[color-mix(in_oklch,var(--surface),var(--foreground)_3.5%)]",
                  )}
                >
                  {r.label}
                </th>
                {r.values.map((v, i) => (
                  <td
                    key={data.periods[i]}
                    className={cn(
                      "tabular px-4 text-right font-mono whitespace-nowrap transition-colors duration-150 group-hover:bg-foreground/[0.03]",
                      r.total
                        ? "py-3 font-semibold"
                        : r.percent
                          ? "py-1.5 text-xs text-muted-foreground"
                          : "py-2.5",
                      band,
                      ok(v) && v < 0 && "text-down",
                      i === last &&
                        "bg-primary/[0.07] group-hover:bg-primary/[0.1]",
                    )}
                  >
                    {cell(r, v)}
                  </td>
                ))}
                {growth && (
                  <td
                    className={cn(
                      "px-4 text-right whitespace-nowrap transition-colors duration-150 group-hover:bg-foreground/[0.03]",
                      band,
                    )}
                  >
                    {g !== null && (
                      <span
                        className={cn(
                          "tabular inline-flex rounded-md px-1.5 py-0.5 font-mono text-xs",
                          g >= 0 ? "bg-up/12 text-up" : "bg-down/12 text-down",
                        )}
                      >
                        {g >= 0 ? "+" : ""}
                        {g.toFixed(0)}%
                      </span>
                    )}
                  </td>
                )}
                <td
                  className={cn(
                    "py-1.5 pr-5 pl-4 transition-colors duration-150 group-hover:bg-foreground/[0.03]",
                    band,
                  )}
                >
                  {!r.percent && <Trend values={r.values} />}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </ScrollEnd>
  );
}
