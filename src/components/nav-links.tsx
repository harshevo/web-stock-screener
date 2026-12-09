"use client";

import { NavigationMenu } from "@base-ui/react/navigation-menu";
import {
  ArrowUpRightIcon,
  ChevronDownIcon,
  MenuIcon,
  XIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { NavPreview } from "@/lib/nav";
import { cn } from "@/lib/utils";

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const two = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
});
const signed = (v: number, unit = "") =>
  `${v > 0 ? "+" : v < 0 ? "−" : ""}${inr.format(Math.abs(v))}${unit}`;
const pct = (v: number) =>
  `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(2)}%`;
const tone = (v: number | null | undefined) =>
  v == null ? "" : v >= 0 ? "text-up" : "text-down";

interface Entry {
  href: string;
  label: string;
  about: string;
  /** The day's figure for this page, when the menu has it. */
  live?: (p: NavPreview) => ReactNode;
}
interface Group {
  id: string;
  label: string;
  /** The paths that make this group current. */
  paths: string[];
  entries: Entry[];
}

const GROUPS: Group[] = [
  {
    id: "markets",
    label: "Markets",
    paths: ["/market", "/derivatives", "/money"],
    entries: [
      {
        href: "/market",
        label: "Market today",
        about:
          "Breadth, the sector map, Nifty contributors and the day's lists.",
        live: (p) =>
          p.nifty && (
            <>
              Nifty {two.format(p.nifty.close)}{" "}
              {p.nifty.change != null && (
                <span className={tone(p.nifty.change)}>
                  {pct(p.nifty.change)}
                </span>
              )}
            </>
          ),
      },
      {
        href: "/derivatives",
        label: "Futures and options",
        about:
          "Option chain, OI, PCR, max pain, straddles and a strategy builder.",
        live: (p) =>
          p.options &&
          `Nifty PCR ${p.options.pcr?.toFixed(2) ?? "—"} · max pain ${p.options.maxPain ? inr.format(p.options.maxPain) : "—"}`,
      },
      {
        href: "/money",
        label: "Institutional money",
        about: "FII and DII cash and F&O flows, and what institutions bought.",
        live: (p) =>
          p.flows && (
            <>
              FII{" "}
              <span className={tone(p.flows.fii)}>
                {signed(p.flows.fii, " Cr")}
              </span>{" "}
              · DII{" "}
              <span className={tone(p.flows.dii)}>
                {signed(p.flows.dii, " Cr")}
              </span>
            </>
          ),
      },
    ],
  },
  {
    id: "scans",
    label: "Scans",
    paths: ["/scans"],
    entries: [
      {
        href: "/scans",
        label: "All scans",
        about: "Breakouts, crossovers, candles and setups on the last close.",
        live: (p) => p.firing != null && `${p.firing} scans with matches today`,
      },
    ],
  },
  {
    id: "news",
    label: "News",
    paths: ["/news", "/ipos"],
    entries: [
      {
        href: "/news",
        label: "News and calendar",
        about:
          "Filings, flows and RBI notices, with results and dividends due.",
        live: (p) => `${p.news.today} stories today`,
      },
      {
        href: "/ipos",
        label: "IPOs",
        about: "Issues open now and coming, subscription and listing gains.",
        live: (p) => (p.ipos ? `${p.ipos} open now` : "None open today"),
      },
    ],
  },
];

const press =
  "transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]";
const pill =
  "inline-flex h-11 shrink-0 items-center gap-1 rounded-full px-3.5 text-sm text-muted-foreground hover:text-foreground";
const currentPill = "bg-foreground/[0.07] font-medium text-foreground";

function inGroup(path: string | null, g: Group) {
  return !!path && g.paths.some((p) => path === p || path.startsWith(p + "/"));
}

/** One page of a menu: its name, what it holds, and its figure for the day. */
function EntryLink({
  e,
  preview,
  path,
}: {
  e: Entry;
  preview: NavPreview | null;
  path: string | null;
}) {
  const live = preview && e.live?.(preview);
  return (
    <NavigationMenu.Link
      render={<Link href={e.href} />}
      aria-current={path === e.href ? "page" : undefined}
      className="flex flex-col gap-1 rounded-xl px-3.5 py-3 transition-colors duration-150 hover:bg-foreground/[0.05] focus-visible:bg-foreground/[0.06] focus-visible:outline-none"
    >
      <span className="flex items-center gap-1.5 text-sm font-medium">
        {e.label}
        {path === e.href && (
          <span className="size-1.5 rounded-full bg-primary" aria-hidden />
        )}
      </span>
      <span className="text-[13px] leading-snug text-muted-foreground">
        {e.about}
      </span>
      {live ? (
        <span className="tabular mt-1 font-mono text-xs text-foreground/80">
          {live}
        </span>
      ) : null}
    </NavigationMenu.Link>
  );
}

