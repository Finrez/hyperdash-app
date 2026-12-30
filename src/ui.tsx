import { useEffect, useLayoutEffect, useRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { LOGO, market, num } from './engine.js';
import { useStore } from './store';

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const Logo = ({ h = 13 }: { h?: number }) => <svg viewBox="0 0 145 16" height={h} width={h * 145 / 16} role="img" aria-label="Hyperdash"><path d={LOGO} fill="currentColor" fillRule="evenodd" /><path className="block" d="M133 0h12v16h-12z" /></svg>;
/** A price tints for a moment when it moves, then settles. The number itself is never held back. */
export const Px = ({ m, v }: { m: string; v?: number }) => {
  const p = useStore((s) => s.px[m]), el = useRef<HTMLSpanElement>(null), was = useRef({ m, p, at: 0 });
  useEffect(() => { const w = was.current, now = performance.now(), d = p - w.p, same = w.m === m; was.current = { m, p, at: w.at }; if (v !== undefined || !same || !d || now - w.at < 900 || document.hidden || still()) return; was.current.at = now; const color = `var(--${d > 0 ? 'up' : 'down'})`; el.current!.animate([{ color }, { color, offset: .3 }, {}], { duration: 800, easing: 'ease-out' }); }, [m, p, v]);
  return <span className="n" ref={el}>{num(v ?? p, market(m)!.dp)}</span>;
};
export const usd = (n: number, dp = 0) => `${n < 0 ? '−' : ''}$${num(Math.abs(n), dp)}`;
/** Gains are bright and carry a plus. Losses are quiet and carry a minus. Classic colors turn them green and red. */
export const Delta = ({ n, children }: { n: number; children: ReactNode }) => <span className="n delta" data-up={n >= 0}>{children}</span>;

/** A canvas that keeps itself sized, sharp and asleep while nobody can see it. */
export function Canvas({ draw, fps = 30, className, ...rest }: { draw: (c: CanvasRenderingContext2D, w: number, h: number, t: number) => void; fps?: number } & ComponentPropsWithoutRef<'canvas'>) {
  const el = useRef<HTMLCanvasElement>(null), fn = useRef(draw); fn.current = draw;
  useEffect(() => {
    const cv = el.current!, c = cv.getContext('2d')!; let w = 0, h = 0, id = 0, last = 0, seen = true; const calm = still();
    const paint = (now: number) => { const k = Math.min(2, devicePixelRatio || 1); c.setTransform(k, 0, 0, k, 0, 0); if (w && h) fn.current(c, w, h, calm ? 4 : now / 1000); };
    const size = new ResizeObserver(([e]) => { w = Math.round(e.contentRect.width); h = Math.round(e.contentRect.height); const k = Math.min(2, devicePixelRatio || 1); cv.width = w * k; cv.height = h * k; paint(performance.now()); });
    const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    size.observe(cv); eye.observe(cv);
    const loop = (now: number) => { id = requestAnimationFrame(loop); if (!seen || document.hidden || now - last < 1000 / (calm ? 2 : fps)) return; last = now; paint(now); };
    id = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(id); size.disconnect(); eye.disconnect(); };
  }, [fps]);
  return <canvas ref={el} className={className} {...rest} />;
}
/** One piece of glass that travels to whichever sibling is selected. The edge in front moves faster, so it stretches as it goes. */
export function Glide({ to }: { to: unknown }) {
  const el = useRef<HTMLElement>(null), was = useRef<{ l: number; r: number } | null>(null);
  useLayoutEffect(() => {
    const me = el.current!, box = me.parentElement!;
    const place = () => {
      const on = box.querySelector<HTMLElement>(':scope > :is([aria-current], [aria-pressed=true], [aria-selected=true])'); me.hidden = !on || !box.clientWidth; if (me.hidden) { was.current = null; return; }
      const l = on!.offsetLeft, r = box.clientWidth - l - on!.offsetWidth, p = was.current; if (p && p.l === l && p.r === r) return;
      me.dataset.go = !p ? 'set' : l > p.l ? 'right' : 'left'; Object.assign(me.style, { left: `${l}px`, right: `${r}px`, top: `${on!.offsetTop}px`, height: `${on!.offsetHeight}px` }); was.current = { l, r };
    };
    place(); const o = new ResizeObserver(place); o.observe(box); [...box.children].forEach((c) => c !== me && o.observe(c)); return () => o.disconnect();
  }, [to]);
  return <i className="glide" ref={el} aria-hidden />;
}
export const Pick = <T extends string>({ of, on, set, label }: { of: readonly (readonly [T, ReactNode])[]; on: T; set: (v: T) => void; label: string }) => <div className="pick" role="group" aria-label={label}><Glide to={on} />{of.map(([v, t]) => <button key={v} aria-pressed={v === on} onClick={() => set(v)}>{t}</button>)}</div>;
