import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { ALGOS, big, candles, drawField, fieldY, liquidation, market, model, num, pct } from '../engine.js';
import { cancel, get, go, instant, liqOf, place, set, sliced, useStore } from '../store';
import { Canvas, Delta, Pick, Px, usd } from '../ui';
import { Positions } from './today';

type K = { t: number; o: number; h: number; l: number; c: number; v: number };
const STEPS = [['15m', '15m'], ['1h', '1h'], ['4h', '4h'], ['1d', '1D']] as const;
const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

function Chart({ m }: { m: string }) {
  const mk = market(m)!, [step, setStep] = useState<'15m' | '1h' | '4h' | '1d'>('4h'), [mode, setMode] = useState<'candles' | 'field'>('field'), [data, setData] = useState<{ rows: K[]; live: boolean } | null>(null);
  const px = useStore((s) => s.px[m]), pos = useStore((s) => s.pos).filter((p) => p.m === m), classic = useStore((s) => s.classic), ptr = useRef<{ x: number; y: number } | null>(null), t0 = useRef(0), [tip, setTip] = useState('');
  useEffect(() => { let on = true; setData(null); t0.current = 0; const pull = () => candles(mk, step, 160).then((d: any) => on && setData(d)); pull(); const id = setInterval(() => document.hidden || pull(), 60000); return () => { on = false; clearInterval(id); }; }, [mk, step]);
  const field = useMemo(() => data && model(data.rows, mk.lev, 64), [data, mk]);
  const draw = (c: CanvasRenderingContext2D, w: number, h: number, t: number) => {
    c.clearRect(0, 0, w, h); if (!data || !field) return; t0.current ||= t; const e = Math.min(1, (t - t0.current) / .9 + (t === 4 ? 1 : 0)), ease = 1 - (1 - e) ** 3, small = w < 560, axis = 62, W = w - axis, mono = css('--mono') || 'monospace';
    const live = { ...data.rows.at(-1)!, c: px }; live.h = Math.max(live.h, px); live.l = Math.min(live.l, px);
    const last = Math.min(data.rows.length, small ? 70 : 130), rows = [...data.rows.slice(-last, -1), live];
    let Y: (p: number) => number, lo: number, hi: number;
    if (mode === 'field') { const g = { ...field, px, k: [...data.rows.slice(0, -1), live] }; c.save(); drawField(c, W, h - 8, g, { t, reveal: ease, amp: ease, ptr: ptr.current, line: 1.75 }); c.restore(); Y = (p) => fieldY(g, h - 8, p); lo = g.lo; hi = g.hi; }
    else {
      lo = Math.min(...rows.map((k) => k.l)); hi = Math.max(...rows.map((k) => k.h)); const pad = (hi - lo) * .08; lo -= pad; hi += pad; const H = h - 26, vol = Math.max(...rows.map((k) => k.v)), bw = W / rows.length; Y = (p) => 10 + (hi - p) / (hi - lo) * (H - 70);
      const up = css('--up'), down = css('--down');
      rows.forEach((k, i) => { if (i / rows.length > ease) return; const x = i * bw + bw / 2, b = Math.max(1, bw * .62), g = k.c >= k.o, y0 = Y(Math.max(k.o, k.c)), y1 = Y(Math.min(k.o, k.c)); c.strokeStyle = c.fillStyle = g ? up : down; c.lineWidth = 1; c.beginPath(); c.moveTo(x, Y(k.h)); c.lineTo(x, y0); c.moveTo(x, y1); c.lineTo(x, Y(k.l)); c.stroke(); if (g || classic) c.fillRect(x - b / 2, y0, b, Math.max(1, y1 - y0)); else c.strokeRect(x - b / 2 + .5, y0 + .5, b - 1, Math.max(1, y1 - y0 - 1)); c.globalAlpha = g ? .34 : .2; c.fillRect(x - b / 2, H - k.v / vol * 46, b, k.v / vol * 46); c.globalAlpha = 1; });
      c.fillStyle = '#a3a3a8'; c.font = `12px ${mono}`; c.textAlign = 'center'; const every = Math.ceil(rows.length / (small ? 3 : 6)); rows.forEach((k, i) => { if (i % every === Math.floor(every / 2)) c.fillText(new Date(k.t).toLocaleString('en-US', step === '15m' || step === '1h' ? { month: 'short', day: 'numeric', hour: 'numeric' } : { month: 'short', day: 'numeric' }), i * bw + bw / 2, h - 6); });
      c.setLineDash([2, 5]); c.strokeStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(0, Y(px)); c.lineTo(W, Y(px)); c.stroke(); c.setLineDash([]);
    }
    // Price scale, then your own lines on top of it
    c.font = `12px ${mono}`; c.textAlign = 'left'; const raw = (hi - lo) / 7, mag = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 5, 10].map((x) => x * mag).find((x) => x >= raw)!;
    c.fillStyle = '#a3a3a8'; for (let p = Math.ceil(lo / st) * st; p < hi; p += st) { const y = Y(p); if (y > 12 && y < h - 30 && Math.abs(y - Y(px)) > 16) c.fillText(num(p, st < 1 ? mk.dp : Math.min(mk.dp, 1)), W + 8, y + 4); }
    const tag = (p: number, text: string, red: boolean) => { const y = Y(p); if (y < 4 || y > h - 8) return; c.setLineDash([5, 4]); c.strokeStyle = red ? '#ff401a' : 'rgba(255,255,255,.6)'; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); c.setLineDash([]); c.font = '500 12px Figtree, sans-serif'; const tw = c.measureText(text).width + 14; c.fillStyle = red ? '#ff401a' : '#2a2a2d'; c.beginPath(); c.roundRect(8, y - 10, tw, 20, 5); c.fill(); c.fillStyle = red ? '#140502' : '#ededee'; c.fillText(text, 15, y + 4.5); };
    for (const p of pos) { tag(p.entry, `${p.long ? 'Long' : 'Short'} from ${num(p.entry, mk.dp)}`, false); tag(liqOf(p), `Liquidated at ${num(liqOf(p), mk.dp)}`, true); }
    c.font = `500 12px ${mono}`; c.fillStyle = '#ededee'; c.beginPath(); c.roundRect(W + 2, Y(px) - 10, axis - 3, 20, 5); c.fill(); c.fillStyle = '#0a0a0b'; c.fillText(num(px, mk.dp), W + 7, Y(px) + 4);
    if (ptr.current && ptr.current.x < W) { const { x, y } = ptr.current; c.strokeStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); const p = lo + (hi - lo) * ((Y(lo) - y) / (Y(lo) - Y(hi))), heat = field.heat(p); const next = mode === 'field' ? `${num(p, mk.dp)}, ${pct((p / px - 1) * 100, 1)}. ${heat > .75 ? 'Heavy' : heat > .3 ? 'Some' : 'Little'} leverage breaks here` : (() => { const k = rows[Math.min(rows.length - 1, Math.floor(x / W * rows.length))]; return `Open ${num(k.o, mk.dp)}  High ${num(k.h, mk.dp)}  Low ${num(k.l, mk.dp)}  Close ${num(k.c, mk.dp)}`; })(); if (next !== tip) queueMicrotask(() => setTip(next)); }
  };
  const say = field && [field.above && `Shorts pile up near ${num(field.above.price, mk.dp)}`, field.below && `longs near ${num(field.below.price, mk.dp)}`].filter(Boolean).join(', ');
  return <section className="chart" aria-label={`${mk.name} chart`}>
    <div className="bar2"><Pick label="Chart type" on={mode} set={setMode} of={[['field', 'Liquidations'], ['candles', 'Candles']]} /><Pick label="Time frame" on={step} set={(s) => setStep(s)} of={STEPS} /><p className="tip">{tip || (mode === 'field' ? say : `${mk.name}, ${data?.live ? 'live' : 'sample'} candles`)}</p></div>
    <div className="plot" onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); ptr.current = { x: e.clientX - b.left, y: e.clientY - b.top }; }} onPointerLeave={() => { ptr.current = null; setTip(''); }}>{!data && <span className="wait" aria-label="Loading the chart"><i /><i /><i /><i /><i /></span>}<Canvas role="img" aria-label={`${mk.name} price${say ? `. ${say}.` : ''}`} draw={draw} /></div>
    {mode === 'field' && <p className="fine">Each line is a price. It rises where leverage would be liquidated and turns red where most of it would. Estimated from {data?.live ? 'live' : 'sample'} volume at common leverage.</p>}
  </section>;
}

