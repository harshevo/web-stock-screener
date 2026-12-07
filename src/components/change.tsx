import { cn } from "@/lib/utils";
import { isNum, pct } from "@/lib/format";
import type { Num } from "@/lib/types";

/** A signed percentage change. Colour and sign both say the direction. */
export function Change({ value, digits = 2, className }: { value: Num | undefined; digits?: number; className?: string }) {
  const up = isNum(value) && value > 0;
  const down = isNum(value) && value < 0;
  return (
    <span className={cn("tabular font-mono", up && "text-up", down && "text-down", !up && !down && "text-muted-foreground", className)}>
      {pct(value, digits)}
    </span>
  );
}
