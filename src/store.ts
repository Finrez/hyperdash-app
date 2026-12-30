import { useSyncExternalStore } from 'react';
import type { Trade } from './engine.js';
import { Feed, MARKETS, contexts, liquidation, market } from './engine.js';

export type Pos = { id: number; m: string; long: boolean; size: number; entry: number; lev: number; add: number; tp?: number; sl?: number };
export type Order = { id: number; m: string; long: boolean; size: number; lev: number; kind: string; px?: number; from: number; mins: number; done: number; fill: number; add: number; tp?: number; sl?: number };
export type Blot = 'positions' | 'orders' | 'history';
export type View = 'trade' | 'portfolio' | 'cohorts' | 'traders' | 'profile' | 'settings';
export type Ctx = { px: number; prev: number; vol: number; oi: number; fund: number };
type State = {
  view: View; mkt: string; feed: 'connecting' | 'live' | 'sample'; px: Record<string, number>; ctx: Record<string, Ctx>; book: { bids: number[][]; asks: number[][] } | null;
  pos: Pos[]; orders: Order[]; log: { id: number; at: number; text: string }[]; cash: number; copy: Record<string, { cap: number; stop: number }>;
  tape: Trade[]; pick: { px: number; n: number } | null; keys: boolean; classic: boolean; review: boolean; note: string; ready: boolean; ticket: boolean; seek: boolean; menu: boolean; blot: Blot; name: string; warn: number; lev: number; size: number; draft: { long: boolean } | null;
};
const KEY = 'hyperdash-concept-3';
let saved: Partial<State> = {}; try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* private window */ }

let state: State = {
  view: 'trade', mkt: 'SP500', feed: 'connecting', px: Object.fromEntries(MARKETS.map((m) => [m.id, m.px])), ctx: {}, book: null,
  pos: [], orders: [], log: [], cash: 25000, copy: {}, tape: [], pick: null, keys: true, classic: true, review: true, note: '', ready: !!saved.pos, ticket: false, seek: false, menu: false, blot: 'positions', name: '', warn: 5, lev: 5, size: 5000, draft: null, ...saved,
};
const subs = new Set<() => void>();
export const get = () => state;
export const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
export const useStore = <T,>(pick: (s: State) => T): T => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => pick(state));
const keep = () => { const { pos, orders, log, cash, copy, classic, review, keys, name, warn, lev, size } = state; try { localStorage.setItem(KEY, JSON.stringify({ pos, orders, log, cash, copy, classic, review, keys, name, warn, lev, size })); } catch { /* nothing to do */ } };

let last = Date.now(); const id = () => (last = Math.max(last + 1, Date.now()));
let hush: ReturnType<typeof setTimeout>;
export const say = (note: string) => { set({ note }); clearTimeout(hush); hush = setTimeout(() => set({ note: '' }), 3600); };
const write = (text: string) => [{ id: id(), at: Date.now(), text }, ...state.log].slice(0, 40);

/** Extra margin moves the liquidation price away, so it's worked out from the margin actually behind the position. */
export const margin = (p: Pick<Pos, 'size' | 'lev' | 'add'>) => p.size / p.lev + p.add;
export const liqOf = (p: Pos) => Math.max(0, liquidation(p.entry, p.size / margin(p), p.long, market(p.m)!.lev));
export const pnl = (p: Pos, px = state.px[p.m]) => (px / p.entry - 1) * p.size * (p.long ? 1 : -1);
/** How far the price has to move, as a share of where it is now, before the position is liquidated. */
export const room = (p: Pos, px = state.px[p.m]) => (p.long ? px - liqOf(p) : liqOf(p) - px) / px;
export const near = () => state.warn / 100;
export const risky = (p: Pos) => room(p) < near();

/** A paper account to look around with. Entries are set from today's prices so the account makes sense whenever it's opened. */
function seed() {
  const at = (m: string, k: number) => state.px[m] * k, t = Date.now();
  set({ cash: 25000, pos: [
    { id: 1, m: 'BTC', long: true, size: 24000, entry: at('BTC', 1.052), lev: 10, add: 0 }, { id: 2, m: 'SP500', long: true, size: 30000, entry: at('SP500', .983), lev: 5, add: 0 },
    { id: 3, m: 'GOLD', long: false, size: 12000, entry: at('GOLD', 1.014), lev: 4, add: 0 }, { id: 4, m: 'NVDA', long: true, size: 9000, entry: at('NVDA', .961), lev: 3, add: 0 },
  ], orders: [{ id: 5, m: 'HYPE', long: true, size: 8000, lev: 3, kind: 'TWAP', from: t - 14 * 6e4, mins: 60, done: 14 / 60, fill: at('HYPE', 1.001), add: 0 }], log: [{ id: 6, at: t - 14 * 6e4, text: 'Started a TWAP to buy $8,000 of HYPE over an hour' }], copy: {} });
  keep();
}
export const reset = () => { seed(); say('Paper account reset'); };

