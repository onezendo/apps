// The workout engine: pure transitions over the dataset. A running workout is stored inside the dataset after
// every change, in the shape earlier builds use, so closing the app, rotating or losing power never loses a set.
import {copy, num, some, type Dataset, type Exercise, type Metric, type Session, type TrainingSet, type Workout} from '../data/types';
export type {Metric};

export type SetKind = 'normal' | 'warmup' | 'dropset' | 'failure';
export interface Pick { title: string; exercise_template_id?: string }
interface At { exercise: number; set: number }
interface Values { weight: number | null; reps: number | null; duration?: number | null; distance?: number | null }

export type SessionAction =
  | {type: 'start'; id: string; routineId?: string | null; fromWorkout?: string | null}
  | ({id: string} & (
    | {type: 'pause' | 'resume' | 'skip' | 'cancel'}
    | {type: 'finish'; at?: number}
    | {type: 'restAdjust'; seconds: number}
    | ({type: 'complete' | 'edit'; rest?: boolean} & At & Values)
    | {type: 'addSet'; exercise: number}
    | ({type: 'removeSet'} & At)
    | ({type: 'setType'; setType: SetKind} & At)
    | {type: 'moveExercise'; exercise: number; to: number}
    | ({type: 'replaceExercise'; exercise: number; measure?: Metric} & Pick)
    | {type: 'removeExercise'; exercise: number}
    | ({type: 'addExercise'; rest_seconds?: number; measure?: Metric} & Pick)
    | {type: 'setMeasure'; exercise: number; measure: Metric}
    | {type: 'setRest'; exercise: number; seconds: number}));

export const validIdentity = (id: unknown): id is string =>
  typeof id === 'string' && /^(?:exercisedb:[A-Za-z0-9_-]+|[A-Za-z0-9_-]+)$/.test(id);

const renumber = (items: {index: number}[]) => items.forEach((x, i) => { x.index = i; });
const fail = (message: string): never => { throw Error(message); };
const bad = (v: number | null | undefined, whole: boolean) => v != null && !(Number.isFinite(v) && v >= 0 && (!whole || Number.isSafeInteger(v)));

function begin(d: Dataset, a: Extract<SessionAction, {type: 'start'}>, now: number): Dataset {
  if (d.formSession) fail('A workout is already in progress');
  const source = a.fromWorkout != null ? d.workouts.find(w => w.id === a.fromWorkout) : null;
  if (a.fromWorkout != null && !source) fail('This workout no longer exists');
  const plan = source ?? (a.routineId == null ? {title: 'Empty workout', exercises: [] as Exercise[]} : d.routines.find(r => r.id === a.routineId));
  if (!plan || !a.id || d.workouts.some(w => w.id === a.id)) return fail('This workout can’t be started');
  d.formSession = {
    id: a.id,
    routine_id: source ? source.routine_id ?? null : a.routineId ?? null,
    title: plan.title,
    start_time: new Date(now).toISOString(),
    pausedAt: null, pausedMs: 0, restUntil: 0, restRemaining: 0,
    exercises: plan.exercises.map(e => ({...e, sets: e.sets.map(t => ({...t, completed: false}))}))
  };
  return d;
}

