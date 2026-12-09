import Link from "next/link";
import { getPeers } from "@/lib/data";
import { crore, isNum, price } from "@/lib/format";
import type { About, Num, Shareholding, StockDetail } from "@/lib/types";
import { cn } from "@/lib/utils";
import { periodLabel } from "./statement";
import { ScrollEnd } from "./scroll-end";

const whole = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const pctOf = (v: Num | undefined, digits = 1) =>
  isNum(v) ? `${v.toFixed(digits)}%` : "—";

/** A block of the company page: an anchor for the section nav, its heading, then its content. */
export function Block({
  id,
  title,
  aside,
  children,
  className,
}: {
  id: string;
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn("flex scroll-mt-36 flex-col gap-5", className)}
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h2
          id={`${id}-title`}
          className="text-xl font-semibold tracking-[-0.01em]"
        >
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** What the exchange lists about the company, beside the strengths and weaknesses its figures earn. */
export function AboutBlock({ about }: { about: About }) {
  const facts: [string, string | null][] = [
    ["Sector", about.extra.sector],
    ["Size", about.extra.cap ? `${about.extra.cap} cap` : null],
    [
      "Listed",
      about.listed
        ? new Date(about.listed + "T00:00:00").toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })
        : null,
    ],
    ["ISIN", about.isin],
    ["Face value", isNum(about.face_value) ? `₹${about.face_value}` : null],
    [
      "Shares in issue",
      isNum(about.shares) ? `${(about.shares / 1e7).toFixed(2)} Cr` : null,
    ],
    ["Shareholders", isNum(about.holders) ? whole.format(about.holders) : null],
    [
      "F&O lot",
      about.in_fno && isNum(about.lot_size)
        ? whole.format(about.lot_size)
        : null,
    ],
    ["Results", about.extra.basis],
  ];
  const shown = facts.filter((f): f is [string, string] => !!f[1]);
  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr_1fr]">
      <div className="rounded-xl border bg-surface/60 p-5">
        <h3 className="text-sm font-medium">About {about.name}</h3>
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
          {shown.map(([k, v]) => (
            <div key={k} className="flex min-w-0 flex-col gap-0.5">
              <dt className="text-xs text-muted-foreground">{k}</dt>
              <dd className="truncate font-medium" title={v}>
                {v}
              </dd>
            </div>
          ))}
        </dl>
        {about.extra.indices.length > 0 && (
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            In {about.extra.indices.length} indices:{" "}
            {about.extra.indices
              .slice(0, 6)
              .map((i) => i.replace(/^NIFTY/, "Nifty"))
              .join(", ")}
            {about.extra.indices.length > 6
              ? ` and ${about.extra.indices.length - 6} more`
              : ""}
            .
          </p>
        )}
      </div>
      <Notes
        title="Pros"
        tone="up"
        notes={about.pros}
        empty="None of the rules for a strength is met."
      />
      <Notes
        title="Cons"
        tone="down"
        notes={about.cons}
        empty="None of the rules for a weakness is met."
      />
    </div>
  );
}

