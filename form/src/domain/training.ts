// Routines and recorded workouts: summaries and the changes people can make to them. All pure; callers store the result.
import {copy, num, same, some, type Dataset, type Exercise, type Routine, type TrainingSet, type Workout} from '../data/types';
import {StoreError} from '../data/storage';
import {clean, startOfWeek, date, addDays} from './format';
import {alike, identity} from './session';

const stale = (what: string): never => { throw new StoreError('stale', `This ${what} changed in another window. Open it again to see the latest.`); };
const invalid = (message: string): never => { throw new StoreError('invalid', message); };

/** Find a record that is still exactly what the person was looking at. */
function current<T extends {id: string}>(list: T[], original: T, what: string): number {
  const hits = list.map((x, i) => [x, i] as const).filter(([x]) => x.id === original.id);
  if (hits.length !== 1 || !same(hits[0][0], original)) stale(what);
  return hits[0][1];
}
const freshId = (d: Dataset, id: string) => { if (!id || d.routines.some(r => r.id === id) || d.workouts.some(w => w.id === id)) invalid('Please try again.'); };
const renumber = (r: {exercises: Exercise[]}) => r.exercises.forEach((e, i) => { e.index = i; e.sets.forEach((t, j) => { t.index = j; }); });

// ---------- Routines ----------
export function routineProblem(r: Routine): string {
  if (!clean(r.title)) return 'Give the routine a name.';
  for (const e of r.exercises) {
    if (!clean(e.title)) return 'Every exercise needs a name.';
    for (const t of e.sets) {
      const lo = t.rep_range?.start, hi = t.rep_range?.end;
      if (num(lo) && num(hi) && lo > hi) return `${clean(e.title)}: the lower rep limit is above the upper one.`;
      for (const v of [t.weight_kg, t.reps, t.duration_seconds, t.distance_meters, lo, hi]) if (v != null && !num(v)) return `${clean(e.title)}: use numbers of zero or more.`;
    }
  }
  return '';
}

export function saveRoutine(d: Dataset, draft: Routine, original: Routine | null, now = Date.now()): Dataset {
  const problem = routineProblem(draft);
  if (problem) invalid(problem);
  const next = copy(draft), stamp = new Date(now).toISOString();
  next.title = clean(next.title).slice(0, 120);
  for (const e of next.exercises) e.title = clean(e.title).slice(0, 120);
  renumber(next);
  if (!original) { freshId(d, next.id); d.routines.push({...next, created_at: stamp, updated_at: stamp}); return d; }
  const i = current(d.routines, original, 'routine');
  if (!same(next, original)) d.routines[i] = {...next, updated_at: stamp};
  return d;
}

export type RoutineOp = {op: 'duplicate'; newId: string} | {op: 'archive' | 'unarchive' | 'delete'} | {op: 'move'; by: -1 | 1} | {op: 'schedule'; days: number[]};
export function changeRoutine(d: Dataset, original: Routine, a: RoutineOp): Dataset {
  const i = current(d.routines, original, 'routine'), r = d.routines[i];
  switch (a.op) {
    case 'duplicate': {
      freshId(d, a.newId);
      const twin: Routine = {...copy(original), id: a.newId, title: `${original.title} (copy)`};
      twin.schedule_days = []; // a copy must not claim the original's days, in its title or its plan
      d.routines.splice(i + 1, 0, twin);
      break;
    }
    case 'archive': r.archived = true; break;
    case 'unarchive': delete r.archived; break;
    case 'delete': d.routines.splice(i, 1); break;
    case 'schedule': r.schedule_days = [...new Set(a.days)].filter(x => x >= 0 && x <= 6).sort(); break;
    case 'move': {
      // Move past the neighbour the person can see: archived routines don't count as a step.
      let j = i + a.by;
      while (d.routines[j] && !!d.routines[j].archived !== !!r.archived) j += a.by;
      if (d.routines[j]) d.routines.splice(j, 0, ...d.routines.splice(i, 1));
      break;
    }
  }
  return d;
}

/** Plan next time with what was actually lifted: weights always, reps where the plan uses a single target. */
export function routineFromWorkout(routine: Routine, w: Workout): {routine: Routine; changed: number} {
  const next = copy(routine), used = new Set<Exercise>();
  let changed = 0;
  for (const e of next.exercises) {
    const done = w.exercises.find(x => !used.has(x) && identity(x) === identity(e) && alike(x, e));
    if (!done) continue;
    used.add(done);
    const range = e.rep_mode === 'range' || (e.rep_mode !== 'single' && e.sets.some(t => t.rep_range?.start != null));
    const pools = {warm: done.sets.filter(t => t.type === 'warmup'), work: done.sets.filter(t => t.type !== 'warmup')};
    const seen = {warm: 0, work: 0};
    for (const t of e.sets) {
      const pool = t.type === 'warmup' ? 'warm' : 'work', hit = pools[pool][seen[pool]++];
      if (!hit) continue;
      const before = JSON.stringify(t);
      if (num(hit.weight_kg)) t.weight_kg = hit.weight_kg;
      if (!range && num(hit.reps)) t.reps = hit.reps;
      if (some(hit.duration_seconds)) t.duration_seconds = hit.duration_seconds;
      if (some(hit.distance_meters)) t.distance_meters = hit.distance_meters;
      if (JSON.stringify(t) !== before) changed++;
    }
  }
  return {routine: next, changed};
}

// ---------- Recorded workouts ----------
/** Epley estimate from 1–12 rep working sets; a single is its own weight. */
export const oneRepMax = (t?: TrainingSet | null): number | null =>
  t && t.type !== 'warmup' && num(t.weight_kg) && t.weight_kg > 0 && num(t.reps) && t.reps >= 1 && t.reps <= 12
    ? t.weight_kg * (t.reps === 1 ? 1 : 1 + t.reps / 30) : null;