export function transition(data: Dataset, a: SessionAction, now = Date.now()): Dataset {
  const d = copy(data);
  if (a.type === 'start') return begin(d, a, now);
  const s = d.formSession;
  if (!s || s.id !== a.id) return fail('This workout was finished or changed in another window');
  const running = () => { if (s.pausedAt !== null) fail('Resume the workout to make changes'); };
  const exercise = (i: number): Exercise => s.exercises[i] ?? fail('This exercise is no longer in the workout');
  const set = (p: At): TrainingSet => exercise(p.exercise).sets[p.set] ?? fail('This set is no longer in the workout');
  const identify = (e: Exercise, p: Pick) => {
    const title = p.title?.trim().slice(0, 120);
    if (!title) fail('Enter an exercise name');
    if (p.exercise_template_id !== undefined && !validIdentity(p.exercise_template_id)) fail('This exercise can’t be identified');
    e.title = title;
    if (p.exercise_template_id) e.exercise_template_id = p.exercise_template_id; else delete e.exercise_template_id;
  };

  switch (a.type) {
    case 'pause':
      if (s.pausedAt === null) { s.pausedAt = now; s.restRemaining = Math.max(0, s.restUntil - now); s.restUntil = 0; }
      break;
    case 'resume':
      if (s.pausedAt !== null) {
        s.pausedMs += Math.max(0, now - s.pausedAt);
        s.pausedAt = null;
        s.restUntil = s.restRemaining ? now + s.restRemaining : 0;
        s.restRemaining = 0;
      }
      break;
    case 'skip': s.restUntil = 0; s.restRemaining = 0; break;
    case 'restAdjust': {
      const delta = a.seconds * 1000;
      if (!Number.isFinite(delta)) fail('That isn’t a valid rest time');
      if (s.pausedAt !== null) s.restRemaining = Math.max(0, s.restRemaining + delta);
      else if (s.restUntil > now) s.restUntil = Math.max(now, s.restUntil + delta);
      else if (delta > 0) s.restUntil = now + delta;
      break;
    }
    case 'complete':
    case 'edit': {
      running();
      const t = set(a), e = exercise(a.exercise);
      if (a.type === 'complete' && t.completed) { t.completed = false; s.restUntil = 0; break; }
      const time = a.duration ?? null, far = a.distance ?? null;
      if (bad(a.weight, false) || bad(a.reps, true) || bad(time, true) || bad(far, false)) fail('Use numbers of zero or more');
      if (a.type === 'complete' && a.reps === null && time === null && far === null) fail('Enter what you did before completing the set');
      t.weight_kg = a.weight;
      t.reps = a.reps;
      if ('duration' in a) t.duration_seconds = time;
      if ('distance' in a) t.distance_meters = far;
      if (a.type === 'complete') {
        t.completed = true;
        const rest = a.rest === false ? 0 : Math.max(0, Number(e.rest_seconds) || 0);
        s.restUntil = rest ? now + rest * 1000 : 0;
        s.restSeconds = rest;
        s.last_set_at = now;
      }
      break;
    }
    case 'addSet': {
      running();
      const sets = exercise(a.exercise).sets, p = sets.at(-1);
      sets.push({index: sets.length, type: p?.type === 'warmup' ? 'normal' : p?.type ?? 'normal', weight_kg: p?.weight_kg ?? null, reps: p?.reps ?? null,
        ...(num(p?.duration_seconds) ? {duration_seconds: p!.duration_seconds} : {}), ...(num(p?.distance_meters) ? {distance_meters: p!.distance_meters} : {}),
        ...(p?.rep_range ? {rep_range: {...p.rep_range}} : {}), completed: false});
      break;
    }
    case 'removeSet': { running(); set(a); const e = exercise(a.exercise); e.sets.splice(a.set, 1); renumber(e.sets); break; }
    case 'setType': running(); set(a).type = a.setType; break;
    case 'moveExercise':
      running(); exercise(a.exercise);
      if (!Number.isSafeInteger(a.to) || a.to < 0 || a.to >= s.exercises.length) fail('This exercise can’t move there');
      s.exercises.splice(a.to, 0, ...s.exercises.splice(a.exercise, 1));
      renumber(s.exercises);
      break;
    case 'replaceExercise': {
      running();
      const e = exercise(a.exercise);
      if (e.sets.some(x => x.completed)) fail('Undo the completed sets before replacing this exercise');
      identify(e, a);
      for (const x of e.sets) { x.weight_kg = null; x.reps = null; } // the planned load belonged to the old exercise
      if (a.measure) { e.measure = a.measure; for (const x of e.sets) { delete x.duration_seconds; delete x.distance_meters; } }
      break;
    }
    case 'removeExercise': running(); exercise(a.exercise); s.exercises.splice(a.exercise, 1); renumber(s.exercises); break;
    case 'addExercise': {
      running();
      const r = a.rest_seconds, e: Exercise = {index: s.exercises.length, title: '', rest_seconds: Number.isSafeInteger(r) && r! >= 0 && r! <= 600 ? r : 90,
        sets: [{index: 0, type: 'normal', weight_kg: null, reps: null, completed: false}]};
      identify(e, a);
      if (a.measure) e.measure = a.measure;
      s.exercises.push(e);
      break;
    }
    case 'setMeasure': running(); exercise(a.exercise).measure = a.measure; break;
    case 'setRest': {
      if (!Number.isSafeInteger(a.seconds) || a.seconds < 0 || a.seconds > 600) fail('Rest can be up to 10 minutes');
      exercise(a.exercise).rest_seconds = a.seconds;
      break;
    }
    case 'cancel': delete d.formSession; break;
    case 'finish': {
      const exercises = s.exercises
        .map(e => ({...e, sets: e.sets.filter(t => t.completed).map(({completed: _, ...t}, index) => ({...t, index}))}))
        .filter(e => e.sets.length).map((e, index) => ({...e, index}));
      if (!exercises.length) fail('Complete at least one set first');
      if (d.workouts.some(w => w.id === s.id)) fail('This workout is already saved');
      // A workout found the next day can end when its last set did, instead of when someone noticed.
      const end = a.at !== undefined && a.at >= Date.parse(s.start_time) && a.at <= now ? a.at : now;
      const paused = s.pausedMs + (s.pausedAt !== null ? Math.max(0, end - s.pausedAt) : 0);
      const done: Workout = {id: s.id, routine_id: s.routine_id, title: s.title, start_time: s.start_time, end_time: new Date(end).toISOString(),
        ...(paused >= 1000 ? {paused_ms: Math.round(paused)} : {}), exercises};
      d.workouts.push(done);
      delete d.formSession;
      break;
    }
  }
  return d;
}

