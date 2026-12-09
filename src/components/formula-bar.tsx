"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowRightIcon, Loader2Icon } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const DEFAULT_FORMULA = "roce > 20 and pe < 25 and market_cap > 5000cr";

export type MetricName = { id: string; name: string };

/** The word being typed at the caret, and where it starts. */
function wordAt(text: string, caret: number) {
  const m = /[a-z_][a-z0-9_]*$/i.exec(text.slice(0, caret));
  return m ? { word: m[0].toLowerCase(), start: caret - m[0].length } : null;
}

/**
 * Types `lines` out one after another, holds, erases, and moves on, while
 * `on`. Returns what is typed so far and the whole current line. Still when
 * motion is reduced: the first line, whole.
 */
function useTypewriter(lines: string[], on: boolean) {
  const [at, setAt] = useState({ i: 0, n: 0, back: false });
  const still = useReducedMotion() ?? false;
  const line = lines.length ? lines[at.i % lines.length] : "";
  useEffect(() => {
    if (!on || !line || still) return;
    const { n, back } = at;
    const [next, wait] =
      !back && n < line.length ? [{ ...at, n: n + 1 }, 38]
      : !back ? [{ ...at, back: true }, 2400]
      : n > 0 ? [{ ...at, n: n - 1 }, 14]
      : [{ i: at.i + 1, n: 0, back: false }, 350];
    const t = setTimeout(() => setAt(next), wait);
    return () => clearTimeout(t);
  }, [at, line, on, still]);
  return { typed: still ? line : line.slice(0, at.n), line };
}

/**
 * The screen's formula, the same language the desktop app takes. It grows to
 * show the whole formula (the large one stays one line and scrolls sideways), completes metric names, and runs on Enter. With
 * `onRun` it runs in place; without, it opens the screener on it. Given
 * `examples` it starts empty and types them in turn while untouched; Enter
 * runs the one shown, Tab fills it in. Each new `insert` (a fresh `key`)
 * adds its text as one more rule, joined with `and`, and puts the caret after
 * it to type the comparison.
 */
