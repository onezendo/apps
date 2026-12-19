// Bring records in from Hevy: its CSV export, or workouts/routines JSON from its API.
// Merging is by identity, so importing the same file twice changes nothing and existing records are never duplicated.
import {copy, num, same, type Dataset, type Exercise, type Routine, type TrainingSet, type Workout} from './types';
import {known} from '../domain/library';
import {LB} from '../domain/format';

export interface Merge { data: Dataset; added: number; updated: number; unchanged: number; routines: number }
export interface Incoming { workouts: Workout[]; routines: Routine[] }

/** RFC 4180: quoted fields may hold commas, quotes and line breaks. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = '', quoted = false;
  const s = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) { if (c !== '"') cell += c; else if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some(Boolean)) rows.push(row); row = []; }
    else cell += c;
  }
  row.push(cell); if (row.some(Boolean)) rows.push(row);
  return rows;
}

const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** "27 Nov 2026, 15:08" (local time, as Hevy writes it) or any ISO timestamp. */
export function hevyDate(v: string): string | null {
  const m = /^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(v.trim());
  const month = m ? months.indexOf(m[2].toLowerCase()) : -1;
  const d = m && month >= 0 ? new Date(+m[3], month, +m[1], +m[4], +m[5], +(m[6] ?? 0)) : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
const kinds: Record<string, string> = {warmup: 'warmup', 'warm up': 'warmup', dropset: 'dropset', 'drop set': 'dropset', failure: 'failure', normal: 'normal'};
const hash = (s: string): string => { let a = 0x811c9dc5, b = 0x1000193; for (const c of s) { a = Math.imul(a ^ c.codePointAt(0)!, 0x01000193) >>> 0; b = Math.imul(b + c.codePointAt(0)!, 0x85ebca6b) >>> 0; } return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0'); };

export function readHevyCsv(text: string, existing: Dataset): Workout[] {
  const [head, ...rows] = parseCsv(text), col = new Map((head ?? []).map((h, i) => [h.trim().toLowerCase(), i]));
  if (!['title', 'start_time', 'end_time', 'exercise_title'].every(k => col.has(k))) throw Error('This CSV isn’t a Hevy workout export.');
  const get = (r: string[], k: string) => (r[col.get(k) ?? -1] ?? '').trim();
  const number = (r: string[], k: string) => { const v = get(r, k); if (v === '') return null; const n = Number(v); return num(n) ? n : null; };
  // Reuse the identifiers this log already uses, so imported sets join the same exercise history.
  const ids = new Map<string, string>(Object.entries(known).map(([id, k]) => [k.title.toLowerCase(), id]));
  for (const x of [...existing.routines, ...existing.workouts]) for (const e of x.exercises) if (e.exercise_template_id) ids.set(e.title.toLowerCase(), e.exercise_template_id);

  const out = new Map<string, Workout>(); let last: {key: string; title: string; superset: string} | null = null;
  for (const r of rows) {
    const start = hevyDate(get(r, 'start_time')), end = hevyDate(get(r, 'end_time')), title = get(r, 'title') || 'Workout', name = get(r, 'exercise_title');
    if (!start || !name) continue;
    const key = `${start}|${title}`;
    let w = out.get(key);
    if (!w) { w = {id: 'hevy-' + hash(key), title, routine_id: null, description: get(r, 'description'), start_time: start, end_time: end && end >= start ? end : start, exercises: []}; out.set(key, w); last = null; }
    const index = number(r, 'set_index') ?? 0, superset = get(r, 'superset_id');
    let e: Exercise | undefined = w.exercises.at(-1);
    if (!e || !last || last.key !== key || last.title !== name || last.superset !== superset || index === 0) {
      const id = ids.get(name.toLowerCase());
      e = {index: w.exercises.length, title: name, notes: get(r, 'exercise_notes') || null, ...(id ? {exercise_template_id: id} : {}), superset_id: superset === '' ? null : Number(superset) || 0, sets: []};
      w.exercises.push(e);
    }
    last = {key, title: name, superset};
    const kg = number(r, 'weight_kg'), lb = number(r, 'weight_lbs'), km = number(r, 'distance_km'), mi = number(r, 'distance_miles');
    const set: TrainingSet = {index: e.sets.length, type: kinds[get(r, 'set_type').toLowerCase()] ?? 'normal', weight_kg: kg ?? (lb === null ? null : lb * LB), reps: number(r, 'reps'),
      distance_meters: km !== null ? km * 1000 : mi !== null ? mi * 1609.344 : null, duration_seconds: number(r, 'duration_seconds'), rpe: number(r, 'rpe')};
    e.sets.push(set);
  }
  if (!out.size) throw Error('No workouts were found in this file.');
  // CSV rows don't carry routine links; restore them when the title matches exactly one routine.
  for (const w of out.values()) { const hits = existing.routines.filter(x => x.title === w.title); if (hits.length === 1) w.routine_id = hits[0].id; }
  return [...out.values()];
}

const record = (v: any): boolean => v && typeof v.id === 'string' && typeof v.title === 'string' && Array.isArray(v.exercises) && v.exercises.every((e: any) => e && typeof e.title === 'string' && Array.isArray(e.sets));
/** Hevy API responses: {workouts: […]}, {routines: […]}, a single record, or a list of either. */
export function readHevyJson(value: any): Incoming | null {
  const pool = [value, value?.workout, value?.routine, ...(Array.isArray(value) ? value : []), ...(value?.workouts ?? []), ...(value?.routines ?? [])].filter(record);
  const when = (v: any) => Number.isFinite(Date.parse(v.start_time)) && Number.isFinite(Date.parse(v.end_time));
  const workouts = pool.filter(when), routines = pool.filter(v => !when(v));
  return pool.length ? {workouts, routines} : null;
}

const minute = (w: Workout) => Math.floor(Date.parse(w.start_time) / 60000);
/** Add what is new, take newer versions of what is already here, and leave everything else alone. */
export function merge(d: Dataset, incoming: Incoming): Merge {
  const data = copy(d), out = {added: 0, updated: 0, unchanged: 0, routines: 0};
  const newer = (a: {updated_at?: string}, b: {updated_at?: string}) => Date.parse(b.updated_at ?? '') > (Date.parse(a.updated_at ?? '') || 0);
  for (const w of incoming.workouts) {
    const byId = data.workouts.findIndex(x => x.id === w.id);
    if (byId >= 0) { if (newer(data.workouts[byId], w) && !same(data.workouts[byId], w)) { data.workouts[byId] = {...data.workouts[byId], ...copy(w)}; out.updated++; } else out.unchanged++; continue; }
    // The same session exported two ways (API and CSV) shares its title and start minute.
    if (data.workouts.some(x => x.title === w.title && minute(x) === minute(w))) { out.unchanged++; continue; }
    data.workouts.push(copy(w)); out.added++;
  }
  for (const r of incoming.routines) {
    const i = data.routines.findIndex(x => x.id === r.id);
    if (i < 0) { data.routines.push(copy(r)); out.routines++; }
    else if (newer(data.routines[i], r)) { const {schedule_days, archived} = data.routines[i]; data.routines[i] = {...copy(r), ...(schedule_days ? {schedule_days} : {}), ...(archived ? {archived} : {})}; out.routines++; }
  }
  return {data, ...out};
}
