import {describe, expect, it} from 'vitest';
import {fresh, legacy, random, fakeStore} from './legacy';
import seed from '../../src/data/seed.json';
import {transition, type SessionAction} from '../../src/domain/session';
import {summarize, oneRepMax} from '../../src/domain/training';
import {calendar, muscles, rolling, strength, totals} from '../../src/domain/analytics';
import {buildBackup, readBackup} from '../../src/data/backup';
import {known, groupOf} from '../../src/domain/library';
import {isDataset, type Dataset} from '../../src/data/types';
import {activeLog} from '../../src/data/storage';
import {readPrefs, writePrefs} from '../../src/data/prefs';
import {clean, toUnit, fromUnit, volume} from '../../src/domain/format';

const now = new Date(2026, 10, 29, 18, 31, 20);

describe('records', () => {
  it('ships exactly the records the current app ships', () => { expect(seed).toEqual(fresh()); expect(seed.workouts).toHaveLength(35); expect(seed.routines).toHaveLength(7); });
  it('keeps every exercise identifier in the log known, with the same muscle groups', () => {
    const ids = new Set([...seed.workouts, ...seed.routines].flatMap(w => w.exercises.map(e => e.exercise_template_id)));
    expect(ids.size).toBe(41);
    for (const id of ids) expect(known[id], id).toBeTruthy();
    for (const [id, group] of Object.entries(legacy.muscles.catalog)) expect(known[id].group, id).toBe(group);
  });
});

describe('workout engine', () => {
  const strip = (d: any) => { const c = JSON.parse(JSON.stringify(d)); for (const w of c.workouts) delete w.paused_ms; if (c.formSession) delete c.formSession.last_set_at; return c; }; // the two fields this build adds
  for (const start of [1, 2, 3, 4, 5, 6, 7, 8]) it(`matches the current engine step by step (sequence ${start})`, () => {
    const rnd = random(start * 7919), pick = (n: number) => Math.floor(rnd() * n);
    let a: any = fresh(), b: any = fresh(), t = +now, steps = 0, refused = 0;
    const run = (action: any) => {
      let x: any, y: any;
      try { x = legacy.engine.transition(a, action, t); } catch { x = null; }
      try { y = transition(b, action as SessionAction, t); } catch { y = null; }
      expect(!!y, JSON.stringify(action)).toBe(!!x);
      if (x) { expect(strip(y)).toEqual(x); a = x; b = strip(y); steps++; } else refused++;
    };
    const routine = fresh().routines[pick(7)];
    run({type: 'start', id: 'w' + start, routineId: routine.id});
    run({type: 'start', id: 'other', routineId: routine.id});
    for (let i = 0; i < 160; i++) {
      t += pick(90000);
      const s = a.formSession, exercise = pick(s.exercises.length + 1), sets = s.exercises[exercise]?.sets ?? [], set = pick(sets.length + 1), at = {id: s.id, exercise, set};
      const timed = sets.some((x: any) => x.duration_seconds != null);
      run([
        {type: 'complete', ...at, weight: pick(80), reps: pick(15)}, {type: 'complete', ...at, weight: null, reps: 8}, {type: 'edit', ...at, weight: pick(100) / 2, reps: pick(12)},
        {type: 'complete', ...at, weight: -1, reps: 5}, {type: 'complete', ...at, weight: 10, reps: null}, {type: 'pause', id: s.id}, {type: 'resume', id: s.id}, {type: 'resume', id: s.id},
        {type: 'skip', id: s.id}, {type: 'restAdjust', id: s.id, seconds: pick(2) ? 15 : -15}, timed ? {type: 'skip', id: s.id} : {type: 'addSet', id: s.id, exercise}, {type: 'removeSet', ...at},
        {type: 'setType', ...at, setType: ['normal', 'warmup', 'dropset', 'failure'][pick(4)]}, {type: 'moveExercise', id: s.id, exercise, to: pick(s.exercises.length + 1)},
        {type: 'replaceExercise', id: s.id, exercise, title: 'Swap', exercise_template_id: 'exercisedb:abc'}, {type: 'addExercise', id: s.id, title: ' New ', rest_seconds: 60},
        {type: 'addExercise', id: s.id, title: 'Bad', exercise_template_id: 'no spaces'}, {type: 'complete', ...at, weight: 20, reps: 10, duration: null}, {type: 'pause', id: 'stale'}
      ][pick(19)]);
    }
    run({type: 'resume', id: a.formSession.id});
    run({type: pick(2) ? 'finish' : 'cancel', id: a.formSession.id});
    expect(steps).toBeGreaterThan(60);
    expect(refused).toBeGreaterThan(5);
  });
});