export type Ask = { m: string; long: boolean; size: number; lev: number; kind: string; px?: number; mins: number; tp?: number; sl?: number };
const INSTANT = ['Market', 'Swarm'], SLICED = ['TWAP', 'Chase TWAP', 'VWAP', 'POV', 'Iceberg', 'Scale', 'Chase'];
export const sliced = (k: string) => SLICED.includes(k);
export const instant = (k: string) => INSTANT.includes(k);
const open = (pos: Pos[], a: { m: string; long: boolean; size: number; lev: number; tp?: number; sl?: number }, entry: number): Pos[] => {
  const same = pos.find((p) => p.m === a.m && p.long === a.long);
  if (!same) return [...pos, { id: id(), m: a.m, long: a.long, size: a.size, entry, lev: a.lev, add: 0, tp: a.tp, sl: a.sl }];
  const size = same.size + a.size, m = same.size / same.lev + a.size / a.lev;
  return pos.map((p) => p === same ? { ...p, size, entry: size / (same.size / same.entry + a.size / entry), lev: size / m, tp: a.tp ?? p.tp, sl: a.sl ?? p.sl } : p);
};
export function place(a: Ask) {
  const side = a.long ? 'Long' : 'Short', what = `$${a.size.toLocaleString('en-US')} of ${a.m}`;
  const cash = state.cash - a.size / a.lev;
  if (instant(a.kind)) set({ cash, pos: open(state.pos, a, state.px[a.m]), log: write(`${side} ${what} at ${+a.lev.toFixed(1)}×, ${a.kind.toLowerCase()}`) });
  else set({ cash, orders: [{ id: id(), ...a, from: Date.now(), done: 0, fill: 0, add: 0 }, ...state.orders], log: write(`${a.kind} order to go ${side.toLowerCase()} ${what}`) });
  keep(); say(instant(a.kind) ? `${side} ${a.m} is open` : `${a.kind} order is working`);
}
export function close(p: Pos, share = 1) {
  const gain = pnl(p) * share, back = margin(p) * share + gain, left = { ...p, size: p.size * (1 - share), add: p.add * (1 - share) };
  set({ cash: state.cash + Math.max(0, back), pos: share === 1 ? state.pos.filter((q) => q.id !== p.id) : state.pos.map((q) => q.id === p.id ? left : q), log: write(`${share === 1 ? 'Closed' : 'Halved'} ${p.m} ${p.long ? 'long' : 'short'} for ${gain < 0 ? '−' : '+'}$${Math.abs(gain).toFixed(0)}`) });
  keep(); say(share === 1 ? `${p.m} is closed` : `${p.m} is half the size`);
}
/** The margin that would put liquidation `to` away from the current price. */
export const need = (p: Pos, to = .1) => { const px = state.px[p.m], m = 1 / (2 * market(p.m)!.lev), target = px * (p.long ? 1 - to : 1 + to), k = p.long ? 1 - target * (1 - m) / p.entry : target * (1 + m) / p.entry - 1; return Math.max(0, Math.ceil((p.size * k - margin(p)) / 10) * 10); };
export function topUp(p: Pos, by: number) {
  if (by > state.cash) return say('Not enough free cash for that');
  set({ cash: state.cash - by, pos: state.pos.map((q) => q.id === p.id ? { ...q, add: q.add + by } : q), log: write(`Added $${by.toLocaleString('en-US')} of margin to ${p.m}`) }); keep(); say(`${p.m} has more room`);
}
export const closeAll = () => { state.pos.slice().forEach((p) => close(p)); say('Every position is closed'); };
export const cancelAll = () => { state.orders.slice().forEach(cancel); say('Every order is stopped'); };
export function cancel(o: Order) { const back = o.size / o.lev * (1 - o.done); set({ cash: state.cash + back, orders: state.orders.filter((q) => q.id !== o.id), pos: o.done > 0 ? open(state.pos, { ...o, size: o.size * o.done }, o.fill || state.px[o.m]) : state.pos, log: write(`Stopped the ${o.m} ${o.kind} at ${Math.round(o.done * 100)}%`) }); keep(); say(`${o.m} ${o.kind} stopped`); }
export function toggleCopy(name: string, rule?: { cap: number; stop: number }) { const copy = { ...state.copy }; if (rule) copy[name] = rule; else delete copy[name]; set({ copy, log: write(rule ? `Following ${name} with up to $${rule.cap.toLocaleString('en-US')}` : `Stopped following ${name}`) }); keep(); say(rule ? `Following ${name}` : `Stopped following ${name}`); }
export const prefer = (p: Partial<Pick<State, 'classic' | 'review' | 'keys' | 'name' | 'warn' | 'lev' | 'size'>>) => { set(p); keep(); };

