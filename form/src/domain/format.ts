// Units, numbers and dates. Records stay in kilograms; conversion happens only when showing or entering a value.
import type {Unit} from '../data/prefs';

export const LB = 0.45359237;
export const toUnit = (kg: number, unit: Unit): number => Number((unit === 'lb' ? kg / LB : kg).toFixed(1));
export const fromUnit = (v: number, unit: Unit): number => unit === 'lb' ? v * LB : v;
export const weight = (kg: number, unit: Unit): string => `${toUnit(kg, unit).toLocaleString('en-US', {maximumFractionDigits: 1})} ${unit}`;
export const whole = (n: number): string => Math.round(n).toLocaleString('en-US');
export const volume = (kg: number, unit: Unit): string => `${whole(unit === 'lb' ? kg / LB : kg)} ${unit}`;
/** 115,483 → 115.5k: for places where the full figure doesn't fit. */
export const compact = (n: number): string => n < 10000 ? whole(n) : `${(n / 1000).toFixed(n < 100000 ? 1 : 0).replace(/\.0$/, '')}k`;
export const plural = (n: number, one: string, many = one + 's'): string => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

/** 1:05, 12:30, 1:02:03 */
export function clock(ms: number): string {
  const s = Math.floor(Math.max(0, ms) / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(s % 60).padStart(2, '0');
}
/** Countdown: shows 0:01 for the whole of the last second. */
export const countdown = (ms: number): string => clock(Math.ceil(Math.max(0, ms) / 1000) * 1000);
export function duration(ms: number): string {
  const m = Math.round(ms / 60000);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`;
}
export const restLabel = (s: number | null | undefined): string => s ? `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}` : 'Off';

export const DAY = 86400000;
export const startOfDay = (d: Date | number): Date => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
export const addDays = (d: Date, n: number): Date => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const startOfWeek = (d: Date | number): Date => { const x = startOfDay(d); return addDays(x, -((x.getDay() + 6) % 7)); };
export const dayDiff = (a: Date | number, b: Date | number): number => Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / DAY);

const opt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', o);
const fmt = {short: opt({month: 'short', day: 'numeric'}), full: opt({month: 'short', day: 'numeric', year: 'numeric'}),
  day: opt({weekday: 'short', month: 'short', day: 'numeric'}), weekday: opt({weekday: 'long'}), wd: opt({weekday: 'short'}),
  time: opt({hour: 'numeric', minute: '2-digit'}), month: opt({month: 'long', year: 'numeric'}), long: opt({weekday: 'long', month: 'long', day: 'numeric'})};
export type DateStyle = keyof typeof fmt;
export const date = (d: Date | number, style: DateStyle = 'short'): string => fmt[style].format(d);
export const shortDate = (d: Date | number, now = new Date()): string =>
  new Date(d).getFullYear() === now.getFullYear() ? date(d) : date(d, 'full');

export function relativeDay(t: Date | number, now = new Date()): string {
  const n = dayDiff(now, t);
  if (n === 0) return 'Today';
  if (n === 1) return 'Yesterday';
  if (n === -1) return 'Tomorrow';
  if (n > 1 && n < 7) return `${n} days ago`;
  if (n < -1 && n > -7) return date(t, 'weekday');
  return shortDate(t, now);
}

/** Display name without emoji. Stored titles are never changed by showing them. */
export const clean = (v: unknown): string => String(v ?? '')
  .replace(/(?:[#*0-9]\uFE0F?\u20E3)|\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?(?:\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?(?:\p{Emoji_Modifier})?)*/gu, '')
  .replace(/[\uFE0F\u200D]/g, '').replace(/\s+/g, ' ').trim();
