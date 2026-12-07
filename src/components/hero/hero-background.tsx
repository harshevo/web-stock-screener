"use client";

import dynamic from "next/dynamic";
import { useReducedMotion } from "motion/react";

// WebGL never renders on the server. The colour comes from the page's radial
// wash (bg-home), so the hero is never bare while the chart loads.
const MarketField = dynamic(() => import("./market-field"), { ssr: false });

export function HeroBackground() {
  const still = useReducedMotion() ?? false;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="animate-in fade-in absolute inset-0 duration-1000">
        <MarketField still={still} />
      </div>
      {/* keeps the copy legible where the lines pass behind it */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_42%_30%_at_50%_36%,color-mix(in_oklch,var(--background)_60%,transparent),transparent)]" />
    </div>
  );
}
