import { useState } from 'react';
import { go, liqOf, prefer, reset, risky, say, toggleCopy, useStore } from '../store';
import { Delta, Pick, usd } from '../ui';
import { History, useAccount } from './portfolio';

const initials = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'PT';
export const Avatar = () => { const n = useStore((s) => s.name); return <span className="av" aria-hidden>{initials(n)}</span>; };

export function Profile() {
  const saved = useStore((s) => s.name), copy = useStore((s) => s.copy), np = useStore((s) => s.pos.length), a = useAccount(), [name, setName] = useState(saved), list = Object.entries(copy);
  return <div className="page narrow"><header className="head"><h1>{saved || 'Paper trader'}</h1></header>
    <section className="card" aria-label="Your name"><div className="who"><Avatar /><form onSubmit={(e) => { e.preventDefault(); prefer({ name: name.trim() }); say('Name saved'); }}><label className="fld"><span>Name</span><input value={name} maxLength={32} placeholder="Paper trader" autoComplete="off" onChange={(e) => setName(e.target.value)} /></label><button className="btn solid" disabled={name.trim() === saved}>Save</button></form></div><p className="fine">A paper account, saved only in this browser.</p></section>
    <dl className="stats four"><div><dt>Account value</dt><dd>{usd(a.total)}</dd></div><div><dt>Unrealized</dt><dd><Delta n={a.open}>{a.open >= 0 ? '+' : ''}{usd(a.open)}</Delta></dd></div><div><dt>Free cash</dt><dd>{usd(a.cash)}</dd></div><div><dt>Positions</dt><dd>{np}</dd></div></dl>
    <section className="card"><h2>Following</h2>{list.length ? <ul className="fol">{list.map(([n, r]) => <li key={n}><span><b>{n}</b><small>Up to {usd(r.cap)}, stops at a {r.stop}% loss</small></span><button className="btn line" onClick={() => toggleCopy(n)} aria-label={`Stop following ${n}`}>Stop</button></li>)}</ul> : <><p className="dim">You aren’t following anyone yet.</p><button className="btn" style={{ marginTop: 12 }} onClick={() => go({ view: 'traders' })}>Find someone to follow</button></>}</section>
    <section className="card"><h2>Activity</h2><History /></section></div>;
}

const Switch = ({ k, t, d }: { k: 'classic' | 'review' | 'keys'; t: string; d: string }) => { const on = useStore((s) => s[k]); return <label className="opt" data-k={k}><span><b>{t}</b><small>{d}</small></span><input className="sw" type="checkbox" role="switch" checked={on} onChange={(e) => prefer({ [k]: e.target.checked })} /></label>; };
export function Settings() {
  const warn = useStore((s) => s.warn), lev = useStore((s) => s.lev), size = useStore((s) => s.size), pos = useStore((s) => s.pos), [sure, setSure] = useState(false), hot = pos.filter((p) => liqOf(p) && risky(p)).length; useStore((s) => s.px);
  return <div className="page narrow"><header className="head"><h1>Settings</h1></header>
    <section className="card"><h2>Orders</h2><Switch k="review" t="Check before placing" d="Read an order back to you first" />
      <div className="opt stack"><span><b id="s-size">Starting size</b><small>What a new order begins with</small></span><span className="fld"><i className="pre">$</i><input inputMode="numeric" aria-labelledby="s-size" value={size || ''} onChange={(e) => prefer({ size: +e.target.value.replace(/\D/g, '') })} /></span></div>
      <div className="opt stack"><span><b>Starting leverage</b><small>Lowered where a market allows less</small></span><Pick label="Starting leverage" on={String(lev)} set={(v) => prefer({ lev: +v })} of={[['1', '1×'], ['2', '2×'], ['5', '5×'], ['10', '10×'], ['20', '20×']]} /></div><Switch k="keys" t="Keyboard shortcuts" d="L and S start an order" /></section>
    <section className="card"><h2>Liquidation warning</h2><div className="opt stack"><span><b>Warn me within</b><small>{hot ? `${hot} of ${pos.length} positions ${hot === 1 ? 'is' : 'are'} inside this now` : 'No position is inside this now'}</small></span><Pick label="Warn me within" on={String(warn)} set={(v) => prefer({ warn: +v })} of={[['3', '3%'], ['5', '5%'], ['10', '10%'], ['25', '25%']]} /></div></section>
    <section className="card"><h2>Display</h2><Switch k="classic" t="Green and red" d="Turn off for black and white" /></section>
    <section className="card"><h2>Paper account</h2><div className="opt stack"><span><b>Start over</b><small>{sure ? 'Your positions, orders and history will be cleared.' : 'Back to the sample positions and $25,000 of free cash'}</small></span>{sure ? <span className="row"><button className="btn hot" autoFocus onClick={() => { reset(); setSure(false); }}>Clear and start over</button><button className="btn line" onClick={() => setSure(false)}>Keep it</button></span> : <button className="btn" onClick={() => setSure(true)}>Reset</button>}</div></section></div>;
}
