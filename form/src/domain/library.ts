// The exercise library: which catalog entry, muscle group and picture belong to an exercise in someone's log.
// Log identifiers are never rewritten. Pictures are attached only through a reviewed mapping or an exact library id.
import {signal} from '@preact/signals';
import map from './exercise-map.json';
import indexUrl from '../data/catalog/index.json?url';
import detailsUrl from '../data/catalog/details.json?url';
import {loadJson} from '../data/json';
import {prefs} from '../data/prefs';
import type {Pick as Choice} from './session';

export interface Entry {
  id: string; name: string; equipment: string; primary: string[]; secondary: string[]; poses: number;
  category: string; level: string; mechanic: string; timed: Timed; group: string; text: string;
}
/** Holds and carries are timed in seconds, steady cardio in minutes. Everything else is counted. */
export type Timed = '' | 's' | 'min';
export interface Details { about: string; steps: string[]; tips: string[] }
interface Known { title: string; group: string; image?: string; provider?: string; art?: string }
type Ref = {title: string; exercise_template_id?: string};

export const known = map as Record<string, Known>;
export const PREFIX = 'repdb_';
const local = new Map(Object.entries(known).flatMap(([id, k]) => k.image ? [[k.image, id] as const] : []));

const groups: Record<string, string> = {
  pectoralis_major: 'Chest', serratus_anterior: 'Chest', latissimus_dorsi: 'Back', rhomboids: 'Back', trapezius: 'Back', erector_spinae: 'Back', infraspinatus_teres_minor: 'Shoulders',
  supraspinatus: 'Shoulders', anterior_deltoid: 'Shoulders', lateral_deltoid: 'Shoulders', posterior_deltoid: 'Shoulders', biceps_brachii: 'Biceps', brachialis: 'Biceps', triceps_brachii: 'Triceps',
  brachioradialis: 'Forearms', forearm_flexors: 'Forearms', forearm_extensors: 'Forearms', forearms: 'Forearms', rectus_abdominis: 'Core', obliques: 'Core', transverse_abdominis: 'Core', quadratus_lumborum: 'Core', hip_flexors: 'Core',
  gluteus_maximus: 'Glutes', gluteus_medius: 'Glutes', abductors: 'Glutes', quadriceps: 'Quadriceps', hamstrings: 'Hamstrings', adductors: 'Adductors', gastrocnemius: 'Calves', soleus: 'Calves', tibialis_anterior: 'Calves'
};
/** Anatomical artwork that stands in when no correct exercise picture exists. Neck has none, so it stays plain. */
export const groupArt: Record<string, string> = {Chest: 'pectoralis-major', Back: 'latissimus-dorsi', Shoulders: 'lateral-deltoid', Biceps: 'biceps-brachii', Triceps: 'triceps-brachii', Forearms: 'forearm-flexors',
  Core: 'rectus-abdominis', Glutes: 'gluteus-maximus', Quadriceps: 'quadriceps', Hamstrings: 'hamstrings', Adductors: 'adductors', Calves: 'gastrocnemius'};
export const groupNames = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Forearms', 'Core', 'Glutes', 'Quadriceps', 'Hamstrings', 'Adductors', 'Calves', 'Neck'];

const words = (v: string): string => v.replaceAll('_', ' ');
export const title = (v: string): string => { const t = words(v); return t.charAt(0).toUpperCase() + t.slice(1); };
export const muscleName = (m: string): string => ({pectoralis_major: 'Chest', rectus_abdominis: 'Abs', latissimus_dorsi: 'Lats', trapezius: 'Traps', erector_spinae: 'Lower back', biceps_brachii: 'Biceps', triceps_brachii: 'Triceps', gluteus_maximus: 'Glutes', gluteus_medius: 'Side glutes',
  anterior_deltoid: 'Front delts', lateral_deltoid: 'Side delts', posterior_deltoid: 'Rear delts', transverse_abdominis: 'Deep core', gastrocnemius: 'Calves', infraspinatus_teres_minor: 'Rotator cuff', tibialis_anterior: 'Shins', serratus_anterior: 'Serratus', quadriceps: 'Quads', quadratus_lumborum: 'Side lower back'} as Record<string, string>)[m] ?? title(m);
export const equipmentName = (e: string): string => ({bodyweight: 'Bodyweight', ez_bar: 'EZ bar', pull_up_bar: 'Pull-up bar', bosu_ball: 'Balance dome', suspension_trainer: 'Suspension trainer'} as Record<string, string>)[e] ?? title(e);

// Every machine gets one filter; the library names nearly thirty.
export const equipmentKind = (e: string): string => /machine|pec_deck|leg_press|leg_curl|leg_extension|hack_squat|developer|station/.test(e) && e !== 'smith_machine' ? 'Machine'
  : /band$/.test(e) ? 'Bands' : ['dumbbell', 'barbell', 'kettlebell', 'cable', 'bodyweight', 'ez_bar', 'smith_machine', 'pull_up_bar'].includes(e) ? equipmentName(e) : 'Other equipment';
