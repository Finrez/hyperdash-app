import { useState } from 'react';
import { COHORTS, num } from '../engine.js';
import { Pick } from '../ui';

const money = (m: number) => m >= 1000 ? `$${(m / 1000).toFixed(2)}B` : `$${m.toFixed(0)}M`;
/** Every group of wallets on one line, leaning toward the side it has more money on. */
export function Cohorts() {
  const [by, setBy] = useState<'pnl' | 'size'>('pnl'), rows = COHORTS[by] as [string, string, number, number, number][], [at, setAt] = useState(0), [name, what, wallets, l, s] = rows[at], share = l / (l + s) * 100, win = rows.slice(0, 2).reduce((a, r) => [a[0] + r[3], a[1] + r[4]], [0, 0]);
  return <div className="page"><header className="head"><div><h1>{win[1] > win[0] ? (by === 'pnl' ? 'The winners lean short' : 'The biggest accounts lean short') : 'The winners lean long'}</h1><p>Where each group of wallets has its money. Snapshot from Dec 29, 2026.</p></div><Pick label="Group wallets" on={by} set={(v) => { setBy(v); setAt(0); }} of={[['pnl', 'By profit'], ['size', 'By account size']]} /></header>
    <section className="lean-w"><p className="lean-h" aria-hidden><span /><span>Short</span><b>Even</b><span>Long</span><span /></p>
      <ul>{rows.map(([n, w, c, lo, sh], i) => { const e = (lo / (lo + sh) - .5) * 200; return <li key={n}><button aria-pressed={i === at} onClick={() => setAt(i)}><span><b>{n}</b><small>{w}</small></span><i className="lean-l" aria-hidden><em style={e >= 0 ? { left: '50%', width: `${e}%` } : { right: '50%', width: `${-e}%` }} data-long={e >= 0} /></i><span className="n">{(e >= 0 ? 50 + e / 2 : 50 - e / 2).toFixed(0)}% {e >= 0 ? 'long' : 'short'}</span></button></li>; })}</ul></section>
    <section className="card coh"><div><h2>{name}</h2><p>{num(wallets, 0)} wallets, {what[0].toLowerCase() + what.slice(1)}.</p></div><dl><div><dt>Long</dt><dd>{money(l)}</dd></div><div><dt>Short</dt><dd>{money(s)}</dd></div><div><dt>Per wallet</dt><dd>{(l + s) / wallets >= 1 ? money((l + s) / wallets) : `$${num((l + s) / wallets * 1e6, 0)}`}</dd></div><div><dt>Share long</dt><dd>{share.toFixed(0)}%</dd></div></dl></section></div>;
}
