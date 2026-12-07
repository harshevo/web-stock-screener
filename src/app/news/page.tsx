import type { Metadata } from "next";
import { Suspense } from "react";
import { Agenda } from "@/components/news/agenda";
import { NewsFeed } from "@/components/news/news-feed";
import { Page } from "@/components/section";
import { Skeleton } from "@/components/ui/skeleton";
import { getEvents } from "@/lib/events";
import { getNews } from "@/lib/news";
import type { NewsSection } from "@/lib/types";

export const metadata: Metadata = { title: "News" };

const TABS = ["stocks", "institutions", "policy"];

export default function NewsPage(props: PageProps<"/news">) {
  return (
    <Page className="gap-10">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-12">
        <Suspense fallback={<Skeleton className="h-[800px] rounded-2xl" />}>
          <Feed searchParams={props.searchParams} />
        </Suspense>
        <aside className="flex flex-col gap-4 max-lg:order-first lg:sticky lg:top-24 lg:max-h-[calc(100svh-7rem)] lg:self-start">
          <h2 className="text-sm font-medium text-muted-foreground">Coming up</h2>
          <div className="scrollbar-pill -mr-3 overflow-y-auto pr-3 max-lg:max-h-[20rem]">
            <Suspense fallback={<Skeleton className="h-[420px] rounded-2xl" />}>
              <Upcoming />
            </Suspense>
          </div>
        </aside>
      </div>
    </Page>
  );
}

async function Feed({ searchParams }: { searchParams: PageProps<"/news">["searchParams"] }) {
  const [{ t, s }, news, { today }] = await Promise.all([searchParams, getNews(), getEvents()]);
  if (news.off && news.stories.length === 0) return <p className="py-16 text-sm text-muted-foreground">The research server is not reading news right now.</p>;
  const tab = typeof t === "string" && TABS.includes(t) ? (t as NewsSection) : "all";
  const symbol = typeof s === "string" ? s.toUpperCase() : null;
  const stories = news.stories.map(({ id, title, source, url, section, symbols, at, timed }) => ({ id, title, source, url, section, symbols, at, timed }));
  return <NewsFeed stories={stories} names={news.names} today={today} initialTab={tab} initialSymbol={symbol} />;
}

async function Upcoming() {
  const { today, asOf, events } = await getEvents();
  return <Agenda events={events} today={today} asOf={asOf} />;
}
