import { Change } from "@/components/change";
import { Sparkline } from "@/components/sparkline";
import { getCloses, getIndices, HEADLINE_INDICES } from "@/lib/data";
import { price } from "@/lib/format";

/** The headline indices: close, day's change, and the last three months as a line. */
export async function IndexStrip() {
  const all = await getIndices();
  const rows = HEADLINE_INDICES.map((n) => all.find((i) => i.name.toLowerCase() === n.toLowerCase())).filter((i) => !!i);
  const lines = await Promise.all(rows.map((r) => getCloses(r.name, 63)));

  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border lg:grid-cols-4">
      {rows.map((r, i) => (
        <div key={r.name} className="flex items-end justify-between gap-3 bg-background/90 p-4 backdrop-blur">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="truncate text-xs text-muted-foreground">{r.name}</span>
            <span className="tabular font-mono text-lg font-medium">{price(r.close)}</span>
            <Change value={r.change_pct} className="text-xs" />
          </div>
          <Sparkline values={lines[i].map((c) => c.close)} className="hidden shrink-0 sm:block" />
        </div>
      ))}
    </div>
  );
}
