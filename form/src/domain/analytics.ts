// Read-only analysis of recorded workouts. Nothing here invents a value: an empty period is empty.
import {num, type Exercise, type Routine, type TrainingSet, type Workout} from '../data/types';
import {addDays, startOfDay, startOfWeek} from './format';
import {identity} from './session';
import {lasted, oneRepMax, setVolume} from './training';

export interface Totals { count: number; volume: number; sets: number; reps: number; ms: number }
export type MetricKey = 'volume' | 'sets' | 'reps' | 'ms' | 'count';
const at = (w: Workout) => Date.parse(w.start_time);
const byTime = (a: Workout, b: Workout) => at(a) - at(b);
export const between = (ws: Workout[], from: Date | number, to: Date | number): Workout[] => ws.filter(w => at(w) >= +from && at(w) < +to);

export function totals(ws: Workout[]): Totals {
  const t: Totals = {count: ws.length, volume: 0, sets: 0, reps: 0, ms: 0};
  for (const w of ws) { t.ms += lasted(w); for (const e of w.exercises) for (const s of e.sets) { if (!s) continue; t.sets++; t.volume += setVolume(s); if (num(s.reps)) t.reps += s.reps; } }
  return t;
}

/** The last `days` local days including today, against the same span before. A rolling window never reads as empty on Monday. */
export function rolling(ws: Workout[], now = new Date(), days = 7) {
  const end = addDays(startOfDay(now), 1), start = addDays(end, -days);
  const current = between(ws, start, end);
  return {start, end, current: totals(current), prior: totals(between(ws, addDays(start, -days), start)),
    days: Array.from({length: days}, (_, i) => { const date = addDays(start, i); return {date, today: i === days - 1, totals: totals(between(current, date, addDays(date, 1)))}; })};
}

/** Monday-first weekly buckets ending with the current week. */
export function weekly(ws: Workout[], weeks: number, now = new Date()) {
  const first = addDays(startOfWeek(now), -7 * (weeks - 1));
  return Array.from({length: weeks}, (_, i) => { const start = addDays(first, i * 7), end = addDays(start, 7); return {start, end, current: i === weeks - 1, totals: totals(between(ws, start, end))}; });
}

export function weekStreak(ws: Workout[], now = new Date()): number {
  const weeks = new Set(ws.map(w => startOfWeek(at(w)).getTime()));
  let n = 0, cursor = startOfWeek(now);
  if (!weeks.has(cursor.getTime())) cursor = addDays(cursor, -7); // this week isn't over, so it can't break a streak
  while (weeks.has(cursor.getTime())) { n++; cursor = addDays(cursor, -7); }
  return n;
}

export function calendar(ws: Workout[], weeks = 5, now = new Date()) {
  const today = startOfDay(now), start = addDays(startOfWeek(now), -7 * (weeks - 1));
  const days = new Map<number, number>();
  for (const w of ws) { const k = startOfDay(at(w)).getTime(); days.set(k, (days.get(k) ?? 0) + 1); }
  const cells = Array.from({length: weeks * 7}, (_, i) => { const date = addDays(start, i); return {date, workouts: days.get(date.getTime()) ?? 0, today: date.getTime() === today.getTime(), future: date > today}; });
  return {start, cells, active: cells.filter(c => c.workouts).length, span: cells.filter(c => !c.future).length};
}

export interface Point { time: number; value: number; workout: string }
export interface Trend { id: string; name: string; exercise: Exercise; points: Point[]; first: number; last: number; change: number }
/** Session-best estimated 1RM for exercises trained at least twice in the window, most-trained first. */
export function strength(ws: Workout[], days = 42, now = new Date()): Trend[] {
  const end = addDays(startOfDay(now), 1), m = new Map<string, {name: string; exercise: Exercise; points: Point[]}>();
  for (const w of between(ws, addDays(end, -days), end).sort(byTime)) {
    const best = new Map<string, {e: Exercise; v: number}>();
    for (const e of w.exercises) for (const s of e.sets) { const v = oneRepMax(s), k = identity(e); if (v !== null && v > (best.get(k)?.v ?? 0)) best.set(k, {e, v}); }
    for (const [k, b] of best) { const x = m.get(k) ?? {name: b.e.title, exercise: b.e, points: []}; x.points.push({time: at(w), value: b.v, workout: w.id}); m.set(k, x); }
  }
  return [...m].filter(([, x]) => x.points.length > 1).map(([id, x]) => { const first = x.points[0].value, last = x.points.at(-1)!.value; return {id, ...x, first, last, change: (last / first - 1) * 100}; })
    .sort((a, b) => b.points.length - a.points.length || b.points.at(-1)!.time - a.points.at(-1)!.time);
}

