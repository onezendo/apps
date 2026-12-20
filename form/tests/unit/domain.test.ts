import {existsSync, readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {fakeStore, fresh, legacy} from './legacy';
import seed from '../../src/data/seed.json';
import rows from '../../src/data/catalog/index.json';
import details from '../../src/data/catalog/details.json';
import {copy, isDataset, type Dataset, type Routine} from '../../src/data/types';
import {KEYS, StoreError, keptLog, load, replaceLog, revertLog, transact} from '../../src/data/storage';
import {choose, entryIdFor, groupArt, groupOf, known, pictureFor, search, toEntry} from '../../src/domain/library';
import {daysOf, expectedLength, plannedOn, today, upcoming} from '../../src/domain/schedule';
import {asRoutine, byWeek, changeRoutine, correctWorkout, deleteWorkout, lasted, restore, routineFromWorkout, saveRoutine} from '../../src/domain/training';
import {counts, elapsed, metricOf, nextOpen, previousFor, previousSet, restLeft, suggest, transition, validIdentity} from '../../src/domain/session';
import {milestones, records, strokes, suspects, weekStreak, weekly} from '../../src/domain/analytics';
import {hevyDate, merge, parseCsv, readHevyCsv, readHevyJson} from '../../src/data/hevy';
import {clock, countdown, relativeDay} from '../../src/domain/format';
import {references, detect} from '../../src/platform/hardware';
import {cornerInset, placements, posture, resolve} from '../../src/platform/layout';

const data = () => copy(seed) as unknown as Dataset;
const seeded = async () => data();
const sat = new Date(2026, 11, 19, 9, 0);

describe('storage', () => {
  it('reads the seed without writing it, then persists the first change', async () => {
    const s = fakeStore();
    expect(await load('standard', seeded, s)).toMatchObject({state: 'ready', stored: false});
    expect(s.map.size).toBe(0);
    await transact('standard', seeded, d => ({data: {...d, routines: d.routines.slice(1)}, result: null}), s);
    expect(JSON.parse(s.map.get(KEYS.standard)!).routines).toHaveLength(6);
    expect(JSON.parse(s.map.get(KEYS.standard)!).workouts).toEqual(fresh().workouts);
  });
  it('never overwrites a log it cannot read', async () => {
    const s = fakeStore({[KEYS.standard]: '{"workouts":'});
    expect((await load('standard', seeded, s)).state).toBe('corrupt');
    await expect(transact('standard', seeded, d => ({data: d, result: 0}), s)).rejects.toMatchObject({code: 'corrupt'});
    expect(s.map.get(KEYS.standard)).toBe('{"workouts":');
  });
  it('reports a full device and leaves the old log in place', async () => {
    const before = JSON.stringify(fresh()), s = {...fakeStore({[KEYS.standard]: before}), setItem: () => { throw new DOMException('full', 'QuotaExceededError'); }};
    await expect(transact('standard', seeded, d => { d.routines = []; return {data: d, result: 0}; }, s)).rejects.toMatchObject({code: 'full'});
    expect(s.getItem(KEYS.standard)).toBe(before);
  });
  it('rejects a change that would damage the log', async () => {
    const s = fakeStore();
    await expect(transact('standard', seeded, d => { (d.workouts[0] as any).start_time = 'never'; return {data: d, result: 0}; }, s)).rejects.toMatchObject({code: 'invalid'});
    expect(s.map.size).toBe(0);
  });
  it('can undo an import into a log that was open but never stored', async () => {
    const s = fakeStore(), shown = data();
    await replaceLog('standard', {workouts: [], routines: []}, s, 0, shown);
    expect(await revertLog('standard', s)).toEqual(shown);
    const empty = fakeStore(); await replaceLog('personal', shown, empty, 0, {workouts: [], routines: []});
    expect(keptLog('personal', empty), 'an empty log leaves nothing to go back to').toBeNull();
  });
  it('restores and undoes byte for byte, and refuses during a workout', async () => {
    const raw = JSON.stringify(fresh()), s = fakeStore({[KEYS.standard]: raw});
    await replaceLog('standard', {workouts: [], routines: []}, s);
    expect(keptLog('standard', s)!.raw).toBe(raw);
    await revertLog('standard', s);
    expect(s.map.get(KEYS.standard)).toBe(raw);
    const busy = JSON.stringify(transition(data(), {type: 'start', id: 'x', routineId: null}));
    await expect(replaceLog('standard', {workouts: [], routines: []}, fakeStore({[KEYS.standard]: busy}))).rejects.toBeInstanceOf(StoreError);
  });
});

describe('schedule', () => {
  const d = data();
  it('reads weekdays from names and lets explicit days win', () => {
    const r = d.routines.find(x => x.title.startsWith('Saturday'))!;
    expect(daysOf(r)).toEqual([6]);
    expect(daysOf({...r, schedule_days: [1, 4]})).toEqual([1, 4]);
    expect(daysOf({...r, schedule_days: []})).toEqual([]);
    expect(plannedOn(d, 5).map(x => x.title)).toEqual(['Friday Legs 🍑']);
  });
  it('suggests the plan, then the finished state, then rest days, then rotation', () => {
    expect(today(d, sat)).toMatchObject({kind: 'planned', routine: {title: 'Saturday Push 🚀'}});
    const r = d.routines.find(x => x.title.startsWith('Saturday'))!;
    const done = copy(d); done.workouts.push({...done.workouts[0], id: 'n', routine_id: r.id, start_time: sat.toISOString(), end_time: new Date(+sat + 36e5).toISOString()});
    expect(today(done, new Date(+sat + 2 * 36e5))).toMatchObject({kind: 'done', next: {routine: {title: 'Sunday Pull 🧲'}}});
    const only = copy(d); for (const x of only.routines) x.schedule_days = x.title.startsWith('Tuesday') ? [2] : [];
    expect(today(only, sat)).toMatchObject({kind: 'rest'});
    expect(upcoming(only, sat)!.date.getDay()).toBe(2);
    for (const x of only.routines) x.schedule_days = [];
    expect(today(only, sat)).toMatchObject({kind: 'rotation', routine: {title: 'Saturday Push 🚀'}});
    expect(today({workouts: [], routines: []}, sat)).toEqual({kind: 'none'});
    expect(expectedLength(r, d.workouts, lasted)!.measured).toBe(true);
  });
});

describe('what a set measures', () => {
  const d = data(), plans = d.routines.flatMap(r => { const s = transition(d, {type: 'start', id: 'x', routineId: r.id}, +sat).formSession!; return s.exercises.map((e, i) => ({r, e, before: previousFor(d.workouts, s.exercises, i)})); });
  it('counts reps for every planned exercise except the one that is held', () => {
    // Thursday Pull came out of Hevy with a time of 0 on most sets. That used to turn five exercises into timed ones.
    expect(plans.filter(x => x.e.sets.some(t => t.duration_seconds === 0))).not.toHaveLength(0);
    expect([...new Set(plans.filter(x => metricOf(x.e, x.before?.exercise) !== 'reps').map(x => x.e.title))]).toEqual(['Dead Hang']);
  });
  it('offers something to do for every set of every routine', () => {
    for (const {r, e, before} of plans) e.sets.forEach((t, i) => { const v = suggest(t, previousSet(e, i, before?.exercise)); expect(metricOf(e, before?.exercise) === 'reps' ? v.reps : v.duration, `${r.title}: ${e.title}`).toBeGreaterThan(0); });
  });
  it('compares working sets with working sets, and warm-ups with warm-ups', () => {
    const warm = (e: {sets: {type?: string}[]}) => e.sets.every(t => t.type === 'warmup');
    for (const {e, before} of plans) if (before) expect(warm(before.exercise), e.title).toBe(warm(e));
    const bench = plans.find(x => x.r.title.startsWith('Saturday') && x.e.title.startsWith('Incline'))!;
    expect(bench.before!.exercise.sets.map(t => t.weight_kg), 'not the warm-up that opened the last push day').toEqual([50, 50, 50]);
    const mixed = {index: 0, title: 'X', sets: ['warmup', 'normal', 'normal'].map((type, index) => ({index, type}))}, last = {index: 0, title: 'X', sets: [{index: 0, type: 'normal', reps: 9}, {index: 1, type: 'normal', reps: 7}]};
    expect([0, 1, 2].map(i => previousSet(mixed, i, last)?.reps)).toEqual([undefined, 9, 7]);
  });
  it('lets the person choose, and starts clean when an exercise is replaced', () => {
    const r = d.routines.find(x => x.title.startsWith('Monday'))!, at = r.exercises.findIndex(e => e.title === 'Dead Hang');
    let x = transition(d, {type: 'start', id: 'm', routineId: r.id}, +sat);
    x = transition(x, {type: 'replaceExercise', id: 'm', exercise: at, title: 'Pull-Up', measure: 'reps'}, +sat);
    expect(metricOf(x.formSession!.exercises[at])).toBe('reps'); expect(suggest(x.formSession!.exercises[at].sets[0])).toMatchObject({reps: null, duration: null});
    x = transition(x, {type: 'setMeasure', id: 'm', exercise: at, measure: 'distance'}, +sat);
    expect(metricOf(x.formSession!.exercises[at])).toBe('distance');
    x = transition(x, {type: 'addExercise', id: 'm', title: 'Plank', exercise_template_id: 'repdb_plank', measure: 'duration'}, +sat);
    expect(metricOf(x.formSession!.exercises.at(-1)!)).toBe('duration');
  });
  it('knows which library exercises are timed, and agrees with the log on those it already holds', () => {
    const entries = new Map((rows as any[]).map(x => [x[0], toEntry(x)]));
    expect(['plank', 'dead-hang', 'rowing-machine', 'burpees'].map(id => entries.get(id)?.timed)).toEqual(['s', 's', 'min', '']);
    for (const w of [...d.workouts, ...d.routines]) for (const e of w.exercises) { const id = entryIdFor(e), known = id && entries.get(id); if (known) expect(!!known.timed, e.title).toBe(metricOf(e) === 'duration'); }
  });
});

describe('routines and workouts', () => {
  it('creates, edits, refuses stale edits, duplicates without copying the plan', () => {
    let d = data(); const draft: Routine = {id: 'r1', title: ' Arms 💪 ', exercises: [{index: 4, title: 'Curl', sets: [{index: 9, weight_kg: 10, reps: 8}]}]};
    d = saveRoutine(d, draft, null);
    const made = d.routines.at(-1)!;
    expect(made).toMatchObject({title: 'Arms', exercises: [{index: 0, sets: [{index: 0}]}]});
    expect(() => saveRoutine(copy(d), {...made, title: 'x'}, {...made, title: 'older'})).toThrow(/another window/);
    expect(() => saveRoutine(copy(d), {...made, title: '🔥'}, made)).toThrow(/name/);
    expect(() => saveRoutine(copy(d), {...made, exercises: [{index: 0, title: 'C', sets: [{index: 0, rep_range: {start: 12, end: 8}}]}]}, made)).toThrow(/rep limit/);
    const friday = d.routines.find(r => r.title.startsWith('Friday'))!, twin = changeRoutine(copy(d), friday, {op: 'duplicate', newId: 'r2'}).routines.find(r => r.id === 'r2')!;
    expect(daysOf(twin)).toEqual([]);
    expect(changeRoutine(copy(d), friday, {op: 'move', by: -1}).routines.findIndex(r => r.id === friday.id)).toBe(1);
  });
  it('corrects, deletes and puts back a workout', () => {
    const d = data(), w = d.workouts[3];
    const fixed = correctWorkout(copy(d), w, {...copy(w), title: 'Fixed'});
    expect(fixed.workouts[3]).toMatchObject({id: w.id, title: 'Fixed', routine_id: w.routine_id});
    expect(() => correctWorkout(copy(d), w, {...copy(w), end_time: w.start_time.replace('2026', '2025')})).toThrow(/24 hours/);
    const gone = deleteWorkout(copy(d), w);
    expect(gone.data.workouts).toHaveLength(34);
    expect(restore(gone.data, 'workouts', w, gone.at).workouts).toEqual(d.workouts);
  });
  it('plans next time from what was lifted, keeping rep ranges and warm-ups apart', () => {
    const r: Routine = {id: 'r', title: 'R', exercises: [{index: 0, title: 'Press', rep_mode: 'range', sets: [{index: 0, type: 'warmup', weight_kg: 20}, {index: 1, weight_kg: 50, reps: null, rep_range: {start: 8, end: 12}}]}]};
    const w = {id: 'w', title: 'R', start_time: sat.toISOString(), end_time: sat.toISOString(), exercises: [{index: 0, title: 'Press', sets: [{index: 0, type: 'normal', weight_kg: 55, reps: 10}]}]};
    const out = routineFromWorkout(r, w);
    expect(out.changed).toBe(1);
    expect(out.routine.exercises[0].sets).toMatchObject([{weight_kg: 20}, {weight_kg: 55, reps: null, rep_range: {start: 8, end: 12}}]);
    expect(isDataset({workouts: [], routines: [asRoutine(w, 'n', 90)]})).toBe(true);
  });
  it('updates the working sets even when the warm-up block was skipped', () => {
    const press = (type: string, kg: number, reps: number | null) => ({index: 0, title: 'Press', sets: [{index: 0, type, weight_kg: kg, reps}]});
    const r: Routine = {id: 'r', title: 'R', exercises: [press('warmup', 20, 10), press('normal', 50, 8)]}, w = {id: 'w', title: 'R', start_time: sat.toISOString(), end_time: sat.toISOString(), exercises: [press('normal', 55, 8)]};
    expect(routineFromWorkout(r, w)).toMatchObject({changed: 1, routine: {exercises: [{sets: [{weight_kg: 20}]}, {sets: [{weight_kg: 55}]}]}});
  });
  it('ignores the zero times and distances that exports write for sets nobody timed', () => {
    const r: Routine = {id: 'r', title: 'R', exercises: [{index: 0, title: 'Row', sets: [{index: 0, weight_kg: 45, reps: 10}]}]}, w = {id: 'w', title: 'R', start_time: sat.toISOString(), end_time: sat.toISOString(), exercises: [{index: 0, title: 'Row', sets: [{index: 0, weight_kg: 45, reps: 10, duration_seconds: 0, distance_meters: 0}]}]};
    expect(routineFromWorkout(r, w).changed).toBe(0);
    expect(asRoutine(w, 'n', 90).exercises[0].sets[0]).toEqual({index: 0, type: 'normal', weight_kg: 45, reps: 10});
  });
  it('groups history into Monday-first weeks', () => {
    const weeks = byWeek(data().workouts, new Date(2026, 10, 29));
    expect(weeks[0].label).toBe('This week');
    expect(weeks[1].label).toBe('Last week');
    expect(weeks.reduce((a, w) => a + w.workouts.length, 0)).toBe(35);
  });
});

describe('session helpers', () => {
  const t0 = +sat, start = () => transition(data(), {type: 'start', id: 's', routineId: data().routines[0].id}, t0);
  it('subtracts pauses from the clock and from the saved duration', () => {
    let d = start();
    d = transition(d, {type: 'complete', id: 's', exercise: 0, set: 0, weight: 20, reps: 10}, t0 + 60000);
    expect(restLeft(d.formSession!, t0 + 90000)).toBe(90000);
    d = transition(d, {type: 'pause', id: 's'}, t0 + 90000);
    expect(restLeft(d.formSession!, t0 + 999999)).toBe(90000);
    d = transition(d, {type: 'resume', id: 's'}, t0 + 390000);
    expect(elapsed(d.formSession!, t0 + 400000)).toBe(100000);
    expect(counts(d.formSession!)).toEqual({total: 20, done: 1});
    d = transition(d, {type: 'finish', id: 's'}, t0 + 600000);
    expect(lasted(d.workouts.at(-1)!)).toBe(300000);
  });
  it('finds the next open set and pairs repeated exercises with their own history', () => {
    const s = start().formSession!, ws = data().workouts;
    expect(nextOpen(s)).toEqual({exercise: 0, set: 0});
    s.exercises[0].sets.forEach(t => { t.completed = true; });
    expect(nextOpen(s, {exercise: 0, set: 1})).toEqual({exercise: 1, set: 0});
    const a = previousFor(ws, s.exercises, 0)!, b = previousFor(ws, s.exercises, 1)!;
    expect(a.workout.id).toBe(b.workout.id);
    expect(a.exercise.index).not.toBe(b.exercise.index);
    expect(suggest({index: 0, weight_kg: null, reps: null, rep_range: {start: 8, end: 12}}, {index: 0, weight_kg: 40})).toMatchObject({weight: 40, reps: 8});
  });
  it('can end a forgotten workout when its last set did', () => {
    let d = transition(start(), {type: 'complete', id: 's', exercise: 0, set: 0, weight: 20, reps: 5}, t0 + 600000);
    expect(d.formSession!.last_set_at).toBe(t0 + 600000);
    d = transition(d, {type: 'pause', id: 's'}, t0 + 7200000);
    const next = t0 + 20 * 3600000;
    expect(lasted(transition(d, {type: 'finish', id: 's', at: t0 + 600000}, next).workouts.at(-1)!)).toBe(600000);
    expect(lasted(transition(d, {type: 'finish', id: 's', at: next + 1}, next).workouts.at(-1)!), 'a time in the future is ignored').toBe(7200000);
  });
  it('skips rest when automatic rest is off', () => { const d = transition(start(), {type: 'complete', id: 's', exercise: 0, set: 0, weight: 20, reps: 5, rest: false}, t0); expect(d.formSession!.restUntil).toBe(0); });
  it('formats clocks', () => { expect([clock(3723000), countdown(59001), countdown(1), countdown(0)]).toEqual(['1:02:03', '1:00', '0:01', '0:00']); expect(relativeDay(+sat + 864e5, sat)).toBe('Tomorrow'); });
});

describe('library', () => {
  const entries = (rows as any[]).map(r => toEntry(r));
  it('has an image file for every picture it promises', () => {
    for (const e of entries) for (const s of ['a', 'b'].slice(0, e.poses)) expect(existsSync(`public/exercises/full/${e.id}-${s}.webp`), e.id).toBe(true);
    for (const e of entries.filter(x => x.poses)) expect(existsSync(`public/exercises/thumb/${e.id}.webp`)).toBe(true);
    for (const a of [...Object.values(groupArt), ...Object.values(known).flatMap(k => k.art ?? [])]) expect(existsSync(`public/muscles/${a}.webp`), a).toBe(true);
    expect(entries).toHaveLength(708);
    expect(Object.keys(details)).toHaveLength(708);
  });
  it('maps the log only to entries that exist, one to one', () => {
    const used = Object.values(known).flatMap(k => k.image ?? []);
    expect(used).toHaveLength(30);
    expect(new Set(used).size).toBe(30);
    for (const id of used) expect(entries.some(e => e.id === id && e.poses > 0), id).toBe(true);
    expect(known.B123DD01.provider).toBe(legacy.catalog.mappings.B123DD01.id);
  });
  it('keeps the log identifier when a known exercise is picked again', () => {
    expect(choose(entries.find(e => e.id === 'incline-db-press')!)).toEqual({title: 'Incline Bench Press (Dumbbell)', exercise_template_id: '07B38369'});
    const c = choose(entries.find(e => e.id === 'front-squat')!);
    expect(c.exercise_template_id).toBe('repdb_front-squat');
    expect(validIdentity(c.exercise_template_id)).toBe(true);
    expect(entryIdFor(c)).toBe('front-squat');
  });
  it('never shows a picture of a different exercise', () => {
    expect(pictureFor({title: 'Behind the Back Curl (Cable)', exercise_template_id: '2DBCA395'})).toEqual({kind: 'muscle', art: 'biceps-brachii'});
    expect(pictureFor({title: 'Lying Neck Curls', exercise_template_id: '22FEDCA4'})).toEqual({kind: 'none'});
    expect(pictureFor({title: 'My own thing'})).toEqual({kind: 'none'});
    expect(pictureFor({title: 'x', exercise_template_id: 'exercisedb:Abc123'})).toMatchObject({kind: 'provider'});
    expect(groupOf({title: 'Dead Hang', exercise_template_id: 'B9380898'})).toBe('Forearms');
  });
  it('searches by name, muscle and equipment', () => {
    expect(search(entries, {query: 'incline dumb', group: '', equipment: ''}).map(e => e.id)).toContain('incline-db-press');
    expect(search(entries, {query: 'lats', group: '', equipment: 'Cable'}).length).toBeGreaterThan(3);
    expect(search(entries, {query: '', group: 'Calves', equipment: 'Machine'}).every(e => e.group === 'Calves')).toBe(true);
    expect(entries.filter(e => e.group === 'Other').map(e => e.name)).toEqual(['Corpse Pose']);
  });
});

describe('progress', () => {
  it('builds strokes, weeks, streaks and records from real sets', () => {
    const d = data(), now = new Date(2026, 10, 29, 12);
    const s = strokes(d.routines[0]);
    expect(s).toHaveLength(20);
    expect(s.every(x => x.level > .4 && x.level <= 1)).toBe(true);
    expect(weekly(d.workouts, 6, now).reduce((a, w) => a + w.totals.count, 0)).toBe(35);
    expect(weekStreak(d.workouts, now)).toBe(6);
    expect(weekStreak(d.workouts, new Date(2026, 11, 19))).toBe(0);
    const r = records(d.workouts).find(x => x.id === 'D57C2EC7')!;
    expect(r.sessions).toBe(11);
    expect(r.weight!.value).toBe(180);
    expect(milestones(d.workouts).every(m => m.value > m.previous)).toBe(true);
  });
});

describe('records', () => {
  it('prefers more reps when the weight is the same', () => {
    const r = records(data().workouts).find(x => x.name === 'Hip Thrust (Barbell)')!;
    expect([r.weight!.value, r.weight!.set.reps]).toEqual([180, 12]);
  });
});

describe('unlikely weights', () => {
  it('finds the one impossible weight in the real log and nothing else', () => {
    const d = data(), hits = suspects(d.workouts);
    expect(hits.map(x => [x.exercise.title, x.value, x.usual, x.workout.start_time.slice(0, 10)])).toEqual([['Standing Calf Raise (Machine)', 8788, 235, '2026-11-13']]);
    hits[0].set.weight_kg = 235;
    expect(suspects(d.workouts)).toEqual([]);
  });
});

describe('Hevy import', () => {
  const csv = `"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"\n`
    + `"Saturday Push 🚀","5 Dec 2026, 09:00","5 Dec 2026, 10:10","","Incline Bench Press (Dumbbell)",,"slow, ""strict""",0,"warmup",16,12,,,\n`
    + `"Saturday Push 🚀","5 Dec 2026, 09:00","5 Dec 2026, 10:10","","Incline Bench Press (Dumbbell)",,"slow, ""strict""",1,"normal",32,10,,,8\n`
    + `"Saturday Push 🚀","5 Dec 2026, 09:00","5 Dec 2026, 10:10","","Dead Hang",,"",0,"normal",,,,45,\n`;
  it('parses quoted CSV, local dates and existing identifiers', () => {
    expect(parseCsv('a,"b,""c""\nd"\r\n1,2')).toEqual([['a', 'b,"c"\nd'], ['1', '2']]);
    expect(new Date(hevyDate('5 Dec 2026, 09:00')!).getHours()).toBe(9);
    const d = data(), [w] = readHevyCsv(csv, d);
    expect(w.exercises.map(e => [e.exercise_template_id, e.sets.length])).toEqual([['07B38369', 2], ['B9380898', 1]]);
    expect(w.exercises[0].notes).toBe('slow, "strict"');
    expect(w.routine_id).toBe(d.routines.find(r => r.title.startsWith('Saturday'))!.id);
    const once = merge(d, {workouts: [w], routines: []}), twice = merge(once.data, {workouts: readHevyCsv(csv, once.data), routines: []});
    expect([once.added, twice.added, twice.unchanged]).toEqual([1, 0, 1]);
    expect(isDataset(once.data)).toBe(true);
    expect(() => readHevyCsv('a,b\n1,2', d)).toThrow(/Hevy/);
  });
  it('merges API records by id and only takes newer versions', () => {
    const d = data(), old = d.workouts[0], newer = {...copy(old), title: 'Renamed', updated_at: '2026-12-01T00:00:00Z'}, older = {...copy(d.workouts[1]), title: 'Nope', updated_at: '2020-01-01T00:00:00Z'};
    const m = merge(d, readHevyJson({workouts: [newer, older]})!);
    expect([m.updated, m.unchanged, m.added]).toEqual([1, 1, 0]);
    expect(m.data.workouts[0].title).toBe('Renamed');
    expect(m.data.workouts[1].title).toBe(d.workouts[1].title);
    expect(readHevyJson({hello: 1})).toBeNull();
  });
});

describe('Duo layout', () => {
  it('uses FORM Lab’s reference geometry and placement ledger unchanged', () => {
    for (const [id, r] of Object.entries(legacy.hardware.refs) as [keyof typeof references, any][]) {
      expect(references[id]).toMatchObject({full: r.full, safari: r.safari, offset: r.offset});
      expect(references[id].camera ?? undefined).toEqual(r.camera);
      for (const env of ['Native', 'Safari'] as const) { const {gap, ...p} = legacy.layout.resolve(id, env); expect(placements[id][env]).toEqual(p); expect(gap).toBe(12); }
    }
    for (const [w, h, a] of [[466, 678, 0], [382, 678, 0], [678, 466, 90], [678, 466, 270], [678, 466, 0], [594, 466, 90], [594, 466, 270], [669, 951, 0], [669, 869, 0], [951, 669, 90], [867, 669, 0], [393, 852, 0], [467, 680, 0], [469, 678, 0]])
      expect(detect(w, h, a)).toEqual(legacy.hardware.detect(w, h, a));
  });
  it('takes the fold from the canonical drawings and centres two columns on it', () => {
    expect(readFileSync('../design/duo/UP.svg', 'utf8')).toContain('M334.5 0V951');
    expect(readFileSync('../design/duo/UL.svg', 'utf8')).toContain('M0 334.5H951');
    const up = resolve(669, 951, 0), col = (up.width - 2 * up.margin - up.gutter) / 2;
    expect(up.margin + col + up.gutter / 2).toBe(up.foldAt!.at);
  });
  it('keeps full-screen surfaces clear of every measured camera and invents none', () => {
    expect(resolve(466, 678, 0).camera).toEqual({headLead: 0, headTrail: 68, footTrail: 0});
    expect(resolve(678, 466, 90).camera).toEqual({headLead: 76, headTrail: 0, footTrail: 0});
    expect(resolve(678, 466, 270).camera).toEqual({headLead: 0, headTrail: 0, footTrail: 76});
    for (const [w, h] of [[669, 951], [951, 669], [382, 678], [393, 852]]) expect(resolve(w, h, 0).camera).toEqual({headLead: 0, headTrail: 0, footTrail: 0});
    expect([references.UP.camera, references.UL.camera]).toEqual([null, null]);
  });
  it('reads display corners from the canonical drawings and keeps bottom bars inside them', () => {
    const folded = /M0 458V59A59 59 0 0 1 59 0H619A59 59 0 0 1 678 59V458A8 8 0 0 1 670 466H8A8 8 0 0 1 0 458Z/;
    for (const id of ['FP', 'FL1', 'FL2'] as const) expect(readFileSync(`../design/duo/${id}.svg`, 'utf8')).toMatch(folded);
    for (const id of ['UP', 'UL'] as const) expect(readFileSync(`../design/duo/${id}.svg`, 'utf8')).toContain('rx="28"');
    expect([references.FP.corners, references.FL1.corners, references.FL2.corners]).toEqual([[8, 59, 59, 8], [59, 59, 8, 8], [8, 8, 59, 59]]);
    expect(cornerInset(59, 20, 8)).toBe(16);
    expect([[466, 678, 0], [678, 466, 90], [678, 466, 270], [594, 466, 270]].map(([w, h, a]) => resolve(w, h, a).footLead)).toEqual([0, 0, 12, 0]);
  });
  it('reacts to a half-open hinge only when the browser reports segments', () => {
    expect(posture([], true)).toEqual({posture: 'flat', gap: 0});
    expect(posture([{x: 0, y: 0, width: 324, height: 951}, {x: 345, y: 0, width: 324, height: 951}], true)).toEqual({posture: 'book', gap: 21});
    expect(posture([{x: 0, y: 0, width: 951, height: 334}, {x: 0, y: 335, width: 951, height: 334}], true).posture).toBe('laptop');
    expect(posture([{x: 0, y: 0, width: 951, height: 334}, {x: 0, y: 335, width: 951, height: 334}], false).posture).toBe('flat');
  });
});
