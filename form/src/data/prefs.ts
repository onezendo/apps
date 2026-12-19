// Preferences live beside the training log in their own key. Unknown fields written by other builds are kept.
import {signal} from '@preact/signals';
import {KEYS, store, type Store} from './storage';

export type Unit = 'kg' | 'lb';
export interface Prefs {
  name: string; unit: Unit; restSeconds: number; autoRest: boolean; restAlert: boolean; keepAwake: boolean;
  /** Illustration chosen by the user for an exercise: template id or title → library id. */
  exerciseImages: Record<string, string>;
}

export const defaults: Prefs = {name: '', unit: 'kg', restSeconds: 90, autoRest: true, restAlert: true, keepAwake: true, exerciseImages: {}};

const bool = (v: unknown): v is boolean => typeof v === 'boolean';
const valid: {[K in keyof Prefs]: (v: unknown) => boolean} = {
  name: v => typeof v === 'string' && v.length <= 60,
  unit: v => v === 'kg' || v === 'lb',
  restSeconds: v => Number.isSafeInteger(v) && (v as number) >= 0 && (v as number) <= 600,
  autoRest: bool, restAlert: bool, keepAwake: bool,
  exerciseImages: v => !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v as object).every(x => typeof x === 'string')
};

function raw(s: Store): Record<string, unknown> {
  try {
    const v = JSON.parse(s.getItem(KEYS.preferences) ?? '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch { return {}; }
}

export function readPrefs(s: Store = store): Prefs {
  const r = raw(s), out: any = {...defaults};
  for (const k of Object.keys(defaults) as (keyof Prefs)[]) if (valid[k](r[k])) out[k] = r[k];
  return out;
}

export function writePrefs(patch: Partial<Prefs>, s: Store = store): Prefs {
  for (const [k, v] of Object.entries(patch)) if (!valid[k as keyof Prefs]?.(v)) throw Error('Invalid preference: ' + k);
  s.setItem(KEYS.preferences, JSON.stringify({...raw(s), ...patch}));
  return readPrefs(s);
}

export const prefs = signal<Prefs>(readPrefs());
/** Save and publish. Returns false when the device refuses the write; the value still applies to this visit. */
export function setPrefs(patch: Partial<Prefs>): boolean {
  try { prefs.value = writePrefs(patch); return true; }
  catch { prefs.value = {...prefs.value, ...patch}; return false; }
}

// ---------- Theme ----------
export type Theme = 'system' | 'light' | 'dark' | 'obsidian';
export const themes: Theme[] = ['system', 'light', 'dark', 'obsidian'];
const isTheme = (v: unknown): v is Theme => themes.includes(v as Theme);
export const readTheme = (s: Store = store): Theme => { const t = s.getItem(KEYS.theme); return isTheme(t) ? t : 'light'; };
export const theme = signal<Theme>(readTheme());
export function setTheme(t: Theme): boolean {
  theme.value = t;
  try { store.setItem(KEYS.theme, t); return true; } catch { return false; }
}
