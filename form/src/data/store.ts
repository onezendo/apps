// Application state. Screens read signals and call commit(); nothing else touches the training log.
import {computed, signal} from '@preact/signals';
import {type Dataset, type Workout, emptyDataset} from './types';
import {loadJson} from './json';
import seedUrl from './seed.json?url';
import {KEYS, StoreError, activeLog, dataKey, durable, load, replaceLog, revertLog, store, transact, type Log} from './storage';
import {prefs, readPrefs, readTheme, theme} from './prefs';
import {transition, type SessionAction} from '../domain/session';

const seed = (): Promise<Dataset> => loadJson<Dataset>(seedUrl);

export type Phase = 'loading' | 'ready' | 'corrupt' | 'failed';
export const log = signal<Log>(activeLog());
export const phase = signal<Phase>('loading');
export const data = signal<Dataset>(emptyDataset());
export const damaged = signal<string | null>(null);
export const session = computed(() => data.value.formSession ?? null);
export const isDurable = durable;
export const newId = (): string => globalThis.crypto?.randomUUID?.() ?? `form-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

export async function refresh(): Promise<void> {
  try {
    const r = await load(log.value, seed);
    if (r.state === 'corrupt') { damaged.value = r.raw; phase.value = 'corrupt'; return; }
    damaged.value = null; data.value = r.data; phase.value = 'ready';
  } catch { phase.value = 'failed'; }
}

/** Apply one change to the log. Resolves with what `change` returned, or throws a message worth showing. */
export async function commit<R = void>(change: (d: Dataset) => Dataset | {data: Dataset; result: R}): Promise<R> {
  const r = await transact<R>(log.value, seed, d => { const out = change(d); return 'workouts' in out ? {data: out as Dataset, result: undefined as R} : out as {data: Dataset; result: R}; });
  data.value = r.data;
  return r.result;
}
export const act = (a: SessionAction): Promise<void> => commit(d => transition(d, a));
export const find = {
  routine: (id?: string | null) => data.value.routines.find(r => r.id === id) ?? null,
  workout: (id?: string | null): Workout | null => data.value.workouts.find(w => w.id === id) ?? null
};

export async function replaceAll(next: Dataset): Promise<void> { data.value = await replaceLog(log.value, next, store, Date.now(), phase.value === 'ready' ? data.value : undefined); damaged.value = null; phase.value = 'ready'; }
export async function undoReplace(): Promise<void> { data.value = await revertLog(log.value); damaged.value = null; phase.value = 'ready'; }

/** Change which log is open. Both stay on the device; nothing is copied or removed. */
export async function switchLog(to: Log): Promise<void> {
  if (session.value) throw new StoreError('stale', 'Finish or discard the workout in progress first.');
  store.setItem(KEYS.mode, to === 'personal' ? 'personal' : 'demo');
  log.value = activeLog();
  phase.value = 'loading';
  await refresh();
}

/** Keep every open window on the same data. */
export function listen(): void {
  addEventListener('storage', e => {
    if (e.key === KEYS.mode) log.value = activeLog();
    if (e.key === null || e.key === dataKey(log.value) || e.key === KEYS.mode) void refresh();
    if (e.key === null || e.key === KEYS.preferences) prefs.value = readPrefs();
    if (e.key === null || e.key === KEYS.theme) theme.value = readTheme();
  });
}
export const messageOf = (e: unknown): string => e instanceof Error && e.message ? e.message : 'Something went wrong. Nothing was changed.';