describe('analysis', () => {
  const d = seed as unknown as Dataset;
  it('agrees on every workout summary and record', () => {
    for (const w of d.workouts) { const o = legacy.history.summarize(w, d.workouts), n = summarize(w, d.workouts); expect(n).toEqual({...o, records: n.records}); expect(n.records).toEqual(o.records); }
  });
  it('agrees on rolling totals, strength changes, calendar and muscle split', () => {
    const o = legacy.progress.rolling(d.workouts, now), n = rolling(d.workouts, now);
    expect([n.current.count, n.current.volume, n.current.sets, Math.round(n.current.ms / 600)]).toEqual([o.current.count, o.current.volume, o.current.sets, Math.round(o.current.minutes * 100)]);
    expect(n.days.map(x => x.totals.count > 0)).toEqual(o.days.map((x: any) => x.trained));
    expect(strength(d.workouts, 42, now).slice(0, 4).map(x => [x.id, x.first, x.last, x.change])).toEqual(legacy.progress.movers(d.workouts, now).map((x: any) => [x.id, x.first, x.last, x.change]));
    const oc = legacy.progress.calendar(d.workouts, now), nc = calendar(d.workouts, 5, now);
    expect(nc.cells.map(c => [+c.date, c.workouts > 0, c.future])).toEqual(oc.cells.map((c: any) => [+c.date, c.trained, c.future]));
    const om = new Map(legacy.progress.summarize(d.workouts, new Date(+now - 28 * 864e5), now, legacy.muscles.catalog).muscles as [string, number][]);
    const nm = new Map(muscles(d.workouts, groupOf, 28, now).filter(m => m.sets).map(m => [m.group, m.sets]));
    // Two exercises the current app leaves unclassified now have a group; everything else is identical.
    for (const [g, n] of om) if (!['Unclassified', 'Forearms', 'Neck'].includes(g)) expect(nm.get(g), g).toBe(n);
    expect([...nm.values()].reduce((a, b) => a + b, 0)).toBe([...om.values()].reduce((a, b) => a + b, 0));
    expect(totals([]).volume).toBe(0);
    expect(oneRepMax({index: 0, type: 'warmup', weight_kg: 50, reps: 5})).toBeNull();
  });
});

describe('storage formats', () => {
  it('accepts and rejects the same datasets', () => {
    const cases = [fresh(), {workouts: [], routines: []}, {workouts: []}, null, {workouts: [{id: 'a', title: 'x', exercises: [], start_time: 'bad', end_time: 'bad'}], routines: []}, {workouts: [], routines: [{id: 1, title: 'x', exercises: []}]}];
    expect(cases.map(isDataset)).toEqual([true, true, false, false, false, false]);
  });
  it('reads backups made by the current app, and writes backups it can read', () => {
    const old = legacy.backup.build({data: fresh(), mode: 'demo', preferences: {name: 'Z'}, theme: 'dark'});
    expect(readBackup(JSON.parse(JSON.stringify(old)))!.training).toEqual(fresh());
    const text = JSON.stringify(buildBackup(seed as unknown as Dataset, 'standard', {name: 'Z', unit: 'lb'}, 'obsidian'));
    expect(legacy.backup.parse(text, isDataset).training).toEqual(fresh());
  });
  it('opens the same log for the same device state', () => {
    for (const entries of [{}, {'form.training.mode.v1': 'personal'}, {'form.training.mode.v1': 'demo'}, {'form.active.workout.restart.v1': '{}'}, {'form.active.workout.restart.v1': '{}', 'form.training.mode.v1': 'demo'}] as Record<string, string>[])
      expect(activeLog(fakeStore(entries))).toBe(legacy.demo.resolve(fakeStore(entries)) === 'personal' ? 'personal' : 'standard');
  });
  it('shares preferences in both directions', () => {
    const s = fakeStore({'form.preferences.v1': JSON.stringify({name: 'Zendo', unit: 'lb', restSeconds: 120, future: 1})});
    expect(readPrefs(s)).toMatchObject({name: 'Zendo', unit: 'lb', restSeconds: 120, restAlert: true});
    writePrefs({restSeconds: 60}, s);
    expect(JSON.parse(s.map.get('form.preferences.v1')!)).toMatchObject({name: 'Zendo', unit: 'lb', restSeconds: 60, future: 1});
    expect(legacy.prefs.resolve(legacy.prefs.read(s))).toMatchObject({unit: 'lb', restSeconds: 60});
    expect(() => writePrefs({restSeconds: 9999}, s)).toThrow();
  });
  it('converts and cleans text the same way', () => {
    for (const kg of [0, 2.5, 22.68, 45.359237, 122.5]) { expect(toUnit(kg, 'lb')).toBe(legacy.prefs.toUnit(kg, 'lb')); expect(volume(kg * 100, 'lb')).toBe(legacy.prefs.volume(kg * 100, 'lb')); }
    expect(fromUnit(100, 'lb')).toBe(legacy.prefs.fromUnit(100, 'lb'));
    for (const t of ['Friday Legs 🍑', 'Wednesday Push 💥', '1️⃣ One', '🇵🇭 Pull', '  a  b ']) expect(clean(t)).toBe(legacy.muscles.cleanTitle(t));
  });
});