function Book({ m }: { m: string }) {
  const book = useStore((s) => s.book), mk = market(m)!, px = useStore((s) => s.px[m]), n = 9;
  if (!book) return <section className="book" aria-label="Order book"><h2>Order book</h2><p className="dim pad">Opening the book</p></section>;
  const side = (rows: number[][]) => { let t = 0; return rows.slice(0, n).map(([p, s]) => ({ p, s: s * p, t: t += s * p })); }, asks = side(book.asks), bids = side(book.bids), max = Math.max(asks.at(-1)?.t ?? 1, bids.at(-1)?.t ?? 1), share = (bids.at(-1)?.t ?? 0) / ((bids.at(-1)?.t ?? 0) + (asks.at(-1)?.t ?? 1)) * 100, gap = (asks[0]?.p ?? 0) - (bids[0]?.p ?? 0);
  const Row = ({ r, bid }: { r: { p: number; s: number; t: number }; bid: boolean }) => <tr data-bid={bid} style={{ '--f': `${r.t / max * 100}%` } as React.CSSProperties}><td>{num(r.p, mk.dp)}</td><td>{big(r.s).slice(1)}</td><td>{big(r.t).slice(1)}</td></tr>;
  return <section className="book" aria-label="Order book"><h2>Order book</h2><table><thead><tr><th>Price</th><th>Size, $</th><th>Total, $</th></tr></thead><tbody>{[...asks].reverse().map((r, i) => <Row key={`a${i}`} r={r} bid={false} />)}</tbody><tbody className="mid"><tr><td>{num(px, mk.dp)}</td><td colSpan={2}>Spread {num(Math.max(0, gap), mk.dp)}</td></tr></tbody><tbody>{bids.map((r, i) => <Row key={`b${i}`} r={r} bid />)}</tbody></table>
    <p className="lean" style={{ '--b': `${share}%` } as React.CSSProperties}><span>{share.toFixed(0)}% buyers</span><i aria-hidden /><span>{(100 - share).toFixed(0)}% sellers</span></p></section>;
}

