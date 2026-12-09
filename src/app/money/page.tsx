import type { Metadata } from "next";
import { Suspense } from "react";
import { HoldersTable } from "@/components/money/holders-table";
import { LongShareChart } from "@/components/money/long-share";
import { DivergeTable, SignedBars } from "@/components/money/signed-bars";
import { Page, Panel, Section } from "@/components/section";
import { Stat } from "@/components/stat";
import { Skeleton } from "@/components/ui/skeleton";
import { getFlows, getFpi, getHolders, getPositioning, getSectors } from "@/lib/data";
import { shortDate } from "@/lib/dates";
import { compact, crore } from "@/lib/format";
import type { PositioningAnswer } from "@/lib/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Money" };

/**
 * Where the institutions' money went: the cash market day by day, the
 * companies they bought and sold last quarter, the sectors it went to, how
 * they stand in futures and options, and foreign portfolio money by sector.
 */
export default function MoneyPage() {
  return (
    <Page>
      <Suspense fallback={<Skeleton className="h-[260px] rounded-xl" />}>
        <Flows />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-[640px] rounded-xl" />}>
        <Holders />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-[480px] rounded-xl" />}>
        <Sectors />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-[520px] rounded-xl" />}>
        <Positioning />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-[420px] rounded-xl" />}>
        <Fpi />
      </Suspense>
    </Page>
  );
}

const signed = (v: number) => <span className={cn(v >= 0 ? "text-up" : "text-down")}>{crore(v)}</span>;
const streak = (n: number) => (n === 0 ? "" : `${Math.abs(n)} day${Math.abs(n) > 1 ? "s" : ""} ${n > 0 ? "buying" : "selling"}`);

async function Flows() {
  const f = await getFlows();
  if (!f || f.days.length === 0) return <p className="text-sm text-muted-foreground">The research server is offline.</p>;
  const today = f.days[f.days.length - 1];
  const days = f.days.slice(-30);
  return (
    <Section title={`Cash market · ${shortDate(today.date)}`}>
      <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
        <Stat label="FII net" value={signed(today.fii_net)} sub={<span className="text-muted-foreground">{streak(f.fii_streak)}</span>} />
        <Stat label="DII net" value={signed(today.dii_net)} sub={<span className="text-muted-foreground">{streak(f.dii_streak)}</span>} />
        {f.windows.slice(0, 2).map((w) => (
          <Stat
            key={w.name}
            label={w.name}
            value={signed(w.fii + w.dii)}
            sub={
              <span className="tabular font-mono text-muted-foreground">
                FII {crore(w.fii)} · DII {crore(w.dii)}
              </span>
            }
          />
        ))}
      </div>
      {(days.length > 1 || f.months.length > 1) && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {days.length > 1 && (
            <Panel className="p-4">
              <Section title="Last 30 sessions">
                <SignedBars labels={days.map((d) => shortDate(d.date))} every={5} series={[
                  { name: "FII", values: days.map((d) => d.fii_net), className: "bg-chart-1" },
                  { name: "DII", values: days.map((d) => d.dii_net), className: "bg-chart-2" },
                ]} />
              </Section>
            </Panel>
          )}
          {f.months.length > 1 && (
            <Panel className="p-4">
              <Section title="By month">
                <SignedBars labels={f.months.slice(-12).map((m) => m.month.slice(2))} series={[
                  { name: "FII", values: f.months.slice(-12).map((m) => m.fii), className: "bg-chart-1" },
                  { name: "DII", values: f.months.slice(-12).map((m) => m.dii), className: "bg-chart-2" },
                ]} />
              </Section>
            </Panel>
          )}
        </div>
      )}
    </Section>
  );
}

async function Holders() {
  const [fii, dii] = await Promise.all([getHolders("fii"), getHolders("dii")]);
  if (!fii && !dii) return null;
  return (
    <Section title="Most bought and sold by institutions">
      <HoldersTable fii={fii} dii={dii} />
    </Section>
  );
}

async function Sectors() {
  const s = await getSectors();
  const rows = (s?.sectors ?? [])
    .filter((x) => x.fii_flow_1q != null || x.dii_flow_1q != null)
    .map((x) => ({ label: x.sector, values: [x.fii_flow_1q ?? 0, x.dii_flow_1q ?? 0, x.mf_flow_1q ?? 0] }))
    .sort((a, b) => Math.abs(b.values[0]) + Math.abs(b.values[1]) - (Math.abs(a.values[0]) + Math.abs(a.values[1])))
    .slice(0, 16);
  if (!rows.length) return null;
  return (
    <Section title="Sectors, last quarter">
      <Panel className="p-4">
        <DivergeTable rows={rows} columns={[{ name: "FII" }, { name: "DII" }, { name: "Mutual funds" }]} />
      </Panel>
    </Section>
  );
}