const worked = (s?: TrainingSet | null) => !!s && s.type !== 'warmup' && ((num(s.reps) && s.reps > 0) || (num(s.duration_seconds) && s.duration_seconds > 0) || (num(s.distance_meters) && s.distance_meters > 0));
export type GroupOf = (e: Pick<Exercise, 'title' | 'exercise_template_id'>) => string;
/** Working sets per primary muscle group, with the period before for comparison. Warm-ups don't count. */
export function muscles(ws: Workout[], groupOf: GroupOf, days = 28, now = new Date()) {
  const end = addDays(startOfDay(now), 1), start = addDays(end, -days), m = new Map<string, {group: string; sets: number; prior: number}>();
  const add = (list: Workout[], key: 'sets' | 'prior') => { for (const w of list) for (const e of w.exercises) { const n = e.sets.filter(worked).length; if (!n) continue; const group = groupOf(e), x = m.get(group) ?? {group, sets: 0, prior: 0}; x[key] += n; m.set(group, x); } };
  add(between(ws, start, end), 'sets');
  add(between(ws, addDays(start, -days), start), 'prior');
  return [...m.values()].sort((a, b) => b.sets - a.sets || b.prior - a.prior);
}
export function routineMuscles(r: {exercises: Exercise[]}, groupOf: GroupOf): string[] {
  const m = new Map<string, number>();
  for (const e of r.exercises) { const g = groupOf(e); if (g !== 'Other') m.set(g, (m.get(g) ?? 0) + e.sets.filter(s => s?.type !== 'warmup').length); }
  return [...m].sort((a, b) => b[1] - a[1]).map(x => x[0]);
}

export interface Best { value: number; set: TrainingSet; workout: Workout }
export interface ExerciseRecord { id: string; name: string; exercise: Exercise; sessions: number; sets: number; last: number; oneRepMax?: Best; weight?: Best; volume?: Best; reps?: Best; time?: Best; distance?: Best }
/** All-time bests for every exercise. Warm-ups never set a record. */
export function records(ws: Workout[]): ExerciseRecord[] {
  const m = new Map<string, ExerciseRecord>();
  for (const w of [...ws].sort(byTime)) {
    const seen = new Set<string>();
    for (const e of w.exercises) {
      const id = identity(e), r = m.get(id) ?? {id, name: e.title, exercise: e, sessions: 0, sets: 0, last: 0};
      if (!seen.has(id)) { r.sessions++; seen.add(id); }
      r.last = at(w); r.name = e.title; r.exercise = e; r.sets += e.sets.length;
      for (const s of e.sets) {
        if (!worked(s)) continue;
        const keep = (k: 'oneRepMax' | 'weight' | 'volume' | 'reps' | 'time' | 'distance', v: number | null | undefined) => { if (num(v) && v > 0 && v > (r[k]?.value ?? 0)) r[k] = {value: v, set: s, workout: w}; };
        keep('oneRepMax', oneRepMax(s)); keep('weight', num(s.reps) && s.reps > 0 ? s.weight_kg : null);
        if (r.weight && s.weight_kg === r.weight.value && (s.reps ?? 0) > (r.weight.set.reps ?? 0)) r.weight = {value: r.weight.value, set: s, workout: w}; // same weight, more reps
        keep('volume', setVolume(s)); keep('reps', s.reps);
        keep('time', s.duration_seconds); keep('distance', s.distance_meters);
      }
      m.set(id, r);
    }
  }
  return [...m.values()].sort((a, b) => b.last - a.last || b.sessions - a.sessions);
}

export interface Milestone { id: string; name: string; exercise: Exercise; value: number; previous: number; set: TrainingSet; workout: Workout }
/** Every time an estimated 1RM beat all earlier sessions, newest first. A first session is a baseline, not a record. */
export function milestones(ws: Workout[]): Milestone[] {
  const best = new Map<string, number>(), out: Milestone[] = [];
  for (const w of [...ws].sort(byTime)) {
    const here = new Map<string, {e: Exercise; s: TrainingSet; v: number}>();
    for (const e of w.exercises) for (const s of e.sets) { const v = oneRepMax(s), k = identity(e); if (v !== null && v > (here.get(k)?.v ?? 0)) here.set(k, {e, s, v}); }
    for (const [id, x] of here) { const p = best.get(id); if (p !== undefined && x.v > p) out.push({id, name: x.e.title, exercise: x.e, value: x.v, previous: p, set: x.s, workout: w}); best.set(id, Math.max(p ?? 0, x.v)); }
  }
  return out.reverse();
}

