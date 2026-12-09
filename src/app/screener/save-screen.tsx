"use client";

import { useState } from "react";
import { BookmarkCheckIcon, BookmarkIcon } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * Keeps the screen on show in this browser. Not saved: the button opens a
 * name field (Enter saves, Esc leaves). Saved: it shows so, and a click
 * forgets it.
 */
export function SaveScreen({ saved, suggest, onSave, onForget }: { saved: boolean; suggest: string; onSave: (name: string) => void; onForget: () => void }) {
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");

  if (naming) {
    return (
      <form
        className="flex h-11 items-center"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(name.trim() || suggest);
          setNaming(false);
        }}
      >
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => setNaming(false)}
          onKeyDown={(e) => e.key === "Escape" && setNaming(false)}
          placeholder={suggest}
          aria-label="Name this screen"
          className="h-11 w-44 rounded-xl border bg-surface/80 px-3 text-sm outline-none focus:border-primary/60"
        />
      </form>
    );
  }

  const Icon = saved ? BookmarkCheckIcon : BookmarkIcon;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            onClick={() => {
              if (saved) return onForget();
              setName("");
              setNaming(true);
            }}
            aria-label={saved ? "Saved: click to forget" : "Save this screen"}
            aria-pressed={saved}
            className={cn(
              "grid size-11 shrink-0 place-items-center rounded-xl border bg-surface/80 transition-colors hover:text-foreground",
              saved ? "border-primary/40 text-primary hover:text-primary" : "text-muted-foreground",
            )}
          />
        }
      >
        <Icon className="size-[18px]" />
      </TooltipTrigger>
      <TooltipContent>{saved ? "Saved · click to forget" : "Save this screen"}</TooltipContent>
    </Tooltip>
  );
}
