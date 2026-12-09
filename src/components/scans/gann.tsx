"use client";

import { useId, useState } from "react";

const ANGLES = [45, 90, 135, 180, 225, 270, 315, 360];
const two = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Gann's Square of Nine: the levels a price meets turning round the square,
 * each step of 45° adding (or taking) a quarter to its square root.
 * level = (√price ± angle / 180)²
 */
export function GannSquare({ initial }: { initial?: number }) {
  const id = useId();
  const [text, setText] = useState(initial ? String(initial) : "");
  const p = Number(text.replace(/,/g, ""));
  const ok = Number.isFinite(p) && p > 0;
  const root = Math.sqrt(p);
  const up = ok ? ANGLES.map((a) => [a, (root + a / 180) ** 2] as const) : [];
  const down = ok
    ? ANGLES.map((a) => [a, Math.max(0, root - a / 180) ** 2] as const)
    : [];
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={id} className="text-sm font-medium">
            Price
          </label>
          <input
            id={id}
            inputMode="decimal"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="A price, like 25935"
            className="h-10 w-48 rounded-xl border bg-background px-3 font-mono text-sm"
          />
        </div>
        <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
          Each level is (√price ± angle ÷ 180)². Read the levels above as
          resistance and those below as support.
        </p>
      </div>
      {ok && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Levels title="Resistance, above" rows={up} tone="text-down" />
          <Levels title="Support, below" rows={down} tone="text-up" />
        </div>
      )}
    </div>
  );
}

function Levels({
  title,
  rows,
  tone,
}: {
  title: string;
  rows: (readonly [number, number])[];
  tone: string;
}) {
  return (
    <div className="rounded-xl border bg-surface/60 p-4">
      <h3 className={`text-sm font-medium ${tone}`}>{title}</h3>
      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
        {rows.map(([a, v]) => (
          <div key={a} className="flex justify-between gap-3">
            <dt className="text-muted-foreground">{a}°</dt>
            <dd className="tabular font-mono">{two.format(v)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