function Ticket({ m }: { m: string }) {
  const mk = market(m)!, px = useStore((s) => s.px[m]), cash = useStore((s) => s.cash), review = useStore((s) => s.review), open = useStore((s) => s.ticket);
  const [long, setLong] = useState(true), [kind, setKind] = useState('Market'), [size, setSize] = useState('5000'), [lev, setLev] = useState(Math.min(5, mk.lev)), [at, setAt] = useState(''), [mins, setMins] = useState('30'), [check, setCheck] = useState(false), box = useRef<HTMLElement>(null);
  useEffect(() => { setLev((l) => Math.min(l, mk.lev)); setAt(''); setCheck(false); }, [mk]);
  useEffect(() => { setCheck(false); }, [long, kind, size, lev, at, mins]);
  useEffect(() => { if (open && innerWidth <= 980) { box.current?.querySelector<HTMLElement>('.shut')?.focus(); const k = (e: KeyboardEvent) => e.key === 'Escape' && get().ticket && set({ ticket: false }); addEventListener('keydown', k); return () => removeEventListener('keydown', k); } }, [open]);
  const timed = sliced(kind), priced = !timed && !instant(kind), usdSize = +size.replace(/[^\d.]/g, '') || 0, entry = priced && +at ? +at : px, cost = usdSize / lev, liq = liquidation(entry, lev, long, mk.lev), away = Math.abs(liq / entry - 1) * 100, say = ALGOS.find(([k]) => k === kind)![1];
  const no = !usdSize ? 'Enter a size' : cost > cash ? `You need ${usd(cost)} and have ${usd(cash)} free` : priced && !+at ? `Enter a price for the ${kind.toLowerCase()}` : timed && !(+mins > 0) ? 'Enter how long it should run' : '';
  const send = () => { place({ m, long, size: usdSize, lev, kind, px: priced ? +at : undefined, mins: Math.max(1, +mins) }); setCheck(false); set({ ticket: false }); }, side = long ? 'Long' : 'Short';
  return <section className="ticket" data-open={open} ref={box} aria-label="New order"><header><h2>New order in {m}</h2><button className="icon-b shut" aria-label="Close the order" onClick={() => set({ ticket: false })}><X size={18} /></button></header>
    <div className="sides" role="group" aria-label="Direction"><button aria-pressed={long} onClick={() => setLong(true)}><ArrowUp size={15} aria-hidden />Long</button><button aria-pressed={!long} onClick={() => setLong(false)}><ArrowDown size={15} aria-hidden />Short</button></div>
    <label className="fld"><span>Order type</span><select value={kind} onChange={(e) => { setKind(e.target.value); if (!sliced(e.target.value) && !instant(e.target.value)) setAt(px.toFixed(mk.dp)); }}>{['Market', 'Limit', 'Conditional', 'Advanced'].map((g) => <optgroup key={g} label={g}>{ALGOS.filter((a) => a[2] === g).map(([k]) => <option key={k}>{k}</option>)}</optgroup>)}</select><small>{say}</small></label>
    <label className="fld"><span>Size</span><i className="pre">$</i><input inputMode="decimal" value={size} onChange={(e) => setSize(e.target.value.replace(/[^\d.]/g, ''))} /></label>
    <div className="parts" role="group" aria-label="Share of free cash">{[10, 25, 50, 100].map((p) => <button key={p} onClick={() => setSize(String(Math.floor(cash * p / 100 * lev)))}>{p}%</button>)}</div>
    {priced && <label className="fld"><span>Price</span><i className="pre">$</i><input inputMode="decimal" value={at} onChange={(e) => setAt(e.target.value.replace(/[^\d.]/g, ''))} /></label>}
    {timed && <label className="fld"><span>Run for</span><input inputMode="numeric" value={mins} onChange={(e) => setMins(e.target.value.replace(/\D/g, ''))} /><i className="post">minutes</i></label>}
    <label className="lev"><span>Leverage <b className="n">{lev}×</b></span><input type="range" min={1} max={mk.lev} value={lev} onChange={(e) => setLev(+e.target.value)} style={{ '--p': `${(lev - 1) / (mk.lev - 1) * 100}%` } as React.CSSProperties} /></label>
    <div className="line-w" data-long={long} data-red={away < 5}><div className="reach" aria-hidden><i style={{ '--d': `${Math.min(100, away / 40 * 100)}%` } as React.CSSProperties} /></div><p><span>You’d be liquidated at</span><b className="n">{lev === 1 && long ? 'Never' : num(liq, mk.dp)}</b><small>{lev === 1 && long ? 'A 1× long has no liquidation price' : `${away.toFixed(1)}% ${long ? 'below' : 'above'} ${priced ? 'your price' : 'the price now'}`}</small></p></div>
    {check ? <div className="check" role="group" aria-label="Check your order"><p>{side} {usd(usdSize)} of {mk.name} at {lev}×{timed ? `, spread over ${mins} minutes` : priced ? `, when it reaches ${at}` : ', now'}. It uses {usd(cost)} of your cash, and that’s the most you can lose.</p><button className="btn solid" autoFocus onClick={send}>Place paper order</button><button className="btn" onClick={() => setCheck(false)}>Change it</button></div>
      : <button className="btn solid big" disabled={!!no} onClick={() => review ? setCheck(true) : send()}>{no || `${review ? 'Check' : 'Place'} ${side.toLowerCase()}`}</button>}
    <dl><div><dt>Uses</dt><dd className="n">{usd(cost)}</dd></div><div><dt>Free cash</dt><dd className="n">{usd(cash)}</dd></div></dl>
  </section>;
}

