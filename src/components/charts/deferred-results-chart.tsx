"use client";

import dynamic from "next/dynamic";
import { NearViewport } from "./near-viewport";
import type { Period } from "./results-chart";

const ResultsChart = dynamic(() => import("./results-chart").then((module) => module.ResultsChart), { ssr: false });

export function DeferredResultsChart({ periods, height = 240 }: { periods: Period[]; height?: number }) {
  return <NearViewport height={height}><ResultsChart periods={periods} height={height} /></NearViewport>;
}
