import Link from "next/link";
import { Suspense } from "react";
import { MobileMenu, NavLinks, NavLinksStatic } from "@/components/nav-links";
import { getNavPreview } from "@/lib/nav";
import { StockSearch } from "@/components/stock-search";
import { ThemeToggle } from "@/components/theme-toggle";

export function Logo() {
  return (
    <Link
      href="/"
      aria-label="vresearch home"
      className="flex h-11 min-w-11 shrink-0 items-center gap-1.5 font-semibold tracking-tight"
    >
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
        <defs>
          <linearGradient id="logo-g" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="var(--brand-1)" />
            <stop offset="1" stopColor="var(--brand-2)" />
          </linearGradient>
        </defs>
        <path
          d="M3 17l5-6 4 3 7-9"
          fill="none"
          stroke="url(#logo-g)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="19" cy="5" r="2" fill="var(--brand-1)" />
      </svg>
      <span className="text-[17px] tracking-[-.04em]">vresearch</span>
    </Link>
  );
}

/**
 * A floating bar of liquid glass, a little below the top edge, as wide as
 * the page's content (.wrap). It is fixed, so it takes no room of its own
 * and a page's wash runs up behind it; each page starts below it
 * (Page's top padding, the hero's).
 */
export function SiteHeader() {
  return (
    <header className="nav fixed inset-x-0 top-0 z-40 h-[4.25rem] pt-3">
      <div className="wrap liquid-glass flex border border-foreground/[.08] h-14 items-center gap-1 rounded-full py-1.5 pr-1.5 pl-3 sm:gap-6 sm:pr-2 sm:pl-4">
        <a href="#top" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:z-10 focus:rounded-full focus:bg-card focus:px-4 focus:py-2">Skip to content</a>
        <Logo />
        <Suspense fallback={<NavLinksStatic />}>
          <Nav />
        </Suspense>
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <StockSearch />
          <ThemeToggle />
          <Suspense>
            <Mobile />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

/** The menus with the day's figures; a header that cannot read them still has its pages. */
async function Nav() {
  return <NavLinks preview={await getNavPreview().catch(() => null)} />;
}

async function Mobile() {
  return <MobileMenu preview={await getNavPreview().catch(() => null)} />;
}