// ---------- Reading a session ----------
export const identity = (e: {exercise_template_id?: string; title: string}): string => e.exercise_template_id || e.title;
export const elapsed = (s: Session, now = Date.now()): number => Math.max(0, (s.pausedAt ?? now) - Date.parse(s.start_time) - s.pausedMs);
export const restLeft = (s: Session, now = Date.now()): number => Math.max(0, s.pausedAt === null ? s.restUntil - now : s.restRemaining);
export const counts = (s: Session) => { const all = s.exercises.flatMap(e => e.sets); return {total: all.length, done: all.filter(t => t.completed).length}; };

/** First unfinished set at or after a position, wrapping to the start. */
export function nextOpen(s: Session, from: At = {exercise: 0, set: 0}): At | null {
  const all = s.exercises.flatMap((e, x) => e.sets.map((t, i) => ({exercise: x, set: i, open: !t.completed})));
  const start = Math.max(0, all.findIndex(p => p.exercise > from.exercise || (p.exercise === from.exercise && p.set >= from.set)));
  const hit = [...all.slice(start), ...all.slice(0, start)].find(p => p.open);
  return hit ? {exercise: hit.exercise, set: hit.set} : null;
}

const warm = (t?: TrainingSet | null) => t?.type === 'warmup';
/** Warm-ups are often logged as a block of their own, under the same exercise. Such blocks are compared with each other,
    never with the working sets. */
export const alike = (a: Exercise, b: Exercise): boolean => a.sets.every(warm) === b.sets.every(warm);

/** Last recorded performance of the exercise at this position. Repeated exercises pair up in order. */
export function previousFor(workouts: Workout[], exercises: Exercise[], at: number): {exercise: Exercise; workout: Workout} | null {
  const e = exercises[at], key = identity(e), nth = exercises.slice(0, at).filter(x => identity(x) === key && alike(x, e)).length;
  for (const w of [...workouts].sort((a, b) => Date.parse(b.start_time) - Date.parse(a.start_time))) {
    const hits = w.exercises.filter(x => identity(x) === key && x.sets.length && alike(x, e));
    if (hits.length) return {exercise: hits[Math.min(nth, hits.length - 1)], workout: w};
  }
  return null;
}
/** The set to compare with: the same warm-up or the same working set, counted within the exercise. */
export function previousSet(e: Exercise, at: number, before?: Exercise | null): TrainingSet | undefined {
  const kind = warm(e.sets[at]), n = e.sets.slice(0, at).filter(t => warm(t) === kind).length;
  return before?.sets.filter(t => warm(t) === kind)[n];
}

/** What a set of this exercise measures: what was chosen for it, then what its own sets show, then what it recorded before. */
export function metricOf(e: Exercise, previous?: Exercise | null): Metric {
  if (e.measure) return e.measure;
  for (const sets of [e.sets, previous?.sets ?? []]) {
    if (sets.some(t => some(t.duration_seconds) && !num(t.reps))) return 'duration';
    if (sets.some(t => some(t.distance_meters) && !num(t.reps))) return 'distance';
    if (sets.some(t => num(t.reps) || num(t.rep_range?.start))) return 'reps';
  }
  return 'reps';
}

/** Values offered for an open set: what is entered or planned, then last time, then the bottom of the rep range. */
export function suggest(t: TrainingSet, previous?: TrainingSet | null) {
  return {
    weight: num(t.weight_kg) ? t.weight_kg : num(previous?.weight_kg) ? previous!.weight_kg! : null,
    reps: num(t.reps) ? t.reps : num(previous?.reps) ? previous!.reps! : num(t.rep_range?.start) ? t.rep_range!.start : null,
    duration: some(t.duration_seconds) ? t.duration_seconds : some(previous?.duration_seconds) ? previous!.duration_seconds! : null,
    distance: some(t.distance_meters) ? t.distance_meters : some(previous?.distance_meters) ? previous!.distance_meters! : null
  };
}
