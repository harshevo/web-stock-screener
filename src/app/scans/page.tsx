import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GannSquare } from "@/components/scans/gann";
import { Page, Panel } from "@/components/section";
import { StockTable } from "@/components/stock-table";
import { columnsFor } from "@/lib/columns";
import { Skeleton } from "@/components/ui/skeleton";
import { getMetrics, runScreen } from "@/lib/data";
import { ALL_SCANS, LIQUID, SCAN_GROUPS } from "@/lib/scans";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Scans" };

export default function Scans(props: PageProps<"/scans">) {
  return (
    <Page>
      <Suspense fallback={<Skeleton className="h-[720px] rounded-xl" />}>
        <Body searchParams={props.searchParams} />
      </Suspense>
    </Page>
  );
}

const screen = (formula: string, sort: string) =>
  `${formula} and ${LIQUID} sort by ${sort}`;
const press =
  "transition-[transform,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98]";

async function Body({
  searchParams,
}: {
  searchParams: PageProps<"/scans">["searchParams"];
}) {
  const sp = await searchParams;
  const scan = ALL_SCANS.find((x) => x.id === sp.s) ?? ALL_SCANS[0];
  // every scan's count for the sidebar: the server answers a screen in microseconds
  const counts = await Promise.all(
    ALL_SCANS.map((x) => runScreen(screen(x.formula, x.sort), "close", 1)),
  );
  const count = new Map(
    ALL_SCANS.map((x, i) => [x.id, counts[i]?.matched ?? null]),
  );
  const asOf = counts.find((c) => c)?.as_of;
  const firing = [...count.values()].filter((n) => n).length;

  const links = (
    <div className="flex flex-col gap-5">
      {SCAN_GROUPS.map((g) => (
        <div key={g.id} className="flex flex-col gap-0.5">
          <h2 className="px-3 pb-1 text-xs font-medium text-muted-foreground">
            {g.name}
          </h2>
          {g.scans.map((x) => (
            <Link
              key={x.id}
              href={`/scans?s=${x.id}`}
              scroll={false}
              aria-current={x.id === scan.id ? "page" : undefined}
              className={cn(
                "flex min-h-9 items-center justify-between gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground/80 hover:bg-foreground/[0.05] hover:text-foreground",
                press,
                x.id === scan.id &&
                  "bg-primary/10 font-medium text-primary hover:bg-primary/10 hover:text-primary",
              )}
            >
              <span className="min-w-0">{x.name}</span>
              <span
                className={cn(
                  "tabular shrink-0 font-mono text-xs",
                  x.id === scan.id ? "text-primary" : "text-muted-foreground",
                  !count.get(x.id) && "opacity-50",
                )}
              >
                {count.get(x.id) ?? "—"}
              </span>
            </Link>
          ))}
        </div>
      ))}
      <div className="flex flex-col gap-0.5">
        <h2 className="px-3 pb-1 text-xs font-medium text-muted-foreground">
          Calculators
        </h2>
        <a
          href="#gann"
          className={cn(
            "flex min-h-9 items-center rounded-lg px-3 text-sm text-foreground/80 hover:bg-foreground/[0.05] hover:text-foreground",
            press,
          )}
        >
          Gann Square of Nine
        </a>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
        <div className="flex max-w-xl flex-col gap-3">
          <h1 className="text-4xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance sm:text-5xl">
            End-of-day stock scans
          </h1>
          <p className="text-base text-pretty text-muted-foreground">
            Breakouts, crossovers, candles and setups in the last close, kept to
            stocks trading at least ₹10 crore a day.
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-x-10 gap-y-2">
          {[
            [String(ALL_SCANS.length), "scans"],
            [String(firing), "with matches"],
            [
              asOf
                ? new Date(asOf + "T00:00:00").toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                  })
                : "—",
              "last close",
            ],
          ].map(([v, k]) => (
            <div key={k} className="flex flex-col-reverse gap-1">
              <dt className="text-xs text-muted-foreground">{k}</dt>
              <dd className="tabular font-mono text-2xl font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div className="grid gap-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <details className="liquid-glass group rounded-2xl lg:hidden">
          <summary className="relative z-[2] flex h-12 cursor-pointer list-none items-center justify-between px-4 text-sm">
            <span>
              <span className="text-muted-foreground">Scan · </span>
              <span className="font-medium">{scan.name}</span>
            </span>
            <span className="text-xs text-muted-foreground group-open:hidden">
              All {ALL_SCANS.length}
            </span>
          </summary>
          <nav
            aria-label="Scans"
            className="relative z-[2] max-h-[60svh] overflow-y-auto p-2 pt-0"
          >
            {links}
          </nav>
        </details>
        <nav
          aria-label="Scans"
          className="liquid-glass sticky top-24 hidden self-start rounded-2xl lg:block"
        >
          <div className="relative z-[2] max-h-[calc(100svh-7.5rem)] overflow-y-auto overscroll-contain p-2 pt-3 [scrollbar-width:thin]">
            {links}
          </div>
        </nav>

        <div className="flex min-w-0 flex-col gap-12">
          <Suspense
            key={scan.id}
            fallback={<Skeleton className="h-[560px] rounded-xl" />}
          >
            <Result id={scan.id} />
          </Suspense>
          <section
            id="gann"
            aria-labelledby="gann-title"
            className="flex scroll-mt-28 flex-col gap-4"
          >
            <h2
              id="gann-title"
              className="text-xl font-semibold tracking-[-0.01em]"
            >
              Gann Square of Nine
            </h2>
            <GannSquare />
          </section>
        </div>
      </div>
    </div>
  );
}

async function Result({ id }: { id: string }) {
  const scan = ALL_SCANS.find((x) => x.id === id)!;
  const [answer, metrics] = await Promise.all([
    runScreen(screen(scan.formula, scan.sort), scan.fields.join(","), 200),
    getMetrics(),
  ]);
  const rows = answer?.stocks ?? [];
  return (
    <section aria-labelledby="scan-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2
            id="scan-title"
            className="text-xl font-semibold tracking-[-0.01em]"
          >
            {scan.name}
          </h2>
          <p className="text-sm text-muted-foreground">{scan.about}</p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-muted-foreground">
            {answer
              ? `${answer.matched} ${answer.matched === 1 ? "stock" : "stocks"} · ${new Date(answer.as_of + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" })} close`
              : ""}
          </span>
          <Link
            href={`/screener?f=${encodeURIComponent(scan.formula)}`}
            className="inline-flex h-9 items-center rounded-lg border px-3 text-sm transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-foreground/[0.04] active:scale-[0.97]"
          >
            Open in the screener
          </Link>
        </div>
      </div>
      {!answer ? (
        <Panel className="p-8 text-sm text-muted-foreground">
          The research server is offline.
        </Panel>
      ) : rows.length ? (
        <Panel className="overflow-hidden">
          <StockTable rows={rows} columns={columnsFor(scan.fields, metrics)} />
        </Panel>
      ) : (
        <Panel className="p-8 text-sm text-muted-foreground">
          No liquid stock met this on the last close.
        </Panel>
      )}
    </section>
  );
}
