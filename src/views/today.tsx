import { useMemo, useRef, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { drawRing, market, pct } from '../engine.js';
import { NEAR, cancel, close, go, liqOf, margin, need, pnl, risky, room, topUp, useStore, type Pos } from '../store';
import { Canvas, Delta, Px, usd } from '../ui';

const TAU = Math.PI * 2, clock = (t: number) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

function Dial() {
  const pos = useStore((s) => s.pos), orders = useStore((s) => s.orders); useStore((s) => s.px);
  const [over, setOver] = useState(''), box = useRef<HTMLDivElement>(null), heats = useRef(new Map<string, number>()), intro = useRef(0);
  const all = useMemo(() => [...pos.map((p) => ({ key: `p${p.id}`, m: p.m, p, o: undefined as any })), ...orders.map((o) => ({ key: `o${o.id}`, m: o.m, p: undefined as any, o }))], [pos, orders]);
  const spots = all.map((x, i) => ({ ...x, a: (i + .5) / Math.max(1, all.length) * TAU, near: x.p ? room(x.p) : 1 })), hot = spots.filter((s) => s.near < NEAR).length;
  return <section className="ring-card" aria-label="Your account at a glance"><div className="ring" ref={box}>
    <Canvas aria-hidden draw={(c, w, h, t) => {
      intro.current = Math.min(1, intro.current + .03); const e = 1 - (1 - intro.current) ** 3, R = w < 620 ? Math.min(w * .27, h * .36) : Math.min(h * .36, w * .17);
      const flares = spots.map((s) => { const want = (over === s.key ? .5 : 0) + (s.near < NEAR ? 1.25 : s.p ? .55 : .35), was = heats.current.get(s.key) ?? 0, heat = was + (want - was) * .09; heats.current.set(s.key, heat); return { a: s.a, heat: heat * e, red: s.near < NEAR ? 1 : 0 }; });
      drawRing(c, w, h, R, t, flares, e, e);
      if (w >= 620) for (const s of spots) { const el = box.current?.querySelector<HTMLElement>(`[data-k="${s.key}"]`); if (!el) continue; const sd = Math.sin(s.a) >= 0 ? 1 : -1, y = el.offsetTop, x = sd > 0 ? el.offsetLeft - 8 : el.offsetLeft + el.offsetWidth + 8, r0 = R * 1.24, x0 = w / 2 + Math.sin(s.a) * r0, y0 = h / 2 - Math.cos(s.a) * r0; c.strokeStyle = s.near < NEAR ? 'rgba(255,64,26,.85)' : over === s.key ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x - sd * 22, y); c.lineTo(x, y); c.stroke(); }
    }} />
    <p className="ring-n"><b>{hot || all.length}</b><span>{hot ? `near liquidation` : all.length ? 'open, all calm' : 'nothing open'}</span></p>
    {[1, -1].map((sd) => { const col = spots.filter((s) => (Math.sin(s.a) >= 0 ? 1 : -1) === sd).sort((p, q) => Math.cos(q.a) - Math.cos(p.a)); return col.map((s, i) => <button key={s.key} data-k={s.key} className="flare" data-side={sd} data-red={s.near < NEAR} style={{ top: `calc(50% + ${(i - (col.length - 1) / 2) * 76}px)` }} onPointerEnter={() => setOver(s.key)} onPointerLeave={() => setOver('')} onFocus={() => setOver(s.key)} onBlur={() => setOver('')} onClick={() => go({ view: 'trade', mkt: s.m })}>
      <b>{s.m} {(s.p ?? s.o).long ? 'long' : 'short'}</b><small>{s.p ? `${(s.near * 100).toFixed(1)}% of room` : `${s.o.kind}, ${Math.round(s.o.done * 100)}%`}</small></button>); })}
  </div></section>;
}
function Risk({ p }: { p: Pos }) {
  const add = need(p, .1), r = room(p);
  return <li className="must"><div><h3>{p.m} has {(r * 100).toFixed(1)}% of room left</h3>
    <p>{p.long ? 'If it falls' : 'If it climbs'} to {liqOf(p).toLocaleString('en-US', { maximumFractionDigits: market(p.m)!.dp })}, the position is liquidated and you lose the ${Math.round(margin(p)).toLocaleString('en-US')} behind it.</p>
    <Room p={p} /><div className="row">{add > 0 && <button className="btn solid" onClick={() => topUp(p, add)}>Add {usd(add)} for 10% of room</button>}<button className="btn" onClick={() => close(p, .5)}>Halve it</button><button className="btn" onClick={() => close(p)}>Close it</button></div></div></li>;
}
/** The line from here to liquidation. */
export const Room = ({ p }: { p: Pos }) => { const r = room(p), bad = r < NEAR; return <div className="room" data-red={bad} aria-hidden><i style={{ width: `${Math.min(100, Math.max(2, r / .3 * 100))}%` }} /></div>; };

