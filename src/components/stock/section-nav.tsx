"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * The company page's sections, the one in view marked. On a wide screen a
 * sheet of glass down the left that stays beside the figures; on a narrow
 * one a row pinned under the header. Jumping is instant: it is a link
 * pressed many times a visit, so it does not glide.
 */
export function SectionNav({
  items,
}: {
  items: { id: string; label: string }[];
}) {
  const [current, setCurrent] = useState(items[0]?.id);
  useEffect(() => {
    // the section in view is the last one whose top has passed under the header
    let frame = 0;
    const read = () => {
      frame = 0;
      let at = items[0]?.id;
      for (const i of items) {
        const el = document.getElementById(i.id);
        if (el && el.getBoundingClientRect().top <= 160) at = i.id;
      }
      // at the very bottom the last section counts even if its top never reaches the line
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4
      )
        at = items[items.length - 1]?.id;
      setCurrent(at);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    // a link to a section, or a restored scroll, lands after the first read
    const late = window.setTimeout(read, 300);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("hashchange", onScroll);
    return () => {
      window.clearTimeout(late);
      window.removeEventListener("hashchange", onScroll);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [items]);
  return (
    <nav
      aria-label="On this page"
      className="sticky top-[4.75rem] z-20 -mx-1 -mt-8 overflow-x-auto [scrollbar-width:none] lg:top-24 lg:mx-0 lg:mt-0 lg:self-start lg:overflow-visible"
    >
      <div className="liquid-glass rounded-xl p-1 lg:rounded-2xl lg:p-2">
        <p className="relative z-[2] hidden px-3 pt-2 pb-2 text-xs font-medium text-muted-foreground lg:block">
          On this page
        </p>
        <ul className="relative z-[2] flex w-max min-w-full gap-0.5 text-sm lg:w-full lg:flex-col">
          {items.map((i) => (
            <li key={i.id}>
              <a
                href={`#${i.id}`}
                aria-current={current === i.id ? "location" : undefined}
                className={cn(
                  "relative inline-flex h-10 w-full items-center rounded-lg px-3 whitespace-nowrap text-muted-foreground transition-colors duration-150 hover:text-foreground lg:h-9",
                  "lg:before:absolute lg:before:inset-y-2 lg:before:left-0 lg:before:w-0.5 lg:before:rounded-full lg:before:bg-primary lg:before:opacity-0 lg:before:transition-opacity lg:before:duration-150",
                  current === i.id &&
                    "bg-foreground/[0.07] font-medium text-foreground lg:before:opacity-100",
                )}
              >
                {i.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
