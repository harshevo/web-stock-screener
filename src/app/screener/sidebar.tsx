"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronRightIcon, LayersIcon, PanelLeftCloseIcon, PanelLeftOpenIcon, PlusIcon, SearchIcon, SigmaIcon, XIcon } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { setSidebarFolded, useSidebarFolded } from "@/lib/stored";
import type { Metric, Preset } from "@/lib/types";
import { cn } from "@/lib/utils";

export type SavedScreen = { id: string; name: string; formula: string };

export type SidebarProps = {
  presets: Preset[];
  metrics: Metric[];
  formula: string;
  presetId: string | null;
  saved: SavedScreen[];
  recent: string[];
  onPreset: (p: Preset) => void;
  onRun: (formula: string) => void;
  onMetric: (id: string) => void;
  onForget: (id: string) => void;
  onClearRecent: () => void;
};

type Tab = "screens" | "metrics";

const TABS = [
  { id: "screens", label: "Screens", icon: LayersIcon },
  { id: "metrics", label: "Metrics", icon: SigmaIcon },
] as const;

/** The presets by what they look at; one the list does not know goes under More. */
const KINDS: { name: string; ids: string[] }[] = [
  { name: "Fundamentals", ids: ["quality", "value", "magic", "piotroski", "garp", "dividend", "turnaround", "bank_quality"] },
  { name: "Technicals", ids: ["momentum", "golden_cross_near", "golden_cross_fresh", "ema_stack", "breakout_volume", "about_to_break", "stage_two", "nr7", "delivery_spike"] },
  { name: "Money and events", ids: ["fii_buying", "dii_buying", "promoter_buying", "no_pledge", "results"] },
];

const RECENT_SHOWN = 4;
const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

/**
 * The screener's sidebar on a wide screen: a pane of liquid glass that stays
 * in view down the page. Two tabs: Screens (yours, then the presets by kind)
 * and Metrics (click one to add it to the formula). Folds to a rail of the
 * two tabs; ⌘B / Ctrl+B folds and opens it.
 */
export function ScreenerSidebar(props: SidebarProps) {
  const folded = useSidebarFolded();
  const [tab, setTab] = useState<Tab>("screens");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        setSidebarFolded(document.documentElement.dataset.sidebar !== "collapsed");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <aside aria-label="Screens" className="max-lg:hidden">
      <div className="liquid-glass sticky top-24 h-[calc(100svh-7.5rem)] overflow-hidden rounded-3xl md:top-28 md:h-[calc(100svh-8.5rem)]">
        {/* open */}
        <div
          inert={folded}
          className={cn(
            "absolute inset-y-0 left-0 flex w-[280px] flex-col transition-[opacity,translate,visibility] duration-300",
            EASE,
            "folded:invisible folded:-translate-x-3 folded:opacity-0",
          )}
        >
          <SidebarBody {...props} tab={tab} onTab={setTab} end={<FoldButton folded={false} />} />
        </div>

        {/* folded: a rail */}
        <nav
          aria-label="Screens"
          inert={!folded}
          className={cn(
            "invisible absolute inset-y-0 left-0 flex w-16 flex-col items-center gap-2 py-3 opacity-0 transition-[opacity,visibility] duration-300",
            EASE,
            "folded:visible folded:opacity-100 folded:delay-100",
          )}
        >
          <FoldButton folded />
          <div className="my-1 h-px w-6 bg-foreground/10" />
          {TABS.map((t) => (
            <RailButton
              key={t.id}
              label={t.label}
              onClick={() => {
                setTab(t.id);
                setSidebarFolded(false);
              }}
            >
              <t.icon className="size-[18px]" />
            </RailButton>
          ))}
        </nav>
      </div>
    </aside>
  );
}

