import Link from "next/link";
import { cn } from "@/lib/utils";

export type BarItem = { label: string; value: number; display: string; href?: string };

/**
 * Labelled horizontal bars. Signed values grow left or right of a centre line
 * in the down/up colours; unsigned ones grow from the left in the accent.
 */
export function BarList({ items, signed = false, max: scale, className }: { items: BarItem[]; signed?: boolean; max?: number; className?: string }) {
  const max = scale ?? Math.max(...items.map((i) => Math.abs(i.value)), 1e-9);
  return (
    <ul className={cn("flex flex-col gap-1", className)}>
      {items.map((i) => {
        const w = Math.min(1, Math.abs(i.value) / max) * (signed ? 50 : 100);
        const bar = signed ? (
          <div className="relative h-1.5 flex-1">
            <div className="absolute inset-y-0 left-1/2 w-px bg-border" />
            <div
              className={cn("absolute inset-y-0 rounded-full", i.value >= 0 ? "left-1/2 bg-up" : "right-1/2 bg-down")}
              style={{ width: `${w}%` }}
            />
          </div>
        ) : (
          <div className="h-1.5 flex-1 rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary/80" style={{ width: `${w}%` }} />
          </div>
        );
        const row = (
          <>
            <span className="w-32 shrink-0 truncate text-xs text-muted-foreground sm:w-40">{i.label}</span>
            {bar}
            <span className={cn("tabular w-16 shrink-0 text-right font-mono text-xs", signed && (i.value >= 0 ? "text-up" : "text-down"))}>{i.display}</span>
          </>
        );
        return (
          <li key={i.label}>
            {i.href ? (
              <Link href={i.href} className="-mx-2 flex items-center gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-muted/50">
                {row}
              </Link>
            ) : (
              <div className="flex items-center gap-3 py-1.5">{row}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