export function Today() {
  const pos = useStore((s) => s.pos), orders = useStore((s) => s.orders), log = useStore((s) => s.log), ctx = useStore((s) => s.ctx), px = useStore((s) => s.px);
  const hot = pos.filter(risky).sort((a, b) => room(a) - room(b)), up = pos.reduce((a, p) => a + pnl(p), 0);
  const moves = Object.entries(ctx).filter(([, c]) => c.prev).map(([m, c]) => ({ m, d: (px[m] / c.prev - 1) * 100 })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 5);
  return <div className="page">
    <header className="head"><div><h1>{hot.length ? `${hot.length === 1 ? 'One position needs' : `${hot.length} positions need`} you` : pos.length ? 'Nothing needs you' : 'Nothing open yet'}</h1><p>{hot.length ? 'The rest have room to move.' : pos.length ? 'Every position has room to move.' : 'Pick a market and place a paper trade.'}</p></div><button className="btn solid" onClick={() => go({ view: 'trade', ticket: true })}>New order<ArrowRight size={14} aria-hidden /></button></header>
    <div className="t-grid"><Dial /><div className="t-side">
      <section className="card needs" aria-labelledby="needs"><h2 id="needs">Needs you</h2>{hot.length ? <ul>{hot.map((p) => <Risk key={p.id} p={p} />)}</ul> : <p className="calm"><Check size={16} aria-hidden />Nothing is within {NEAR * 100}% of liquidation.</p>}</section>
      <section className="card"><h2>Activity</h2>{log.length ? <ul className="log">{log.slice(0, 5).map((l) => <li key={l.id}><span>{l.text}</span><time>{clock(l.at)}</time></li>)}</ul> : <p className="dim">What you do shows up here.</p>}</section>
    </div></div>
    <section className="card"><h2>Open <small><Delta n={up}>{up >= 0 ? '+' : ''}{usd(up)}</Delta> if you closed it all now</small></h2><Positions /></section>
    <div className="cols">
      <section className="card"><h2>Working</h2>{orders.length ? <ul className="work">{orders.map((o) => <li key={o.id}><div><b>{o.kind}, {o.m} {o.long ? 'long' : 'short'}</b><small>{usd(o.size)}{o.px ? ` at ${o.px}` : `, ${Math.round(o.done * 100)}% filled`}</small></div><button className="btn line" onClick={() => cancel(o)}>Stop</button><span className="bar" aria-hidden><i style={{ width: `${o.done * 100}%` }} /></span></li>)}</ul> : <p className="dim">No orders are working.</p>}</section>
      <section className="card"><h2>Moving most today</h2>{moves.length ? <ul className="movers">{moves.map(({ m, d }) => <li key={m}><button onClick={() => go({ view: 'trade', mkt: m })}><b>{m}</b><span>{market(m)!.name}</span><Px m={m} /><Delta n={d}>{pct(d)}</Delta></button></li>)}</ul> : <p className="dim">Day changes appear once live prices connect.</p>}</section>
    </div></div>;
}
export function Positions({ only }: { only?: string }) {
  const pos = useStore((s) => s.pos).filter((p) => !only || p.m === only); useStore((s) => s.px);
  if (!pos.length) return <p className="dim">No open positions{only ? ` in ${only}` : ''}.</p>;
  return <div className="table" tabIndex={0} role="region" aria-label="Open positions"><table><thead><tr><th>Market</th><th>Size</th><th>Entry</th><th>Price now</th><th>Liquidated at</th><th>Room</th><th>Gain or loss</th><th><span className="sr">Actions</span></th></tr></thead>
    <tbody>{pos.map((p) => { const g = pnl(p), r = room(p), dp = market(p.m)!.dp; return <tr key={p.id} data-red={r < NEAR}><td><button onClick={() => go({ view: 'trade', mkt: p.m })}><b>{p.m}</b> <span className="way" data-long={p.long}>{p.long ? 'Long' : 'Short'} {+p.lev.toFixed(1)}×</span></button></td><td className="n">{usd(p.size)}</td><td><Px m={p.m} v={p.entry} /></td><td><Px m={p.m} /></td><td className="n">{liqOf(p).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp })}</td><td><span className="n hot">{(r * 100).toFixed(1)}%</span><Room p={p} /></td><td><Delta n={g}>{g >= 0 ? '+' : ''}{usd(g)}</Delta></td><td><button className="btn line" onClick={() => close(p)} aria-label={`Close ${p.m}`}>Close</button></td></tr>; })}</tbody></table></div>;
}
