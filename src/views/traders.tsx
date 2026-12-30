import { useState } from 'react';
import { toggleCopy, useStore } from '../store';
import { Delta, usd } from '../ui';

const WHO = [
  { n: 'sharpie.hl', a: '0x4e9b…d2a6', open: 112400, lev: 3.25, used: 42.1, all: 3206415, vol: '$962.4M' },
  { n: 'silverfox.hl', a: '0x8af7…fa05', open: -38200, lev: 5.1, used: 61.8, all: 2481002, vol: '$1.21B' },
  { n: 'moonlit.desk', a: '0x50a4…8168', open: 64900, lev: 2.4, used: 28.35, all: 1318377, vol: '$544.7M' },
];
/** You set what it can spend and when it stops before copying starts. */
export function Traders() {
  const copy = useStore((s) => s.copy), cash = useStore((s) => s.cash), [at, setAt] = useState(''), [cap, setCap] = useState('2000'), [stop, setStop] = useState('10');
  return <div className="page"><header className="head"><div><h1>Follow a trader, on your terms</h1><p>Set the most you’ll spend and the loss that stops it. Then their trades become yours.</p></div></header>
    <ul className="who-l">{WHO.map((w) => { const on = copy[w.n]; return <li key={w.n} className="card" data-on={!!on}><div className="who-h"><h2>{w.n}</h2><small className="mono">{w.a}</small></div><p className="who-n"><b className="n">{usd(w.all)}</b><span>made in total</span></p>
      <dl><div><dt>Open now</dt><dd><Delta n={w.open}>{w.open > 0 ? '+' : ''}{usd(w.open)}</Delta></dd></div><div><dt>Leverage</dt><dd>{w.lev}×</dd></div><div><dt>Margin in use</dt><dd>{w.used}%</dd></div><div><dt>Traded</dt><dd>{w.vol}</dd></div></dl>
      {on ? <div className="who-a"><p>Following with up to {usd(on.cap)}. Stops at a {on.stop}% loss.</p><button className="btn" onClick={() => toggleCopy(w.n)}>Stop following</button></div>
        : at === w.n ? <form className="who-a" onSubmit={(e) => { e.preventDefault(); toggleCopy(w.n, { cap: Math.min(cash, +cap || 0), stop: +stop || 10 }); setAt(''); }}><label className="fld"><span>Spend up to</span><i className="pre">$</i><input autoFocus inputMode="numeric" value={cap} onChange={(e) => setCap(e.target.value.replace(/\D/g, ''))} /></label><label className="fld"><span>Stop at a loss of</span><input inputMode="numeric" value={stop} onChange={(e) => setStop(e.target.value.replace(/\D/g, ''))} /><i className="post">%</i></label><div className="row"><button className="btn solid" disabled={!+cap || !+stop}>Start following</button><button type="button" className="btn" onClick={() => setAt('')}>Cancel</button></div></form>
          : <div className="who-a"><button className="btn" onClick={() => setAt(w.n)} aria-label={`Follow ${w.n}`}>Follow</button></div>}</li>; })}</ul>
    <p className="fine">Sample traders from Hyperdash’s Trader Positioning page. Nobody is followed for real here.</p></div>;
}