export function FormulaBar({
  value,
  onRun,
  busy,
  invalid,
  metrics = [],
  examples,
  insert,
  size = "default",
  label,
  paused,
  className,
}: {
  value?: string;
  onRun?: (formula: string) => void;
  busy?: boolean;
  invalid?: boolean;
  metrics?: MetricName[];
  examples?: string[];
  insert?: { text: string; key: number };
  size?: "default" | "lg";
  /** A visible label above the field; without one the field is named for screen readers only. */
  label?: string;
  /** Holds the typed examples where they are. */
  paused?: boolean;
  className?: string;
}) {
  const id = useId();
  const router = useRouter();
  const input = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(value ?? (examples ? "" : DEFAULT_FORMULA));
  const [focused, setFocused] = useState(false);
  const demo = useTypewriter(examples ?? [], !!examples && !text && !focused && !paused);
  const [seen, setSeen] = useState(value);
  const [caret, setCaret] = useState<number | null>(null);
  const [active, setActive] = useState(0);
  // a preset picked outside replaces what is typed
  if (value !== seen) {
    setSeen(value);
    setText(value ?? "");
  }
  const [seenInsert, setSeenInsert] = useState(insert?.key);
  if (insert && insert.key !== seenInsert) {
    setSeenInsert(insert.key);
    const base = text.trim().replace(/\s+(and|or)$/i, "");
    setText((base ? `${base} and ` : "") + insert.text + " ");
  }
  useEffect(() => {
    const el = input.current;
    if (!insert || !el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, [insert]);

  const at = caret === null ? null : wordAt(text, caret);
  const suggestions = useMemo(() => {
    if (!at || at.word.length < 2) return [];
    const starts = metrics.filter((m) => m.id.startsWith(at.word));
    const inside = metrics.filter((m) => !m.id.startsWith(at.word) && (m.id.includes(at.word) || m.name.toLowerCase().includes(at.word)));
    const list = [...starts, ...inside].slice(0, 6);
    return list.length === 1 && list[0].id === at.word ? [] : list;
  }, [at, metrics]);

  const run = (f: string) => {
    f = f.trim() || (examples ? demo.line : "");
    if (!f) return;
    setCaret(null);
    if (onRun) onRun(f);
    else router.push(`/screener?f=${encodeURIComponent(f)}`);
  };

  const accept = (id: string) => {
    if (!at || caret === null) return;
    const next = text.slice(0, at.start) + id + " " + text.slice(caret);
    const pos = at.start + id.length + 1;
    setText(next);
    setCaret(pos);
    setActive(0);
    requestAnimationFrame(() => input.current?.setSelectionRange(pos, pos));
  };

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (suggestions.length) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setActive((a) => (a + (e.key === "ArrowDown" ? 1 : suggestions.length - 1)) % suggestions.length);
        return;
      }
      if (e.key === "Tab" || e.key === "Enter") {
        e.preventDefault();
        accept(suggestions[Math.min(active, suggestions.length - 1)].id);
        return;
      }
      if (e.key === "Escape") {
        setCaret(null);
        return;
      }
    }
    if (e.key === "Enter") {
      e.preventDefault();
      run(text);
    }
    if (e.key === "Tab" && !text && examples) {
      e.preventDefault();
      setText(demo.line);
    }
  };

  const track = () => {
    setCaret(input.current?.selectionStart ?? null);
    setActive(0);
  };

  const lg = size === "lg";
  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        run(text);
      }}
      className={cn("relative w-full", className)}
    >
      {label && (
        <label htmlFor={id} className="mb-2 block text-center text-[13px] font-medium text-muted-foreground">
          {label}
        </label>
      )}
      <div className={cn("rounded-xl", lg && "glow-ring rounded-2xl")}>
        <div
          className={cn(
            "flex w-full gap-2 rounded-xl border bg-surface/80 p-1.5 pl-4 backdrop-blur-xl transition-colors focus-within:border-primary/60 has-[textarea:focus-visible]:ring-2 has-[textarea:focus-visible]:ring-primary",
            lg ? "flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border-foreground/10 bg-background p-2 pl-2.5 sm:flex-nowrap" : "items-start",
            lg && " shadow-[0_30px_80px_-30px_color-mix(in_oklch,var(--primary)_60%,transparent)]",
            invalid && "border-destructive/60 focus-within:border-destructive/60",
          )}
        >
          <span
            className={cn(
              "font-mono text-sm text-primary select-none",
              lg ? "grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-base" : "leading-8",
            )}
            aria-hidden
          >
            ƒ
          </span>
          <textarea
            ref={input}
            id={id}
            rows={1}
            wrap={lg ? "off" : undefined}
            aria-label={label ? undefined : "Screen formula"}
            aria-autocomplete="list"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              track();
            }}
            onKeyDown={onKey}
            onClick={track}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              setTimeout(() => setCaret(null), 120);
            }}
            spellCheck={false}
            autoComplete="off"
            className={cn(
              "min-w-0 flex-1 resize-none rounded-md bg-transparent font-mono outline-none placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary focus-visible:outline-solid",
              lg
                ? "h-10 overflow-x-auto overflow-y-hidden py-2 text-sm leading-6 whitespace-pre [scrollbar-width:none] placeholder:text-muted-foreground sm:text-[15px]"
                : "field-sizing-content max-h-40 py-1.5 text-sm leading-5 wrap-break-word",
            )}
            placeholder={examples ? (focused ? "roce > 20 and pe < 25" : demo.typed + "▏") : "roce > 20 and pe < 25"}
          />
          <Button
            type="submit"
            size={lg ? "lg" : "default"}
            className={cn("shrink-0", lg && "h-11 rounded-xl px-5 text-[15px] font-semibold max-sm:w-full")}
            disabled={busy}
            aria-label={lg ? undefined : "Run screen"}
          >
            {busy ? <Loader2Icon className="animate-spin" /> : <ArrowRightIcon />}
            {lg ? <span>Find stocks</span> : <span className="hidden sm:inline">Run</span>}
          </Button>
        </div>
      </div>

      {suggestions.length > 0 && (
        <ul role="listbox" className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-xl border bg-popover p-1 text-left shadow-2xl">
          {suggestions.map((m, i) => (
            <li key={m.id} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => accept(m.id)}
                className={cn("flex w-full items-baseline justify-between gap-4 rounded-md px-3 py-1.5 text-sm", i === active && "bg-muted")}
              >
                <span className="font-mono">{m.id}</span>
                <span className="truncate text-xs text-muted-foreground">{m.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
