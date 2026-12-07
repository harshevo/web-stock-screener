import type { Metadata } from "next";
import { Suspense } from "react";
import { type BookIssue, IpoBook } from "@/components/ipo/ipo-book";
import { Page } from "@/components/section";
import { Skeleton } from "@/components/ui/skeleton";
import { getIpoBook, type Issue } from "@/lib/events";
import { croreOf } from "@/lib/ipo";
import type { Num } from "@/lib/types";

export const metadata: Metadata = { title: "IPOs" };

export default function IposPage() {
  return (
    <Page>
      <Suspense fallback={<Skeleton className="h-[720px] rounded-2xl" />}>
        <Book />
      </Suspense>
    </Page>
  );
}

const slim = (i: Issue): BookIssue => ({
  key: i.key,
  name: i.name,
  symbol: i.symbol,
  kind: i.kind,
  phase: i.phase,
  opens: i.opens,
  closes: i.closes,
  allotment: i.allotment,
  listing: i.listing,
  band: [i.price_band?.low ?? null, i.price_band?.high ?? i.price],
  lotCost: i.lot_cost,
  sizeCr: croreOf(i.size_rupees),
  subscribed: i.subscribed_times,
  issue: i.detail?.after_listing?.issue_price ?? i.issue_price ?? i.price,
  open: i.detail?.after_listing?.open ?? null,
  last: i.detail?.after_listing?.last ?? null,
  demand: (["3", "2", "1"] as const).map((sr) => i.detail?.subscription?.rows.find((r) => r.sr === sr)?.times ?? null) as [Num, Num, Num],
});

async function Book() {
  const { today, active, recent } = await getIpoBook();
  return <IpoBook today={today} active={active.map(slim)} recent={recent.map(slim)} />;
}
