import Link from "next/link";
import { Suspense } from "react";
import { NavLinks, NavLinksStatic } from "@/components/nav-links";
import { StockSearch } from "@/components/stock-search";
import { ThemeToggle } from "@/components/theme-toggle";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 pl-1 font-semibold tracking-tight">
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
        <defs>
          <linearGradient id="logo-g" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="var(--brand-1)" />
            <stop offset="1" stopColor="var(--brand-2)" />
          </linearGradient>
        </defs>
        <path d="M3 17l5-6 4 3 7-9" fill="none" stroke="url(#logo-g)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="19" cy="5" r="2" fill="var(--brand-1)" />
      </svg>
      <span className="max-sm:hidden">vresearch</span>
    </Link>
  );
}

/**
 * A floating glass bar: it sits a little below the top edge, lets the page's
 * colour through, and keeps to the content's width. It takes no room of its
 * own (the negative margin), so a page's background runs up behind it; each
 * page starts below it (Page's top padding, the hero's).
 */
export function SiteHeader() {
  return (
    <header className="pointer-events-none sticky top-0 z-40 -mb-[4.25rem] h-[4.25rem] px-3 pt-3 sm:px-6">
      <div className="pointer-events-auto mx-auto flex h-14 max-w-[1200px] items-center gap-1 rounded-full border border-foreground/10 bg-background/55 py-2 pr-1.5 pl-3 sm:pr-2 sm:pl-4 shadow-[0_8px_32px_-12px_oklch(0_0_0/0.18)] backdrop-blur-xl backdrop-saturate-150 sm:gap-6">
        <Logo />
        <Suspense fallback={<NavLinksStatic />}>
          <NavLinks />
        </Suspense>
        <div className="ml-auto flex items-center gap-1">
          <StockSearch />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
