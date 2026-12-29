# Hyperdash terminal, redesigned

A redesign concept by [Finrez](https://finrez.xyz) for the [Hyperdash](https://hyperdash.com) trading terminal. It is not the live product and isn't affiliated with Hyperdash. The marketing site that goes with it is `Finrez/hyperdash-site`.

**The idea:** black, white and hairlines, from Command Center's design system. Red means one thing, a price where leverage breaks. On the live terminal red is the logo, the main button, every short, every loss and every sell order, so it can't warn you about anything.

## What's here

- **Today** answers "does anything need me?" Every position is a flare on the ring. It burns red once the price is within 5% of liquidation, and the card beside it offers the fix: the exact margin to add, halve it, or close it.
- **Trade** opens on the liquidation field. Each hairline is a price. It rises where leverage has piled up. Candles, a live order book and a ticket with all 15 of Hyperdash's order types are alongside. The ticket shows where you'd be liquidated while you choose your leverage, and reads the order back before placing it.
- **Cohorts** puts every wallet group on one line, leaning toward the side it has more money on.
- **Traders** won't start copying until you've set a spending cap and a stopping point.
- **Preferences** has "Green and red" for people who want the usual colors, and a switch to skip the check before placing.
- ⌘K finds a market. Phones get a tab bar and the ticket as a sheet.

## What's real and what isn't

- **Real:** prices, candles, order books, volume, open interest and funding, read in the browser from Hyperliquid's public API. If it can't be reached, the app says so and uses made-up prices.
- **Estimated:** the liquidation field. `model()` in `src/engine.js` spreads each candle's volume over common leverage levels, works out where those positions would be liquidated, and clears each price once the market trades through it. Hyperdash has the actual positions and would use them.
- **Snapshot:** the cohort totals, as hyperdash.com showed them on Dec 29, 2026.
- **Sample:** the three traders, from Hyperdash's Trader Positioning page.
- **Paper:** the account and every order. Nothing connects to a wallet, asks for a key or places a trade. It's saved in this browser only.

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
