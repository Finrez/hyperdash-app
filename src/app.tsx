import { useEffect, useMemo, useRef, useState } from 'react';
import { CandlestickChart, Menu, Plus, Search, Settings2, UsersRound, Scale, Wallet, X } from 'lucide-react';
import { MARKETS } from './engine.js';
import { get, go, prefer, reset, risky, set, useStore, type View } from './store';
import { Glide, Logo, Px, usd } from './ui';
import { Alert, Portfolio, useAccount } from './views/portfolio';
import { Trade, Watch } from './views/trade';
import { Cohorts } from './views/cohorts';
import { Traders } from './views/traders';

const PLACES: [View, string, typeof Scale][] = [['trade', 'Trade', CandlestickChart], ['portfolio', 'Portfolio', Wallet], ['cohorts', 'Cohorts', Scale], ['traders', 'Follow', UsersRound]];
const useRisk = () => { const pos = useStore((s) => s.pos); useStore((s) => s.px); return pos.filter(risky).length; };

function Bar() {
  const view = useStore((s) => s.view), hot = useRisk(), a = useAccount();
  return <header className="bar"><MenuButton /><a className="logo" href="#trade" onClick={(e) => { e.preventDefault(); go({ view: 'trade' }); }}><Logo /></a>
    <nav className="nav" aria-label="Main"><Glide to={view} />{PLACES.map(([v, t]) => <button key={v} aria-current={v === view ? 'page' : undefined} onClick={() => go({ view: v })}>{t}{v === 'portfolio' && hot > 0 && <b className="badge">{hot}<span className="sr"> near liquidation</span></b>}</button>)}</nav>
    <button className="seek" onClick={() => set({ seek: true })}><Search size={14} aria-hidden /><span>Find a market</span><kbd>⌘K</kbd></button>
    <dl className="acct"><div><dt>Free</dt><dd>{usd(a.cash)}</dd></div><div><dt>Value</dt><dd>{usd(a.total)}</dd></div></dl><Prefs /></header>;
}
const Foot = () => { const feed = useStore((s) => s.feed); return <footer className="foot"><p className="feed" data-on={feed === 'live'}><i aria-hidden />{feed === 'live' ? 'Live from Hyperliquid' : feed === 'connecting' ? 'Connecting' : 'Offline, using sample prices'}</p><p>Paper account</p><p className="keys"><kbd>L</kbd> Long <kbd>S</kbd> Short <kbd>⌘K</kbd> Markets</p></footer>; };
const MenuButton = () => { const open = useStore((s) => s.menu); return <button className="icon-b burger" aria-label="Markets" aria-haspopup="dialog" aria-expanded={open} onClick={() => set({ menu: true })}><Menu size={19} /></button>; };
/** The desktop sidebar, for windows too narrow to keep it on screen. */
function Drawer() {
  const open = useStore((s) => s.menu), box = useRef<HTMLDialogElement>(null), [used, setUsed] = useState(false);
  useEffect(() => { const d = box.current!; if (open) { setUsed(true); if (!d.open) d.showModal(); d.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' }); } else if (d.open) d.close(); }, [open, used]);
  useEffect(() => { const wide = matchMedia('(min-width:1361px)'), shut = () => wide.matches && set({ menu: false }); wide.addEventListener('change', shut); return () => wide.removeEventListener('change', shut); }, []);
  return <dialog ref={box} className="drawer" aria-label="Markets" onClose={() => set({ menu: false })} onClick={(e) => e.target === box.current && box.current!.close()}><header><h2>Markets</h2><button className="icon-b" aria-label="Close" onClick={() => box.current!.close()}><X size={18} /></button></header>{used && <Watch />}</dialog>;
}
function Prefs() {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), classic = useStore((s) => s.classic), review = useStore((s) => s.review), keys = useStore((s) => s.keys);
  useEffect(() => { if (!open) return; const shut = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current!.contains(e.target as Node)) { setOpen(false); if (e instanceof KeyboardEvent) box.current!.querySelector('button')!.focus(); } }; addEventListener('pointerdown', shut); addEventListener('keydown', shut); return () => { removeEventListener('pointerdown', shut); removeEventListener('keydown', shut); }; }, [open]);
  return <div className="prefs" ref={box}><button className="icon-b" aria-label="Preferences" aria-expanded={open} onClick={() => setOpen(!open)}><Settings2 size={15} /></button>
    {open && <div className="sheet" role="group" aria-label="Preferences">
      <label><span><b>Green and red</b><small>Turn off for black and white</small></span><input type="checkbox" checked={classic} onChange={(e) => prefer({ classic: e.target.checked })} /></label>
      <label><span><b>Check before placing</b><small>Read an order back to you first</small></span><input type="checkbox" checked={review} onChange={(e) => prefer({ review: e.target.checked })} /></label>
      <label><span><b>Keyboard shortcuts</b><small>L and S start an order</small></span><input type="checkbox" checked={keys} onChange={(e) => prefer({ keys: e.target.checked })} /></label>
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
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); set({ seek: !get().seek }); } else if (get().keys && !e.metaKey && !e.ctrlKey && !e.altKey && /^[ls]$/i.test(e.key) && !(e.target as HTMLElement).closest('input,select,textarea,dialog')) { e.preventDefault(); go({ view: 'trade', ticket: true, draft: { long: e.key.toLowerCase() === 'l' } }); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const View = { trade: Trade, portfolio: Portfolio, cohorts: Cohorts, traders: Traders }[view];
  return <><a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')!.focus(); }}>Skip to content</a>
    <aside className="strip" aria-label="About this page">Redesign concept by <a href="https://finrez.xyz">Finrez</a>, with a paper account. The real terminal is at <a href="https://hyperdash.com">hyperdash.com</a>.</aside>
    <header className="phone-top"><MenuButton /><Logo /><span><button className="icon-b" aria-label="Find a market" onClick={() => set({ seek: true })}><Search size={19} /></button><Prefs /></span></header>
    <Bar /><Alert /><main id="main" tabIndex={-1} key={view} data-view={view}><View /></main><Foot />
    <nav className="tabbar" aria-label="Quick links"><Glide to={view} />{PLACES.map(([v, t, I]) => <button key={v} aria-current={v === view ? 'page' : undefined} onClick={() => go({ view: v })}><I size={20} aria-hidden /><span>{t}</span>{v === 'portfolio' && hot > 0 && <b className="badge">{hot}</b>}</button>)}<button className="btn solid" onClick={() => go({ view: 'trade', ticket: true })}><Plus size={16} aria-hidden />Order</button></nav>
    <div className="note" role="status">{note && <span>{note}</span>}</div>{seek && <Seek />}<Drawer /></>;
}
