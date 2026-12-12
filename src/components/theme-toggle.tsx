"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { setTheme, useTheme } from "@/lib/color";
import { cn } from "@/lib/utils";

/**
 * Light or dark: the sun sets as the moon rises, and the new theme spreads
 * from the button. The icons follow the theme through CSS (dark:), which the
 * page has before any script runs, so the right one shows from the first paint.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const dark = useTheme() === "dark";
  return (
    <button
      aria-label={dark ? "Light mode" : "Dark mode"}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setTheme(dark ? "light" : "dark", { x: r.left + r.width / 2, y: r.top + r.height / 2 });
      }}
      className={cn(
        "relative grid size-11 sm:size-9 place-items-center overflow-hidden rounded-full text-foreground/80 transition-[background-color,color,scale] motion-safe:active:scale-[0.97] hover:bg-foreground/5 hover:text-foreground",
        className,
      )}
    >
      <SunIcon
        className={cn(
          "absolute size-[18px] transition-[translate,rotate,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
          "dark:translate-y-5 dark:rotate-90 dark:opacity-0",
        )}
      />
      <MoonIcon
        className={cn(
          "absolute size-[18px] -translate-y-5 -rotate-90 opacity-0 transition-[translate,rotate,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
          "dark:translate-y-0 dark:rotate-0 dark:opacity-100",
        )}
      />
    </button>
  );
}
