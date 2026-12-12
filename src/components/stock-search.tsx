"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CommandIcon, SearchIcon } from "lucide-react";
import { Change } from "@/components/change";
import { Button } from "@/components/ui/button";
import { CommandDialog, CommandEmpty, CommandInput, CommandItem, CommandList, Command } from "@/components/ui/command";
import { companyName } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { StocksAnswer } from "@/lib/types";

/** ⌘K: find a company by symbol or name and open it. */
export function StockSearch() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();
  const query = q.trim();
  const { data } = useApi<StocksAnswer>(
    open && query ? `stocks?q=${encodeURIComponent(query)}&limit=8&fields=change_pct` : null,
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (symbol: string) => {
    setOpen(false);
    setQ("");
    router.push(`/stock/${encodeURIComponent(symbol)}`);
  };

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        aria-label="Search stocks"
        className="h-11 w-11 sm:h-9 justify-center gap-2 rounded-full bg-foreground/[0.05] px-0 text-muted-foreground hover:bg-foreground/10 sm:w-44 sm:justify-start sm:px-3.5 md:w-9 md:justify-center md:px-0 lg:w-44 lg:justify-start lg:px-3.5"
      >
        <SearchIcon />
        <span className="hidden sm:inline md:hidden lg:inline">Search stocks</span>
        <kbd className="ml-auto hidden rounded border border-foreground/10 bg-background/60 px-1 py-0.5 font-mono text-[10px] items-center gap-0.5 sm:inline-flex md:hidden lg:inline-flex">
          <CommandIcon className="size-2.5" />K
        </kbd>
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen} title="Search stocks">
        <Command shouldFilter={false}>
          <CommandInput placeholder="Symbol or company" value={q} onValueChange={setQ} />
          <CommandList>
            {query && <CommandEmpty>No match</CommandEmpty>}
            {data?.stocks.map((s) => (
              <CommandItem
                key={s.symbol}
                value={s.symbol}
                onSelect={() => go(s.symbol)}
                className="justify-between gap-4"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">{s.symbol}</span>
                  {companyName(s.symbol, s.name) && (
                    <span className="truncate text-xs text-muted-foreground">{s.name}</span>
                  )}
                </span>
                <Change value={s.values.change_pct} className="text-xs" />
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