/** Moves working orders along, and closes anything the market has liquidated. */
function step() {
  const now = Date.now(), px = state.px; let { pos, orders, log } = state, moved = false;
  orders = orders.flatMap((o) => {
    if (o.px) { if (o.long ? px[o.m] <= o.px : px[o.m] >= o.px) { pos = open(pos, o, o.px); log = [{ id: id(), at: now, text: `${o.kind} filled: ${o.m} at ${o.px}` }, ...log]; moved = true; return []; } return [o]; }
    if (!sliced(o.kind)) return [o];
    const done = Math.min(1, (now - o.from) / (o.mins * 6e4)); if (done === 1) { pos = open(pos, o, o.fill || px[o.m]); log = [{ id: id(), at: now, text: `${o.kind} finished: ${o.m}` }, ...log]; moved = true; return []; }
    return [{ ...o, done, fill: o.fill ? o.fill + (px[o.m] - o.fill) * .02 : px[o.m] }];
  });
  for (const p of pos) if (room(p) <= 0) { pos = pos.filter((q) => q !== p); log = [{ id: id(), at: now, text: `${p.m} was liquidated. $${margin(p).toFixed(0)} of margin is gone` }, ...log]; moved = true; }
  const hit = pos.find((p) => (p.tp && (p.long ? px[p.m] >= p.tp : px[p.m] <= p.tp)) || (p.sl && (p.long ? px[p.m] <= p.sl : px[p.m] >= p.sl)));
  if (moved || orders.length) set({ pos, orders, log }); if (moved) keep(); if (hit) close(hit);
}

let feed: any;
export function go(p: { view?: View; mkt?: string; draft?: { long: boolean } | null; ticket?: boolean; blot?: Blot }) {
  if (p.mkt && p.mkt !== state.mkt) { set({ book: null, tape: [] }); feed?.watch(p.mkt); }
  set({ seek: false, menu: false, ...p }); history.replaceState(null, '', p.view || p.mkt ? `#${state.view}${state.view === 'trade' ? `/${state.mkt}` : ''}` : location.hash);
  if (p.view) document.getElementById('main')?.scrollTo(0, 0), scrollTo(0, 0);
}
const VIEWS = ['trade', 'portfolio', 'cohorts', 'traders', 'profile', 'settings'];
export function boot() {
  const [v, m] = location.hash.slice(1).split('/'); if (VIEWS.includes(v)) state.view = v as View; if (m && market(m)) state.mkt = m;
  let ready = !!saved.pos;
  const first = () => { if (!ready) { ready = true; seed(); set({ ready: true }); } };
  addEventListener('hashchange', () => { const [to, id] = location.hash.slice(1).split('/'); if (VIEWS.includes(to)) go({ view: to as View, ticket: false, ...(id && market(id) ? { mkt: id } : {}) }); });
  feed = new Feed({ onPx: (up) => { set({ px: { ...state.px, ...up } }); }, onBook: (book) => set({ book }), onTrades: (t) => set({ tape: [...t.slice().reverse(), ...state.tape].slice(0, 40) }), onState: (s) => { set({ feed: s }); if (s === 'live') setTimeout(first, 400); } }).start(); feed.watch(state.mkt);
  const pull = () => contexts().then((ctx: Record<string, Ctx>) => { set({ ctx, px: { ...state.px, ...Object.fromEntries(Object.entries(ctx).map(([k, c]) => [k, c.px])) } }); first(); }).catch(() => setTimeout(first, 1200));
  pull(); setInterval(() => document.hidden || pull(), 30000); setInterval(step, 1000);
}