function Notes({
  title,
  tone,
  notes,
  empty,
}: {
  title: string;
  tone: "up" | "down";
  notes: About["pros"];
  empty: string;
}) {
  return (
    <div className="rounded-xl border bg-surface/60 p-5">
      <h3
        className={cn(
          "flex items-center gap-2 text-sm font-medium",
          tone === "up" ? "text-up" : "text-down",
        )}
      >
        <span
          className={cn(
            "size-2 rounded-full",
            tone === "up" ? "bg-up" : "bg-down",
          )}
        />
        {title}
      </h3>
      {notes.length ? (
        <ul className="mt-4 flex flex-col gap-3 text-sm leading-snug">
          {notes.map((n) => (
            <li key={n.metric} className="text-foreground/85">
              {n.text}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">{empty}</p>
      )}
    </div>
  );
}

const PEER_FIELDS = [
  "close",
  "pe",
  "market_cap",
  "dividend_yield",
  "pat",
  "pat_yoy",
  "sales",
  "sales_yoy",
  "roce",
] as const;
const PEER_COLS: {
  id: (typeof PEER_FIELDS)[number];
  label: string;
  unit: string;
  show: (v: Num) => string;
}[] = [
  { id: "close", label: "Price", unit: "₹", show: price },
  {
    id: "pe",
    label: "P/E",
    unit: "",
    show: (v) => (isNum(v) ? v.toFixed(1) : "—"),
  },
  {
    id: "market_cap",
    label: "Market cap",
    unit: "₹ Cr",
    show: (v) => (isNum(v) ? whole.format(v) : "—"),
  },
  {
    id: "dividend_yield",
    label: "Div. yield",
    unit: "",
    show: (v) => pctOf(v, 2),
  },
  {
    id: "pat",
    label: "Net profit",
    unit: "₹ Cr, 12m",
    show: (v) => (isNum(v) ? whole.format(v) : "—"),
  },
  {
    id: "pat_yoy",
    label: "Profit growth",
    unit: "quarter, y/y",
    show: (v) => pctOf(v, 0),
  },
  {
    id: "sales",
    label: "Sales",
    unit: "₹ Cr, 12m",
    show: (v) => (isNum(v) ? whole.format(v) : "—"),
  },
  {
    id: "sales_yoy",
    label: "Sales growth",
    unit: "quarter, y/y",
    show: (v) => pctOf(v, 0),
  },
  { id: "roce", label: "ROCE", unit: "", show: (v) => pctOf(v, 0) },
];

function median(vs: Num[]): Num {
  const xs = vs.filter(isNum).sort((a, b) => a - b);
  if (!xs.length) return null;
  const m = Math.floor(xs.length / 2);
  return xs.length % 2 ? xs[m] : (xs[m - 1] + xs[m]) / 2;
}

/** The sector's biggest companies by market cap, the company among them, and the medians. */
export async function Peers({ stock }: { stock: StockDetail }) {
  if (!stock.sector)
    return (
      <p className="text-sm text-muted-foreground">
        The exchange lists no sector for this company.
      </p>
    );
  // a company the table has no figures for compares with nothing, so it is left out
  const rows = (await getPeers(stock.sector, PEER_FIELDS.join(","), 20))
    .filter(
      (r) => isNum(r.values.market_cap) && isNum(r.values.pe ?? r.values.sales),
    )
    .slice(0, 10);
  if (!rows.some((r) => r.symbol === stock.symbol)) {
    rows.push({
      symbol: stock.symbol,
      name: stock.name,
      sector: stock.sector,
      cap: stock.cap,
      values: Object.fromEntries(
        PEER_FIELDS.map((f) => [
          f,
          (stock.metrics as Record<string, Num>)[f] ?? null,
        ]),
      ),
    });
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        The {rows.length} largest companies in{" "}
        <span className="text-foreground">{stock.sector}</span> by market cap.
      </p>
      <ScrollEnd label="Peer comparison" className="border bg-surface/60">
        <table className="w-full min-w-max border-collapse text-sm">
          <thead>
            <tr className="border-b">
              <th
                scope="col"
                className="sticky left-0 z-[1] bg-surface px-4 py-3 text-left font-medium text-muted-foreground"
              >
                Company
              </th>
              {PEER_COLS.map((c) => (
                <th
                  key={c.id}
                  scope="col"
                  className="px-4 py-3 text-right align-bottom font-medium whitespace-nowrap text-muted-foreground"
                >
                  {c.unit && (
                    <span className="block text-[11px] font-normal text-subtle">
                      {c.unit}
                    </span>
                  )}
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const me = r.symbol === stock.symbol;
              return (
                <tr
                  key={r.symbol}
                  className={cn(
                    "transition-colors duration-150 hover:bg-foreground/[0.03]",
                    me && "bg-primary/[0.06] hover:bg-primary/[0.08]",
                  )}
                >
                  <th
                    scope="row"
                    className={cn(
                      "sticky left-0 z-[1] px-4 py-2.5 text-left font-normal",
                      me
                        ? "bg-[color-mix(in_oklch,var(--surface),var(--primary)_6%)]"
                        : "bg-surface",
                    )}
                  >
                    {me ? (
                      <span className="font-semibold">{r.symbol}</span>
                    ) : (
                      <Link
                        href={`/stock/${r.symbol}`}
                        className="font-medium text-foreground/90 underline-offset-4 hover:text-foreground hover:underline"
                      >
                        {r.symbol}
                      </Link>
                    )}
                  </th>
                  {PEER_COLS.map((c) => (
                    <td
                      key={c.id}
                      className={cn(
                        "tabular px-4 py-2.5 text-right font-mono whitespace-nowrap",
                        (c.id === "pat_yoy" || c.id === "sales_yoy") &&
                          isNum(r.values[c.id]) &&
                          ((r.values[c.id] as number) < 0
                            ? "text-down"
                            : "text-up"),
                      )}
                    >
                      {c.show(r.values[c.id] ?? null)}
                    </td>
                  ))}
                </tr>
              );
            })}
            <tr className="border-t border-foreground/10 text-muted-foreground">
              <th
                scope="row"
                className="sticky left-0 z-[1] bg-surface px-4 py-2.5 text-left font-medium"
              >
                Median of {rows.length}
              </th>
              {PEER_COLS.map((c) => (
                <td
                  key={c.id}
                  className="tabular px-4 py-2.5 text-right font-mono whitespace-nowrap"
                >
                  {c.show(median(rows.map((r) => r.values[c.id] ?? null)))}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </ScrollEnd>
    </div>
  );
}

/** Growth over spans, as compounded rates, from the table's own metrics; a span the company lacks is left out. */
export function Growth({ m }: { m: Record<string, Num> }) {
  const cagr = (total: Num, years: number): Num =>
    isNum(total) && total > -100
      ? (Math.pow(1 + total / 100, 1 / years) - 1) * 100
      : null;
  const cards: { title: string; rows: [string, Num][] }[] = [
    {
      title: "Compounded sales growth",
      rows: [
        ["10 years", m.sales_cagr_10y],
        ["5 years", m.sales_cagr_5y],
        ["3 years", m.sales_cagr_3y],
        ["TTM", m.sales_ttm_growth],
      ],
    },
    {
      title: "Compounded profit growth",
      rows: [
        ["10 years", m.pat_cagr_10y],
        ["5 years", m.pat_cagr_5y],
        ["3 years", m.pat_cagr_3y],
        ["TTM", m.pat_ttm_growth],
      ],
    },
    {
      title: "Stock price CAGR",
      rows: [
        ["5 years", cagr(m.ret_5y, 5)],
        ["3 years", cagr(m.ret_3y, 3)],
        ["1 year", m.ret_1y],
      ],
    },
    {
      title: "Return on equity",
      rows: [
        ["3-year average", m.roe_3y_avg],
        ["Last 12 months", m.roe],
      ],
    },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((c) => {
        const rows = c.rows.filter(([, v]) => isNum(v));
        if (!rows.length) return null;
        return (
          <div key={c.title} className="rounded-xl border bg-surface/60 p-5">
            <h3 className="text-sm font-medium">{c.title}</h3>
            <dl className="mt-3 flex flex-col gap-1.5 text-sm">
              {rows.map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-baseline justify-between gap-4"
                >
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd
                    className={cn(
                      "tabular font-mono",
                      (v as number) < 0 && "text-down",
                    )}
                  >
                    {(v as number).toFixed(0)}%
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        );
      })}
    </div>
  );
}

const HOLDER_COLORS: Record<string, string> = {
  promoter: "var(--chart-1)",
  fii: "var(--chart-2)",
  dii: "var(--chart-3)",
  public: "var(--subtle)",
};

/** The latest split as one bar, then every filing as a table. */
export function ShareholdingBlock({ data }: { data: Shareholding }) {
  const last = data.periods.length - 1;
  const parts = ["promoter", "fii", "dii", "public"]
    .map((id) => data.rows.find((r) => r.id === id))
    .filter((r): r is NonNullable<typeof r> => !!r && isNum(r.values[last]));
  const holders = data.rows.find((r) => r.id === "holders");
  const body = data.rows.filter((r) => r.id !== "holders");
  return (
    <div className="flex flex-col gap-5">
      {parts.length > 0 && (
        <div className="flex flex-col gap-3">
          <div
            className="flex h-3 overflow-hidden rounded-full"
            role="img"
            aria-label={parts
              .map(
                (p) => `${p.label} ${(p.values[last] as number).toFixed(1)}%`,
              )
              .join(", ")}
          >
            {parts.map((p) => (
              <div
                key={p.id}
                style={{
                  width: `${p.values[last]}%`,
                  background: HOLDER_COLORS[p.id],
                }}
              />
            ))}
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {parts.map((p) => (
              <li key={p.id} className="flex items-center gap-2">
                <span
                  className="size-2 rounded-full"
                  style={{ background: HOLDER_COLORS[p.id] }}
                />
                <span className="text-muted-foreground">{p.label}</span>
                <span className="tabular font-mono">
                  {(p.values[last] as number).toFixed(2)}%
                </span>
              </li>
            ))}
            {data.pledged !== null && (
              <li className="text-muted-foreground">
                {data.pledged
                  ? "Some promoter shares are pledged"
                  : "No promoter shares pledged"}
              </li>
            )}
          </ul>
        </div>
      )}
      <ScrollEnd
        label="Shareholding by filing"
        className="border bg-surface/60"
      >
        <table className="w-full min-w-max border-collapse text-sm">
          <thead>
            <tr className="border-b">
              <th
                scope="col"
                className="sticky left-0 z-[1] bg-surface px-4 py-3 text-left"
              >
                <span className="sr-only">Holder</span>
              </th>
              {data.periods.map((p) => (
                <th
                  key={p}
                  scope="col"
                  className="px-4 py-3 text-right font-medium whitespace-nowrap text-muted-foreground"
                >
                  {periodLabel(p)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...body, ...(holders ? [holders] : [])].map((r) => (
              <tr
                key={r.id}
                className={cn(
                  "transition-colors duration-150 hover:bg-foreground/[0.03]",
                  r.id === "holders" && "border-t border-foreground/10",
                )}
              >
                <th
                  scope="row"
                  className={cn(
                    "sticky left-0 z-[1] bg-surface px-4 py-2.5 text-left font-normal whitespace-nowrap",
                    ["promoter", "fii", "dii", "public"].includes(r.id)
                      ? "text-foreground"
                      : "pl-7 text-muted-foreground",
                  )}
                >
                  {r.label}
                </th>
                {r.values.map((v, i) => (
                  <td
                    key={data.periods[i]}
                    className="tabular px-4 py-2.5 text-right font-mono whitespace-nowrap"
                  >
                    {isNum(v)
                      ? r.id === "holders"
                        ? whole.format(v)
                        : `${v.toFixed(2)}%`
                      : ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollEnd>
    </div>
  );
}

/** Market cap in the header's own words. */
export const capOf = (v: Num) => crore(v);
