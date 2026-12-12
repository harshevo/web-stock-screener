// Shapes of the vresearch API (vresearch/vr_api, served by vr_server). Only the
// fields this site reads are typed; a missing figure is `null`.

export type Num = number | null;

export interface StockRow {
  symbol: string;
  name: string;
  sector: string | null;
  cap: string | null;
  values: Record<string, Num>;
  score?: Num;
}

export interface StocksAnswer {
  as_of: string;
  total: number;
  count: number;
  fields: string[];
  stocks: StockRow[];
}

export interface ScreenAnswer extends StocksAnswer {
  formula: string;
  matched: number;
  rules: string[];
  has_score: boolean;
  micros: number;
}

export interface Preset {
  id: string;
  name: string;
  idea: string;
  formula: string;
}

export interface Metric {
  id: string;
  name: string;
  group: string;
  unit: string;
  about: string;
  aliases: string[];
  better: "higher" | "lower" | null;
}

export interface StockDetail {
  symbol: string;
  name: string;
  sector: string | null;
  cap: string | null;
  basis: string | null;
  as_of: string;
  indices: string[];
  metrics: Record<string, Num>;
  history?: Record<string, { q?: Num[]; y?: Num[]; d?: Num[] }>;
}

export interface Bar {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface IndexRow {
  name: string;
  family: string;
  close: number;
  change_pct: Num;
  points: Num;
  pe: Num;
}

export interface IndexClose {
  open: Num;
  high: Num;
  low: Num;
  turnover_cr: Num;
  date: string;
  close: number;
  change_pct: Num;
}

export interface Breadth {
  advancers: number;
  decliners: number;
  unchanged: number;
  new_highs: number;
  new_lows: number;
  above_ema_50: number;
  above_ema_200: number;
  median_change: number;
}

export interface FlowDay {
  date: string;
  fii_net: number;
  dii_net: number;
}

export interface SectorRow {
  sector: string;
  companies: number;
  market_cap: number;
  advancers: number;
  decliners: number;
  leaders: string[];
  ret_1d: Num;
  ret_1w: Num;
  ret_1m: Num;
  ret_3m: Num;
  ret_6m: Num;
  ret_1y: Num;
  fii_flow_1q?: Num;
  dii_flow_1q?: Num;
  mf_flow_1q?: Num;
  fpi_net?: Num;
  fpi_net_3m?: Num;
}

export interface MarketOverview {
  as_of: string;
  breadth: Breadth;
  flows_day: FlowDay | null;
  fii_streak: number;
  dii_streak: number;
}

export interface HeatTile {
  symbol: string;
  name: string;
  market_cap: number;
  pct: Num;
}

export interface HeatGroup {
  sector: string;
  market_cap: number;
  pct: Num;
  tiles: HeatTile[];
}

export interface Heatmap {
  as_of: string;
  measure: string;
  groups: HeatGroup[];
}

export interface Ranking {
  id: string;
  name: string;
  group: string;
  about: string;
  formula: string;
  matched: number;
  columns: { id: string; name: string; suffix: string }[];
  rows: { symbol: string; name: string; sector: string | null; values: Num[] }[];
}

// ---- news ---------------------------------------------------------------------------------

export type NewsSection = "stocks" | "institutions" | "policy";

export interface Story {
  id: string;
  title: string;
  source: string;
  url: string;
  /** The publisher's time as words ("6 Dec 2026 · 23:19 IST", or "Seen …" when it gives none). */
  time: string;
  /** Seconds since 1970, from the publisher; `null` when only the time it was seen is known. */
  published: number | null;
  seen: number;
  section: NewsSection;
  sentiment: string;
  impact: string | null;
}

export interface NewsAnswer {
  stories: Story[];
  checked_at: string | null;
  sources: number;
  unavailable: string[];
  off: boolean;
}

// ---- IPOs ---------------------------------------------------------------------------------

export interface Ipo {
  key: string;
  name: string;
  symbol: string;
  kind: string;
  stage: string;
  opens: string | null;
  closes: string | null;
  listing: string | null;
  price: Num;
  price_band: { low: Num; high: Num } | null;
  lot: Num;
  lot_cost: Num;
  size_rupees: Num;
  subscribed_times: Num;
  issue_price: Num;
}

export interface IpoDetail extends Ipo {
  industry: string | null;
  timetable: { opens?: string; closes?: string; allotment?: string; credit?: string; listing?: string } | null;
  subscription: { at: string; rows: { sr: string; name: string; times: Num }[] } | null;
  subscription_history: { at: string; total_times: Num }[];
  after_listing: {
    issue_price: Num;
    open: Num;
    close: Num;
    last: Num;
    first_day: string;
    last_day: string;
    returns: { span: string; return_pct: Num }[];
  } | null;
}

// ---- options ------------------------------------------------------------------------------

export interface OptionProfile {
  symbol: string;
  expiry: string;
  index: boolean;
  call_oi: number;
  put_oi: number;
  call_wall: Num;
  put_wall: Num;
  max_pain: Num;
  pcr: Num;
  underlying: Num;
}

export interface OiStrike {
  strike: number;
  call_oi: number;
  put_oi: number;
  call_change: number;
  put_change: number;
}

export interface OiChain extends OptionProfile {
  expiries: string[];
  lot: Num;
  call_change: number;
  put_change: number;
  strikes: OiStrike[];
}

// ---- institutions -------------------------------------------------------------------------

export interface FlowsAnswer {
  days: { date: string; fii_net: number; dii_net: number; fii_buy?: number; fii_sell?: number; dii_buy?: number; dii_sell?: number }[];
  months: { month: string; days: number; fii: number; dii: number }[];
  windows: { name: string; days: number; fii: number; dii: number }[];
  fii_streak: number;
  dii_streak: number;
}

export interface HolderQuarter {
  date: string;
  holding: number;
  change: Num;
  price: Num;
}

/** A company an institution put money into, or took it out of, last quarter. */
export interface HolderMove {
  symbol: string;
  name: string;
  sector: string;
  market_cap: number;
  holding: number;
  change: number;
  /** ₹ crore at today's price. */
  money: number;
  since: Num;
  quarters: HolderQuarter[];
}

export interface HoldersAnswer {
  who: "fii" | "dii";
  quarter: string | null;
  bought: HolderMove[];
  sold: HolderMove[];
}

export interface PositionLeg {
  segment: "Index" | "Stock";
  leg: "Futures" | "Calls" | "Puts";
  long: number;
  short: number;
  net: number;
  net_change: number;
  long_share: number;
}

export interface PositioningAnswer {
  date: string;
  lean: string;
  score: number;
  reasons: { text: string; weight: number }[];
  books: { participant: string; about: string; legs: PositionLeg[] }[];
  fii_long_share: [string, number][];
}

export interface FpiAnswer {
  ends: string[];
  total: number[];
  sectors: { sector: string; auc: number; net: number; net_3m: number; net_1y: number; share: number; series: number[] }[];
}

/** One statement as the server lays it out: the periods, then each line's values in their order. */
export interface StatementRow {
  id: string;
  label: string;
  total: boolean;
  percent: boolean;
  values: Num[];
}

export interface Statement {
  periods: string[];
  rows: StatementRow[];
}

export interface Financials {
  symbol: string;
  basis: "consolidated" | "standalone";
  other_basis: "consolidated" | "standalone" | null;
  kind: "ind-as" | "bank" | "nbfc";
  unit: string;
  quarterly: Statement;
  annual: Statement;
  balance_sheet: Statement;
  cash_flow: Statement;
}

export interface Shareholding extends Statement {
  symbol: string;
  pledged: boolean | null;
}

export interface Note {
  text: string;
  metric: string;
}

export interface About {
  symbol: string;
  name: string;
  isin: string | null;
  listed: string | null;
  series: string | null;
  face_value: Num;
  market_lot: Num;
  shares: Num;
  holders: Num;
  in_fno: boolean;
  lot_size: Num;
  listed_years: Num;
  extra: { sector: string | null; cap: string | null; indices: string[]; basis: string | null; as_of: string };
  pros: Note[];
  cons: Note[];
}

export type ValuationMeasure = "pe" | "pb" | "ev_ebitda" | "mcap_sales" | "sales_margin";

export interface Valuation {
  symbol: string;
  measure: ValuationMeasure;
  median?: Num;
  points?: [string, number][];
  periods?: string[];
  sales?: Num[];
  margin?: Num[];
}

export interface ChainStrike {
  strike: number;
  call_close: Num;
  put_close: Num;
  call_oi: number;
  put_oi: number;
  call_change: number;
  put_change: number;
}

export interface OptionDay {
  date: string;
  underlying: number;
  call_oi: number;
  put_oi: number;
  call_change: number;
  put_change: number;
  pcr: Num;
  max_pain: Num;
  atm: Num;
  straddle: Num;
  strangle: { put_strike: number; call_strike: number; premium: number } | null;
}

export interface OptionsHistory {
  symbol: string;
  dates: string[];
  expiries: string[];
  expiry: string;
  lot: Num;
  days: OptionDay[];
  chain: ChainStrike[];
  strikes: { strike: number; days: { date: string; call_oi: number; put_oi: number; call_close: Num; put_close: Num }[] }[];
}

export interface ChainOn {
  symbol: string;
  date: string;
  expiry: string;
  expiries: string[];
  underlying: Num;
  lot: Num;
  pcr: Num;
  max_pain: Num;
  strikes: ChainStrike[];
}

export interface FutureDay {
  date: string;
  expiry: string;
  close: number;
  underlying: number;
  basis: number;
  change_pct: number;
  oi: number;
  oi_change: number;
  volume: number;
  build_up: "long_build_up" | "short_build_up" | "short_covering" | "long_unwinding";
}

export interface FuturesHistory {
  symbol: string;
  days: FutureDay[];
}
