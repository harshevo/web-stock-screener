# UI critique, round 1

Reviewed at 1280×800 and 375×812 against live data (NSE close, 4 Dec 2026). Each finding has a fix status.

## Homepage

| # | Finding | Why it matters | Status |
| - | ------- | -------------- | ------ |
| H1 | Particle terrain is dim and sparse on desktop. On a phone it is almost gone: the portrait camera sees a thin slice. | The hero's one visual idea doesn't land, and on a phone it doesn't show at all. | Fixed |
| H2 | Points near the camera blow up into large, soft blobs. | They read as rendering glitches, not as depth. | Fixed |
| H3 | Two of the six hero chips (Quality, Value) open a screen with **0 matches**, because the store doesn't keep 5-year history yet. | The first click lands on an empty page. | Fixed: chips are presets that match today |
| H4 | The heatmap's up tiles come out olive and brown. Mixing the up colour with an achromatic grey in OKLCH sweeps the hue through yellow. | The map looks muddy, and up and down are hard to tell apart. | Fixed: explicit OKLCH ramps per direction |
| H5 | The mover lists repeat the symbol as the name (`RBMINFRA / RBMINFRA`). | Redundant text. | Fixed |
| H6 | The hero says nothing about what a formula looks like beyond the default text. | — | Kept: the filled-in formula already shows it. More text would break "less text". |

## Screener (main page)

