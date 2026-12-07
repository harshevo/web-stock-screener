import Link from "next/link";
import { Fragment } from "react";
import { daysBetween, dom, weekday } from "@/lib/dates";
import { cn } from "@/lib/utils";

export type EventKind = "results" | "dividend" | "ipo" | "expiry";

export interface AgendaEvent {
  date: string;
  kind: EventKind;
  what: string;
  who: string;
  href?: string;
}

const DOT: Record<EventKind, string> = {
  ipo: "bg-primary",
  results: "bg-foreground",
  dividend: "bg-up",
  expiry: "bg-muted-foreground/60",
};

const NAMES = 4;
const DAYS = 8;

/**
 * What is coming, as an agenda: one row per day that has something, the date
 * large on the left; on the right each kind of event once, with everyone it
 * is due for on one line under it.
 */
export function Agenda({ events, today, asOf }: { events: AgendaEvent[]; today: string; asOf: string }) {
  const days: { date: string; groups: { what: string; kind: EventKind; items: AgendaEvent[] }[] }[] = [];
  for (const e of events) {
    if (days.at(-1)?.date !== e.date) days.push({ date: e.date, groups: [] });
    const groups = days.at(-1)!.groups;
    const g = groups.find((x) => x.what === e.what) ?? groups[groups.push({ what: e.what, kind: e.kind, items: [] }) - 1];
    g.items.push(e);
  }
  if (days.length === 0) return <p className="text-sm text-muted-foreground">Nothing scheduled.</p>;

  return (
    <ol className="flex flex-col">
      {days.slice(0, DAYS).map(({ date, groups }) => {
        const now = date === today;
        return (
          <li key={date} className="grid grid-cols-[2.5rem_1fr] gap-4 border-t border-border/70 py-5 first:border-t-0 first:pt-1">
            <div className="flex flex-col gap-1">
              <span className={cn("tabular text-2xl leading-none font-medium tracking-tight", now && "text-primary")}>{dom(date)}</span>
              <span className={cn("text-[11px]", now ? "font-medium text-primary" : "text-muted-foreground")}>{now ? "Today" : weekday(date)}</span>
            </div>
            <div className="flex min-w-0 flex-col gap-3">
              {groups.map((g) => {
                // results and ex-dates can run to dozens a day: the rest are a screen away
                const cap = g.kind === "results" || g.kind === "dividend" ? NAMES : g.items.length;
                const more = g.items.length - cap;
                const n = daysBetween(asOf, date);
                return (
                  <div key={g.what} className="flex flex-col gap-1">
                    <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <span className={cn("size-1.5 rounded-full", DOT[g.kind])} />
                      {g.what}
                    </span>
                    <p className="text-sm leading-relaxed">
                      {g.items.slice(0, cap).map((e, i) => (
                        <Fragment key={e.who}>
                          {i > 0 && <span className="text-subtle"> · </span>}
                          <Link href={e.href ?? "#"} className="underline-offset-4 transition-colors hover:text-primary hover:underline">
                            {e.who}
                          </Link>
                        </Fragment>
                      ))}
                      {more > 0 && (
                        <Link
                          href={`/screener?f=${encodeURIComponent(g.kind === "dividend" ? `ex_div_days == ${n}` : `days_to_results == ${n}`)}`}
                          className="ml-1.5 text-muted-foreground hover:text-foreground"
                        >
                          +{more}
                        </Link>
                      )}
                    </p>
                  </div>
                );
              })}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
