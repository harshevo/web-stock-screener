import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { OiProfile } from "@/components/market/oi-profile";
import { Page, Panel } from "@/components/section";
import { Stat } from "@/components/stat";
import { Skeleton } from "@/components/ui/skeleton";
import { SeriesChart } from "@/components/derivs/series-chart";
import { StrategyBuilder } from "@/components/derivs/strategy-builder";
import {
  getChain,
  getFuturesHistory,
  getOiChain,
  getOptionsHistory,
} from "@/lib/data";
import { compact, num, pct } from "@/lib/format";
import type {
  ChainOn,
  FutureDay,
  FuturesHistory,
  OptionsHistory,
} from "@/lib/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Futures and options" };

const INDICES = ["NIFTY", "BANKNIFTY", "FINNIFTY", "MIDCPNIFTY"];

const TOOLS = [
  { id: "chain", label: "Option chain" },
  { id: "oi", label: "Open interest" },
  { id: "strikes", label: "Multi-strike OI" },
  { id: "trend", label: "PCR and max pain" },
  { id: "straddle", label: "Straddle and strangle" },
  { id: "builder", label: "Strategy builder" },
  { id: "futures", label: "Futures trend" },
] as const;
type Tool = (typeof TOOLS)[number]["id"];

const one = (v: string | string[] | undefined) =>
  typeof v === "string" && v ? v : undefined;
const whole = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const day = (d: string) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
const press =
  "transition-[transform,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]";

export default function Derivatives(props: PageProps<"/derivatives">) {
  return (
    <Page>
      <Suspense fallback={<Skeleton className="h-[640px] rounded-xl" />}>
        <Desk searchParams={props.searchParams} />
      </Suspense>
    </Page>
  );
}

