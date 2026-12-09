"use client";

import { useCallback, useSyncExternalStore } from "react";

// Small values kept in localStorage, shared by every component that reads the
// same key and kept in step across tabs.

const listeners = new Map<string, Set<() => void>>();
const cache = new Map<string, { raw: string | null; value: unknown }>();

function subscribe(key: string, change: () => void) {
  let set = listeners.get(key);
  if (!set) listeners.set(key, (set = new Set()));
  set.add(change);
  const onStorage = (e: StorageEvent) => e.key === key && change();
  window.addEventListener("storage", onStorage);
  return () => {
    set.delete(change);
    window.removeEventListener("storage", onStorage);
  };
}

function read<T>(key: string, fallback: T): T {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {}
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value = fallback;
  try {
    if (raw !== null) value = JSON.parse(raw) as T;
  } catch {}
  cache.set(key, { raw, value });
  return value;
}

/** A JSON value under `key`; `fallback` until the browser has one (and on the server). */
export function useStored<T>(key: string, fallback: T) {
  const value = useSyncExternalStore(
    useCallback((change) => subscribe(key, change), [key]),
    () => read(key, fallback),
    () => fallback,
  );
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const v = typeof next === "function" ? (next as (prev: T) => T)(read(key, fallback)) : next;
      try {
        localStorage.setItem(key, JSON.stringify(v));
      } catch {}
      listeners.get(key)?.forEach((f) => f());
    },
    // fallback is a constant at each call site
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );
  return [value, set] as const;
}

// ---- the screener's sidebar: open or folded to a rail ---------------------------------------
// Kept on <html data-sidebar> so CSS has it before any script runs (see layout's
// pre-paint script) and the page never shows the wrong width first.

const readFolded = () => document.documentElement.dataset.sidebar === "collapsed";

function watchFolded(change: () => void) {
  const watch = new MutationObserver(change);
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-sidebar"] });
  return () => watch.disconnect();
}

export function useSidebarFolded() {
  return useSyncExternalStore(watchFolded, readFolded, () => false);
}

export function setSidebarFolded(folded: boolean) {
  if (folded) document.documentElement.dataset.sidebar = "collapsed";
  else delete document.documentElement.dataset.sidebar;
  try {
    localStorage.setItem("sidebar", folded ? "collapsed" : "open");
  } catch {}
}
