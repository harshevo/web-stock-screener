// Which listed companies a headline names. Pure, so it runs anywhere.

export interface Known {
  symbol: string;
  name: string;
  /** The name folded, without its "limited". */
  folded: string;
  /** Rank by money traded a day, 0 the most: a stand-in for size that every listed company has. */
  rank: number;
}

interface Headline {
  title: string;
  source: string;
  section: string;
}

// Words that are symbols or one-word names but mostly mean something else in a headline.
const STOP = new Set([
  "AI", "BSE", "NSE", "IPO", "FII", "DII", "RBI", "SEBI", "GDP", "GST", "CEO", "CFO", "USA", "US", "UK", "EU", "IT", "EV", "MF", "FPI",
  "NBFC", "PSU", "FY", "ETF", "LLP", "PIB", "IMF", "OPEC", "SIP", "NAV", "UPI", "ESG", "AGM", "EGM", "MD", "QIP", "OFS", "IIP", "CPI", "WPI",
  "FDA", "SEC", "BIS", "NCLAT", "NCLT", "CDS", "IRDAI", "MSME", "PM", "FM", "LIVE", "NEWS", "BANK", "GOLD", "OIL", "TATA", "BAJAJ", "ADANI",
  "ETERNAL", "INDIA", "INDIAN", "GLOBAL", "NATIONAL", "PREMIER", "STANDARD", "SUPER", "STAR", "PRIME", "ULTRA", "DELTA", "ALPHA",
  "APEX", "ONE", "FIRST", "BHARAT", "SUN", "FUTURE", "PHOENIX", "UNITED", "ACE", "ZEN", "VISION", "SECURE", "SHARE", "MARKET", "TRAIN", "BOX",
]);
const EXCHANGE = new Set(["NSE", "BSE", "NSE results", "NSE shareholding"]);

/** Lower case, punctuation to spaces, single spaces: the way the API's reader folds titles. */
export const fold = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’']s\b/g, "s")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const company = (s: string) => fold(s).replace(/ (limited|ltd)$/, "");

/** The companies to match against, biggest first; those that do not trade or lack a real name are left out. */
export function known(stocks: { symbol: string; name: string; size: number | null }[]): Known[] {
  return stocks
    .filter((s) => (s.size ?? 0) > 0 && s.name && s.name.toUpperCase() !== s.symbol)
    .sort((a, b) => (b.size ?? 0) - (a.size ?? 0))
    .map((s, rank) => ({ symbol: s.symbol, name: s.name.replace(/\s+(Limited|Ltd\.?)$/i, ""), folded: company(s.name), rank }));
}

/**
 * A headline names a company when an exchange filing leads with it (its
 * symbol or its name), or a story carries its name: the whole of it, or its
 * first two or three words when no other company starts the same way (APL
 * Apollo, Indian Oil); a one-word name in capitals (Infosys); its symbol as
 * written (ITC, IREDA). Common words, and the small companies' symbols, are
 * left alone: they name too many things.
 */
export function tagger(list: Known[]) {
  const bySymbol = new Map(list.map((k) => [k.symbol, k]));
  const byName = new Map(list.map((k) => [k.folded, k]));

  // whole names of two words or more, and the leading words that only one company has
  const phrases = new Map<string, { k: Known; part: boolean }>();
  const taken = new Map<string, number>();
  for (const k of list) {
    const w = k.folded.split(" ");
    for (let n = 2; n < Math.min(w.length, 4); n++) {
      const p = w.slice(0, n).join(" ");
      taken.set(p, (taken.get(p) ?? 0) + 1);
    }
  }
  for (const k of list) {
    const w = k.folded.split(" ");
    if (w.length >= 2 && k.folded.length >= 8) phrases.set(k.folded, { k, part: false });
    for (let n = 2; n < Math.min(w.length, 4); n++) {
      const p = w.slice(0, n).join(" ");
      if (taken.get(p) === 1 && p.length >= 8 && !phrases.has(p)) phrases.set(p, { k, part: true });
    }
  }
  const terms = [...phrases];

  return (h: Headline): string[] => {
    if (h.section === "policy") return [];
    const found = new Set<Known>();
    if (EXCHANGE.has(h.source)) {
      const lead = h.title.split("·")[0].trim().replace(/ \(\d+\)$/, "");
      const k = bySymbol.get(lead) ?? byName.get(company(lead));
      if (k) found.add(k);
    } else {
      const words = fold(h.title).split(" ");
      const said = h.title.replace(/[’']s\b/g, "s").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
      const padded = ` ${words.join(" ")} `;
      for (const [p, { k, part }] of terms) {
        const at = padded.indexOf(` ${p} `);
        if (at < 0) continue;
        // a part of a name must start the name it is in: "Cholamandalam MS General Insurance" is not General Insurance
        const before = said[padded.slice(0, at).split(" ").filter(Boolean).length - 1];
        if (part && before && /^\p{Lu}/u.test(before)) continue;
        found.add(k);
      }
      const loud = h.title === h.title.toUpperCase();
      for (const word of h.title.split(/[^\p{L}\p{N}&]+/u)) {
        if (word.length < 3 || loud || STOP.has(word.toUpperCase())) continue;
        const sym = bySymbol.get(word);
        if (sym && sym.rank < 1200) found.add(sym);
        const one = /^\p{Lu}/u.test(word) ? byName.get(word.toLowerCase()) : undefined;
        if (one && !one.folded.includes(" ") && one.rank < 1000 && word.length >= 4) found.add(one);
      }
    }
    return [...found].sort((a, b) => a.rank - b.rank).slice(0, 3).map((k) => k.symbol);
  };
}