/** The same sidebar as a drawer on a narrow screen. */
export function ScreenerDrawer({ open, onClose, ...props }: SidebarProps & { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>("screens");
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // picking anything closes it, so the result shows
  const close =
    <A extends unknown[]>(f: (...a: A) => void) =>
    (...a: A) => {
      f(...a);
      onClose();
    };

  return (
    <div className="lg:hidden" inert={!open}>
      <div
        onClick={onClose}
        className={cn("fixed inset-0 z-40 bg-black/20 transition-opacity duration-300", open ? "opacity-100" : "pointer-events-none opacity-0")}
      />
      <div
        role="dialog"
        aria-modal
        aria-label="Screens"
        className={cn(
          "liquid-glass fixed top-3 bottom-3 left-3 z-50 w-[min(300px,calc(100vw-24px))] overflow-hidden rounded-3xl transition-[translate,opacity] duration-300",
          EASE,
          open ? "translate-x-0 opacity-100" : "-translate-x-[calc(100%+24px)] opacity-0",
        )}
      >
        <SidebarBody
          {...props}
          tab={tab}
          onTab={setTab}
          onPreset={close(props.onPreset)}
          onRun={close(props.onRun)}
          onMetric={close(props.onMetric)}
          end={
            <button onClick={onClose} aria-label="Close" className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground">
              <XIcon className="size-4" />
            </button>
          }
        />
      </div>
    </div>
  );
}

function FoldButton({ folded }: { folded: boolean }) {
  const Icon = folded ? PanelLeftOpenIcon : PanelLeftCloseIcon;
  return (
    <RailButton label={folded ? "Open sidebar" : "Fold sidebar"} kbd="⌘B" onClick={() => setSidebarFolded(!folded)} side={folded ? "right" : "bottom"} small={!folded}>
      <Icon className="size-[18px]" />
    </RailButton>
  );
}

function RailButton({
  label,
  kbd,
  onClick,
  children,
  side = "right",
  small,
}: {
  label: string;
  kbd?: string;
  onClick: () => void;
  children: ReactNode;
  side?: "right" | "bottom";
  small?: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            onClick={onClick}
            aria-label={label}
            className={cn(
              "grid shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground",
              small ? "size-8" : "size-10",
            )}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side={side} sideOffset={8}>
        {label}
        {kbd && <span className="font-mono text-background/60">{kbd}</span>}
      </TooltipContent>
    </Tooltip>
  );
}

// ---- the open sidebar's content -------------------------------------------------------------

function SidebarBody(props: SidebarProps & { tab: Tab; onTab: (t: Tab) => void; end: ReactNode }) {
  const { tab, onTab, end } = props;
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-col gap-2 p-3 pb-2">
        <div className="flex items-center gap-2">
          <div role="tablist" className="glass-chip flex h-9 flex-1 rounded-xl p-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => onTab(t.id)}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-lg text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground",
                  tab === t.id && "bg-background/80 text-foreground shadow-sm",
                )}
              >
                <t.icon className="size-3.5" />
                {t.label}
              </button>
            ))}
          </div>
          {end}
        </div>
        <label className="flex h-9 items-center gap-2 rounded-xl px-3 transition-colors focus-within:bg-foreground/[0.04] hover:bg-foreground/[0.03]">
          <SearchIcon className="size-4 shrink-0 text-subtle" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder={tab === "screens" ? "Find a screen" : "Find a metric"}
            aria-label={tab === "screens" ? "Find a screen" : "Find a metric"}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-subtle"
          />
          {query && (
            <button onClick={() => setQuery("")} aria-label="Clear" className="text-subtle hover:text-foreground">
              <XIcon className="size-3.5" />
            </button>
          )}
        </label>
      </div>

      <div className="scrollbar-pill flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-3 pt-1 pb-6">
        {tab === "screens" ? <Screens {...props} q={q} /> : <Metrics metrics={props.metrics} onMetric={props.onMetric} q={q} />}
      </div>
    </div>
  );
}

