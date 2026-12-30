import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, CandlestickChart, Menu, Plus, Search, Settings2, UserRound, UsersRound, Scale, Wallet, X } from 'lucide-react';
import { MARKETS, big, pct } from './engine.js';
import { get, go, prefer, risky, set, useStore, type Blot, type View } from './store';
import { Delta, Glide, Logo, Pick, Px, usd } from './ui';
import { Alert, Portfolio, useAccount } from './views/portfolio';
import { Trade } from './views/trade';
import { Cohorts } from './views/cohorts';
import { Traders } from './views/traders';
import { Avatar, Profile, Settings } from './views/you';

const PLACES: [View, string, typeof Scale][] = [['trade', 'Trade', CandlestickChart], ['portfolio', 'Portfolio', Wallet], ['cohorts', 'Cohorts', Scale], ['traders', 'Follow', UsersRound]];
const YOU: [View, string, typeof Scale][] = [['profile', 'Profile', UserRound], ['settings', 'Settings', Settings2]];
const useRisk = () => { const pos = useStore((s) => s.pos); useStore((s) => s.px); useStore((s) => s.warn); return pos.filter(risky).length; };

function Bar() {
  const view = useStore((s) => s.view), hot = useRisk(), a = useAccount();
  return <header className="bar"><a className="logo" href="#trade" onClick={(e) => { e.preventDefault(); go({ view: 'trade' }); }}><Logo /></a>
    <nav className="nav" aria-label="Main"><Glide to={view} />{PLACES.map(([v, t]) => <button key={v} aria-current={v === view ? 'page' : undefined} onClick={() => go({ view: v })}>{t}{v === 'portfolio' && hot > 0 && <b className="badge" key={hot}>{hot}<span className="sr"> near liquidation</span></b>}</button>)}</nav>
    <button className="seek" onClick={() => set({ seek: true })}><Search size={14} aria-hidden /><span>Find a market</span><kbd>⌘K</kbd></button>
    <dl className="acct"><div><dt>Free</dt><dd>{usd(a.cash)}</dd></div><div><dt>Value</dt><dd>{usd(a.total)}</dd></div></dl><Prefs /><button className="face" aria-label="Profile" aria-current={view === 'profile' ? 'page' : undefined} onClick={() => go({ view: 'profile' })}><Avatar /></button></header>;
}
const Foot = () => { const feed = useStore((s) => s.feed); return <footer className="foot"><p className="feed" data-on={feed === 'live'}><i aria-hidden />{feed === 'live' ? 'Live from Hyperliquid' : feed === 'connecting' ? 'Connecting' : 'Offline, using sample prices'}</p><p>Paper account</p><p className="keys"><kbd>L</kbd> Long <kbd>S</kbd> Short <kbd>⌘K</kbd> Markets</p></footer>; };
const MenuButton = () => { const open = useStore((s) => s.menu); return <button className="icon-b burger" aria-label="Menu" aria-haspopup="dialog" aria-expanded={open} onClick={() => set({ menu: true })}><Menu size={20} /></button>; };
const HELP = [['Docs', 'https://docs.hyperdash.com/data-api/overview'], ['Questions', 'https://hyperdash.com/faq'], ['Contact support', 'https://hyperdash.com/contact']];
/** On phones: your account, everywhere you can go, and your settings. */
function Drawer() {
  const open = useStore((s) => s.menu), view = useStore((s) => s.view), blot = useStore((s) => s.blot), np = useStore((s) => s.pos.length), no = useStore((s) => s.orders.length), nf = useStore((s) => Object.keys(s.copy).length), a = useAccount(), hot = useRisk(), box = useRef<HTMLDialogElement>(null), use = a.used / a.total * 100;
  useEffect(() => { const d = box.current!; if (open && !d.open) { d.showModal(); d.focus(); } if (!open && d.open) d.close(); }, [open]);
  useEffect(() => { const wide = matchMedia('(min-width:981px)'), shut = () => wide.matches && set({ menu: false }); wide.addEventListener('change', shut); return () => wide.removeEventListener('change', shut); }, []);
  const sub = (b: Blot, t: string, n?: number) => <button key={b} className="sub" aria-current={view === 'portfolio' && blot === b ? 'page' : undefined} onClick={() => go({ view: 'portfolio', blot: b })}>{t}{!!n && <em>{n}</em>}</button>;
  return <dialog ref={box} className="drawer" tabIndex={-1} aria-label="Menu" onClose={() => set({ menu: false })} onClick={(e) => e.target === box.current && box.current!.close()}>
    <header><Logo /><button className="icon-b" aria-label="Close menu" onClick={() => box.current!.close()}><X size={19} /></button></header>
    <div className="d-in"><section className="me" aria-label="Your account"><p><span>Paper account</span><b>{usd(a.total)}</b></p><Delta n={a.open}>{a.open >= 0 ? '+' : ''}{usd(a.open)} open</Delta><i aria-hidden><b style={{ width: `${Math.min(100, use)}%` }} /></i><dl><div><dt>Free cash</dt><dd>{usd(a.cash)}</dd></div><div><dt>Margin in use</dt><dd>{Math.round(use)}%</dd></div></dl></section>
      <nav aria-label="Screens">{PLACES.map(([v, t, I]) => <div key={v}><button data-in={v === 'portfolio' && v === view || undefined} aria-current={v === view && v !== 'portfolio' ? 'page' : undefined} onClick={() => go({ view: v })}><I size={18} aria-hidden />{t}{v === 'portfolio' && hot > 0 && <b className="badge" key={hot}>{hot}<span className="sr"> near liquidation</span></b>}{v === 'traders' && nf > 0 && <em>{nf}</em>}</button>{v === 'portfolio' && <div className="subs">{sub('positions', 'Positions', np)}{sub('orders', 'Open orders', no)}{sub('history', 'History')}</div>}</div>)}</nav>
      <nav className="you" aria-label="You">{YOU.map(([v, t, I]) => <button key={v} aria-current={v === view ? 'page' : undefined} onClick={() => go({ view: v })}><I size={18} aria-hidden />{t}</button>)}</nav>
      <section aria-label="Help"><h2>Help</h2>{HELP.map(([t, h]) => <a key={t} href={h} target="_blank" rel="noreferrer">{t}<ArrowUpRight size={15} aria-hidden /><span className="sr"> (opens hyperdash.com in a new tab)</span></a>)}</section></div></dialog>;
}
const PREFS = [['classic', 'Green and red', 'Turn off for black and white'], ['review', 'Check before placing', 'Read an order back to you first'], ['keys', 'Keyboard shortcuts', 'L and S start an order']] as const;
function PrefList({ done }: { done: () => void }) {
  const on = { classic: useStore((s) => s.classic), review: useStore((s) => s.review), keys: useStore((s) => s.keys) };
  return <div className="prefl">{PREFS.map(([k, t, d]) => <label key={k} data-k={k}><span><b>{t}</b><small>{d}</small></span><input className="sw" type="checkbox" role="switch" checked={on[k]} onChange={(e) => prefer({ [k]: e.target.checked })} /></label>)}<button className="btn line" onClick={() => { go({ view: 'settings' }); done(); }}>All settings</button></div>;
}
/** Short messages. They leave the way they came. */
function Note() {
  const note = useStore((s) => s.note), [last, setLast] = useState(''), text = note || last;
  useEffect(() => { if (note) { setLast(note); return; } const id = setTimeout(() => setLast(''), 240); return () => clearTimeout(id); }, [note]);
  return <div className="note" role="status">{text && <span key={text} data-out={!note}>{text}</span>}</div>;
}
function Prefs() {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!open) return; const shut = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current!.contains(e.target as Node)) { setOpen(false); if (e instanceof KeyboardEvent) box.current!.querySelector('button')!.focus(); } }; addEventListener('pointerdown', shut); addEventListener('keydown', shut); return () => { removeEventListener('pointerdown', shut); removeEventListener('keydown', shut); }; }, [open]);
  return <div className="prefs" ref={box}><button className="icon-b" aria-label="Preferences" aria-expanded={open} onClick={() => setOpen(!open)}><Settings2 size={15} /></button>{open && <div className="sheet" role="group" aria-label="Preferences"><PrefList done={() => setOpen(false)} /></div>}</div>;
}
/** The market list: search, filter by kind, and see price, volume and the day's move. */
function Seek() {
  const box = useRef<HTMLDialogElement>(null), [q, setQ] = useState(''), [at, setAt] = useState(0), [cls, setCls] = useState('All'), ctx = useStore((s) => s.ctx), px = useStore((s) => s.px);
  const found = useMemo(() => { const s = q.trim().toLowerCase(); return MARKETS.filter((m) => (cls === 'All' || m.cls === cls) && (!s || `${m.id} ${m.name} ${m.cls}`.toLowerCase().includes(s))); }, [q, cls]);
  useEffect(() => { box.current!.showModal(); }, []);
  const take = (m?: { id: string }) => { if (m) { box.current!.close(); go({ view: 'trade', mkt: m.id }); } };
  return <dialog ref={box} className="find" aria-label="Find a market" onClose={() => set({ seek: false })} onClick={(e) => e.target === box.current && box.current!.close()}>
    <div className="find-in"><Search size={16} aria-hidden /><input autoFocus value={q} placeholder="S&P, gold, bitcoin…" aria-label="Find a market" role="combobox" aria-expanded="true" aria-controls="found" aria-activedescendant={found[at] ? `f-${found[at].id}` : undefined} onChange={(e) => { setQ(e.target.value); setAt(0); }}
      onKeyDown={(e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = (at + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length; setAt(n); document.getElementById(`f-${found[n]?.id}`)?.scrollIntoView({ block: 'nearest' }); } if (e.key === 'Enter') take(found[at]); }} /></div>
    <Pick label="Kind of market" on={cls} set={(c) => { setCls(c); setAt(0); }} of={[['All', 'All'], ['Equities', 'Equities'], ['Commodities', 'Commodities'], ['FX', 'FX'], ['Crypto', 'Crypto']]} />
    <ul id="found" role="listbox" aria-label="Markets">{found.map((m, i) => <li key={m.id} id={`f-${m.id}`} role="option" aria-selected={i === at} onPointerMove={() => setAt(i)} onClick={() => take(m)}><b>{m.id}</b><Px m={m.id} /><small>{m.name}{ctx[m.id] && <> · {big(ctx[m.id].vol)}</>}</small>{ctx[m.id]?.prev ? <Delta n={px[m.id] / ctx[m.id].prev - 1}>{pct((px[m.id] / ctx[m.id].prev - 1) * 100)}</Delta> : <span />}</li>)}</ul>
    {!found.length && <p className="dim">Nothing here by that name. This concept carries {MARKETS.length} of Hyperdash’s 600+ markets.</p>}
  </dialog>;
}
export function App() {
  const view = useStore((s) => s.view), classic = useStore((s) => s.classic), ready = useStore((s) => s.ready), seek = useStore((s) => s.seek), hot = useRisk();
  useEffect(() => { document.documentElement.dataset.classic = String(classic); }, [classic]);
  useEffect(() => { document.documentElement.dataset.wait = String(!ready); }, [ready]);
  useEffect(() => { document.title = `${[...PLACES, ...YOU].find(([v]) => v === view)![1]} | Hyperdash redesign concept by Finrez`; }, [view]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); set({ seek: !get().seek }); } else if (get().keys && !e.metaKey && !e.ctrlKey && !e.altKey && /^[ls]$/i.test(e.key) && !(e.target as HTMLElement).closest('input,select,textarea,dialog')) { e.preventDefault(); go({ view: 'trade', ticket: true, draft: { long: e.key.toLowerCase() === 'l' } }); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const View = { trade: Trade, portfolio: Portfolio, cohorts: Cohorts, traders: Traders, profile: Profile, settings: Settings }[view];
  return <><a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')!.focus(); }}>Skip to content</a>
    <aside className="strip" aria-label="About this page">Redesign concept by <a href="https://finrez.xyz">Finrez</a>, with a paper account. The real terminal is at <a href="https://hyperdash.com">hyperdash.com</a>.</aside>
    <header className="phone-top"><MenuButton /><Logo /><span><button className="icon-b" aria-label="Find a market" onClick={() => set({ seek: true })}><Search size={19} /></button></span></header>
    <Bar /><Alert /><main id="main" tabIndex={-1} key={view} data-view={view}><View /></main><Foot />
    <nav className="tabbar" aria-label="Quick links"><Glide to={view} />{PLACES.map(([v, t, I]) => <button key={v} aria-current={v === view ? 'page' : undefined} onClick={() => go({ view: v })}><I size={20} aria-hidden /><span>{t}</span>{v === 'portfolio' && hot > 0 && <b className="badge" key={hot}>{hot}</b>}</button>)}<button className="btn solid" onClick={() => go({ view: 'trade', ticket: true })}><Plus size={16} aria-hidden />Order</button></nav>
    <Note />{seek && <Seek />}<Drawer /></>;
}
