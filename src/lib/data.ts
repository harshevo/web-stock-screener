import "server-only";
import { api } from "./api";
import type {
  Bar,
  Heatmap,
  IndexClose,
  IndexRow,
  MarketOverview,
  OiChain,
  Metric,
  Preset,
  Ranking,
  SectorRow,
  StockDetail,
  StocksAnswer,
  Breadth,
} from "./types";

// One getter per question the pages ask, named for what it returns.

export const getMarket = () => api<MarketOverview>("/market");
export const getPresets = async () => (await api<{ presets: Preset[] }>("/presets"))?.presets ?? [];

/** The presets that match at least one company today, in their order: none of them opens on an empty page. */
export async function getLivePresets(count: number) {
  const presets = await getPresets();
  const matched = await Promise.all(presets.map((p) => api<{ matched: number }>("/screen", { formula: p.formula, limit: 1, fields: "close" })));
  return presets.filter((_, i) => (matched[i]?.matched ?? 0) > 0).slice(0, count);
}
export const getMetrics = async () => (await api<{ metrics: Metric[] }>("/metrics"))?.metrics ?? [];
export const getIndices = async () => (await api<{ indices: IndexRow[] }>("/indices"))?.indices ?? [];
export const getStockCount = async () => (await api<StocksAnswer>("/stocks", { limit: 1, fields: "close" }))?.total ?? 0;

export const getCloses = async (name: string, limit = 60) =>
  (await api<{ closes: IndexClose[] }>(`/indices/${encodeURIComponent(name)}/closes`, { limit }))?.closes ?? [];

export const getHeatmap = (measure = "1d", top = 60) => api<Heatmap>("/market/heatmap", { measure, top });

export const getRankings = async (group: string, top = 5) =>
  (await api<{ rankings: Ranking[] }>("/market/rankings", { group, top }))?.rankings ?? [];

export const getSectors = () => api<{ as_of: string; sectors: SectorRow[]; breadth: Breadth }>("/market/sectors");

export const getFlows = () =>
  api<{ days: { date: string; fii_net: number; dii_net: number }[]; months: { month: string; fii: number; dii: number }[] }>("/market/flows");

export const getStock = (symbol: string) => api<StockDetail>(`/stocks/${encodeURIComponent(symbol)}`, { history: "q,y" });

export const getBars = async (symbol: string, limit = 400) =>
  (await api<{ bars: Bar[] }>(`/stocks/${encodeURIComponent(symbol)}/bars`, { limit }))?.bars ?? [];

/** The indices the site leads with, in this order. */
export const HEADLINE_INDICES = ["Nifty 50", "Nifty Bank", "Nifty Midcap 150", "India VIX"];

/** One underlying's open interest by strike, for an expiry (the nearest when none is named). */
export const getOiChain = (symbol: string, expiry?: string) => api<OiChain>(`/market/derivatives/${encodeURIComponent(symbol)}`, { expiry });
