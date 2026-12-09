/**
 * End-of-day scans: each a screen formula over the day's table. They run on
 * the last close, so an "alert" here is what the day's bar did, not a
 * crossing caught during the session. Every scan keeps to stocks trading at
 * least ₹10 crore a day on average, so a thin stock that barely trades does
 * not fill the lists.
 */
export const LIQUID = "avg_volume_20d * close > 100000000";

export interface Scan {
  id: string;
  name: string;
  about: string;
  formula: string;
  sort: string;
  fields: string[];
}

export interface ScanGroup {
  id: string;
  name: string;
  scans: Scan[];
}

const s = (
  id: string,
  name: string,
  about: string,
  formula: string,
  sort: string,
  fields: string[],
): Scan => ({ id, name, about, formula, sort, fields });
const PX = ["close", "change_pct"];

export const SCAN_GROUPS: ScanGroup[] = [
  {
    id: "breakouts",
    name: "Breakouts and breakdowns",
    scans: [
      s(
        "bo-10d",
        "10-day breakout",
        "Closed above the highest high of the ten sessions before.",
        "breakout_10d == 1",
        "change_pct desc",
        [...PX, "high_10d", "volume_spike"],
      ),
      s(
        "bo-52w",
        "52-week high",
        "Made a new high for the year.",
        "new_high_52w == 1",
        "change_pct desc",
        [...PX, "high_52w", "rs_6m"],
      ),
      s(
        "bo-20d",
        "20-day breakout",
        "Closed above the highest close of the last twenty sessions.",
        "breakout_20d == 1",
        "change_pct desc",
        [...PX, "ret_1m", "delivery_pct"],
      ),
      s(
        "bo-55d",
        "55-day breakout",
        "Closed above the highest close of the last fifty-five sessions.",
        "breakout_55d == 1",
        "change_pct desc",
        [...PX, "ret_3m", "rs_6m"],
      ),
      s(
        "bo-volume",
        "Volume breakout",
        "A breakout on at least twice the usual volume.",
        "volume_breakout == 1",
        "change_pct desc",
        [...PX, "avg_volume_20d", "delivery_pct"],
      ),
      s(
        "day-high",
        "Closed above yesterday's high",
        "Today's close cleared the previous session's high.",
        "above_prev_high == 1 and change_pct > 1",
        "change_pct desc",
        [...PX, "gap_pct"],
      ),
      s(
        "day-low",
        "Closed below yesterday's low",
        "Today's close broke the previous session's low.",
        "below_prev_low == 1 and change_pct < -1",
        "change_pct asc",
        [...PX, "gap_pct"],
      ),
      s(
        "bd-20d",
        "20-day breakdown",
        "Closed below the lowest close of the last twenty sessions.",
        "breakdown_20d == 1",
        "change_pct asc",
        [...PX, "ret_1m"],
      ),
    ],
  },
  {
    id: "averages",
    name: "Moving average crossovers",
    scans: [
      s(
        "x-50-up",
        "Crossed above the 50-day average",
        "Closed above its 50-day average after closing below it the day before.",
        "cross_dma_50 == 1",
        "change_pct desc",
        [...PX, "dma_50", "dma_200"],
      ),
      s(
        "x-50-down",
        "Crossed below the 50-day average",
        "Closed below its 50-day average after closing above it.",
        "cross_dma_50 == -1",
        "change_pct asc",
        [...PX, "dma_50", "dma_200"],
      ),
      s(
        "x-200-up",
        "Crossed above the 200-day average",
        "Closed above its 200-day average after closing below it.",
        "cross_dma_200 == 1",
        "change_pct desc",
        [...PX, "dma_200", "ret_6m"],
      ),
      s(
        "x-200-down",
        "Crossed below the 200-day average",
        "Closed below its 200-day average after closing above it.",
        "cross_dma_200 == -1",
        "change_pct asc",
        [...PX, "dma_200", "ret_6m"],
      ),
      s(
        "golden",
        "Golden cross",
        "The 50-day average crossed above the 200-day in the last five sessions.",
        "golden_cross_days <= 5",
        "golden_cross_days asc",
        [...PX, "golden_cross_days", "dma_50", "dma_200"],
      ),
      s(
        "death",
        "Death cross",
        "The 50-day average crossed below the 200-day in the last five sessions.",
        "death_cross_days <= 5",
        "death_cross_days asc",
        [...PX, "death_cross_days", "dma_50", "dma_200"],
      ),
      s(
        "ema-20-50",
        "20 EMA over 50 EMA",
        "The 20-day exponential average crossed the 50-day in the last three sessions.",
        "ema_20_50_cross_days <= 3",
        "ema_20_50_cross_days asc",
        [...PX, "ema_20_50_cross_days", "ema_20", "ema_50"],
      ),
    ],
  },
  {
    id: "setups",
    name: "Price action at the close",
    scans: [
      s(
        "open-high",
        "Open = High",
        "Opened at the day's high and sold off from there.",
        "open_high == 1",
        "change_pct asc",
        [...PX, "gap_pct"],
      ),
      s(
        "open-low",
        "Open = Low",
        "Opened at the day's low and was bought from there.",
        "open_low == 1",
        "change_pct desc",
        [...PX, "gap_pct"],
      ),
      s(
        "gap-up",
        "Gap up",
        "Opened at least 2% above the previous close.",
        "gap_pct >= 2",
        "gap_pct desc",
        [...PX, "gap_pct"],
      ),
      s(
        "gap-down",
        "Gap down",
        "Opened at least 2% below the previous close.",
        "gap_pct <= -2",
        "gap_pct asc",
        [...PX, "gap_pct"],
      ),
      s(
        "nr4",
        "NR4",
        "The narrowest range of the last four sessions: a coil before a move.",
        "nr4 == 1",
        "change_pct desc",
        [...PX, "atr_pct"],
      ),
      s(
        "nr7",
        "NR7",
        "The narrowest range of the last seven sessions.",
        "nr7 == 1",
        "change_pct desc",
        [...PX, "atr_pct"],
      ),
      s(
        "inside",
        "Inside bar",
        "The whole day sat inside the previous day's range.",
        "inside_bar == 1",
        "change_pct desc",
        [...PX],
      ),
      s(
        "momentum",
        "Momentum",
        "Up 4% or more on at least one and a half times the usual volume.",
        "change_pct >= 4 and volume >= 1.5 * avg_volume_20d",
        "change_pct desc",
        [...PX, "volume", "delivery_pct"],
      ),
    ],
  },
  {
    id: "candles",
    name: "Candlestick patterns",
    scans: [
      s(
        "bull-engulf",
        "Bullish engulfing",
        "A rising day whose body swallows the previous falling day's.",
        "bullish_engulfing == 1",
        "change_pct desc",
        [...PX, "rsi_14"],
      ),
      s(
        "hammer",
        "Hammer",
        "A small body at the top of a long lower shadow, after a fall.",
        "hammer == 1",
        "change_pct desc",
        [...PX, "rsi_14"],
      ),
      s(
        "bull-maru",
        "Bullish marubozu",
        "Opened at the low and closed at the high, almost no shadows.",
        "bullish_marubozu == 1",
        "change_pct desc",
        [...PX, "volume"],
      ),
      s(
        "bear-engulf",
        "Bearish engulfing",
        "A falling day whose body swallows the previous rising day's.",
        "bearish_engulfing == 1",
        "change_pct asc",
        [...PX, "rsi_14"],
      ),
      s(
        "star",
        "Shooting star",
        "A small body at the bottom of a long upper shadow, after a rise.",
        "shooting_star == 1",
        "change_pct asc",
        [...PX, "rsi_14"],
      ),
      s(
        "bear-maru",
        "Bearish marubozu",
        "Opened at the high and closed at the low.",
        "bearish_marubozu == 1",
        "change_pct asc",
        [...PX, "volume"],
      ),
      s(
        "doji",
        "Doji",
        "Opened and closed at almost the same price: indecision.",
        "doji == 1",
        "change_pct desc",
        [...PX],
      ),
    ],
  },
  {
    id: "strength",
    name: "Gainers and relative strength",
    scans: [
      s(
        "gain-1w",
        "Week's gainers",
        "Up 10% or more over five sessions.",
        "ret_1w >= 10",
        "ret_1w desc",
        [...PX, "ret_1w", "ret_1m"],
      ),
      s(
        "lose-1w",
        "Week's losers",
        "Down 10% or more over five sessions.",
        "ret_1w <= -10",
        "ret_1w asc",
        [...PX, "ret_1w", "ret_1m"],
      ),
      s(
        "gain-1m",
        "Month's gainers",
        "Up 20% or more over a month.",
        "ret_1m >= 20",
        "ret_1m desc",
        [...PX, "ret_1m", "ret_3m"],
      ),
      s(
        "rs",
        "Relative strength",
        "Beating 80% of the market over six months.",
        "rs_6m >= 80",
        "rs_6m desc",
        [...PX, "rs_6m", "ret_6m"],
      ),
      s(
        "outperform",
        "Relative outperformance",
        "Leading the market over a year, still rising, above its 50-day average.",
        "rs_1y > 70 and ret_3m > 0 and close > dma_50",
        "rs_1y desc",
        [...PX, "rs_1y", "ret_3m"],
      ),
      s(
        "trend",
        "Trend template",
        "Every stage-two condition: averages stacked, near the high, well off the low.",
        "trend_template == 1",
        "rs_6m desc",
        [...PX, "rs_6m", "dma_50", "dma_200"],
      ),
    ],
  },
  {
    id: "volume",
    name: "Volume and delivery",
    scans: [
      s(
        "vol-pct",
        "Volume above usual",
        "Traded at least twice the 20-day average volume.",
        "volume >= 2 * avg_volume_20d",
        "volume desc",
        [...PX, "volume", "avg_volume_20d"],
      ),
      s(
        "delivery",
        "Delivery spike",
        "Far more of the day's volume was taken for delivery than usual.",
        "delivery_spike == 1",
        "delivery_pct desc",
        [...PX, "delivery_pct"],
      ),
      s(
        "high-delivery",
        "High delivery on a rise",
        "Up on the day with over 60% of the volume delivered.",
        "delivery_pct > 60 and change_pct > 1",
        "delivery_pct desc",
        [...PX, "delivery_pct", "volume"],
      ),
    ],
  },
  {
    id: "technical",
    name: "Technical readings",
    scans: [
      s(
        "rsi-hot",
        "RSI overbought",
        "14-day RSI above 70.",
        "rsi_14 > 70",
        "rsi_14 desc",
        [...PX, "rsi_14"],
      ),
      s(
        "rsi-cold",
        "RSI oversold",
        "14-day RSI below 30.",
        "rsi_14 < 30",
        "rsi_14 asc",
        [...PX, "rsi_14"],
      ),
      s(
        "adx",
        "Strong trend",
        "ADX above 30 with the price over its 50-day average.",
        "adx_14 > 30 and close > dma_50",
        "adx_14 desc",
        [...PX, "adx_14"],
      ),
      s(
        "above-r1",
        "Closed above R1",
        "Above the first resistance of the classic floor pivots.",
        "close > r1",
        "change_pct desc",
        [...PX, "pivot", "r1", "r2"],
      ),
      s(
        "below-s1",
        "Closed below S1",
        "Below the first support of the classic floor pivots.",
        "close < s1",
        "change_pct asc",
        [...PX, "pivot", "s1", "s2"],
      ),
    ],
  },
  {
    id: "watchlist",
    name: "Next day watchlist",
    scans: [
      s(
        "watch-coil",
        "Coiled in an uptrend",
        "An NR7 inside bar above the 50-day average: a tight day in a rising stock.",
        "nr7 == 1 and inside_bar == 1 and close > dma_50",
        "rs_6m desc",
        [...PX, "rs_6m", "pivot", "r1", "s1"],
      ),
      s(
        "watch-reversal",
        "Reversal candidates",
        "A bullish engulfing or hammer with RSI under 40.",
        "(bullish_engulfing == 1 or hammer == 1) and rsi_14 < 40",
        "change_pct desc",
        [...PX, "rsi_14", "s1"],
      ),
      s(
        "watch-strong",
        "Strong closes",
        "Up 2% or more, closing in the top of the range above yesterday's high.",
        "above_prev_high == 1 and change_pct >= 2 and close > dma_50",
        "change_pct desc",
        [...PX, "r1", "volume"],
      ),
    ],
  },
];

export const ALL_SCANS = SCAN_GROUPS.flatMap((g) => g.scans);
