import type { Metadata } from "next";
import { Suspense } from "react";
import { Page } from "@/components/section";
import { getMetrics, getPresets } from "@/lib/data";
import { Screener, ScreenerSkeleton } from "./screener";

export const metadata: Metadata = { title: "Screener" };

export default async function ScreenerPage() {
  const [presets, metrics] = await Promise.all([getPresets(), getMetrics()]);
  return (
    <Page>
      <Suspense fallback={<ScreenerSkeleton />}>
        <Screener presets={presets} metrics={metrics} />
      </Suspense>
    </Page>
  );
}
