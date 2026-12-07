import { ArrowLeftIcon, ArrowUpRightIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Change } from "@/components/change";
import { Page } from "@/components/section";
import { Stat } from "@/components/stat";
import { Skeleton } from "@/components/ui/skeleton";
import { dayLabel, shortDate } from "@/lib/dates";
import { getIpo, getIpoBook } from "@/lib/events";
import { crore, price } from "@/lib/format";
import { croreOf, PHASE_TONE, phaseOf, phaseWords, subShare, times } from "@/lib/ipo";
import type { IpoDetail } from "@/lib/types";
import { cn } from "@/lib/utils";

const short = (name: string) => name.replace(/\s+(Limited|Ltd\.?)$/i, "");

export async function generateMetadata(props: PageProps<"/ipos/[key]">): Promise<Metadata> {
  const { key } = await props.params;
  const ipo = await getIpo(decodeURIComponent(key));
  return { title: ipo ? `${short(ipo.name)} IPO` : "IPO" };
}

export default function IpoPage(props: PageProps<"/ipos/[key]">) {
  return (
    <Page>
      <div className="mx-auto flex w-full max-w-[880px] flex-col gap-12">
        <Suspense fallback={<Skeleton className="h-[640px] rounded-2xl" />}>
          <Issue params={props.params} />
        </Suspense>
      </div>
    </Page>
  );
}

// The categories the exchange reports, by their row number, in the order a reader thinks of them.
const CATEGORIES: { sr: string; label: string }[] = [
  { sr: "3", label: "Retail" },
  { sr: "2", label: "Non-institutional" },
  { sr: "1", label: "Institutional (QIB)" },
  { sr: "4", label: "Employees" },
];

async function Issue({ params }: { params: PageProps<"/ipos/[key]">["params"] }) {
  const key = decodeURIComponent((await params).key);
  const [ipo, book] = await Promise.all([getIpo(key), getIpoBook()]);
  if (!ipo) notFound();
  const today = book.today;
  const phase = phaseOf(ipo, today);
  const band = ipo.price_band?.low && ipo.price_band.high && ipo.price_band.low !== ipo.price_band.high ? `₹${ipo.price_band.low}–${ipo.price_band.high}` : price(ipo.price);

  return (
    <>
      <div className="flex flex-col gap-6">
        <Link href="/ipos" className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeftIcon className="size-4" /> IPOs
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{short(ipo.name)}</h1>
            <span className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span className="font-mono">{ipo.symbol}</span>
              <span>·</span>
              <span>{ipo.kind}</span>
              {ipo.industry && (
                <>
                  <span>·</span>
                  <span>{ipo.industry}</span>
                </>
              )}
            </span>
          </div>
          <span className={cn("rounded-full px-3 py-1 text-sm font-medium", PHASE_TONE[phase])}>{phaseWords({ ...ipo, phase }, today)}</span>
        </div>
      </div>

      <Timeline ipo={ipo} today={today} />

      <div className="grid grid-cols-2 gap-6 border-y py-6 sm:grid-cols-4">
        <Stat label="Price band" value={band} />
        <Stat label="Minimum" value={ipo.lot_cost ? `₹${ipo.lot_cost.toLocaleString("en-IN")}` : "—"} sub={<span className="text-muted-foreground">{ipo.lot ? `${ipo.lot} shares` : ""}</span>} />
        <Stat label="Issue size" value={crore(croreOf(ipo.size_rupees))} />
        <Stat label="Subscribed" value={times(ipo.subscribed_times)} />
      </div>

      <Subscription ipo={ipo} />
      {ipo.after_listing && <AfterListing ipo={ipo} />}
    </>
  );
}