export interface SessionOf { workout: Workout; sets: TrainingSet[]; best: number | null; top: TrainingSet | null; volume: number }
export function exerciseHistory(ws: Workout[], id: string): SessionOf[] {
  return [...ws].sort((a, b) => at(b) - at(a)).flatMap(workout => {
    const sets = workout.exercises.filter(e => identity(e) === id).flatMap(e => e.sets);
    if (!sets.length) return [];
    const est = sets.map(oneRepMax).filter((v): v is number => v !== null);
    const top = sets.filter(worked).sort((a, b) => setVolume(b) - setVolume(a) || (b.duration_seconds ?? 0) - (a.duration_seconds ?? 0) || (b.reps ?? 0) - (a.reps ?? 0))[0] ?? null;
    return [{workout, sets, best: est.length ? Math.max(...est) : null, top, volume: sets.reduce((a, s) => a + setVolume(s), 0)}];
  });
}

export function routineSeries(ws: Workout[], routineId: string, key: 'volume' | 'reps' | 'ms', limit = 12): Point[] {
  return ws.filter(w => w.routine_id === routineId).sort(byTime).slice(-limit).map(w => ({time: at(w), value: totals([w])[key], workout: w.id}));
}

// ---------- Strokes ----------
export interface Stroke { level: number; warm: boolean; done: boolean; group: number; exercise: number; set: number }
/** FORM's mark: one stroke per set, grouped by exercise. Height is the set's share of that exercise's hardest set. */
export function strokes(source: Pick<Routine, 'exercises'>): Stroke[] {
  return source.exercises.flatMap((e, x) => {
    const load = e.sets.map(s => {
      const reps = num(s.reps) ? s.reps : num(s.rep_range?.end) ? s.rep_range!.end! : num(s.rep_range?.start) ? s.rep_range!.start! : 0;
      return (num(s.weight_kg) && s.weight_kg > 0 ? s.weight_kg : 1) * Math.max(reps, 1) || (s.duration_seconds ?? 1);
    });
    const top = Math.max(...load, 1);
    return e.sets.map((s, i) => ({level: s.type === 'warmup' ? .42 : .56 + .44 * (load[i] / top), warm: s.type === 'warmup', done: !!s.completed, group: x, exercise: x, set: i}));
  });
}

/** What an exercise normally weighs: the middle working set across the log. Needs four sets to mean anything. */
export function usualWeights(ws: Workout[]): Map<string, number> {
  const pool = new Map<string, number[]>();
  for (const w of ws) for (const e of w.exercises) for (const s of e.sets) if (num(s.weight_kg) && s.weight_kg > 0 && s.type !== 'warmup') pool.set(identity(e), [...pool.get(identity(e)) ?? [], s.weight_kg]);
  return new Map([...pool].filter(([, v]) => v.length >= 4).map(([k, v]) => [k, v.sort((a, b) => a - b)[Math.floor(v.length / 2)]]));
}
const unlikely = (v: number | null | undefined, usual?: number): v is number => !!usual && num(v) && v > 8 * usual && v > 300;
export interface Suspect { workout: Workout; exercise: Exercise; set: TrainingSet; value: number; usual: number }
/** Weights that can't be right: many times what the same exercise normally uses. Reported, never corrected. */
export function suspects(ws: Workout[]): Suspect[] {
  const usual = usualWeights(ws);
  return [...ws].sort((a, b) => at(b) - at(a)).flatMap(workout => workout.exercises.flatMap(exercise => exercise.sets.flatMap(set => {
    const m = usual.get(identity(exercise)), v = set.weight_kg;
    return unlikely(v, m) ? [{workout, exercise, set, value: v, usual: m!}] : [];
  })));
}
/** The same check for targets in a routine, which may never have been lifted. */
export function oddTargets(r: {exercises: Exercise[]}, ws: Workout[]): {exercise: Exercise; set: number; value: number; usual: number}[] {
  const usual = usualWeights(ws);
  return r.exercises.flatMap(exercise => exercise.sets.flatMap((s, set) => { const m = usual.get(identity(exercise)), v = s.weight_kg; return unlikely(v, m) ? [{exercise, set, value: v, usual: m!}] : []; }));
}
