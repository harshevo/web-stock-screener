import type { Metadata } from "next";
import { Suspense } from "react";
import { Agenda } from "@/components/news/agenda";
import { NewsFeed } from "@/components/news/news-feed";
import { Page } from "@/components/section";
import { Skeleton } from "@/components/ui/skeleton";
import { daysBetween, istDay } from "@/lib/dates";
import { getEvents } from "@/lib/events";
import { getNews } from "@/lib/news";
import type { NewsSection } from "@/lib/types";

export const metadata: Metadata = { title: "News" };

const TABS = ["stocks", "institutions", "policy"];

export default function NewsPage(props: PageProps<"/news">) {
  return (
    <Page className="gap-10">
      <Suspense fallback={<Skeleton className="h-[120px] rounded-2xl" />}>
        <Header />
      </Suspense>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <Suspense fallback={<Skeleton className="h-[800px] rounded-2xl" />}>
          <Feed searchParams={props.searchParams} />
        </Suspense>
        <aside
          aria-labelledby="coming-up"
          className="liquid-glass flex flex-col rounded-2xl max-lg:order-first lg:sticky lg:top-24 lg:max-h-[calc(100svh-7.5rem)] lg:self-start"
        >
          <h2
            id="coming-up"
            className="relative z-[2] px-5 pt-5 pb-3 text-sm font-medium"
          >
            Coming up
          </h2>
          <div className="scrollbar-pill relative z-[2] overflow-y-auto overscroll-contain px-5 pb-4 max-lg:max-h-[20rem]">
            <Suspense fallback={<Skeleton className="h-[420px] rounded-2xl" />}>
              <Upcoming />
            </Suspense>
          </div>
        </aside>
      </div>
    </Page>
  );
}

/** What the page is, and the day's figures from the feed and the calendar. */
async function Header() {
  const [news, { today, events }] = await Promise.all([getNews(), getEvents()]);
  const todays = news.stories.filter((s) => istDay(s.at) === today).length;
  const named = new Set(news.stories.flatMap((s) => s.symbols)).size;
  const week = events.filter((e) => daysBetween(today, e.date) <= 7).length;
  const figures: [string, string][] = [
    [String(todays), "stories today"],
    [String(named), "companies named"],
    [String(week), "events this week"],
  ];
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
      <div className="flex max-w-xl flex-col gap-3">
        <h1 className="text-4xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance sm:text-5xl">
          News for Indian stocks
        </h1>
        <p className="text-base text-pretty text-muted-foreground">
          Company filings, FII and DII flows and RBI notices as they land, with
          the results, dividends and IPOs due next.
        </p>
      </div>
      <dl className="grid grid-cols-3 gap-x-10 gap-y-2">
        {figures.map(([v, k]) => (
          <div key={k} className="flex flex-col-reverse gap-1">
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd className="tabular font-mono text-2xl font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}

async function Feed({
  searchParams,
}: {
  searchParams: PageProps<"/news">["searchParams"];
}) {
  const [{ t, s }, news, { today }] = await Promise.all([
    searchParams,
    getNews(),
    getEvents(),
  ]);
  if (news.off && news.stories.length === 0)
    return (
      <p className="py-16 text-sm text-muted-foreground">
        The research server is not reading news right now.
      </p>
    );
  const tab =
    typeof t === "string" && TABS.includes(t) ? (t as NewsSection) : "all";
  const symbol = typeof s === "string" ? s.toUpperCase() : null;
  const stories = news.stories.map(
    ({ id, title, source, url, section, symbols, at, timed }) => ({
      id,
      title,
      source,
      url,
      section,
      symbols,
      at,
      timed,
    }),
  );
  return (
    <NewsFeed
      stories={stories}
      names={news.names}
      today={today}
      initialTab={tab}
      initialSymbol={symbol}
    />
  );
}

async function Upcoming() {
  const { today, asOf, events } = await getEvents();
  return <Agenda events={events} today={today} asOf={asOf} />;
}
