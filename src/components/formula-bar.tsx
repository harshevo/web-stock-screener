"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent } from "react";
import { ArrowRightIcon, Loader2Icon, Pause, Play, SquareFunction } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const DEFAULT_FORMULA = "roce > 20 and pe < 25 and market_cap > 5000cr";

export type MetricName = { id: string; name: string };

/** The word being typed at the caret, and where it starts. */
function wordAt(text: string, caret: number) {
  const m = /[a-z_][a-z0-9_]*$/i.exec(text.slice(0, caret));
  return m ? { word: m[0].toLowerCase(), start: caret - m[0].length } : null;
}

type Example = { label: string; formula: string };

const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(notify: () => void) {
  const preference = window.matchMedia(motionQuery);
  preference.addEventListener("change", notify);
  return () => preference.removeEventListener("change", notify);
}

function useTypewriter(examples: Example[] | undefined, idle: boolean, paused: boolean) {
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const [at, setAt] = useState({ index: 0, length: 0, deleting: false });
  const formula = examples?.length ? examples[at.index % examples.length].formula : "";
  const animate = idle && !reduced && !!formula;

  useEffect(() => {
    if (!animate || paused) return;
    const { index, length, deleting } = at;
    const [next, delay] =
      !deleting && length < formula.length ? [{ ...at, length: length + 1 }, 38]
      : !deleting ? [{ ...at, deleting: true }, 2400]
      : length > 0 ? [{ ...at, length: length - 1 }, 14]
      : [{ index: index + 1, length: 0, deleting: false }, 350];
    const timer = setTimeout(() => setAt(next), delay);
    return () => clearTimeout(timer);
  }, [animate, at, formula, paused]);

  const placeholder = animate && !paused ? formula.slice(0, at.length) + "▏" : formula;
  return { formula, placeholder };
}

/**
 * The screen's formula, the same language the desktop app takes. It grows to
 * show the whole formula (the large one stays one line and scrolls sideways), completes metric names, and runs on Enter. With
 * `onRun` it runs in place; without, it opens the screener on it. An empty field runs the current example. Each new `insert` (a fresh `key`)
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
  className,
}: {
  value?: string;
  onRun?: (formula: string) => void;
  busy?: boolean;
  invalid?: boolean;
  metrics?: MetricName[];
  examples?: Example[];
  insert?: { text: string; key: number };
  size?: "default" | "lg";
  /** A visible label above the field; without one the field is named for screen readers only. */
  label?: string;
  className?: string;
}) {
  const id = useId();
  const router = useRouter();
  const input = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(value ?? (examples ? "" : DEFAULT_FORMULA));
  const [focused, setFocused] = useState(false);
  const [paused, setPaused] = useState(false);
  const demo = useTypewriter(examples, !text && !focused, paused);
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
    const inside = metrics.filter(
      (m) => !m.id.startsWith(at.word) && (m.id.includes(at.word) || m.name.toLowerCase().includes(at.word)),
    );
    const list = [...starts, ...inside].slice(0, 6);
    return list.length === 1 && list[0].id === at.word ? [] : list;
  }, [at, metrics]);

  const run = (f: string) => {
    f = f.trim() || demo.formula;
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
    if (e.nativeEvent.isComposing) return;
    if (suggestions.length) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setActive((a) => (a + (e.key === "ArrowDown" ? 1 : suggestions.length - 1)) % suggestions.length);
        return;
      }
      if ((e.key === "Tab" && !e.shiftKey) || e.key === "Enter") {
        e.preventDefault();
        accept(suggestions[Math.min(active, suggestions.length - 1)].id);
        return;
      }
      if (e.key === "Escape") {
        setCaret(null);
        return;
      }
    }
    if (e.key === "Tab" && !e.shiftKey && !text && demo.formula) {
      e.preventDefault();
      setText(demo.formula);
    }
    if (e.key === "Enter") {
      e.preventDefault();
      run(text);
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
      <div
        className={cn("relative rounded-xl", lg && "formula-shell")}
        data-paused={paused || focused || !!text || undefined}
      >
        <div
          className={cn(
            "flex w-full gap-2 rounded-xl border bg-card p-1.5 pl-4 backdrop-blur-xl transition-colors focus-within:border-primary/60",
            lg
              ? "flex-wrap items-center gap-x-3 gap-y-2 rounded-[1.1rem] border-foreground/10 p-2 pl-2.5 sm:flex-nowrap"
              : "items-start",
            invalid && "border-destructive/60 focus-within:border-destructive/60",
          )}
        >
          <label
            htmlFor={id}
            className={cn(
              "font-mono text-sm text-primary select-none cursor-text",
              lg ? "grid size-9 shrink-0 place-items-center border-r border-border" : "leading-8",
            )}
          >
            <SquareFunction aria-hidden strokeWidth={1.75} className={lg ? "size-5" : "mt-2 size-4"} />
            <span className="sr-only">Screen formula</span>
          </label>
          <textarea
            ref={input}
            id={id}
            rows={1}
            wrap={lg ? "off" : undefined}
            aria-label={label ? undefined : "Screen formula"}
            aria-controls={suggestions.length ? id + "-options" : undefined}
            aria-activedescendant={suggestions.length ? id + "-" + active : undefined}
            aria-autocomplete="list"
            aria-invalid={invalid}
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
              "min-w-0 flex-1 resize-none rounded-md bg-transparent font-mono placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]",
              lg
                ? "h-11 overflow-x-auto overflow-y-hidden py-2.5 text-base leading-6 whitespace-pre [scrollbar-width:none] placeholder:text-muted-foreground sm:text-[15px]"
                : "field-sizing-content max-h-40 py-1.5 text-sm leading-5 wrap-break-word",
            )}
            placeholder={demo.placeholder || "roce > 20 and pe < 25"}
          />
          <Button
            type="submit"
            size={lg ? "lg" : "default"}
            className={cn(
              "shrink-0",
              lg && "h-12 flex-row-reverse gap-2 rounded-xl px-5 text-[15px] font-semibold max-sm:w-full",
            )}
            disabled={busy}
            aria-label={lg ? undefined : "Run screen"}
          >
            {busy ? <Loader2Icon className="animate-spin" /> : <ArrowRightIcon />}
            {lg ? <span>Find stocks</span> : <span className="hidden sm:inline">Run</span>}
          </Button>
        </div>
        {suggestions.length > 0 && (
          <ul
            role="listbox"
            aria-label="Matching metrics"
            id={id + "-options"}
            className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-xl border bg-popover p-1 text-left shadow-2xl"
          >
            {suggestions.map((m, i) => (
              <li key={m.id} id={id + "-" + i} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  tabIndex={-1}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => accept(m.id)}
                  className={cn(
                    "flex min-h-11 w-full items-center justify-between gap-4 rounded-md px-3 text-sm hover:bg-accent",
                    i === active && "bg-muted",
                  )}
                >
                  <span className="font-mono">{m.id}</span>
                  <span className="truncate text-xs text-muted-foreground">{m.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {examples && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-1 max-[366px]:gap-x-0 sm:gap-x-3">
          {examples.map(({ label, formula }) => (
            <button
              type="button"
              key={label}
              className="formula-example"
              title={formula}
              onClick={() => {
                setText(formula);
                setCaret(null);
                input.current?.focus();
              }}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            className="formula-example w-10 motion-reduce:hidden"
            aria-label={paused ? "Play formula animation" : "Pause formula animation"}
            onClick={() => setPaused((value) => !value)}
          >
            {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
          </button>
        </div>
      )}
    </form>
  );
}
