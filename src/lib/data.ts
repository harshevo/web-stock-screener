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
  FlowsAnswer,
  FpiAnswer,
  HoldersAnswer,
  PositioningAnswer,
  About,
  ChainOn,
  Financials,
  FuturesHistory,
  OptionsHistory,
  ScreenAnswer,
  Shareholding,
} from "./types";

// One getter per question the pages ask, named for what it returns.

export const getMarket = () => api<MarketOverview>("/market");
export const getPresets = async () => (await api<{ presets: Preset[] }>("/presets"))?.presets ?? [];

/** The presets that match at least one company today, in their order: none of them opens on an empty page. */
export async function getLivePresets(count: number) {
  const result = await api<{ presets: Preset[] }>("/presets/active");
  return result?.presets.slice(0, count) ?? [];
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

export const getFlows = () => api<FlowsAnswer>("/market/flows");

/** The companies FIIs or DIIs put the most money into, and took the most out of, last quarter. */
export const getHolders = (who: "fii" | "dii") => api<HoldersAnswer>("/market/holders", { who });

/** Who is long and short in futures and options, and the FII index-futures long share by day. */
export const getPositioning = () => api<PositioningAnswer>("/market/positioning");

/** NSDL's FPI net investment by sector, fortnight by fortnight. */
export const getFpi = () => api<FpiAnswer>("/market/fpi");

export const getStock = (symbol: string) => api<StockDetail>(`/stocks/${encodeURIComponent(symbol)}`, { history: "q,y" });

export const getBars = async (symbol: string, limit = 400) =>
  (await api<{ bars: Bar[] }>(`/stocks/${encodeURIComponent(symbol)}/bars`, { limit }))?.bars ?? [];

/** The indices the site leads with, in this order. */
export const HEADLINE_INDICES = ["Nifty 50", "Nifty Bank", "Nifty Midcap 150", "India VIX"];

/** One underlying's open interest by strike, for an expiry (the nearest when none is named). */
export const getOiChain = (symbol: string, expiry?: string) => api<OiChain>(`/market/derivatives/${encodeURIComponent(symbol)}`, { expiry });

/** A company's statements as filed, ₹ crore. */
export const getFinancials = (symbol: string, basis?: string) => api<Financials>(`/stocks/${encodeURIComponent(symbol)}/financials`, { basis });

/** Who owns the company, filing by filing. */
export const getShareholding = (symbol: string) => api<Shareholding>(`/stocks/${encodeURIComponent(symbol)}/shareholding`);

/** The exchange's facts about a company and the pros and cons its figures earn. */
export const getAbout = (symbol: string) => api<About>(`/stocks/${encodeURIComponent(symbol)}/about`);

/** The biggest companies of a sector by market cap, with the columns a peer table compares. */
export const getPeers = async (sector: string, fields: string, limit = 8) =>
  (await api<StocksAnswer>("/stocks", { sector, fields, sort: "market_cap", order: "desc", limit }))?.stocks ?? [];

/** A screen's matches with the columns asked for. */
export const runScreen = (formula: string, fields: string, limit = 100) => api<ScreenAnswer>("/screen", { formula, fields, limit });

/** One underlying's options day by day, for an expiry. */
export const getOptionsHistory = (symbol: string, expiry?: string) => api<OptionsHistory>(`/market/derivatives/${encodeURIComponent(symbol)}/history`, { expiry });

/** One underlying's futures day by day. */
export const getFuturesHistory = (symbol: string) => api<FuturesHistory>(`/market/futures/${encodeURIComponent(symbol)}`);

/** One underlying's option chain on a kept day. */
export const getChain = (symbol: string, date?: string, expiry?: string) => api<ChainOn>(`/market/derivatives/${encodeURIComponent(symbol)}/chain`, { date, expiry });
