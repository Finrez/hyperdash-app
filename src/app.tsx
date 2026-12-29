import { useEffect, useMemo, useRef, useState } from 'react';
import { CandlestickChart, CircleDot, Plus, Search, Settings2, UsersRound, Scale } from 'lucide-react';
import { MARKETS, pct } from './engine.js';
import { get, go, margin, pnl, prefer, reset, risky, set, useStore, type View } from './store';
import { Delta, Logo, Px, usd } from './ui';
import { Today } from './views/today';
import { Trade } from './views/trade';
import { Cohorts } from './views/cohorts';
import { Traders } from './views/traders';

const PLACES: [View, string, typeof Scale][] = [['today', 'Today', CircleDot], ['trade', 'Trade', CandlestickChart], ['cohorts', 'Cohorts', Scale], ['traders', 'Traders', UsersRound]];
const WATCH = ['SP500', 'BTC', 'GOLD', 'NVDA', 'EUR', 'HYPE', 'SILVER', 'ETH'];
const useRisk = () => { const pos = useStore((s) => s.pos); useStore((s) => s.px); return pos.filter(risky).length; };

const Change = ({ m }: { m: string }) => { const c = useStore((s) => s.ctx[m]), p = useStore((s) => s.px[m]); if (!c?.prev) return null; const d = (p / c.prev - 1) * 100; return <Delta n={d}>{pct(d)}</Delta>; };

