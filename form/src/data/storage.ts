// Device storage. One place decides which key is active, how a write happens and what a failure means.
// Every write re-reads the key inside a Web Lock, validates before and after, and only then replaces it, so
// two open tabs (or the earlier FORM build at the same address) can never silently overwrite each other.
import {copy, emptyDataset, isDataset, type Dataset} from './types';

export const KEYS = {
  mode: 'form.training.mode.v1',
  personal: 'form.hevy.import.v1',
  standard: 'form.demo.import.v1',
  personalActive: 'form.active.workout.restart.v1',
  previous: 'form.backup.previous.v1',
  preferences: 'form.preferences.v1',
  theme: 'form.theme.v1'
} as const;

export type Log = 'personal' | 'standard';
export type FailureCode = 'unavailable' | 'corrupt' | 'full' | 'stale' | 'invalid';

export class StoreError extends Error {
  code: FailureCode;
  constructor(code: FailureCode, message: string) { super(message); this.code = code; this.name = 'StoreError'; }
}

const memory = new Map<string, string>();
const fallback = {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => { memory.set(k, v); },
  removeItem: (k: string) => { memory.delete(k); }
};
export type Store = typeof fallback;

/** localStorage when it really works; otherwise memory for this visit (the app says so and offers an export). */
function probe(): {store: Store; durable: boolean} {
  try {
    const s = globalThis.localStorage, k = 'form.probe';
    s.setItem(k, '1');
    const ok = s.getItem(k) === '1';
    s.removeItem(k);
    if (ok) return {store: s, durable: true};
  } catch { /* blocked or unavailable */ }
  return {store: fallback, durable: false};
}

export const {store, durable} = probe();

/** Which log is active. Matches earlier builds exactly, including an unfinished legacy personal workout. */
export function activeLog(s: Store = store): Log {
  const mode = s.getItem(KEYS.mode);
  return mode === 'personal' || s.getItem(KEYS.personalActive) ? 'personal' : 'standard';
}

export const dataKey = (log: Log): string => KEYS[log];

export type Loaded =
  | {state: 'ready'; data: Dataset; stored: boolean}
  | {state: 'corrupt'; raw: string};

/** Read a log without changing it. The standard log falls back to its seed until something is saved. */
export async function load(log: Log, seed: () => Promise<Dataset>, s: Store = store): Promise<Loaded> {
  const raw = s.getItem(dataKey(log));
  if (raw === null) return {state: 'ready', data: log === 'standard' ? await seed() : emptyDataset(), stored: false};
  try {
    const data: unknown = JSON.parse(raw);
    if (isDataset(data)) return {state: 'ready', data, stored: true};
  } catch { /* fall through */ }
  return {state: 'corrupt', raw};
}

function put(s: Store, key: string, value: string): void {
  try { s.setItem(key, value); }
  catch { throw new StoreError('full', 'This device has no room left for FORM. Export a backup, then free some space.'); }
}

export function withLock<T>(key: string, run: () => Promise<T> | T): Promise<T> {
  const locks = globalThis.navigator?.locks;
  return locks ? locks.request(key, run) as Promise<T> : Promise.resolve().then(run);
}

/** Read, change, validate and write one log as a single step. `change` receives a private copy. */
export function transact<R>(log: Log, seed: () => Promise<Dataset>, change: (data: Dataset) => {data: Dataset; result: R},
  s: Store = store): Promise<{data: Dataset; result: R}> {
  const key = dataKey(log);
  return withLock(key, async () => {
    const now = await load(log, seed, s);
    if (now.state === 'corrupt') throw new StoreError('corrupt', 'Your training log can’t be read. Nothing was changed.');
    const next = change(copy(now.data));
    if (!isDataset(next.data)) throw new StoreError('invalid', 'That change would damage your training log, so it wasn’t saved.');
    put(s, key, JSON.stringify(next.data));
    return next;
  });
}

/** Swap in a whole log, keeping what it replaces for one-step undo. `shown` covers a log that was open but never stored. */
export function replaceLog(log: Log, incoming: Dataset, s: Store = store, now = Date.now(), shown?: Dataset): Promise<Dataset> {
  const key = dataKey(log);
  return withLock(key, () => {
    if (!isDataset(incoming)) throw new StoreError('invalid', 'This file doesn’t contain a valid training log.');
    const raw = s.getItem(key) ?? (shown && shown.workouts.length + shown.routines.length ? JSON.stringify(shown) : null);
    if (raw !== null) {
      let current: any = null;
      try { current = JSON.parse(raw); } catch { /* a damaged log may always be replaced */ }
      if (current?.formSession) throw new StoreError('stale', 'Finish or discard the workout in progress first.');
      put(s, KEYS.previous, JSON.stringify({saved_at: new Date(now).toISOString(), key, raw}));
    }
    put(s, key, JSON.stringify(incoming));
    return incoming;
  });
}

/** Share of the room browsers give one site. Safari's limit is the smallest: five megabytes at two bytes per character. */
export function spaceUsed(s: Pick<Storage, 'length' | 'key' | 'getItem'> | null = globalThis.localStorage ?? null): number | null {
  try { let n = 0; for (let i = 0; i < s!.length; i++) { const k = s!.key(i)!; n += k.length + (s!.getItem(k)?.length ?? 0); } return n / 2.5e6; } catch { return null; }
}

export interface Kept { saved_at: string; key: string; raw: string }

export function keptLog(log: Log, s: Store = store): Kept | null {
  try {
    const kept = JSON.parse(s.getItem(KEYS.previous) ?? 'null');
    return kept && kept.key === dataKey(log) && typeof kept.raw === 'string' ? kept : null;
  } catch { return null; }
}

export function revertLog(log: Log, s: Store = store): Promise<Dataset> {
  const key = dataKey(log);
  return withLock(key, () => {
    const kept = keptLog(log, s);
    if (!kept) throw new StoreError('unavailable', 'There is no earlier log to put back.');
    let current: any = null, data: unknown = null;
    try { current = JSON.parse(s.getItem(key) ?? 'null'); } catch { /* replaced below */ }
    if (current?.formSession) throw new StoreError('stale', 'Finish or discard the workout in progress first.');
    try { data = JSON.parse(kept.raw); } catch { /* handled below */ }
    if (!isDataset(data)) throw new StoreError('corrupt', 'The earlier log can’t be read.');
    put(s, key, kept.raw);
    s.removeItem(KEYS.previous);
    return data;
  });
}