function Screens({ presets, formula, presetId, saved, recent, onPreset, onRun, onForget, onClearRecent, q }: SidebarProps & { q: string }) {
  const hits = (...texts: string[]) => !q || texts.some((t) => t.toLowerCase().includes(q));
  const mine = saved.filter((s) => hits(s.name, s.formula));
  const nameOf = (f: string) => saved.find((s) => s.formula === f)?.name ?? presets.find((p) => p.formula === f)?.name;
  // recent screens that are not already on show as saved ones
  const lately = recent.filter((f) => !saved.some((s) => s.formula === f) && hits(f, nameOf(f) ?? "")).slice(0, RECENT_SHOWN);

  const known = new Set(KINDS.flatMap((k) => k.ids));
  const kinds = [...KINDS, { name: "More", ids: presets.filter((p) => !known.has(p.id)).map((p) => p.id) }]
    .map((k) => ({ name: k.name, list: k.ids.map((id) => presets.find((p) => p.id === id)).filter((p): p is Preset => !!p && hits(p.name, p.idea)) }))
    .filter((k) => k.list.length > 0);

  if (!mine.length && !lately.length && !kinds.length) return <p className="px-2 py-8 text-center text-sm text-muted-foreground">Nothing matches.</p>;

  return (
    <>
      {mine.length > 0 && (
        <Group label="Saved">
          {mine.map((s) => (
            <Item
              key={s.id}
              active={s.formula === formula && !presetId}
              onClick={() => onRun(s.formula)}
              title={s.formula}
              end={
                <button
                  onClick={() => onForget(s.id)}
                  aria-label={`Forget ${s.name}`}
                  className="grid size-6 place-items-center rounded-md text-subtle opacity-0 transition-opacity group-hover/item:opacity-100 hover:text-foreground focus-visible:opacity-100"
                >
                  <XIcon className="size-3.5" />
                </button>
              }
            >
              {s.name}
            </Item>
          ))}
        </Group>
      )}

      {lately.length > 0 && (
        <Group
          label="Recent"
          aside={
            !q && (
              <button onClick={onClearRecent} className="text-xs text-subtle transition-colors hover:text-foreground">
                Clear
              </button>
            )
          }
        >
          {lately.map((f) => (
            <Item key={f} active={f === formula && !presetId} onClick={() => onRun(f)} title={f}>
              {nameOf(f) ?? <span className="font-mono text-[12px]">{f}</span>}
            </Item>
          ))}
        </Group>
      )}

      {kinds.map((k) => (
        <Group key={k.name} label={k.name}>
          {k.list.map((p) => (
            <Item key={p.id} active={p.id === presetId} onClick={() => onPreset(p)} title={p.idea}>
              {p.name}
            </Item>
          ))}
        </Group>
      ))}
    </>
  );
}

function Metrics({ metrics, onMetric, q }: { metrics: Metric[]; onMetric: (id: string) => void; q: string }) {
  const groups = groupMetrics(metrics, q);
  if (!groups.length) return <p className="px-2 py-8 text-center text-sm text-muted-foreground">Nothing matches.</p>;
  return (
    <div className="flex flex-col gap-0.5">
      <p className="px-2.5 pb-2 text-xs text-subtle">Click one to add it to the formula.</p>
      {groups.map(([group, list]) => (
        <details key={group} open={!!q} className="group/g">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm text-foreground/85 transition-colors select-none hover:bg-foreground/[0.05] hover:text-foreground [&::-webkit-details-marker]:hidden">
            <ChevronRightIcon className="size-3.5 text-subtle transition-transform duration-200 group-open/g:rotate-90" />
            <span className="flex-1 truncate">{group}</span>
            <span className="font-mono text-[11px] text-subtle tabular">{list.length}</span>
          </summary>
          <ul className="mt-0.5 mb-1 ml-[17px] border-l border-foreground/10 pl-1.5">
            {list.map((m) => (
              <li key={m.id}>
                <button
                  onClick={() => onMetric(m.id)}
                  title={m.about || m.name}
                  className="group/m flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-foreground/[0.05]"
                >
                  <span className="min-w-0 flex-1 truncate text-[13px] text-foreground/85">{m.name}</span>
                  <PlusIcon className="size-3.5 shrink-0 text-primary opacity-0 transition-opacity group-hover/m:opacity-100" />
                </button>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}

/** The metrics matching `q` (by id, name or alias), by group, in their order. */
function groupMetrics(metrics: Metric[], q: string) {
  const by = new Map<string, Metric[]>();
  for (const m of metrics) {
    if (q && !(m.id.includes(q) || m.name.toLowerCase().includes(q) || m.aliases.some((a) => a.toLowerCase().includes(q)))) continue;
    by.set(m.group, [...(by.get(m.group) ?? []), m]);
  }
  return [...by.entries()];
}

function Group({ label, aside, children }: { label: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-0.5">
      <div className="flex h-6 items-center justify-between px-2.5">
        <h3 className="text-xs font-medium text-subtle">{label}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Item({ active, onClick, title, end, children }: { active?: boolean; onClick: () => void; title?: string; end?: ReactNode; children: ReactNode }) {
  return (
    <div
      className={cn(
        "group/item relative flex items-center rounded-lg transition-colors",
        active ? "glass-chip text-foreground" : "text-foreground/80 hover:bg-foreground/[0.05] hover:text-foreground",
      )}
    >
      {active && <span className="absolute top-1/2 left-0 h-4 w-[3px] -translate-y-1/2 rounded-full bg-primary" />}
      <button onClick={onClick} title={title} aria-current={active || undefined} className="min-w-0 flex-1 truncate px-2.5 py-2 text-left text-sm">
        {children}
      </button>
      {end && <span className="pr-1.5">{end}</span>}
    </div>
  );
}
