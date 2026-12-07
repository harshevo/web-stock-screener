import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A label over a figure, with an optional line under it. The one way the site shows a headline number. */
export function Stat({ label, value, sub, className }: { label: ReactNode; value: ReactNode; sub?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <span className="truncate text-xs text-muted-foreground">{label}</span>
      <span className="tabular truncate font-mono text-xl font-medium">{value}</span>
      {sub !== undefined && <span className="truncate text-xs">{sub}</span>}
    </div>
  );
}