export const setVolume = (t?: TrainingSet | null): number => t && num(t.weight_kg) && num(t.reps) ? t.weight_kg * t.reps : 0;
export const lasted = (w: Workout): number => {
  const ms = Date.parse(w.end_time) - Date.parse(w.start_time) - (num(w.paused_ms) ? w.paused_ms : 0);
  return Number.isFinite(ms) && ms > 0 ? ms : 0;
};
const bests = (w: Workout) => {
  const m = new Map<string, {name: string; value: number}>();
  for (const e of w.exercises) for (const t of e.sets) { const n = oneRepMax(t), k = identity(e); if (n !== null && n > (m.get(k)?.value ?? 0)) m.set(k, {name: e.title, value: n}); }
  return m;
};
export interface Gain { id: string; name: string; value: number; previous: number }
export interface Summary { duration: number; volume: number; sets: number; reps: number; exercises: number; records: Gain[] }

/** Totals for one workout, and estimated-1RM records against everything recorded before it. */
export function summarize(w: Workout, all: Workout[] = []): Summary {
  const at = Date.parse(w.start_time), prior = new Map<string, number>();
  let volume = 0, sets = 0, reps = 0;
  for (const e of w.exercises) for (const t of e.sets) { if (!t) continue; sets++; if (num(t.reps)) reps += t.reps; volume += setVolume(t); }
  for (const x of all) if (x.id !== w.id && Date.parse(x.start_time) < at) for (const [k, b] of bests(x)) prior.set(k, Math.max(prior.get(k) ?? 0, b.value));
  const records = [...bests(w)].filter(([k, b]) => prior.has(k) && b.value > prior.get(k)!).map(([id, b]) => ({id, name: b.name, value: b.value, previous: prior.get(id)!}));
  return {duration: lasted(w), volume, sets, reps, exercises: w.exercises.filter(e => e.sets.length).length, records};
}

export interface Week { key: number; label: string; workouts: Workout[]; ms: number }
export function byWeek(workouts: Workout[], now = new Date()): Week[] {
  const weeks: Week[] = [], this_ = startOfWeek(now).getTime(), last = startOfWeek(addDays(startOfWeek(now), -3)).getTime();
  for (const w of [...workouts].sort((a, b) => Date.parse(b.start_time) - Date.parse(a.start_time))) {
    const start = startOfWeek(Date.parse(w.start_time)), key = start.getTime();
    if (weeks.at(-1)?.key !== key) {
      const end = addDays(start, 6), year = start.getFullYear() !== now.getFullYear() ? `, ${start.getFullYear()}` : '';
      const label = key === this_ ? 'This week' : key === last ? 'Last week' : `${date(start)} – ${end.getMonth() === start.getMonth() ? end.getDate() : date(end)}${year}`;
      weeks.push({key, label, workouts: [], ms: 0});
    }
    weeks.at(-1)!.workouts.push(w);
    weeks.at(-1)!.ms += lasted(w);
  }
  return weeks;
}

export function workoutProblem(w: Workout): string {
  const start = Date.parse(w.start_time), end = Date.parse(w.end_time), sets = w.exercises.flatMap(e => e.sets);
  if (!clean(w.title)) return 'Give the workout a name.';
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start || end - start > 24 * 3600000) return 'Enter a start time and a duration under 24 hours.';
  if (!sets.length) return 'A workout needs at least one set. Delete the workout instead.';
  for (const t of sets) for (const v of [t.weight_kg, t.reps, t.duration_seconds, t.distance_meters]) if (v != null && !num(v)) return 'Use numbers of zero or more.';
  return '';
}

export function correctWorkout(d: Dataset, original: Workout, draft: Workout, now = Date.now()): Dataset {
  const problem = workoutProblem(draft);
  if (problem) invalid(problem);
  const i = current(d.workouts, original, 'workout');
  const next = copy(draft);
  next.title = clean(next.title).slice(0, 120);
  next.exercises = next.exercises.filter(e => e.sets.length);
  renumber(next);
  d.workouts[i] = {...next, id: original.id, routine_id: original.routine_id, updated_at: new Date(now).toISOString()};
  return d;
}

export function deleteWorkout(d: Dataset, original: Workout): {data: Dataset; at: number} {
  const at = current(d.workouts, original, 'workout');
  d.workouts.splice(at, 1);
  return {data: d, at};
}

/** Put a deleted record back where it was. Used by Undo. */
export function restore(d: Dataset, kind: 'workouts' | 'routines', record: Workout | Routine, at: number): Dataset {
  const list = d[kind] as (Workout | Routine)[];
  if (!list.some(x => x.id === record.id)) list.splice(Math.min(at, list.length), 0, copy(record));
  return d;
}

export function asRoutine(w: Workout, id: string, rest: number): Routine {
  return {id, title: clean(w.title) || 'New routine', folder_id: null, exercises: copy(w.exercises).map((e, index) => ({
    index, title: e.title, notes: e.notes ?? null, ...(e.exercise_template_id ? {exercise_template_id: e.exercise_template_id} : {}), superset_id: e.superset_id ?? null,
    rest_seconds: num(e.rest_seconds) ? e.rest_seconds : rest,
    sets: e.sets.map((t, i) => ({index: i, type: t.type || 'normal', weight_kg: num(t.weight_kg) ? t.weight_kg : null, reps: num(t.reps) ? t.reps : null,
      ...(some(t.duration_seconds) ? {duration_seconds: t.duration_seconds} : {}), ...(some(t.distance_meters) ? {distance_meters: t.distance_meters} : {})}))
  }))};
}