/** The issue's dates as steps, done up to today. */
function Timeline({ ipo, today }: { ipo: IpoDetail; today: string }) {
  const t = ipo.timetable ?? {};
  const steps = [
    { label: "Opens", date: t.opens ?? ipo.opens },
    { label: "Closes", date: t.closes ?? ipo.closes },
    { label: "Allotment", date: t.allotment },
    { label: "Shares credited", date: t.credit },
    { label: "Listing", date: t.listing ?? ipo.listing },
  ].filter((s): s is { label: string; date: string } => !!s.date);
  const done = steps.filter((s) => s.date <= today).length;
  return (
    <ol className="grid" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((s, i) => {
        const past = i < done;
        const now = i === done - 1;
        return (
          <li key={s.label} className="flex flex-col gap-3">
            <div className="flex items-center">
              <span
                className={cn(
                  "relative z-10 grid size-4 shrink-0 place-items-center rounded-full",
                  past ? "bg-primary" : "border-2 border-foreground/20 bg-background",
                  now && "ring-4 ring-primary/25",
                )}
              />
              {i < steps.length - 1 && <span className={cn("h-0.5 flex-1", i < done - 1 ? "bg-primary" : "bg-foreground/10")} />}
            </div>
            <span className="flex flex-col gap-0.5 pr-2">
              <span className={cn("text-xs", past ? "text-foreground" : "text-muted-foreground")}>{s.label}</span>
              <span className="tabular text-sm font-medium">{Math.abs(Date.parse(s.date) - Date.parse(today)) <= 864e5 ? dayLabel(s.date, today) : shortDate(s.date)}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** How many times over each category bid, on a log scale with 1× marked: under it the issue went short. */
function Subscription({ ipo }: { ipo: IpoDetail }) {
  const rows = ipo.subscription?.rows ?? [];
  const cats = CATEGORIES.map((c) => ({ ...c, times: rows.find((r) => r.sr === c.sr)?.times ?? null })).filter((c) => c.times !== null);
  const total = rows.find((r) => r.name.trim() === "Total")?.times ?? ipo.subscribed_times;
  if (cats.length === 0) return null;
  const one = subShare(1) * 100;
  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-sm font-medium text-muted-foreground">Subscription</h2>
        {ipo.subscription?.at && <span className="text-xs text-subtle">as of {ipo.subscription.at}</span>}
      </div>
      <ul className="flex flex-col gap-4 pt-3">
        {[...cats, { sr: "total", label: "Overall", times: total }].map((c, i) => (
          <li key={c.sr} className="grid grid-cols-[9rem_1fr_4.5rem] items-center gap-4 sm:grid-cols-[11rem_1fr_5rem]">
            <span className={cn("text-sm", c.sr === "total" ? "font-medium" : "text-muted-foreground")}>{c.label}</span>
            <span className="relative h-2 rounded-full bg-foreground/[0.07]">
              <span
                className={cn("absolute inset-y-0 left-0 rounded-full", (c.times ?? 0) >= 1 ? "bg-primary" : "bg-foreground/30")}
                style={{ width: `${subShare(c.times) * 100}%` }}
              />
              <span className="absolute -top-1.5 h-5 w-px bg-foreground/40" style={{ left: `${one}%` }} />
              {i === 0 && (
                <span className="absolute -top-6 -translate-x-1/2 font-mono text-[10px] text-subtle" style={{ left: `${one}%` }}>
                  1×
                </span>
              )}
            </span>
            <span className={cn("tabular text-right font-mono text-sm", c.sr === "total" && "font-medium")}>{times(c.times)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AfterListing({ ipo }: { ipo: IpoDetail }) {
  const a = ipo.after_listing!;
  const vs = (v: number | null) => (v && a.issue_price ? ((v - a.issue_price) / a.issue_price) * 100 : null);
  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-sm font-medium text-muted-foreground">Since listing</h2>
        <Link href={`/stock/${ipo.symbol}`} className="flex items-center gap-1 rounded-full bg-foreground/[0.06] px-3 py-1.5 text-xs font-medium hover:bg-foreground/10">
          Open stock <ArrowUpRightIcon className="size-3.5" />
        </Link>
      </div>
      <div className="grid grid-cols-3 gap-6">
        <Stat label="Issue price" value={price(a.issue_price)} />
        <Stat label="Listed at" value={price(a.open)} sub={<Change value={vs(a.open)} />} />
        <Stat label={`Last · ${shortDate(a.last_day)}`} value={price(a.last)} sub={<Change value={vs(a.last)} />} />
      </div>
    </section>
  );
}