| # | Finding | Why it matters | Status |
| - | ------- | -------------- | ------ |
| S1 | The formula, the core feature, sits in one clipped line, and long presets hide most of their rules. | Users can't read the screen they're running. | Fixed: the input grows to show the whole formula |
| S2 | No help typing metric names: 207 ids to remember. | A wrong name only shows up as an error after Run. | Fixed: autocomplete on metric ids |
| S3 | Flag metrics named in a formula become columns (`Bank or lender: No` on every row). | Columns with no information. | Fixed: flags are skipped |
| S4 | Prices are inconsistent (`237.9` next to `2,546`, with 0–2 decimals). | Columns of figures should line up. | Fixed: always 2 decimals |
| S5 | On a phone the table scrolls sideways with the company column taking half the width, so the figures are clipped. | The results are unreadable on a phone. | Fixed: sticky, narrower company column |
| S6 | Scatter bubbles fade in late (Recharts' entrance animation), so the chart looks empty at first. | It reads as broken data. | Fixed: animation off |
| S7 | "Median 1Y" uses green for a null value. | A colour that says nothing. | Fixed earlier |
| S8 | `rows` is rebuilt every render (lint warning), so the sector counts recompute every time. | Wasted work. | Fixed |

## Market

| # | Finding | Why it matters | Status |
| - | ------- | -------------- | ------ |
| M1 | The FII and DII lists show the **holding** as a green "+33.01%" change. "Near 52-week high" shows `0.00%`. Every ranking's first `%` column was treated as the day's change. | Wrong meaning, shown in colour. | Fixed: the first column shows as a level, the second as the signed figure in its own unit |
| M2 | India VIX falling shows in red. | For VIX, falling is the calm direction. | Kept: colour follows direction everywhere, which stays consistent |

## Stock page

| # | Finding | Why it matters | Status |
| - | ------- | -------------- | ------ |
| P1 | Quarterly and yearly charts show mostly empty profit bars for some companies (HINDZINC has `pat = 0`). | This is in the data: `vr_screen` keeps 0 in place of a missing figure. | UI: zero-profit periods are left out of the profit series. The data side is noted for the Rust reader. |
| P2 | The price axis labels are small and low in contrast. | Hard to read. | Fixed: larger font |

## Across the site

- Good: one accent colour, neutral surfaces, gradient only in the hero, tabular mono figures, sign plus colour on every change, `prefers-reduced-motion` respected, no horizontal page scroll at 375px.
- Shared components (Stat, Change, Section/Panel, BarList, Heatmap, MoverList, IndexStrip, FormulaBar, StockTable, Segmented) are used across pages. There is no duplicate markup.

## Round 2: light themes and a market background

Asked for: a background about the market, not particles, minimal; two light themes (orange and white, green and white); buttons that stand out.

| Change | Why |
| --- | --- |
| The particle terrain is gone, and so is three.js. The hero is now one fragment shader: a price line scrolling left, its area fading beneath it, two quieter lines behind, a faint grid moving with them, and at "now" a pulsing dot with a dashed rule to the edge. | It shows what the site is about, uses one draw call and about 120 lines of code, and drops about 600 KB of JavaScript. |
| The chart sits in the lower third, and the copy moves up to make room for it. The home page no longer pulls the index strip up over the hero. | Before this, the faded bottom edge and the overlapping strip hid most of the line. |
| Light tokens, with orange as the default theme and `[data-theme="green"]` as the alternative. A script runs before the first paint so a saved theme never flashes. | Surfaces stay white and grey, and the theme colour goes only into the hero wash, the headline gradient, the logo and the buttons. |
| Primary buttons use the deep theme colour (orange `oklch(0.6 0.2 40)`, green `oklch(0.52 0.14 158)`) with white text. On hover, preset chips fill with the same colour. | They stand out against the pale wash, and white text on them still reads. |
| Heatmap tiles go from a pale tint to a deep one, and turn their text white once the tile is dark enough. The price chart redraws when the theme changes. | Both were tuned for a dark background. |
| On a phone the header shows only the other theme's swatch, and one tap switches. | Both swatches pushed the search button off a 375 px screen. |
| The radial wash now covers the whole home page (`bg-home`), not just the hero. Pools of deep and light theme colour fade to white from the top down to the foot, and the shader draws only the chart, on a transparent canvas. | The user asked for it page-wide. With one gradient behind everything, there's no seam where the hero ends. |

## Round 3: feedback left with Agentation

| Feedback | Change |
| --- | --- |
| The headline's words and font | "Find the stocks that fit *your rules.*" set in Instrument Serif, with the last two words in italic and the orange gradient. One plain line under it: "Type a rule. See every NSE company that passes." |
| The "NSE close" pill looked like filler | It's gone. The close date moved into the stat row. |
| "3,438 companies · 207 metrics" looked like filler | It's now a row of three figures under the presets: companies, metrics and last close. Each number is in the headline's serif with a small label beneath, and thin rules separate them. |
| The header was plain white | It's now a floating glass bar that sits a little below the top, rounds into a pill and lets the page's colour through. It takes no room of its own, so the home page's gradient runs up behind it. The current link is marked with a soft pill. |
| One light/dark toggle, orange on white or on pitch black | The green theme is gone. A sun/moon button switches themes, and the new one spreads out from the button as a circle (a view transition; it switches instantly when motion is reduced). The icons follow CSS, so the right one shows from the first paint. |
| Market: a sector heatmap | Sectors are now tiles sized by market cap and coloured by the span's move, with how many rose and fell and the leading stocks. They replace the sector bar list, which showed the same numbers. |
| Market: pill scrollbars, a better rankings grid | The ranking panels have a titled header with a count, show the top 20 rows with rank numbers, and scroll inside a fixed height with a slim pill scrollbar (`scrollbar-pill`). |

## Round 4: the hero, the palette, the hero's bottom edge

| Feedback | Change |
| --- | --- |
| Use the golden rules for attention and titles, and better words | One focal point, a promise in five words, then one line on how it works: "Screen the market *like a quant.*" / "Write one rule. Get every NSE stock that passes, in microseconds." Type and spacing step by the golden ratio (88 / 34 / 20 px type, 21 / 34 / 55 px space). There are four presets behind a quiet "Try" label instead of six, and the stat row sits below them. |
| The search bar | It's bigger and solid, inside a border lit by a turning light with a soft orange glow. The ƒ sits in its own tile, and the button reads "Screen". While it's empty and untouched it types out real example rules one after another, each tested to match stocks today. Enter runs the one shown and Tab fills it in. |
| A better animation | The price line has a soft glow, and a light runs along it to the latest price. |
| A seam at the bottom of the shader | The chart layer fades out over its last 80 px and its side edges, and the grid no longer draws a line along the bottom edge. The chart band also sits a little lower, so its faint top line clears the stats. |
| Use this palette (white, #F8D8BA, #F3B691, #EF9758, #EC6E2E) for the gradient, light and dark | The palette is now the theme's tokens. The home page's radial pools run #EC6E2E → #EF9758 → #F3B691 → #F8D8BA → clear, strong on white and as a dim glow on black. Buttons, the logo, the headline's gradient and the chart line use #EC6E2E, with near-black text on the buttons so their labels stay readable. |

## Round 5: "Today"

| Feedback | Change |
| --- | --- |
| The Today block looked bad: make it clean and intuitive | It's one panel now. A mood label reads the day first ("Sellers ahead", from the share of risers among stocks that moved). Under it, risers and fallers are a tug of war: the counts at either end, and the split as rising, flat and falling segments with their shares and the median move. Below that are three plain columns: 52-week highs against lows as a split bar; the share above the 200-day average as a bar with a tick at the 50 % mark (with the 50-day share beside it); and FII and DII net money as bars from a centre line (left for selling, right for buying) with their streaks. The Market page uses the same block. |

## Round 6: news, IPOs, the calendar, options

| Ask | Change |
| --- | --- |
| A news section you can filter by stock | `/news`: tabs for All, Companies, FII · DII and Policy (RBI, SEBI, PIB), each with its count; one box finds a stock or a word; the companies most in the news are one-tap chips. Stories fall under their day, with source, time and the companies they name, and a filter stays in the address. A stock's page lists its own headlines. |
| Schedules and announcements, in the best spot | "Coming up" sits beside the feed (above it on a phone): a two-week strip with a dot per kind of event, then each day's results, dividend ex-dates, IPO openings, closings and listings, and index expiries, filterable by kind. A stock's page shows its own next results and ex-date. |
| An IPO section with its schedule visualised | `/ipos`: a Gantt of every equity issue that's open or coming, with the bidding window as a bar, allotment and listing as dots, and today as a band, filterable by Mainboard and SME. Under it, the latest listings show day one and since issue against the issue price. Each issue has a page with its timetable as steps, the price band, the minimum lot, the size, and subscription by category on a log scale with 1× marked. |
| The OI profile | Market → Options: puts and calls by strike around the money for Nifty, Bank, Fin and Midcap and the next expiries. Spot is a rule, max pain is marked on the axis, and the call and put walls are the strongest bars. Hover a strike for its figures. |

## Round 7: Coming up, the IPO page, the feed

| Feedback | Change |
| --- | --- |
| Coming up looked AI-generated | The date strip (which repeated the list) and the filter chips are gone. It's now a plain agenda: one row per day that has something, with the date set large on the left. Each kind of event is named once, with the companies due under it on one line, by name rather than symbol. |
| IPO page: better charts, less text, symmetry | Three sections in matching panels. *Open now* is a sortable table (see the next row). *Schedule* is a cleaner timeline: thin bars, no words inside them, the phase under each name, and today as a soft column. *Listing gains* is a dumbbell chart, listing day (ring) to now (dot), on one axis through 0. |
| A proper table instead of cards | *Open now* is a table: text left, numbers right in tabular figures. Every header sorts, with the arrow shown on hover and `aria-sort` set; it starts by total demand. Rows highlight on hover and open the issue. Retail, NII and QIB each carry a small bar with 1× marked. On a phone the name column stays put while the rest scrolls. |
| The feed needed structure | One toolbar: the tabs, and a search whose dropdown offers the stocks most in the news. The column is a 680 px reading width. Each day has a heading with a hairline rule and its count. Every story sits on one grid: the publisher's mark, then the headline (two lines at most), then its time and the stocks it names. |
