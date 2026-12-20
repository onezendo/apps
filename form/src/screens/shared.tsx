// Actions and wording used by several screens.
import {signal} from '@preact/signals';
import {act, commit, data, find, messageOf, newId, session} from '../data/store';
import {prefs, type Unit} from '../data/prefs';
import {num, some, type Exercise, type Metric, type Routine, type TrainingSet, type Workout} from '../data/types';
import {clean, date, duration, plural, relativeDay, restLabel, toUnit, volume} from '../domain/format';
import {groupOf, timedIn} from '../domain/library';
import {routineMuscles, strokes} from '../domain/analytics';
import {dayNames, daysOf, weekOrder} from '../domain/schedule';
import {identity, metricOf, type Pick as Picked} from '../domain/session';
import {changeRoutine, deleteWorkout, restore, summarize, type RoutineOp} from '../domain/training';
import {go} from '../ui/router';
import {Icon} from '../ui/icon';
import {confirm, toast} from '../ui/overlay';
import {Strokes} from '../ui/strokes';

/** Run something that may fail and say so in plain words. Returns whether it worked. */
export async function attempt(run: () => Promise<unknown>, done?: string): Promise<boolean> {
  try { await run(); if (done) toast(done); return true; }
  catch (e) { toast(messageOf(e), {tone: 'error'}); return false; }
}

export const unitFor = (e?: Pick<Exercise, 'weight_unit'> | null): Unit => e?.weight_unit === 'kg' || e?.weight_unit === 'lb' ? e.weight_unit : prefs.value.unit;
export const kindLetter: Record<string, string> = {warmup: 'W', failure: 'F', dropset: 'D', drop: 'D', amrap: 'A'};
export const kindName: Record<string, string> = {normal: 'Working set', warmup: 'Warm-up', dropset: 'Drop set', drop: 'Drop set', failure: 'To failure', amrap: 'As many as possible'};

/** Set numbers count working sets only; special sets show their letter. */
export const setLabel = (sets: TrainingSet[], i: number): string => kindLetter[sets[i].type ?? ''] ?? String(sets.slice(0, i + 1).filter(s => !kindLetter[s.type ?? '']).length);

export function resultText(s: TrainingSet, unit: Unit): string {
  const load = num(s.weight_kg) && s.weight_kg > 0 ? `${toUnit(s.weight_kg, unit)} ${unit}` : '';
  const did = num(s.reps) ? (load ? `× ${s.reps}` : plural(s.reps, 'rep')) : some(s.duration_seconds) ? (load ? '· ' : '') + secondsText(s.duration_seconds) : some(s.distance_meters) ? (load ? '· ' : '') + `${s.distance_meters} m` : '';
  return [load, did].filter(Boolean).join(' ') || '—';
}
export const secondsText = (s: number): string => s < 90 ? `${Math.round(s)} s` : restLabel(s);
const span = (v: number[], as: (n: number) => string = String): string => { const lo = as(Math.min(...v)), hi = as(Math.max(...v)); return lo === hi ? lo : `${lo}–${hi}`; };

/** "3 × 8–12 · 50 kg" */
export function planText(e: Exercise): string {
  const work = e.sets.filter(s => s.type !== 'warmup'), warm = e.sets.length - work.length, unit = unitFor(e), pool = work.length ? work : e.sets;
  if (!pool.length) return 'No sets yet';
  const lo = pool.map(s => num(s.rep_range?.start) ? s.rep_range!.start! : num(s.reps) ? s.reps : null).filter((x): x is number => x !== null);
  const hi = pool.map(s => num(s.rep_range?.end) ? s.rep_range!.end! : num(s.reps) ? s.reps : null).filter((x): x is number => x !== null);
  const time = pool.map(s => s.duration_seconds).filter(some), far = pool.map(s => s.distance_meters).filter(some), load = pool.map(s => s.weight_kg).filter((x): x is number => num(x) && x > 0).map(x => toUnit(x, unit));
  const reps = lo.length || hi.length ? span([...lo, ...hi]) : time.length ? (Math.max(...time) < 90 ? `${span(time)}\u00a0s` : span(time, restLabel)) : far.length ? `${span(far)}\u00a0m` : '';
  const count = work.length ? `${work.length}${reps ? ` × ${reps}` : work.length === 1 ? ' set' : ' sets'}` : `${plural(warm, 'warm-up')}${reps ? ` × ${reps}` : ''}`;
  return [count, load.length ? `${span(load)}\u00a0${unit}` : '', work.length && warm ? plural(warm, 'warm-up') : ''].filter(Boolean).join(' · ');
}

