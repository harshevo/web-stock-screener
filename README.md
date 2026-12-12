# web-screener

The vresearch screener on the web: a homepage, the screener, a market page and a page per company. Next.js 16 (App Router, TypeScript).

Every figure comes from the Rust research server, `vresearch-server` (`vresearch/vr_server` on `vr_api`). The site keeps no data of its own. The server holds the store (`research.db`, SQLite) and its optional Postgres/TimescaleDB copy for price history, so a separate database isn't needed here.

```text
browser ──▶ Next.js server components ──▶ vresearch-server  GET /api/v1/…   (cached a minute)
browser ──▶ /api/vr/… (same-origin proxy, GET only) ──┘                  (the screener's live runs, search)
```

## Run

```bash
cd ../vresearch && ./target/debug/vresearch-server --no-database   # or ./run.sh --backend
# --no-read serves only what is kept: the News page then stays empty
```

```bash
npm install && npm run dev
```

In development, [Agentation](https://agentation.com) adds a toolbar in the bottom-right corner. Click any element, write what to change, and copy the note (with its selector) for a coding agent. To send notes to its MCP server instead, run `npx -y agentation-mcp server` and set `NEXT_PUBLIC_AGENTATION_ENDPOINT=http://localhost:4747`. Production builds don't include it.

`VRESEARCH_API` names the server (default `http://127.0.0.1:8787/api/v1`), and `VRESEARCH_TOKEN` its bearer token when it has one. Both are read only on the server.

## Stack

| | |
| --- | --- |
| UI | shadcn/ui on Base UI, Tailwind CSS v4, OKLCH tokens in `src/app/globals.css`: orange on white (light) or on pitch black (dark), switched by the sun/moon toggle in the header, kept in `localStorage`, else following the system |
| Type | Inter (UI), Instrument Serif (home headings), JetBrains Mono (figures and formulas) |
| Motion | Homepage entrance, rotating formula glow and typed examples. Pause beside the presets or use reduced motion. Focus freezes the example, Tab fills it in and Enter runs it. |
| Hero | A formula editor and theme-aware SVG chart in `src/components/hero/index-chart.tsx`. Switch between four indices, closing prices and daily candles. The percent change compares the first and last closes shown. Bars show turnover when available. Point, touch or use the arrow keys to inspect a session. |
| Charts | lightweight-charts (price), Recharts (scatter, results), d3-hierarchy (heatmap layout, server-rendered) |

## Layout

- `src/lib`: the API client (`api.ts`, server-only and cached), one getter per question (`data.ts`), types, formatters, `useApi` for the browser.
- `src/components`: shared pieces (Stat, Change, Section/Panel, Segmented, FormulaBar, StockTable, StockSearch), `charts/`, `market/` (IndexStrip, Heatmap, Breadth, MoverList), `hero/`.
- `src/app`: `/`, `/screener`, `/market` (with the options OI profile), `/news` (the feed, and what is coming up), `/ipos` and `/ipos/[key]`, `/stock/[symbol]`, and the proxy `api/vr/[...path]`.
- `src/lib/tagger.ts`: which listed companies a headline names (the API's stories carry no symbols).

The screener's presets come from `GET /api/v1/presets` (`vr_screen::preset::ALL`), so the site and the desktop app share one list.

See `CRITIQUE.md` for the design review and what changed because of it.