export const equipmentKinds = ['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Smith machine', 'EZ bar', 'Kettlebell', 'Bodyweight', 'Pull-up bar', 'Bands', 'Other equipment'];

type Row = [string, string, string, string[], string[], number, string, string, string, Timed];
export const toEntry = (r: Row): Entry => {
  const [id, name, equipment, primary, secondary, poses, category, level, mechanic, timed] = r, mine = local.get(id);
  return {id, name, equipment, primary, secondary, poses, category, level, mechanic, timed, group: mine ? known[mine].group : groups[primary[0]] ?? 'Other',
    text: [name, mine ? known[mine].title : '', equipmentName(equipment), equipmentKind(equipment), ...primary.flatMap(m => [words(m), muscleName(m)]), groups[primary[0]] ?? ''].join(' ').toLowerCase()};
};

export type LoadState = 'idle' | 'loading' | 'ready' | 'error';
export const catalog = signal<Map<string, Entry>>(new Map());
export const catalogState = signal<LoadState>('idle');
let pending: Promise<void> | null = null;
export function loadCatalog(): Promise<void> {
  if (catalogState.value === 'ready') return Promise.resolve();
  return pending ??= (async () => {
    catalogState.value = 'loading';
    try {
      const rows = await loadJson<Row[]>(indexUrl);
      catalog.value = new Map(rows.map(r => [r[0], toEntry(r)]));
      catalogState.value = 'ready';
    } catch { catalogState.value = 'error'; }
    finally { pending = null; }
  })();
}
let details: Record<string, [string, string[], string[]]> | null = null;
export async function loadDetails(id: string): Promise<Details | null> {
  details ??= await loadJson(detailsUrl);
  const d = details![id];
  return d ? {about: d[0], steps: d[1], tips: d[2]} : null;
}

const slug = (e: Ref): string | null => e.exercise_template_id?.startsWith(PREFIX) ? e.exercise_template_id.slice(PREFIX.length) : null;
export const imageKey = (e: Ref): string => e.exercise_template_id || e.title;
/** Catalog entry for an exercise in the log, when one is genuinely the same movement. */
export const entryIdFor = (e: Ref): string | null => slug(e) ?? known[e.exercise_template_id ?? '']?.image ?? null;
export function groupOf(e: Ref): string {
  return known[e.exercise_template_id ?? '']?.group ?? catalog.value.get(entryIdFor(e) ?? '')?.group ?? 'Other';
}

export const timedIn = (e: Ref): Timed => catalog.value.get(entryIdFor(e) ?? '')?.timed ?? '';

export type Picture = {kind: 'library'; id: string; poses: number} | {kind: 'provider'; url: string; art?: string} | {kind: 'muscle'; art: string} | {kind: 'none'};
const provider = (id: string) => `https://static.exercisedb.dev/media/${id}.gif`;
export function pictureFor(e: Ref): Picture {
  const own = prefs.value.exerciseImages[imageKey(e)];
  const id = own || entryIdFor(e);
  if (id) { const entry = catalog.value.get(id); if (!entry || entry.poses) return {kind: 'library', id, poses: entry?.poses ?? 1}; }
  const k = known[e.exercise_template_id ?? ''], art = k?.art ?? groupArt[groupOf(e)];
  const ext = k?.provider ?? (/^exercisedb:([A-Za-z0-9_-]+)$/.exec(e.exercise_template_id ?? '')?.[1]);
  if (ext) return {kind: 'provider', url: provider(ext), art};
  return art ? {kind: 'muscle', art} : {kind: 'none'};
}

/** How a library entry is written into a routine or workout: existing identifier first, so history stays in one place. */
export function choose(entry: Entry): Choice {
  const mine = local.get(entry.id);
  return mine ? {title: known[mine].title, exercise_template_id: mine} : {title: entry.name, exercise_template_id: PREFIX + entry.id};
}

export interface Filter { query: string; group: string; equipment: string }
export function search(list: Iterable<Entry>, f: Filter): Entry[] {
  const q = f.query.toLowerCase().split(/\s+/).filter(Boolean), hits: [number, Entry][] = [];
  for (const e of list) {
    if (f.group && e.group !== f.group) continue;
    if (f.equipment && equipmentKind(e.equipment) !== f.equipment) continue;
    if (!q.every(w => e.text.includes(w))) continue;
    const n = e.name.toLowerCase();
    hits.push([q.length ? (n.startsWith(q[0]) ? 0 : n.includes(q[0]) ? 1 : 2) + n.length / 1000 : 0, e]);
  }
  return hits.sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name)).map(x => x[1]);
}