/** What to record for an exercise being added: what the log already records for it, otherwise what the library says. */
export function measureFor(c: Picked): Metric {
  const id = identity(c), newest = [...data.value.workouts].sort((a, b) => Date.parse(b.start_time) - Date.parse(a.start_time));
  for (const r of [...newest, ...data.value.routines]) { const e = r.exercises.find(x => identity(x) === id && x.sets.length); if (e) return metricOf(e); }
  return timedIn(c) ? 'duration' : 'reps';
}
/** A new exercise in a routine: three sets of 8 to 12, or a time for holds and cardio. */
export function planned(c: Picked, index: number): Exercise {
  const m = measureFor(c), long = timedIn(c) === 'min', goal = m === 'duration' ? {duration_seconds: long ? 600 : 30} : m === 'distance' ? {distance_meters: 500} : {rep_range: {start: 8, end: 12}};
  return {index, ...c, notes: null, rest_seconds: prefs.value.restSeconds, rep_mode: m === 'reps' ? 'range' : 'single', sets: Array.from({length: m !== 'reps' && long ? 1 : 3}, (_, i) => ({index: i, type: 'normal', weight_kg: null, reps: null, ...goal}))};
}
/** Minutes for steady cardio, seconds for everything else. Stored in seconds either way. */
export const timeUnit = (e: Picked) => timedIn(e) === 'min' ? {unit: 'minutes', head: 'Minutes', factor: 60, step: 1, whole: false} : {unit: 'seconds', head: 'Seconds', factor: 1, step: 5, whole: true};
export const toTime = (e: Picked, seconds?: number | null): number | null => num(seconds) ? Math.round(100 * seconds / timeUnit(e).factor) / 100 : null;
export const fromTime = (e: Picked, v: number | null): number | null => v === null ? null : Math.round(v * timeUnit(e).factor);

export const muscleLine = (r: {exercises: Exercise[]}): string => routineMuscles(r, groupOf).slice(0, 4).join(', ');
export function dayLine(r: Routine): string {
  const days = daysOf(r);
  if (!days.length) return 'No set day';
  if (days.length === 7) return 'Every day';
  return weekOrder.filter(d => days.includes(d)).map(d => days.length > 2 ? dayNames[d].slice(0, 3) : dayNames[d] + 's').join(days.length === 2 ? ' and ' : ', ');
}

// ---------- Starting ----------
export async function start(from: {routine?: string | null; workout?: string}): Promise<void> {
  const s = session.value;
  if (s) {
    if (s.routine_id && s.routine_id === from.routine) { go('session'); return; }
    if (await confirm({title: 'A workout is already running', body: <>{clean(s.title)} isn’t finished. Finish or discard it before starting another.</>, action: 'Return to it', cancel: 'Not now'})) go('session');
    return;
  }
  if (await attempt(() => act({type: 'start', id: newId(), routineId: from.routine ?? null, fromWorkout: from.workout ?? null}))) go('session');
}

// ---------- Routine actions ----------
export async function routineAction(r: Routine, op: RoutineOp['op'] | 'up' | 'down'): Promise<void> {
  const name = clean(r.title);
  if (op === 'duplicate') { const id = newId(); if (await attempt(() => commit(d => changeRoutine(d, r, {op, newId: id})))) { go('routine', id); toast('Routine duplicated'); } return; }
  if (op === 'up' || op === 'down') { await attempt(() => commit(d => changeRoutine(d, r, {op: 'move', by: op === 'up' ? -1 : 1})), `Moved ${op}`); return; }
  if (op === 'archive' || op === 'unarchive') {
    if (!await attempt(() => commit(d => changeRoutine(d, r, {op})))) return;
    toast(op === 'archive' ? `${name} archived` : `${name} restored`, op === 'archive' ? {action: 'Undo', run: () => { const now = find.routine(r.id); if (now) void attempt(() => commit(d => changeRoutine(d, now, {op: 'unarchive'}))); }} : {});
    return;
  }
  if (op === 'delete') {
    if (!await confirm({title: `Delete ${name}?`, body: 'The workouts you recorded with it stay in your history.', action: 'Delete routine', danger: true})) return;
    const at = data.value.routines.findIndex(x => x.id === r.id);
    if (!await attempt(() => commit(d => changeRoutine(d, r, {op: 'delete'})))) return;
    go('workouts', '', true);
    toast(`${name} deleted`, {action: 'Undo', run: () => void attempt(() => commit(d => restore(d, 'routines', r, at)))});
  }
}
export async function removeWorkout(w: Workout): Promise<void> {
  if (!await confirm({title: 'Delete this workout?', body: 'Your progress and records are recalculated without it.', action: 'Delete workout', danger: true})) return;
  let at = 0;
  if (!await attempt(async () => { at = await commit<number>(d => { const r = deleteWorkout(d, w); return {data: r.data, result: r.at}; }); })) return;
  go('history', '', true);
  toast('Workout deleted', {action: 'Undo', run: () => void attempt(() => commit(d => restore(d, 'workouts', w, at)))});
}

/** The workout that was finished a moment ago, so its page can open as a summary. */
export const justFinished = signal<string | null>(null);

export function WorkoutRow({w, selected, when = true}: {w: Workout; selected?: boolean; when?: boolean}) {
  const s = summarize(w, data.value.workouts), t = Date.parse(w.start_time);
  return <a class="workout-row" href={'#workout-' + encodeURIComponent(w.id)} aria-current={selected || undefined} onClick={e => { e.preventDefault(); go('workout', w.id); }}>
    <span class="workout-row-head"><strong>{clean(w.title) || 'Workout'}</strong>{when && <time dateTime={w.start_time}>{date(t, 'day')}</time>}</span>
    <Strokes items={strokes(w)} height={22} label="" />
    <span class="meta">{duration(s.duration)} · {volume(s.volume, prefs.value.unit)} · {plural(s.sets, 'set')}{s.records.length > 0 && <b class="pr"><Icon name="trophy" size={14} />{plural(s.records.length, 'record')}</b>}</span></a>;
}
export const ago = (t: number): string => { const r = relativeDay(t); return /^(Today|Yesterday)$/.test(r) ? r.toLowerCase() : r; };
