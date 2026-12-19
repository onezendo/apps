// When routines happen. Explicit days win; otherwise a weekday in the name ("Friday Legs") is the plan, as it always was.
import type {Dataset, Routine, Workout} from '../data/types';
import {addDays, startOfDay} from './format';

const names = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
export const dayLetters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
export const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** Monday first. */
export const weekOrder = [1, 2, 3, 4, 5, 6, 0];

export function daysOf(r: Routine): number[] {
  if (Array.isArray(r.schedule_days)) return r.schedule_days.filter(d => Number.isInteger(d) && d >= 0 && d <= 6);
  return names.flatMap((n, i) => new RegExp(`\\b${n}\\b`, 'i').test(r.title) ? [i] : []);
}
export const active = (d: Dataset): Routine[] => d.routines.filter(r => !r.archived);
export const plannedOn = (d: Dataset, day: number): Routine[] => active(d).filter(r => daysOf(r).includes(day));

export function lastDone(workouts: Workout[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const w of workouts) { const t = Date.parse(w.start_time); if (w.routine_id && Number.isFinite(t)) m.set(w.routine_id, Math.max(m.get(w.routine_id) ?? 0, t)); }
  return m;
}

export type Suggestion =
  | {kind: 'planned' | 'rotation'; routine: Routine; last: number}
  | {kind: 'done'; routine: Routine | null; workout: Workout; next: {routine: Routine; date: Date} | null}
  | {kind: 'rest'; next: {routine: Routine; date: Date}}
  | {kind: 'none'};

export function upcoming(d: Dataset, now = new Date()): {routine: Routine; date: Date} | null {
  for (let i = 1; i <= 7; i++) { const day = addDays(startOfDay(now), i), r = plannedOn(d, day.getDay())[0]; if (r) return {routine: r, date: day}; }
  return null;
}

/** What today is for: the plan, a finished session, a rest day, or whatever has waited longest. */
export function today(d: Dataset, now = new Date()): Suggestion {
  const list = active(d), last = lastDone(d.workouts), start = startOfDay(now).getTime();
  const done = d.workouts.filter(w => Date.parse(w.start_time) >= start && Date.parse(w.start_time) <= now.getTime() + 60000).sort((a, b) => Date.parse(b.start_time) - Date.parse(a.start_time));
  const left = plannedOn(d, now.getDay()).filter(r => !done.some(w => w.routine_id === r.id));
  if (left.length) return {kind: 'planned', routine: left[0], last: last.get(left[0].id) ?? 0};
  if (done.length) return {kind: 'done', workout: done[0], routine: d.routines.find(r => r.id === done[0].routine_id) ?? null, next: upcoming(d, now)};
  if (!list.length) return {kind: 'none'};
  const next = upcoming(d, now);
  if (next) return {kind: 'rest', next};
  const pick = [...list].sort((a, b) => (last.get(a.id) ?? 0) - (last.get(b.id) ?? 0))[0];
  return {kind: 'rotation', routine: pick, last: last.get(pick.id) ?? 0};
}

/** Typical length: the median of the last five sessions, else an estimate from sets and rest. */
export function expectedLength(r: Routine, workouts: Workout[], lasted: (w: Workout) => number): {ms: number; measured: boolean} | null {
  const past = workouts.filter(w => w.routine_id === r.id).sort((a, b) => Date.parse(b.start_time) - Date.parse(a.start_time)).slice(0, 5).map(lasted).filter(Boolean).sort((a, b) => a - b);
  if (past.length) return {ms: past[Math.floor(past.length / 2)], measured: true};
  const sets = r.exercises.flatMap(e => e.sets.map(() => 45 + (e.rest_seconds ?? 90)));
  return sets.length ? {ms: sets.reduce((a, b) => a + b, 0) * 1000, measured: false} : null;
}
