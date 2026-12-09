"use client";

import dynamic from "next/dynamic";
import { useReducedMotion } from "motion/react";

// WebGL never renders on the server. The colour comes from the page's radial
// wash (bg-home), so the hero is never bare while the chart loads.
const MarketField = dynamic(() => import("./market-field"), { ssr: false });

/**
 * The hero's chart as its one background layer: a canvas below the header's
 * bar (nothing lies under the bar), faded where the words sit so they stay
 * legible and at its foot, ending above the hero's own (so the space down to
 * the next section matches the others'), held still while `paused`.
 */
export function HeroBackground({ paused = false }: { paused?: boolean }) {
  const still = useReducedMotion() ?? false;
  return (
    <MarketField
      still={still}
      paused={paused}
      className="animate-in fade-in pointer-events-none absolute inset-x-0 top-[4.25rem] z-0 h-[calc(100%-4.25rem)] w-full duration-1000 [mask-composite:intersect] [mask-image:radial-gradient(ellipse_42%_30%_at_50%_30%,rgb(0_0_0/0.4),black),linear-gradient(to_bottom,black_75%,transparent)] sm:h-[calc(100%-4.25rem-300px)] lg:h-[calc(100%-4.25rem-120px)]"
    />
  );
}