function Aside({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-foreground/[0.035] p-4">
      <span className="text-xs text-muted-foreground">{title}</span>
      {children}
    </div>
  );
}

const shortDay = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });

/** What each menu shows beside its pages: the day at a glance. */
function GroupAside({ g, preview }: { g: Group; preview: NavPreview | null }) {
  if (!preview) return null;
  if (g.id === "markets" && preview.breadth) {
    const { up, down } = preview.breadth;
    const share = up + down ? (up / (up + down)) * 100 : 50;
    return (
      <Aside
        title={`Breadth${preview.asOf ? ` · ${shortDay(preview.asOf)}` : ""}`}
      >
        <div className="flex items-baseline justify-between font-mono text-sm">
          <span className="text-up">{inr.format(up)} up</span>
          <span className="text-down">{inr.format(down)} down</span>
        </div>
        <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full">
          <span className="rounded-full bg-up" style={{ width: `${share}%` }} />
          <span className="flex-1 rounded-full bg-down" />
        </div>
        <NavigationMenu.Link
          render={<Link href="/market#contributors" />}
          className="mt-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Who moved the Nifty
        </NavigationMenu.Link>
      </Aside>
    );
  }
  if (g.id === "scans") {
    return (
      <Aside title="On the last close">
        <ul className="flex flex-col">
          {preview.scans.map((s) => (
            <li key={s.id}>
              <NavigationMenu.Link
                render={<Link href={`/scans?s=${s.id}`} />}
                className="-mx-2 flex items-center justify-between gap-6 rounded-lg px-2 py-1.5 text-sm transition-colors duration-150 hover:bg-foreground/[0.05]"
              >
                {s.name}
                <span className="tabular font-mono text-xs text-muted-foreground">
                  {s.count ?? "—"}
                </span>
              </NavigationMenu.Link>
            </li>
          ))}
        </ul>
      </Aside>
    );
  }
  if (g.id === "news" && preview.news.latest.length) {
    return (
      <Aside title="Latest">
        <ul className="flex flex-col gap-2.5">
          {preview.news.latest.map((n) => (
            <li key={n.url}>
              <a
                href={n.url}
                target="_blank"
                rel="noreferrer"
                className="group/n flex gap-1.5 text-[13px] leading-snug"
              >
                <span className="line-clamp-2 underline-offset-4 group-hover/n:underline">
                  {n.title}
                </span>
                <ArrowUpRightIcon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
              </a>
            </li>
          ))}
        </ul>
        {preview.next && (
          <span className="mt-1 text-xs text-muted-foreground">
            Next: {preview.next.what}, {preview.next.who} ·{" "}
            {shortDay(preview.next.date)}
          </span>
        )}
      </Aside>
    );
  }
  return null;
}