async function Desk({
  searchParams,
}: {
  searchParams: PageProps<"/derivatives">["searchParams"];
}) {
  const sp = await searchParams;
  const u =
    (one(sp.u) ?? "NIFTY")
      .toUpperCase()
      .replace(/[^A-Z0-9&_-]/g, "")
      .slice(0, 20) || "NIFTY";
  const tool: Tool = TOOLS.some((t) => t.id === sp.tool)
    ? (sp.tool as Tool)
    : "chain";
  const expiry = one(sp.expiry);
  const date = one(sp.date);
  const [h, fut] = await Promise.all([
    getOptionsHistory(u, expiry),
    getFuturesHistory(u),
  ]);
  const link = (p: Record<string, string | undefined>) => {
    const q = new URLSearchParams(
      Object.entries({ u, tool, expiry, ...p }).filter(
        (e): e is [string, string] => !!e[1],
      ),
    );
    return `/derivatives?${q}`;
  };

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">
            Futures and options
          </h1>
          <p className="max-w-prose text-sm text-muted-foreground">
            Each day&rsquo;s closing chain from the exchange&rsquo;s F&amp;O
            files, for an index or any stock in F&amp;O. End of day only:
            nothing here moves during the session.
          </p>
        </div>
        <form action="/derivatives" className="flex items-center gap-2">
          <input type="hidden" name="tool" value={tool} />
          <label htmlFor="u" className="sr-only">
            Underlying
          </label>
          <input
            id="u"
            name="u"
            defaultValue={INDICES.includes(u) ? "" : u}
            placeholder="A stock, like RELIANCE"
            autoComplete="off"
            spellCheck={false}
            className="h-10 w-56 rounded-xl border bg-background px-3 font-mono text-sm uppercase placeholder:font-sans placeholder:normal-case"
          />
          <button
            className={cn(
              "h-10 rounded-xl bg-foreground px-4 text-sm font-medium text-background",
              press,
            )}
          >
            Open
          </button>
        </form>
      </header>

      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Underlying"
      >
        {INDICES.map((i) => (
          <Link
            key={i}
            href={link({ u: i, expiry: undefined, date: undefined })}
            aria-current={i === u ? "true" : undefined}
            className={cn(
              "inline-flex h-9 items-center rounded-lg border px-3 text-sm text-muted-foreground hover:text-foreground",
              press,
              i === u &&
                "border-primary/40 bg-primary/10 text-primary hover:text-primary",
            )}
          >
            {i}
          </Link>
        ))}
        {!INDICES.includes(u) && (
          <span className="inline-flex h-9 items-center rounded-lg border border-primary/40 bg-primary/10 px-3 font-mono text-sm text-primary">
            {u}
          </span>
        )}
      </div>

      {!h ? (
        <Panel className="p-8 text-sm text-muted-foreground">
          No options are kept for {u}. It may not be in F&amp;O, or the symbol
          may be spelled differently.
        </Panel>
      ) : (
        <>
          <Dashboard h={h} fut={fut} />
          <nav
            aria-label="Tools"
            className="-mx-1 overflow-x-auto [scrollbar-width:none]"
          >
            <ul className="flex w-max gap-1 rounded-xl border bg-surface/60 p-1 text-sm">
              {TOOLS.map((t) => (
                <li key={t.id}>
                  <Link
                    href={link({ tool: t.id, date: undefined })}
                    scroll={false}
                    aria-current={t.id === tool ? "page" : undefined}
                    className={cn(
                      "inline-flex h-10 items-center rounded-lg px-3.5 whitespace-nowrap text-muted-foreground hover:text-foreground",
                      press,
                      t.id === tool &&
                        "bg-foreground/[0.07] font-medium text-foreground",
                    )}
                  >
                    {t.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {tool !== "futures" && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
              <span className="text-muted-foreground">Expiry</span>
              {h.expiries.slice(0, 8).map((e) => (
                <Link
                  key={e}
                  href={link({ expiry: e })}
                  scroll={false}
                  aria-current={e === h.expiry ? "true" : undefined}
                  className={cn(
                    "inline-flex h-8 items-center rounded-lg px-2.5 font-mono text-xs text-muted-foreground hover:text-foreground",
                    press,
                    e === h.expiry && "bg-foreground/[0.07] text-foreground",
                  )}
                >
                  {day(e)}
                </Link>
              ))}
            </div>
          )}
          <Suspense
            key={`${tool}-${date}`}
            fallback={<Skeleton className="h-96 rounded-xl" />}
          >
            <ToolView tool={tool} h={h} fut={fut} date={date} link={link} />
          </Suspense>
        </>
      )}
    </div>
  );
}

/** What the newest day says at a glance: spot, the options' lean, where they pin it, and the futures' build-up. */
function Dashboard({
  h,
  fut,
}: {
  h: OptionsHistory;
  fut: FuturesHistory | null;
}) {
  const d = h.days[h.days.length - 1];
  const f = fut?.days[fut.days.length - 1];
  const move =
    d?.straddle && d.underlying ? (d.straddle / d.underlying) * 100 : null;
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-6 rounded-xl border bg-surface/60 p-5 sm:grid-cols-3 lg:grid-cols-6">
      <Stat
        label={`Spot · ${d ? day(d.date) : ""}`}
        value={num(d?.underlying)}
      />
      <Stat
        label="Put-call ratio"
        value={d?.pcr?.toFixed(2) ?? "—"}
        sub={
          d?.pcr
            ? d.pcr > 1
              ? "More puts written"
              : "More calls written"
            : undefined
        }
      />
      <Stat
        label="Max pain"
        value={num(d?.max_pain)}
        sub={
          d?.max_pain && d.underlying
            ? pct(((d.max_pain - d.underlying) / d.underlying) * 100) +
              " from spot"
            : undefined
        }
      />
      <Stat
        label="ATM straddle"
        value={num(d?.straddle)}
        sub={move !== null ? `Prices a ±${move.toFixed(1)}% move` : undefined}
      />
      <Stat
        label="Futures basis"
        value={num(f?.basis)}
        sub={f ? `${f.expiry ? day(f.expiry) : ""} contract` : undefined}
      />
      <Stat
        label="Futures build-up"
        value={f ? <BuildUp b={f.build_up} /> : "—"}
        sub={
          f
            ? `OI ${f.oi_change >= 0 ? "+" : ""}${compact(f.oi_change)}`
            : undefined
        }
      />
    </div>
  );
}

const BUILD: Record<FutureDay["build_up"], [string, string]> = {
  long_build_up: ["Long build-up", "text-up"],
  short_covering: ["Short covering", "text-up"],
  short_build_up: ["Short build-up", "text-down"],
  long_unwinding: ["Long unwinding", "text-down"],
};
function BuildUp({ b }: { b: FutureDay["build_up"] }) {
  const [label, tone] = BUILD[b] ?? ["—", ""];
  return <span className={cn("text-base", tone)}>{label}</span>;
}

async function ToolView({
  tool,
  h,
  fut,
  date,
  link,
}: {
  tool: Tool;
  h: OptionsHistory;
  fut: FuturesHistory | null;
  date?: string;
  link: (p: Record<string, string | undefined>) => string;
}) {
  const last = h.days[h.days.length - 1];
  switch (tool) {
    case "chain": {
      const c = await getChain(h.symbol, date, h.expiry);
      if (!c)
        return (
          <Panel className="p-8 text-sm text-muted-foreground">
            No chain is kept for that day.
          </Panel>
        );
      return (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">Day</span>
            {h.dates.map((d) => (
              <Link
                key={d}
                href={link({ date: d })}
                scroll={false}
                aria-current={d === c.date ? "true" : undefined}
                className={cn(
                  "inline-flex h-8 items-center rounded-lg px-2.5 font-mono text-xs text-muted-foreground hover:text-foreground",
                  press,
                  d === c.date && "bg-foreground/[0.07] text-foreground",
                )}
              >
                {day(d)}
              </Link>
            ))}
            <span className="ml-auto text-xs text-muted-foreground">
              Closing premiums, OI in contracts × lot
            </span>
          </div>
          <Chain c={c} />
        </div>
      );
    }
    case "oi": {
      const chain = await getOiChain(h.symbol, h.expiry);
      if (!chain) return null;
      return (
        <Panel className="flex flex-col gap-4 p-5">
          <p className="text-sm text-muted-foreground">
            Open interest by strike for the {day(h.expiry)} expiry, calls
            against puts, with the day&rsquo;s change. The biggest call strike
            tends to act as a ceiling and the biggest put strike as a floor.
          </p>
          <OiProfile chain={chain} />
        </Panel>
      );
    }
    case "strikes":
      return <MultiStrike h={h} />;
    case "trend":
      return (
        <Panel className="flex flex-col gap-5 p-5">
          <SeriesChart
            series={[
              {
                name: "Spot",
                points: h.days.map((d) => [d.date, d.underlying]),
                tone: "ink",
              },
              {
                name: "Max pain",
                points: h.days.map((d) => [d.date, d.max_pain]),
                tone: "accent",
              },
              {
                name: "Put-call ratio",
                points: h.days.map((d) => [d.date, d.pcr]),
                tone: "muted",
                side: "left",
              },
            ]}
          />
          <DayTable
            h={h}
            cols={[
              ["Spot", (d) => num(d.underlying)],
              ["Call OI", (d) => compact(d.call_oi)],
              ["Put OI", (d) => compact(d.put_oi)],
              ["Call OI change", (d) => signed(d.call_change)],
              ["Put OI change", (d) => signed(d.put_change)],
              ["PCR", (d) => d.pcr?.toFixed(2) ?? "—"],
              ["Max pain", (d) => num(d.max_pain)],
            ]}
          />
        </Panel>
      );
    case "straddle":
      return (
        <Panel className="flex flex-col gap-5 p-5">
          <p className="text-sm text-muted-foreground">
            The at-the-money straddle (the call and the put at the strike
            nearest spot) and a strangle{" "}
            {h.days.length ? "two strikes out on each side" : ""}, at each
            day&rsquo;s close. Whoever sells the straddle keeps the premium if
            the {h.symbol} expiry settles between the breakevens.
          </p>
          <SeriesChart
            series={[
              {
                name: "ATM straddle premium",
                points: h.days.map((d) => [d.date, d.straddle]),
                tone: "accent",
              },
              {
                name: "Strangle premium",
                points: h.days.map((d) => [
                  d.date,
                  d.strangle?.premium ?? null,
                ]),
                tone: "ink",
              },
            ]}
            height={260}
          />
          <DayTable
            h={h}
            cols={[
              ["Spot", (d) => num(d.underlying)],
              ["ATM strike", (d) => num(d.atm)],
              ["Straddle", (d) => num(d.straddle)],
              [
                "Short straddle breakevens",
                (d) =>
                  d.atm && d.straddle
                    ? `${whole.format(d.atm - d.straddle)} – ${whole.format(d.atm + d.straddle)}`
                    : "—",
              ],
              [
                "Strangle strikes",
                (d) =>
                  d.strangle
                    ? `${whole.format(d.strangle.put_strike)} PE · ${whole.format(d.strangle.call_strike)} CE`
                    : "—",
              ],
              ["Strangle", (d) => num(d.strangle?.premium)],
            ]}
          />
        </Panel>
      );
    case "builder":
      return last && h.lot ? (
        <Panel className="p-5">
          <StrategyBuilder
            strikes={h.chain}
            spot={last.underlying}
            lot={h.lot}
          />
        </Panel>
      ) : null;
    case "futures":
      return <Futures fut={fut} />;
  }
}

const signed = (v: number) => `${v > 0 ? "+" : ""}${compact(v)}`;

function DayTable({
  h,
  cols,
}: {
  h: OptionsHistory;
  cols: [string, (d: OptionsHistory["days"][number]) => string][];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max text-sm">
        <thead>
          <tr className="border-b text-muted-foreground">
            <th scope="col" className="py-2.5 pr-4 text-left font-medium">
              Day
            </th>
            {cols.map(([k]) => (
              <th
                key={k}
                scope="col"
                className="px-3 py-2.5 text-right font-medium whitespace-nowrap"
              >
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...h.days].reverse().map((d) => (
            <tr
              key={d.date}
              className="border-b border-foreground/5 last:border-0"
            >
              <th
                scope="row"
                className="py-2.5 pr-4 text-left font-normal whitespace-nowrap"
              >
                {day(d.date)}
              </th>
              {cols.map(([k, f]) => (
                <td
                  key={k}
                  className="tabular px-3 py-2.5 text-right font-mono whitespace-nowrap"
                >
                  {f(d)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The chain: calls to the left, puts to the right, the strike between; in-the-money sides shaded. */
function Chain({ c }: { c: ChainOn }) {
  const spot = c.underlying ?? 0;
  const near = c.strikes.reduce(
    (b, s, i) =>
      Math.abs(s.strike - spot) < Math.abs(c.strikes[b].strike - spot) ? i : b,
    0,
  );
  const rows = c.strikes.slice(Math.max(0, near - 15), near + 16);
  const maxOi = Math.max(1, ...rows.flatMap((r) => [r.call_oi, r.put_oi]));
  return (
    <div className="overflow-x-auto rounded-xl border bg-surface/60">
      <table className="w-full min-w-[720px] text-sm">
        <thead>
          <tr className="border-b text-xs text-muted-foreground">
            <th
              colSpan={3}
              scope="colgroup"
              className="py-2 text-center font-medium"
            >
              Calls
            </th>
            <th rowSpan={2} scope="col" className="border-x px-4 font-medium">
              Strike
            </th>
            <th
              colSpan={3}
              scope="colgroup"
              className="py-2 text-center font-medium"
            >
              Puts
            </th>
          </tr>
          <tr className="border-b text-xs text-muted-foreground">
            {["OI", "OI change", "Close"].map((k) => (
              <th
                key={"c" + k}
                scope="col"
                className="px-3 py-2 text-right font-normal"
              >
                {k}
              </th>
            ))}
            {["Close", "OI change", "OI"].map((k) => (
              <th
                key={"p" + k}
                scope="col"
                className="px-3 py-2 text-left font-normal"
              >
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const atm = r.strike === c.strikes[near].strike;
            return (
              <tr
                key={r.strike}
                className={cn(
                  "border-b border-foreground/5 transition-colors duration-150 hover:bg-foreground/[0.03]",
                  atm && "border-y border-primary/30",
                )}
              >
                <td
                  className={cn(
                    "relative px-3 py-2 text-right font-mono tabular",
                    r.strike < spot && "bg-foreground/[0.03]",
                  )}
                >
                  <span
                    className="absolute inset-y-1 right-0 rounded-l bg-down/15"
                    style={{ width: `${(r.call_oi / maxOi) * 100}%` }}
                  />
                  <span className="relative">{compact(r.call_oi)}</span>
                </td>
                <td
                  className={cn(
                    "px-3 py-2 text-right font-mono tabular",
                    r.call_change < 0 ? "text-down" : "text-muted-foreground",
                    r.strike < spot && "bg-foreground/[0.03]",
                  )}
                >
                  {signed(r.call_change)}
                </td>
                <td
                  className={cn(
                    "px-3 py-2 text-right font-mono tabular",
                    r.strike < spot && "bg-foreground/[0.03]",
                  )}
                >
                  {r.call_close?.toFixed(2) ?? "—"}
                </td>
                <th
                  scope="row"
                  className={cn(
                    "border-x px-4 py-2 text-center font-mono font-semibold tabular",
                    atm && "text-primary",
                  )}
                >
                  {whole.format(r.strike)}
                </th>
                <td
                  className={cn(
                    "px-3 py-2 text-left font-mono tabular",
                    r.strike > spot && "bg-foreground/[0.03]",
                  )}
                >
                  {r.put_close?.toFixed(2) ?? "—"}
                </td>
                <td
                  className={cn(
                    "px-3 py-2 text-left font-mono tabular",
                    r.put_change < 0 ? "text-down" : "text-muted-foreground",
                    r.strike > spot && "bg-foreground/[0.03]",
                  )}
                >
                  {signed(r.put_change)}
                </td>
                <td
                  className={cn(
                    "relative px-3 py-2 text-left font-mono tabular",
                    r.strike > spot && "bg-foreground/[0.03]",
                  )}
                >
                  <span
                    className="absolute inset-y-1 left-0 rounded-r bg-up/15"
                    style={{ width: `${(r.put_oi / maxOi) * 100}%` }}
                  />
                  <span className="relative">{compact(r.put_oi)}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">
        Spot {num(c.underlying)} · PCR {c.pcr?.toFixed(2) ?? "—"} · Max pain{" "}
        {num(c.max_pain)} · Lot {num(c.lot)} · {c.strikes.length} strikes,{" "}
        {rows.length} around the money shown
      </p>
    </div>
  );
}

/** Call and put OI of the strikes around the money, each kept day side by side. */
function MultiStrike({ h }: { h: OptionsHistory }) {
  const spot = h.days[h.days.length - 1]?.underlying ?? 0;
  const near = h.strikes.reduce(
    (b, s, i) =>
      Math.abs(s.strike - spot) < Math.abs(h.strikes[b].strike - spot) ? i : b,
    0,
  );
  const rows = h.strikes.slice(Math.max(0, near - 6), near + 7);
  return (
    <div className="overflow-x-auto rounded-xl border bg-surface/60">
      <table className="w-full min-w-max text-sm">
        <thead>
          <tr className="border-b text-xs text-muted-foreground">
            <th rowSpan={2} scope="col" className="px-4 text-left font-medium">
              Strike
            </th>
            {h.dates.map((d) => (
              <th
                key={d}
                colSpan={2}
                scope="colgroup"
                className="border-l px-3 py-2 text-center font-medium"
              >
                {day(d)}
              </th>
            ))}
          </tr>
          <tr className="border-b text-xs text-muted-foreground">
            {h.dates.flatMap((d) => [
              <th
                key={d + "c"}
                scope="col"
                className="border-l px-3 py-2 text-right font-normal"
              >
                Call OI
              </th>,
              <th
                key={d + "p"}
                scope="col"
                className="px-3 py-2 text-right font-normal"
              >
                Put OI
              </th>,
            ])}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.strike}
              className="border-b border-foreground/5 last:border-0"
            >
              <th
                scope="row"
                className="px-4 py-2 text-left font-mono font-medium tabular"
              >
                {whole.format(r.strike)}
              </th>
              {h.dates.flatMap((d) => {
                const x = r.days.find((v) => v.date === d);
                return [
                  <td
                    key={d + "c"}
                    className="border-l px-3 py-2 text-right font-mono text-down tabular"
                  >
                    {x ? compact(x.call_oi) : "—"}
                  </td>,
                  <td
                    key={d + "p"}
                    className="px-3 py-2 text-right font-mono text-up tabular"
                  >
                    {x ? compact(x.put_oi) : "—"}
                  </td>,
                ];
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Futures({ fut }: { fut: FuturesHistory | null }) {
  if (!fut?.days.length)
    return (
      <Panel className="p-8 text-sm text-muted-foreground">
        No futures are kept for this underlying.
      </Panel>
    );
  return (
    <Panel className="flex flex-col gap-5 p-5">
      <p className="text-sm text-muted-foreground">
        The near-month future each day. Price up with open interest up is a long
        build-up; price down with it up, a short build-up; price up with it
        down, short covering; price down with it down, long unwinding.
      </p>
      <SeriesChart
        series={[
          {
            name: "Futures close",
            points: fut.days.map((d) => [d.date, d.close]),
            tone: "ink",
          },
          {
            name: "Open interest",
            points: fut.days.map((d) => [d.date, d.oi]),
            tone: "accent",
            side: "left",
            kind: "bars",
          },
        ]}
      />
      <div className="overflow-x-auto">
        <table className="w-full min-w-max text-sm">
          <thead>
            <tr className="border-b text-muted-foreground">
              {[
                "Day",
                "Contract",
                "Close",
                "Change",
                "Basis",
                "Open interest",
                "OI change",
                "Build-up",
              ].map((k, i) => (
                <th
                  key={k}
                  scope="col"
                  className={cn(
                    "px-3 py-2.5 font-medium whitespace-nowrap",
                    i ? "text-right" : "pl-0 text-left",
                  )}
                >
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...fut.days]
              .reverse()
              .slice(0, 30)
              .map((d) => (
                <tr
                  key={d.date}
                  className="border-b border-foreground/5 last:border-0"
                >
                  <th
                    scope="row"
                    className="py-2.5 pr-3 text-left font-normal whitespace-nowrap"
                  >
                    {day(d.date)}
                  </th>
                  <td className="px-3 py-2.5 text-right font-mono text-muted-foreground tabular">
                    {day(d.expiry)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular">
                    {num(d.close)}
                  </td>
                  <td
                    className={cn(
                      "px-3 py-2.5 text-right font-mono tabular",
                      d.change_pct < 0 ? "text-down" : "text-up",
                    )}
                  >
                    {pct(d.change_pct, 2)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular">
                    {num(d.basis)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular">
                    {compact(d.oi)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular">
                    {signed(d.oi_change)}
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap">
                    <BuildUp b={d.build_up} />
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
