"use client";

import dynamic from "next/dynamic";

// Agentation: click any element, note what to change, and copy it (or send it
// to NEXT_PUBLIC_AGENTATION_ENDPOINT) for a coding agent. The import sits
// behind the NODE_ENV check so a production build drops it entirely.
const Agentation =
  process.env.NODE_ENV === "development" ? dynamic(() => import("agentation").then((m) => m.Agentation), { ssr: false }) : () => null;

export function DevFeedback() {
  return <Agentation appName="web-screener" endpoint={process.env.NEXT_PUBLIC_AGENTATION_ENDPOINT} />;
}
