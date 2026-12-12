import { Change } from "@/components/change";
import { Sparkline } from "@/components/sparkline";
import { getCloses, getIndices, HEADLINE_INDICES } from "@/lib/data";
import { price } from "@/lib/format";

export async function IndexStrip() {
  const all = await getIndices();
  const rows = HEADLINE_INDICES.map((n) => all.find((i) => i.name.toLowerCase() === n.toLowerCase())).filter(
    (i) => !!i,
  );
  if (!rows.length) return null;
  const lines = await Promise.all(rows.map((r) => getCloses(r.name, 63)));

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {rows.map((r, i) => (
        <div key={r.name} className="panel @container min-w-0 p-3 sm:p-5">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[13px] font-medium text-muted-foreground">{r.name}</span>
            <Change
              value={r.change_pct}
              className="hidden rounded-md bg-current/8 px-1.5 py-0.5 text-xs @[11rem]:inline"
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-1">
            <span className="tabular text-lg font-semibold tracking-tight @[12rem]:text-[1.375rem]">
              {price(r.close)}
            </span>
            <Change value={r.change_pct} className="text-xs @[11rem]:hidden" />
            <Sparkline
              values={lines[i].map((c) => c.close)}
              width={88}
              height={32}
              className="hidden w-[39%] @[11rem]:block"
            />
          </div>
        </div>
      ))}
    </div>
  );
}