export function Trade() {
  const m = useStore((s) => s.mkt), mk = market(m)!, ctx = useStore((s) => s.ctx[m]), px = useStore((s) => s.px[m]), orders = useStore((s) => s.orders).filter((o) => o.m === m), open = useStore((s) => s.ticket), d = ctx ? (px / ctx.prev - 1) * 100 : 0;
  const [tab, setTab] = useState<'here' | 'all'>('here');
  return <div className="trade"><header className="mk"><button className="mk-b" onClick={() => set({ seek: true })} aria-label={`${mk.name}. Change market`}><h1>{m}</h1><span>{mk.name}</span></button><p className="mk-px"><Px m={m} />{ctx && <Delta n={d}>{pct(d)} today</Delta>}</p>
    {ctx && <dl><div><dt>Volume today</dt><dd>{big(ctx.vol)}</dd></div><div><dt>Open interest</dt><dd>{big(ctx.oi)}</dd></div><div><dt>Funding, hourly</dt><dd>{pct(ctx.fund * 100, 4)}</dd></div></dl>}</header>
    <Chart key={m} m={m} /><Book m={m} /><Ticket m={m} />{open && <div className="scrim" onClick={() => set({ ticket: false })} />}
    <section className="under"><div className="bar2"><Pick label="Which positions" on={tab} set={setTab} of={[['here', m], ['all', 'All positions']]} /></div><Positions only={tab === 'here' ? m : undefined} />
      {orders.map((o) => <p className="o-row" key={o.id}><span><b>{o.kind}</b> {o.long ? 'long' : 'short'} {usd(o.size)}{o.px ? ` at ${o.px}` : `, ${Math.round(o.done * 100)}% filled`}</span><button className="btn line" onClick={() => cancel(o)}>Stop</button></p>)}</section></div>;
}
