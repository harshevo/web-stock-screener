"use client";

import { useEffect, useState } from "react";

type Answer<T> = { path: string | null; data: T | null; error: string | null };

/**
 * Reads `/api/vr/<path>` from the browser; `path` null waits. Keeps the last
 * answer while a new one loads, and is loading while the answer it holds is
 * for another path.
 */
export function useApi<T>(path: string | null) {
  const [answer, setAnswer] = useState<Answer<T>>({ path: null, data: null, error: null });

  useEffect(() => {
    if (!path) return;
    const ctrl = new AbortController();
    fetch(`/api/vr/${path}`, { signal: ctrl.signal })
      .then(async (r) => {
        const body = await r.json();
        if (!r.ok) throw new Error(body?.error?.message ?? "Request failed");
        setAnswer({ path, data: body as T, error: null });
      })
      .catch((e: Error) => {
        if (e.name !== "AbortError") setAnswer((a) => ({ path, data: a.data, error: e.message }));
      });
    return () => ctrl.abort();
  }, [path]);

  return { data: answer.data, error: answer.error, loading: !!path && answer.path !== path };
}
