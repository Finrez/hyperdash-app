# Hyperdash terminal, redesigned

A redesign concept by [Finrez](https://finrez.xyz) for the [Hyperdash](https://hyperdash.com) trading terminal. It is not the live product and isn't affiliated with Hyperdash. The marketing site that goes with it is `Finrez/hyperdash-site`.

**The idea:** a working trading terminal first, in Command Center's style: black, white and hairlines. Green and red show direction, as traders expect. Amber is only for liquidation. On the live terminal the main button is red-orange, close to the red of every short, loss and sell order, and nothing is left for a warning.

## What's here

- **Trade** opens first and fits one screen: market list, chart, order book, live trades, order ticket, positions, open orders and history.
  - Candles from 15 minutes to a day, with zoom, drag, crosshair, volume and moving averages. **Levels** draws where leverage would be liquidated as bars along the price scale, and the **liquidation map** shows the same thing over time. Your entries, orders, stops and liquidation prices sit on the chart.
  - The ticket has all 15 of Hyperdash's order types, take profit and stop loss, and shows your liquidation price while you set leverage. Click any price in the book to use it.
  - `L` and `S` start an order. ⌘K finds a market. Preferences can turn the letter shortcuts off, skip the check before placing, or turn off green and red for a black and white view.
- **The alert bar** appears on every screen when the price is within 5% of a liquidation, or the distance you choose, with the fix in it: the exact margin to add, halve, or close.
- **Portfolio** has account value, margin in use, long against short, and every position with its distance to liquidation.
- **Cohorts** puts every wallet group on one line, leaning toward the side it has more money on.
- **Follow** won't start copying someone until you've set a spending cap and a stopping point.
- **Finding a market:** press its name on the chart, or ⌘K. The list can be searched or filtered by kind, with price, volume and the day's move. Wide windows also keep it on screen at the left.
- **The phone menu** has your account, every screen with positions, open orders and history one tap away, profile, settings, and help.
- **Profile** has a name you can change, account totals, who you follow and what you've done. **Settings** covers color, order checks, starting size and leverage, how early to warn about liquidation, and shortcuts. Both are saved in the browser. The real product would add sign-in, wallets and security here.
- **Motion** confirms what you did or shows where something came from. Prices tint when they move, but a number is never held back or counted up. Everything stops for people who ask for reduced motion.
- Phones get a tab bar and the ticket as a sheet.

## What's real and what isn't

- **Real:** prices, candles, order books, volume, open interest and funding, read in the browser from Hyperliquid's public API. If it can't be reached, the app says so and uses made-up prices.
- **Estimated:** the liquidation field. `model()` in `src/engine.js` spreads each candle's volume over common leverage levels, works out where those positions would be liquidated, and clears each price once the market trades through it. Hyperdash has the actual positions and would use them.
- **Snapshot:** the cohort totals, as hyperdash.com showed them on Dec 29, 2026.
- **Sample:** the three traders, from Hyperdash's Trader Positioning page.
- **Paper:** the account and every order. Nothing connects to a wallet, asks for a key or places a trade. It's saved in this browser only.

## Materials

Everything is lit from above, and each surface is one of four materials, defined once at the top of `src/style.css`:

- **Glass** (`--glass`, `--rim`): raised and neutral. Secondary buttons, selected tabs, keycaps.
- **Tint** (`--c`): raised and colored. Long is green, short is red, liquidation fixes are amber, everything else is white. Change `--c` and the highlight, shade and glow follow.
- **Well** (`--well`): cut into the panel. Fields, segmented controls, switches.
- **Float** (`--float`): hangs over the page and blurs it. Preferences, market search, messages, the phone tab bar. It turns solid for people who ask for less transparency.

## Run it

```
npm install
npm run dev
```

React, TypeScript and Vite. `src/engine.js` (data, model and drawing) is shared with the marketing site; change both copies together. Fonts are Figtree and Geist Mono under the Open Font License (`public/fonts/OFL.txt`).

## Before it could ship

- Swap the estimated field for Hyperdash's own position data.
- Confirm the maintenance margin rule per market. This uses Hyperliquid's general one, half the initial margin at the highest leverage.
- Bring over what the concept leaves out: custom layouts, widgets, RFQ, news, wallet alerts, languages and sign-in.
