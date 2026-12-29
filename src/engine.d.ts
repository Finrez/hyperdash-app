export type Market = { id: string; coin: string; name: string; cls: string; lev: number; px: number; dp: number };
export type Candle = { t: number; o: number; h: number; l: number; c: number; v: number };
export type Ctx = { px: number; prev: number; vol: number; oi: number; fund: number };
export type Pile = { price: number; heat: number; away: number } | null;
export type Model = { k: Candle[]; D: Float32Array; now: Float32Array; rows: number; lo: number; hi: number; step: number; px: number; above: Pile; below: Pile; heat: (p: number) => number };
export const MARKETS: Market[]; export const market: (id: string) => Market | undefined;
export const num: (n: number, dp?: number) => string; export const big: (n: number) => string; export const pct: (n: number, dp?: number) => string;
export const liquidation: (entry: number, lev: number, long: boolean, max: number) => number;
export function sample(m: Market, step?: string, n?: number): Candle[]; export function candles(m: Market, step?: string, n?: number): Promise<{ live: boolean; rows: Candle[] }>; export function contexts(): Promise<Record<string, Ctx>>;
export class Feed { constructor(on: { onPx: (up: Record<string, number>) => void; onBook: (b: { bids: number[][]; asks: number[][] }) => void; onState: (s: 'live' | 'sample') => void }); start(): this; watch(id: string): void; stop(): void }
export function model(k: Candle[], max: number, rows?: number): Model; export const fieldY: (g: { lo: number; hi: number }, h: number, p: number) => number;
export function drawField(c: CanvasRenderingContext2D, w: number, h: number, g: Model, o?: { t?: number; reveal?: number; amp?: number; ahead?: number; ptr?: { x: number; y: number } | null; line?: number }): void;
export function drawRing(c: CanvasRenderingContext2D, w: number, h: number, R: number, t: number, flares: { a: number; heat: number; red?: number }[], arc?: number, amp?: number): void;
export const COHORTS: { pnl: [string, string, number, number, number][]; size: [string, string, number, number, number][] }; export const ALGOS: [string, string, string][]; export const LOGO: string;