const LEGS = [
  { segment: "Index", leg: "Futures", label: "Index futures" },
  { segment: "Index", leg: "Calls", label: "Index calls" },
  { segment: "Index", leg: "Puts", label: "Index puts" },
  { segment: "Stock", leg: "Futures", label: "Stock futures" },
] as const;

async function Positioning() {
  const p = await getPositioning();
  if (!p || !p.books.length) return null;
  const fiiFut = p.books.find((b) => b.participant === "FII")?.legs.find((l) => l.segment === "Index" && l.leg === "Futures");
  return (
    <Section
      title={`Futures and options · ${shortDate(p.date)}`}
      aside={<span className={cn("rounded-full px-2.5 py-1 text-xs font-medium", p.score >= 0.5 ? "bg-up/10 text-up" : "bg-down/10 text-down")}>{p.lean}</span>}
    >
      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Panel className="p-4">
          <Section
            title="FII index futures, long share"
            aside={fiiFut && <span className="tabular font-mono text-sm">{(fiiFut.long_share * 100).toFixed(1)}%</span>}
          >
            <LongShareChart points={p.fii_long_share} />
          </Section>
        </Panel>
        <Panel className="p-4">
          <Section title="What moved the lean">
            <ul className="flex flex-col gap-2">
              {p.reasons.slice(0, 6).map((r) => (
                <li key={r.text} className="flex items-center gap-3 text-sm">
                  <span className={cn("h-1.5 shrink-0 rounded-full", r.weight >= 0 ? "bg-up" : "bg-down")} style={{ width: `${8 + Math.abs(r.weight) * 40}px` }} />
                  <span className="text-foreground/85">{r.text}</span>
                </li>
              ))}
            </ul>
          </Section>
        </Panel>
      </div>
      <Participants p={p} />
    </Section>
  );
}

/** Each participant's net contracts in each leg, with the day's change, and how long they are. */
function Participants({ p }: { p: PositioningAnswer }) {
  return (
    <div className="scrollbar-pill mt-4 overflow-x-auto rounded-xl border bg-surface/60">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b text-left text-xs text-muted-foreground">
            <th className="py-2.5 pl-4 font-normal">Net contracts</th>
            {LEGS.map((l) => (
              <th key={l.label} className="py-2.5 pr-4 text-right font-normal">
                {l.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {p.books.map((b) => (
            <tr key={b.participant} className="border-b last:border-0">
              <td className="py-2.5 pl-4" title={b.about}>
                <span className="font-medium">{b.participant}</span>
              </td>
              {LEGS.map((l) => {
                const leg = b.legs.find((x) => x.segment === l.segment && x.leg === l.leg);
                if (!leg) return <td key={l.label} className="py-2.5 pr-4 text-right text-subtle">—</td>;
                return (
                  <td key={l.label} className="py-2.5 pr-4 text-right">
                    <div className={cn("tabular font-mono", leg.net >= 0 ? "text-up" : "text-down")}>
                      {leg.net > 0 ? "+" : ""}
                      {compact(leg.net)}
                    </div>
                    <div className="tabular font-mono text-[11px] text-muted-foreground">
                      {leg.net_change > 0 ? "+" : ""}
                      {compact(leg.net_change)} · {(leg.long_share * 100).toFixed(0)}% long
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function Fpi() {
  const f = await getFpi();
  if (!f || !f.ends.length) return null;
  const rows = [...f.sectors]
    .sort((a, b) => Math.abs(b.net_3m) - Math.abs(a.net_3m))
    .slice(0, 12)
    .map((s) => ({ label: s.sector, values: [s.net, s.net_3m, s.net_1y] }));
  return (
    <Section title="Foreign portfolio money (NSDL)">
      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <Panel className="p-4">
          <Section title="All sectors, by fortnight">
            <SignedBars labels={f.ends.map(shortDate)} every={2} series={[{ name: "FPI net", values: f.total, className: "bg-chart-1" }]} />
          </Section>
        </Panel>
        <Panel className="p-4">
          <DivergeTable rows={rows} columns={[{ name: "Fortnight" }, { name: "3 months" }, { name: "1 year" }]} />
        </Panel>
      </div>
    </Section>
  );
}
