import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A titled block of a page. Plain: space above, a label, the content. */
export function Section({ title, aside, children, className }: { title: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-4", className)}>
      <div className="flex min-h-8 items-center justify-between gap-4">
        <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** The page's width and gutters. It starts below the floating header unless something else (the hero) already does. */
export function Page({ children, className, belowHeader = true }: { children: ReactNode; className?: string; belowHeader?: boolean }) {
  return (
    <main
      className={cn(
        "mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-12 px-4 pb-8 sm:px-6 md:pb-12",
        belowHeader ? "pt-24 md:pt-28" : "pt-8 md:pt-12",
        className,
      )}
    >
      {children}
    </main>
  );
}

/** A thin-bordered panel for a chart or table. */
export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("min-w-0 rounded-xl border bg-surface/60", className)}>{children}</div>;
}
