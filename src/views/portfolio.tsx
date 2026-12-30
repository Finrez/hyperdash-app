import { ArrowDown, ArrowUp } from 'lucide-react';
import { market, num, pct } from '../engine.js';
import { near, cancel, cancelAll, close, closeAll, go, liqOf, margin, need, pnl, risky, room, set, topUp, useStore, type Blot, type Pos } from '../store';
import { Delta, Px, usd, Glide } from '../ui';

const clock = (t: number) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
export const useAccount = () => {
  const pos = useStore((s) => s.pos), orders = useStore((s) => s.orders), cash = useStore((s) => s.cash); useStore((s) => s.px);
  const used = pos.reduce((a, p) => a + margin(p), 0) + orders.reduce((a, o) => a + o.size / o.lev, 0), open = pos.reduce((a, p) => a + pnl(p), 0);
  return { cash, used, open, total: cash + used + open, near: [...pos].sort((a, b) => room(a) - room(b))[0] as Pos | undefined };
};

/** One line across the top of every screen while a position is close to liquidation. */
export function Alert() {
  const hot = useStore((s) => s.pos).filter(risky).sort((a, b) => room(a) - room(b)); useStore((s) => s.px); useStore((s) => s.warn);
  if (!hot.length) return null;
  const p = hot[0], add = need(p, .1), dp = market(p.m)!.dp;
  return <aside className="alert" aria-label="Liquidation warning"><p><b>{p.m} {p.long ? 'long' : 'short'} is {(room(p) * 100).toFixed(1)}% from liquidation</b> <span>at {num(liqOf(p), dp)}, with {usd(margin(p))} behind it{hot.length > 1 ? `. ${hot.length - 1} more are close` : ''}</span></p>
    <div><button className="btn hot" onClick={() => topUp(p, add)}>Add {usd(add)} margin</button><button className="btn line" onClick={() => close(p, .5)}>Halve</button><button className="btn line" onClick={() => close(p)}>Close</button></div></aside>;
}

