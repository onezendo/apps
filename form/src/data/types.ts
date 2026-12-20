// The training dataset. Field names and units are those of the records already on people's devices
// (a Hevy export extended by earlier FORM builds). Weights are always kilograms. Unknown fields are preserved.

export type Metric = 'reps' | 'duration' | 'distance';
export interface RepRange { start: number | null; end: number | null }

export interface TrainingSet {
  index: number;
  type?: string;
  weight_kg?: number | null;
  reps?: number | null;
  distance_meters?: number | null;
  duration_seconds?: number | null;
  rep_range?: RepRange | null;
  completed?: boolean;
  [extra: string]: unknown;
}

export interface Exercise {
  index: number;
  title: string;
  notes?: string | null;
  exercise_template_id?: string;
  superset_id?: number | null;
  rest_seconds?: number | null;
  weight_unit?: 'kg' | 'lb' | 'default';
  rep_mode?: 'single' | 'range';
  /** What its sets record, when the numbers in them don't say. Absent: worked out from the sets. */
  measure?: Metric;
  sets: TrainingSet[];
  [extra: string]: unknown;
}

export interface Routine {
  id: string;
  title: string;
  description?: string;
  folder_id?: number | null;
  created_at?: string;
  updated_at?: string;
  archived?: boolean;
  /** Weekdays this routine is planned on, 0 = Sunday … 6 = Saturday. Absent: inferred from the title. */
  schedule_days?: number[];
  exercises: Exercise[];
  [extra: string]: unknown;
}

export interface Workout {
  id: string;
  title: string;
  routine_id?: string | null;
  description?: string;
  start_time: string;
  end_time: string;
  created_at?: string;
  updated_at?: string;
  /** Time the workout clock was paused; excluded from duration. */
  paused_ms?: number;
  exercises: Exercise[];
  [extra: string]: unknown;
}

export interface Session {
  id: string;
  routine_id: string | null;
  title: string;
  start_time: string;
  pausedAt: number | null;
  pausedMs: number;
  restUntil: number;
  restRemaining: number;
  restSeconds?: number;
  /** When the latest set was completed; lets a forgotten workout end at the right time. */
  last_set_at?: number;
  exercises: Exercise[];
  [extra: string]: unknown;
}

export interface Dataset {
  workouts: Workout[];
  routines: Routine[];
  formSession?: Session;
  [extra: string]: unknown;
}

const list = (v: unknown): v is unknown[] => Array.isArray(v);
const named = (v: any): boolean =>
  !!v && typeof v.id === 'string' && typeof v.title === 'string' && list(v.exercises) &&
  v.exercises.every((e: any) => !!e && typeof e.title === 'string' && list(e.sets));

/** Same acceptance rule as every earlier FORM build, so no existing dataset is ever rejected by this one. */
export function isDataset(v: unknown): v is Dataset {
  const d = v as any;
  return !!d && list(d.workouts) && list(d.routines) && d.workouts.every(named) && d.routines.every(named) &&
    d.workouts.every((w: any) => Number.isFinite(Date.parse(w.start_time)) && Number.isFinite(Date.parse(w.end_time)));
}

export const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));
export const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
export const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
/** Times and distances: exports write 0 where nothing was measured, so only more than zero counts. */
export const some = (v: unknown): v is number => num(v) && v > 0;
export const emptyDataset = (): Dataset => ({workouts: [], routines: []});
