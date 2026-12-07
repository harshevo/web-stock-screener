"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/screener", label: "Screener" },
  { href: "/market", label: "Market" },
  { href: "/news", label: "News" },
  { href: "/ipos", label: "IPOs" },
];

function Links({ path }: { path: string | null }) {
  return (
    <nav className="flex items-center gap-0.5 text-sm">
      {NAV.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          className={cn("rounded-full px-2 py-1.5 text-[13px] text-muted-foreground sm:px-3 sm:text-sm transition-colors hover:text-foreground", path?.startsWith(n.href) && "bg-foreground/[0.07] font-medium text-foreground")}
        >
          {n.label}
        </Link>
      ))}
    </nav>
  );
}

export function NavLinks() {
  return <Links path={usePathname()} />;
}

/** The links with none marked current, while the path streams in. */
export function NavLinksStatic() {
  return <Links path={null} />;
}
