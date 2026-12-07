import "server-only";
import { cacheLife } from "next/cache";
import { api } from "./api";
import { type Known, known as toKnown, tagger } from "./tagger";
import type { NewsAnswer, NewsSection, Story, StocksAnswer } from "./types";

/** A story with the companies it names, biggest first. */
export interface TaggedStory extends Story {
  symbols: string[];
  /** The publisher's time, or when it was first seen (seconds). */
  at: number;
  /** Whether `at` carries a time of day, not only a date. */
  timed: boolean;
}

export interface News {
  stories: TaggedStory[];
  off: boolean;
  checkedAt: string | null;
  /** Each tagged company's name, for the filter. */
  names: Record<string, string>;
}

/** Every listed company that trades, most traded first: what a headline can be matched against. */
async function universe(): Promise<Known[]> {
  const all = await api<StocksAnswer>("/stocks", { fields: "avg_value_20d", limit: 5000 });
  return toKnown((all?.stocks ?? []).map((s) => ({ symbol: s.symbol, name: s.name, size: s.values.avg_value_20d })));
}

/** The feed, newest first, each story tagged with the companies it names. */
export async function getNews(): Promise<News> {
  "use cache";
  cacheLife("minutes");
  const [answer, known] = await Promise.all([api<NewsAnswer>("/news", { limit: 240 }), universe()]);
  const tag = tagger(known);
  const names: Record<string, string> = {};
  const seen = new Set<string>();
  const stories = (answer?.stories ?? [])
    .filter((s) => !seen.has(s.id) && seen.add(s.id))
    .map((s): TaggedStory => {
      const symbols = tag(s);
      for (const sym of symbols) names[sym] ??= known.find((k) => k.symbol === sym)?.name ?? sym;
      return { ...s, symbols, at: s.published ?? s.seen, timed: s.published !== null && s.time.includes("·") };
    })
    .sort((a, b) => b.at - a.at);
  return { stories, off: answer?.off ?? true, checkedAt: answer?.checked_at ?? null, names };
}

export const SECTIONS: { value: "all" | NewsSection; label: string }[] = [
  { value: "all", label: "All" },
  { value: "stocks", label: "Companies" },
  { value: "institutions", label: "FII · DII" },
  { value: "policy", label: "Policy" },
];
