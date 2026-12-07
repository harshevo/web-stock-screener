import Link from "next/link";
import { cn } from "@/lib/utils";

/** A row of options as links (the choice lives in the URL), one of them current. */
export function Segmented({ options, value, href }: { options: { value: string; label: string }[]; value: string; href: (v: string) => string }) {
  return (
    <div className="inline-flex rounded-lg bg-muted p-[3px] text-xs">
      {options.map((o) => (
        <Link
          key={o.value}
          href={href(o.value)}
          scroll={false}
          replace
          aria-current={o.value === value ? "true" : undefined}
          className={cn(
            "rounded-md px-2.5 py-1 font-medium text-muted-foreground transition-colors hover:text-foreground",
            o.value === value && "bg-background text-foreground shadow-sm",
          )}
        >
          {o.label}
        </Link>
      ))}
    </div>
  );
}

export const SPANS = [
  { value: "1d", label: "1D" },
  { value: "1w", label: "1W" },
  { value: "1m", label: "1M" },
  { value: "3m", label: "3M" },
  { value: "1y", label: "1Y" },
];