function Side() {
  const view = useStore((s) => s.view), mkt = useStore((s) => s.mkt), hot = useRisk();
  return <aside className="side" aria-label="Sidebar">
    <a className="logo" href="#today" onClick={(e) => { e.preventDefault(); go({ view: 'today' }); }}><Logo /></a>
    <button className="seek" onClick={() => set({ seek: true })}><Search size={14} aria-hidden /><span>Find a market</span><kbd>⌘K</kbd></button>
    <nav className="nav" aria-label="Main">{PLACES.map(([v, t, I]) => <button key={v} aria-current={v === view ? 'page' : undefined} onClick={() => go({ view: v })}><I size={16} aria-hidden /><span>{t}</span>{v === 'today' && hot > 0 && <b className="badge">{hot}<span className="sr"> near liquidation</span></b>}</button>)}</nav>
    <section className="watch"><h2>Watching</h2><ul>{WATCH.map((m) => <li key={m}><button aria-current={view === 'trade' && m === mkt ? 'true' : undefined} onClick={() => go({ view: 'trade', mkt: m })}><b>{m}</b><Px m={m} /><Change m={m} /></button></li>)}</ul></section>
    <Account />
  </aside>;
}
function Account() {
  const pos = useStore((s) => s.pos), orders = useStore((s) => s.orders), cash = useStore((s) => s.cash), feed = useStore((s) => s.feed); useStore((s) => s.px);
  const used = pos.reduce((a, p) => a + margin(p), 0) + orders.reduce((a, o) => a + o.size / o.lev, 0), total = cash + used + pos.reduce((a, p) => a + pnl(p), 0);
  return <div className="status"><p><b className="n">{usd(total)}</b><Prefs /></p><div className="meter"><span>Paper account</span><span className="n">{Math.round(used / total * 100)}% in use</span><i><b style={{ width: `${Math.min(100, used / total * 100)}%` }} /></i></div>
    <p className="feed" data-on={feed === 'live'}><i aria-hidden />{feed === 'live' ? 'Live from Hyperliquid' : feed === 'connecting' ? 'Connecting' : 'Offline, using sample prices'}</p></div>;
}
function Prefs() {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), classic = useStore((s) => s.classic), review = useStore((s) => s.review);
  useEffect(() => { if (!open) return; const shut = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current!.contains(e.target as Node)) { setOpen(false); if (e instanceof KeyboardEvent) box.current!.querySelector('button')!.focus(); } }; addEventListener('pointerdown', shut); addEventListener('keydown', shut); return () => { removeEventListener('pointerdown', shut); removeEventListener('keydown', shut); }; }, [open]);
  return <div className="prefs" ref={box}><button className="icon-b" aria-label="Preferences" aria-expanded={open} onClick={() => setOpen(!open)}><Settings2 size={15} /></button>
    {open && <div className="sheet" role="group" aria-label="Preferences">
      <label><span><b>Green and red</b><small>Color gains and losses the usual way</small></span><input type="checkbox" checked={classic} onChange={(e) => prefer({ classic: e.target.checked })} /></label>
      <label><span><b>Check before placing</b><small>Read an order back to you first</small></span><input type="checkbox" checked={review} onChange={(e) => prefer({ review: e.target.checked })} /></label>
      <button className="btn line" onClick={() => { reset(); setOpen(false); }}>Reset the paper account</button></div>}</div>;
}
function Seek() {
  const box = useRef<HTMLDialogElement>(null), [q, setQ] = useState(''), [at, setAt] = useState(0);
  const found = useMemo(() => { const s = q.trim().toLowerCase(); return MARKETS.filter((m) => !s || `${m.id} ${m.name} ${m.cls}`.toLowerCase().includes(s)); }, [q]);
  useEffect(() => { box.current!.showModal(); }, []);
  const take = (m?: { id: string }) => { if (m) { box.current!.close(); go({ view: 'trade', mkt: m.id }); } };
  return <dialog ref={box} className="find" aria-label="Find a market" onClose={() => set({ seek: false })} onClick={(e) => e.target === box.current && box.current!.close()}>
    <div className="find-in"><Search size={16} aria-hidden /><input autoFocus value={q} placeholder="S&P, gold, bitcoin…" aria-label="Find a market" role="combobox" aria-expanded="true" aria-controls="found" aria-activedescendant={found[at] ? `f-${found[at].id}` : undefined} onChange={(e) => { setQ(e.target.value); setAt(0); }}
      onKeyDown={(e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = (at + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length; setAt(n); document.getElementById(`f-${found[n]?.id}`)?.scrollIntoView({ block: 'nearest' }); } if (e.key === 'Enter') take(found[at]); }} /></div>
    <ul id="found" role="listbox" aria-label="Markets">{found.map((m, i) => <li key={m.id} id={`f-${m.id}`} role="option" aria-selected={i === at} onPointerMove={() => setAt(i)} onClick={() => take(m)}><b>{m.id}</b><span>{m.name}</span><small>{m.cls}</small><Px m={m.id} /></li>)}</ul>
    {!found.length && <p className="dim">Nothing here by that name. This concept carries {MARKETS.length} of Hyperdash’s 600+ markets.</p>}
  </dialog>;
}
export function App() {
  const view = useStore((s) => s.view), classic = useStore((s) => s.classic), note = useStore((s) => s.note), seek = useStore((s) => s.seek), hot = useRisk();
  useEffect(() => { document.documentElement.dataset.classic = String(classic); }, [classic]);
  useEffect(() => { document.title = `${PLACES.find(([v]) => v === view)![1]} | Hyperdash redesign concept by Finrez`; }, [view]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); set({ seek: !get().seek }); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const View = { today: Today, trade: Trade, cohorts: Cohorts, traders: Traders }[view];
  return <><a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')!.focus(); }}>Skip to content</a>
    <aside className="strip" aria-label="About this page">Redesign concept by <a href="https://finrez.xyz">Finrez</a>, with a paper account. The real terminal is at <a href="https://hyperdash.com">hyperdash.com</a>.</aside>
    <header className="phone-top"><Logo /><span><button className="icon-b" aria-label="Find a market" onClick={() => set({ seek: true })}><Search size={19} /></button><Prefs /></span></header>
    <div className="app"><Side /><main id="main" tabIndex={-1} key={view}><View /></main></div>
    <nav className="tabbar" aria-label="Quick links">{PLACES.map(([v, t, I]) => <button key={v} aria-current={v === view ? 'page' : undefined} onClick={() => go({ view: v })}><I size={20} aria-hidden /><span>{t}</span>{v === 'today' && hot > 0 && <b className="badge">{hot}</b>}</button>)}<button className="btn solid" onClick={() => go({ view: 'trade', ticket: true })}><Plus size={16} aria-hidden />Order</button></nav>
    <div className="note" role="status">{note && <span>{note}</span>}</div>{seek && <Seek />}</>;
}