/** Where the price sits between your entry and liquidation. */
function Ladder({ p }: { p: Pos }) {
  const px = useStore((s) => s.px[p.m]), liq = liqOf(p), edge = p.long ? Math.max(px, p.entry) * 1.03 : Math.min(px, p.entry) * .97, at = (v: number) => `${Math.max(0, Math.min(100, (v - liq) / (edge - liq) * 100))}%`;
  return <span className="ladder" data-red={room(p) < near()} aria-hidden><i style={{ width: at(px) }} /><u style={{ left: at(p.entry) }} /></span>;
}
/** Direction and leverage, under the asset name. The arrow carries direction when color is off. */
const Way = ({ long, lev }: { long: boolean; lev: number }) => { const I = long ? ArrowUp : ArrowDown; return <span className="way" data-long={long}><i><I size={11} strokeWidth={2.6} aria-hidden />{long ? 'Long' : 'Short'}</i> {+lev.toFixed(1)}×</span>; };
export function Positions() {
  const pos = useStore((s) => s.pos), mkt = useStore((s) => s.mkt), ready = useStore((s) => s.ready); useStore((s) => s.px);
  if (!ready) return <div className="shape" aria-busy="true"><span className="sr">Loading your positions</span>{[0, 1, 2, 3].map((i) => <i key={i} />)}</div>;
  if (!pos.length) return <p className="dim none">No open positions. Your next order shows up here.</p>;
  return <div className="table" tabIndex={0} role="region" aria-label="Open positions"><table><thead><tr><th>Market</th><th>Size</th><th>Entry</th><th>Mark</th><th>Liquidation</th><th>Distance</th><th>TP / SL</th><th>Margin</th><th>Unrealized</th><th><button className="link" onClick={closeAll}>Close all</button></th></tr></thead>
    <tbody>{pos.map((p) => { const g = pnl(p), r = room(p), dp = market(p.m)!.dp; return <tr key={p.id} data-red={r < near()} data-here={p.m === mkt}><td><button onClick={() => go({ view: 'trade', mkt: p.m })}><b>{p.m}</b><Way long={p.long} lev={p.lev} /></button></td><td>{usd(p.size)}</td><td><Px m={p.m} v={p.entry} /></td><td><Px m={p.m} /></td><td className="hot">{num(liqOf(p), dp)}</td><td><span className="dist"><span className="hot">{(r * 100).toFixed(1)}%</span><Ladder p={p} /></span></td><td className="dim">{p.tp ? num(p.tp, dp) : '–'} / {p.sl ? num(p.sl, dp) : '–'}</td><td>{usd(margin(p))}</td><td><Delta n={g}>{g >= 0 ? '+' : ''}{usd(g)} <small>{pct(g / margin(p) * 100, 1)}</small></Delta></td>
      <td><span className="acts"><button className="btn line" onClick={() => topUp(p, Math.max(100, need(p, .1)))} aria-label={`Add margin to ${p.m}`}>Add margin</button><button className="btn line" onClick={() => close(p, .5)} aria-label={`Halve ${p.m}`}>Halve</button><button className="btn line" onClick={() => close(p)} aria-label={`Close ${p.m}`}>Close</button></span></td></tr>; })}</tbody></table></div>;
}
export function Orders() {
  const orders = useStore((s) => s.orders);
  if (!orders.length) return <p className="dim none">No orders are working.</p>;
  return <div className="table" tabIndex={0} role="region" aria-label="Open orders"><table><thead><tr><th>Market</th><th>Type</th><th>Size</th><th>Price</th><th>Filled</th><th>Placed</th><th><button className="link" onClick={cancelAll}>Cancel all</button></th></tr></thead>
    <tbody>{orders.map((o) => <tr key={o.id}><td><button onClick={() => go({ view: 'trade', mkt: o.m })}><b>{o.m}</b><Way long={o.long} lev={o.lev} /></button></td><td>{o.kind}</td><td>{usd(o.size)}</td><td>{o.px ? num(o.px, market(o.m)!.dp) : 'Market'}</td><td><span className="dist">{Math.round(o.done * 100)}%<span className="ladder" aria-hidden><i style={{ width: `${o.done * 100}%` }} /></span></span></td><td className="dim">{clock(o.from)}</td><td><button className="btn line" onClick={() => cancel(o)} aria-label={`Cancel ${o.m} ${o.kind}`}>Cancel</button></td></tr>)}</tbody></table></div>;
}
export function History() {
  const log = useStore((s) => s.log);
  return log.length ? <ul className="log">{log.map((l) => <li key={l.id}><time>{clock(l.at)}</time><span>{l.text}</span></li>)}</ul> : <p className="dim none">What you do shows up here.</p>;
}
const TABS = [['positions', 'Positions'], ['orders', 'Open orders'], ['history', 'History']] as const;
export function Blotter() {
  const tab = useStore((s) => s.blot), setTab = (blot: Blot) => set({ blot }), np = useStore((s) => s.pos.length), no = useStore((s) => s.orders.length);
  return <section className="blotter" aria-label="Your account"><div className="tabs" role="tablist" aria-label="Your account" onKeyDown={(e) => { const i = TABS.findIndex(([k]) => k === tab), n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key]; if (n === undefined) return; e.preventDefault(); const k = TABS[(n + TABS.length) % TABS.length][0]; setTab(k); document.getElementById(`t-${k}`)?.focus(); }}><Glide to={tab} />{TABS.map(([k, t]) => <button key={k} id={`t-${k}`} role="tab" aria-selected={tab === k} aria-controls="blot" tabIndex={tab === k ? 0 : -1} onClick={() => setTab(k)}>{t}{k === 'positions' && np > 0 && <em key={np}>{np}</em>}{k === 'orders' && no > 0 && <em key={no}>{no}</em>}</button>)}</div>
    <div id="blot" key={tab} role="tabpanel" aria-labelledby={`t-${tab}`} tabIndex={-1}>{{ positions: <Positions />, orders: <Orders />, history: <History /> }[tab]}</div></section>;
}
export function Portfolio() {
  const a = useAccount(), ctx = useStore((s) => s.ctx), px = useStore((s) => s.px), pos = useStore((s) => s.pos), long = pos.filter((p) => p.long).reduce((x, p) => x + p.size, 0), short = pos.filter((p) => !p.long).reduce((x, p) => x + p.size, 0);
  const moves = Object.entries(ctx).filter(([, c]) => c.prev).map(([m, c]) => ({ m, d: (px[m] / c.prev - 1) * 100, v: c.vol })).sort((x, y) => Math.abs(y.d) - Math.abs(x.d)).slice(0, 8);
  return <div className="page"><h1 className="sr">Portfolio</h1>
    <dl className="stats"><div><dt>Account value</dt><dd>{usd(a.total)}</dd></div><div><dt>Unrealized</dt><dd><Delta n={a.open}>{a.open >= 0 ? '+' : ''}{usd(a.open)}</Delta></dd></div><div><dt>Free cash</dt><dd>{usd(a.cash)}</dd></div><div><dt>Margin in use</dt><dd>{Math.round(a.used / a.total * 100)}%</dd></div><div><dt>Long / short</dt><dd>{usd(long / 1000)}K <small>/ {usd(short / 1000)}K</small></dd></div><div data-red={!!a.near && risky(a.near)}><dt>Closest to liquidation</dt><dd>{a.near ? <>{(room(a.near) * 100).toFixed(1)}% <small>{a.near.m}</small></> : 'None'}</dd></div></dl>
    <div className="card flush"><Blotter /></div>
    <section className="card"><h2>Moving most today</h2>{moves.length ? <ul className="movers">{moves.map(({ m, d }) => <li key={m}><button onClick={() => go({ view: 'trade', mkt: m })}><b>{m}</b><Px m={m} /><Delta n={d}>{pct(d)}</Delta></button></li>)}</ul> : <p className="dim">Day changes appear once live prices connect.</p>}</section></div>;
}