function Menu({
  path,
  preview,
}: {
  path: string | null;
  preview: NavPreview | null;
}) {
  return (
    <NavigationMenu.Root
      className="min-w-0 max-md:hidden"
      delay={60}
      closeDelay={120}
    >
      <NavigationMenu.List className="flex items-center gap-0.5">
        <NavigationMenu.Item>
          <NavigationMenu.Link
            render={<Link href="/screener" />}
            aria-current={path?.startsWith("/screener") ? "page" : undefined}
            className={cn(
              pill,
              press,
              path?.startsWith("/screener") && currentPill,
            )}
          >
            Screener
          </NavigationMenu.Link>
        </NavigationMenu.Item>
        {GROUPS.map((g) => (
          <NavigationMenu.Item key={g.id} value={g.id}>
            <NavigationMenu.Trigger
              className={cn(
                pill,
                press,
                "data-[popup-open]:text-foreground",
                inGroup(path, g) && currentPill,
              )}
            >
              {g.label}
              <NavigationMenu.Icon className="transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-[popup-open]:rotate-180">
                <ChevronDownIcon className="size-3.5 opacity-70" />
              </NavigationMenu.Icon>
            </NavigationMenu.Trigger>
            <NavigationMenu.Content
              className={cn(
                "grid w-max gap-3 p-2.5 transition-[opacity,translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
                "data-[starting-style]:opacity-0 data-[ending-style]:opacity-0",
                "data-[starting-style]:data-[activation-direction=left]:-translate-x-6 data-[starting-style]:data-[activation-direction=right]:translate-x-6",
                "data-[ending-style]:data-[activation-direction=left]:translate-x-6 data-[ending-style]:data-[activation-direction=right]:-translate-x-6",
                preview ? "grid-cols-[19rem_16rem]" : "grid-cols-[19rem]",
              )}
            >
              <div className="flex flex-col">
                {g.entries.map((e) => (
                  <EntryLink key={e.href} e={e} preview={preview} path={path} />
                ))}
              </div>
              <GroupAside g={g} preview={preview} />
            </NavigationMenu.Content>
          </NavigationMenu.Item>
        ))}
      </NavigationMenu.List>

      <NavigationMenu.Portal>
        <NavigationMenu.Positioner
          sideOffset={14}
          collisionPadding={16}
          align="start"
          className="z-50 h-[var(--positioner-height)] w-[var(--positioner-width)] max-w-[var(--available-width)] transition-[top,left,right,bottom] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] data-[instant]:transition-none"
        >
          <NavigationMenu.Popup
            className={cn(
              "liquid-glass relative h-[var(--popup-height)] w-[var(--popup-width)] origin-[var(--transform-origin)] rounded-2xl [--glass-fill:color-mix(in_oklch,var(--background)_86%,transparent)]!",
              "transition-[opacity,scale,width,height] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]",
              "data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[ending-style]:duration-150",
              "motion-reduce:transition-none",
            )}
          >
            <NavigationMenu.Viewport className="relative z-[2] h-full w-full overflow-hidden" />
          </NavigationMenu.Popup>
        </NavigationMenu.Positioner>
      </NavigationMenu.Portal>
    </NavigationMenu.Root>
  );
}

/** The header's pages: Screener, then three menus whose panels carry the day's figures. */
export function NavLinks({ preview }: { preview: NavPreview | null }) {
  return <Menu path={usePathname()} preview={preview} />;
}

/** The menus with none marked current and no figures, while those stream in. */
export function NavLinksStatic() {
  return <Menu path={null} preview={null} />;
}

/**
 * Under 768px the menus become a full-screen sheet behind a 44px button: the
 * groups as headings, each page with its figure for the day. Any tap in the
 * sheet, Esc, or a new page closes it.
 */
export function MobileMenu({ preview }: { preview: NavPreview | null }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(path);
  if (path !== seen) {
    setSeen(path);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  const rows: { title: string | null; entries: Entry[] }[] = [
    {
      title: null,
      entries: [{ href: "/screener", label: "Screener", about: "" }],
    },
    ...GROUPS.map((g) => ({ title: g.label, entries: g.entries })),
  ];
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="site-menu"
        aria-label={open ? "Close the menu" : "Open the menu"}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-foreground/10 text-foreground md:hidden",
          press,
        )}
      >
        {open ? <XIcon className="size-5" /> : <MenuIcon className="size-5" />}
      </button>
      {open &&
        createPortal(
          <div
            id="site-menu"
            className="pointer-events-auto fixed inset-x-0 top-[4.25rem] bottom-0 z-40 overflow-y-auto bg-background md:hidden"
            onClick={() => setOpen(false)}
          >
            <nav className="wrap flex flex-col gap-6 pt-4 pb-10">
              {rows.map((r) => (
                <div key={r.title ?? "top"} className="flex flex-col">
                  {r.title && (
                    <span className="pb-1 text-xs font-medium text-muted-foreground">
                      {r.title}
                    </span>
                  )}
                  {r.entries.map((e) => {
                    const live = preview && e.live?.(preview);
                    const on =
                      path === e.href || !!path?.startsWith(e.href + "/");
                    return (
                      <Link
                        key={e.href}
                        href={e.href}
                        aria-current={on ? "page" : undefined}
                        className={cn(
                          "flex min-h-14 flex-col justify-center gap-0.5 border-b border-foreground/10 py-2",
                          on ? "text-foreground" : "text-foreground/80",
                        )}
                      >
                        <span className={cn("text-lg", on && "font-medium")}>
                          {e.label}
                        </span>
                        {live ? (
                          <span className="tabular font-mono text-xs text-muted-foreground">
                            {live}
                          </span>
                        ) : null}
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>,
          document.body,
        )}
    </>
  );
}
