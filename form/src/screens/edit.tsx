// Routine editor. Everything typed is kept for this browser session, so a reload or a wrong tap never costs the draft.
import {signal} from '@preact/signals';
import {useEffect, useRef} from 'preact/hooks';
import {commit, find, messageOf, newId} from '../data/store';
import {prefs, type Unit} from '../data/prefs';
import {copy, num, same, some, type Exercise, type Routine, type TrainingSet} from '../data/types';
import {clean, fromUnit, plural, restLabel, toUnit} from '../domain/format';
import {metricOf, type Pick as Picked} from '../domain/session';
import {dayLetters, dayNames, daysOf, weekOrder} from '../domain/schedule';
import {routineProblem, saveRoutine} from '../domain/training';
import {glide} from '../platform/device';
import {Thumb} from '../ui/figure';
import {Icon} from '../ui/icon';
import {Empty, NumberInput} from '../ui/bits';
import {confirm, menu, toast} from '../ui/overlay';
import {Pane} from '../ui/shell';
import {back, go} from '../ui/router';
import {pickExercises} from './exercises';
import {chooseRest} from './session';
import {fromTime, kindLetter, kindName, measureFor, planned, setLabel, timeUnit, toTime} from './shared';

interface Draft { id: string; original: Routine | null; routine: Routine }
const KEY = 'form.draft.v1';
const read = (): Draft | null => { try { const d = JSON.parse(sessionStorage.getItem(KEY) ?? 'null'); return d?.routine?.exercises && typeof d.id === 'string' ? d : null; } catch { return null; } };
const draft = signal<Draft | null>(read());
const write = (d: Draft | null) => { draft.value = d; try { if (d) sessionStorage.setItem(KEY, JSON.stringify(d)); else sessionStorage.removeItem(KEY); } catch { /* the draft still lives in memory */ } };
const blank = (): Routine => ({id: newId(), title: '', folder_id: null, schedule_days: [], exercises: []});
const newSets = (n = 3): TrainingSet[] => Array.from({length: n}, (_, index) => ({index, type: 'normal', weight_kg: null, reps: null}));
const started = (id: string): Draft => { const r = id === 'new' ? null : find.routine(id); return {id, original: r ? copy(r) : null, routine: r ? copy(r) : blank()}; };
const dirty = (d: Draft) => d.original ? !same(d.original, d.routine) : !!(clean(d.routine.title) || d.routine.exercises.length || d.routine.schedule_days?.length);

/** Start a routine from something else, such as a finished workout. */
export function draftFrom(r: Routine): void { write({id: 'new', original: null, routine: r}); go('edit', 'new'); }
export const unsaved = (id: string): boolean => { const d = draft.value; return !!d && d.id === id && dirty(d); };

type Mode = 'reps' | 'range' | 'duration' | 'distance';
const modeOf = (e: Exercise): Mode => { const m = metricOf(e); return m !== 'reps' ? m : e.rep_mode === 'range' || (e.rep_mode !== 'single' && e.sets.some(t => t.rep_range?.start != null)) ? 'range' : 'reps'; };
const modeName: Record<Mode, string> = {reps: 'Reps', range: 'Rep range', duration: 'Time', distance: 'Distance'};
function setMode(e: Exercise, to: Mode): void {
  for (const t of e.sets) {
    const reps = num(t.reps) ? t.reps : num(t.rep_range?.end) ? t.rep_range!.end : num(t.rep_range?.start) ? t.rep_range!.start : null;
    if (to === 'range') { t.rep_range = {start: t.rep_range?.start ?? reps ?? 8, end: t.rep_range?.end ?? (reps !== null ? Math.max(reps, (t.rep_range?.start ?? reps)) : 12)}; t.reps = null; t.duration_seconds = null; t.distance_meters = null; }
    if (to === 'reps') { t.reps = reps; t.rep_range = null; t.duration_seconds = null; t.distance_meters = null; }
    if (to === 'duration') { t.duration_seconds = some(t.duration_seconds) ? t.duration_seconds : timeUnit(e).factor === 60 ? 600 : 30; t.reps = null; t.rep_range = null; t.distance_meters = null; }
    if (to === 'distance') { t.distance_meters = some(t.distance_meters) ? t.distance_meters : 500; t.reps = null; t.rep_range = null; t.duration_seconds = null; }
  }
  if (to === 'duration' || to === 'distance') e.measure = to; else delete e.measure;
  e.rep_mode = to === 'range' ? 'range' : 'single';
}

export function EditRoutine({id}: {id: string}) {
  const now = draft.value?.id === id ? draft.value : null, fallback = useRef<Draft | null>(null);
  if (!now && fallback.current?.id !== id) fallback.current = started(id);
  const d = now ?? fallback.current!, r = d.routine, changed = dirty(d), problem = routineProblem(r), list = useRef<HTMLDivElement>(null);
  useEffect(() => { const warn = (e: BeforeUnloadEvent) => { if (unsaved(id)) { try { if (sessionStorage.getItem(KEY)) return; } catch { /* storage refused */ } e.preventDefault(); } }; addEventListener('beforeunload', warn); return () => removeEventListener('beforeunload', warn); }, [id]);
  if (id !== 'new' && !d.original) return <Pane id={'edit-' + id} title="Edit routine" back={{page: 'workouts', label: 'Workouts'}}><Empty icon="circle-alert" title="This routine is gone" text="It was deleted, or it belongs to a different training log."><button type="button" class="btn secondary" onClick={() => go('workouts', '', true)}>See your routines</button></Empty></Pane>;

  const change = (f: (r: Routine) => void) => { const next = copy(d.routine); f(next); write({...d, routine: next}); };
  const ex = (i: number, f: (e: Exercise) => void) => change(x => f(x.exercises[i]));
  const set = (i: number, j: number, f: (t: TrainingSet) => void) => ex(i, e => f(e.sets[j]));
  const undoable = (text: string, f: (r: Routine) => void) => { const before = d; change(f); toast(text, {action: 'Undo', run: () => write(before)}); };
  const unitOf = (e: Exercise): Unit => e.weight_unit === 'kg' || e.weight_unit === 'lb' ? e.weight_unit : prefs.value.unit;
  const leave = () => id === 'new' ? back('workouts') : back('routine', id);
  const discard = async () => { if (changed && !await confirm({title: d.original ? 'Discard your changes?' : 'Discard this routine?', body: d.original ? 'The routine stays as it was.' : 'What you’ve added so far will be lost.', action: 'Discard', danger: true, cancel: 'Keep editing'})) return; write(null); fallback.current = null; leave(); };
  const save = async () => {
    if (problem) { toast(problem, {tone: 'error'}); (document.querySelector(clean(r.title) ? '[aria-invalid="true"]' : '#routine-name') as HTMLElement | null)?.focus(); return; }
    try { await commit(x => saveRoutine(x, r, d.original)); write(null); fallback.current = null; if (d.original) back('routine', r.id); else go('routine', r.id, true); toast(d.original ? 'Routine saved' : 'Routine created'); }
    catch (e) { toast(messageOf(e), {tone: 'error'}); }
  };
  const add = async () => { const picks = await pickExercises('Add exercises', true); if (!picks.length) return; change(x => { for (const p of picks) x.exercises.push(planned(p, x.exercises.length)); }); requestAnimationFrame(() => list.current?.children[r.exercises.length]?.scrollIntoView({block: 'start', behavior: glide()})); };
  const days = daysOf(r), toggleDay = (w: number) => change(x => { const on = daysOf(x); x.schedule_days = on.includes(w) ? on.filter(y => y !== w) : [...on, w].sort(); });
  const more = (ev: Event, e: Exercise, i: number) => { const mode = modeOf(e), unit = unitOf(e); void menu(ev, clean(e.title), [
    {label: `Rest ${restLabel(e.rest_seconds)}`, icon: 'timer', run: async () => { const n = await chooseRest(e.rest_seconds); if (n !== undefined) ex(i, x => { x.rest_seconds = n; }); }},
    ...(['reps', 'range', 'duration', 'distance'] as const).map(m => ({label: `Target ${modeName[m].toLowerCase()}`, icon: m === 'duration' ? 'clock' as const : m === 'distance' ? 'ruler' as const : 'target' as const, checked: mode === m, run: () => ex(i, x => setMode(x, m))})),
    {label: `Weights in ${unit === 'kg' ? 'lb' : 'kg'}`, icon: 'scale', run: () => ex(i, x => { x.weight_unit = unit === 'kg' ? 'lb' : 'kg'; })},
    {label: e.notes == null ? 'Add a note' : 'Remove the note', icon: 'notebook-pen', run: () => ex(i, x => { x.notes = x.notes == null ? '' : null; })},
    {label: 'Replace', icon: 'repeat', run: async () => { const [p] = await pickExercises('Replace with', false); if (p) undoable('Exercise replaced', x => { const t: Exercise & Picked = x.exercises[i], m = measureFor(p); t.title = p.title; if (p.exercise_template_id) t.exercise_template_id = p.exercise_template_id; else delete t.exercise_template_id; if (m !== metricOf(t)) setMode(t, m === 'reps' ? 'range' : m); }); }},
    {label: 'Duplicate', icon: 'copy', run: () => change(x => { x.exercises.splice(i + 1, 0, copy(x.exercises[i])); })},
    {label: 'Move up', icon: 'arrow-up', disabled: i === 0, run: () => change(x => { x.exercises.splice(i - 1, 0, ...x.exercises.splice(i, 1)); })}, {label: 'Move down', icon: 'arrow-down', disabled: i === r.exercises.length - 1, run: () => change(x => { x.exercises.splice(i + 1, 0, ...x.exercises.splice(i, 1)); })},
    {label: 'Remove', icon: 'trash-2', danger: true, run: () => undoable(`${clean(e.title)} removed`, x => { x.exercises.splice(i, 1); })}]); };

  return <Pane id={'edit-' + id} title={d.original ? 'Edit routine' : 'New routine'} class="editing" actions={<><button type="button" class="btn sm secondary" onClick={discard}>{changed ? 'Discard' : 'Close'}</button><button type="button" class="btn sm primary" onClick={save} disabled={!changed}>Save</button></>}>
    <div class="grid two"><div class="stack form-side"><div class="field"><label for="routine-name">Name</label><input id="routine-name" type="text" maxLength={120} value={r.title} placeholder="Upper body, Leg day…" autocomplete="off" enterkeyhint="done" onInput={e => { const v = e.currentTarget.value; change(x => { x.title = v; }); }} /></div>
    <div class="field"><span class="label" id="days-label">Days</span><div class="days" role="group" aria-labelledby="days-label">{weekOrder.map(w => <button key={w} type="button" aria-pressed={days.includes(w)} aria-label={dayNames[w]} onClick={() => toggleDay(w)}>{dayLetters[w]}</button>)}</div>
      {!Array.isArray(r.schedule_days) && days.length > 0 && <p class="hint">Taken from the name. Tap a day to change it.</p>}</div>
    <div class="field"><label for="routine-notes">Notes</label><textarea id="routine-notes" rows={2} maxLength={1000} value={r.description ?? ''} placeholder="Anything worth remembering" onInput={e => { const v = e.currentTarget.value; change(x => { x.description = v; }); }} /></div></div>
    <div class="stack"><h2 class="section-title">{r.exercises.length ? plural(r.exercises.length, 'exercise') : 'Exercises'}</h2>
    <div class="stack" ref={list}>{r.exercises.map((e, i) => { const mode = modeOf(e), unit = unitOf(e); return <section key={i} class="card edit-exercise" aria-label={clean(e.title)}>
      <header><Thumb exercise={e} size={48} /><span class="row-text"><strong>{clean(e.title)}</strong><small>Rest {restLabel(e.rest_seconds)}{e.weight_unit && e.weight_unit !== 'default' && e.weight_unit !== prefs.value.unit ? ` · in ${e.weight_unit}` : ''}</small></span><button type="button" class="round" aria-label={`More for ${clean(e.title)}`} aria-haspopup="menu" onClick={ev => more(ev, e, i)}><Icon name="ellipsis" /></button></header>
      {e.notes != null && <textarea class="small" rows={2} maxLength={1000} value={e.notes} aria-label={`Note for ${clean(e.title)}`} placeholder="A note you’ll see while training" onInput={ev => { const v = ev.currentTarget.value; ex(i, x => { x.notes = v; }); }} />}
      {e.sets.length > 0 && <div class="edit-head" data-mode={mode} aria-hidden="true"><span>Set</span><span>{unit}</span><span>{mode === 'range' ? 'Rep range' : mode === 'reps' ? 'Reps' : mode === 'duration' ? timeUnit(e).head : 'Metres'}</span><span /></div>}
      {e.sets.map((t, j) => { const n = `Set ${j + 1}`, kind = t.type ?? 'normal'; return <div key={j} class="edit-set" data-mode={mode}>
        <button type="button" class="set-kind" data-kind={kindLetter[kind] ? kind : undefined} aria-haspopup="menu" aria-label={`${n}: ${kindName[kind] ?? 'set'}. Change type`} onClick={ev => menu(ev, `${n} type`, (['normal', 'warmup', 'dropset', 'failure'] as const).map(k => ({label: kindName[k], icon: 'layers' as const, checked: kind === k, run: () => set(i, j, x => { x.type = k; })})))}>{setLabel(e.sets, j)}</button>
        <NumberInput value={num(t.weight_kg) ? toUnit(t.weight_kg, unit) : null} placeholder="—" label={`${n} weight in ${unit}`} onCommit={v => set(i, j, x => { x.weight_kg = v === null ? null : fromUnit(v, unit); })} />
        {mode === 'range' ? <span class="range"><NumberInput whole value={t.rep_range?.start ?? null} placeholder="—" label={`${n} lowest reps`} onCommit={v => set(i, j, x => { x.rep_range = {start: v, end: x.rep_range?.end ?? null}; x.reps = null; })} /><i>–</i><NumberInput whole value={t.rep_range?.end ?? null} placeholder="—" label={`${n} highest reps`} onCommit={v => set(i, j, x => { x.rep_range = {start: x.rep_range?.start ?? null, end: v}; x.reps = null; })} /></span>
          : mode === 'reps' ? <NumberInput whole value={t.reps ?? null} placeholder="—" label={`${n} reps`} onCommit={v => set(i, j, x => { x.reps = v; })} />
            : mode === 'duration' ? <NumberInput whole={timeUnit(e).whole} value={some(t.duration_seconds) ? toTime(e, t.duration_seconds) : null} placeholder="—" label={`${n} ${timeUnit(e).unit}`} onCommit={v => ex(i, x => { x.measure = 'duration'; x.sets[j].duration_seconds = fromTime(x, v); })} />
              : <NumberInput value={some(t.distance_meters) ? t.distance_meters : null} placeholder="—" label={`${n} metres`} onCommit={v => ex(i, x => { x.measure = 'distance'; x.sets[j].distance_meters = v; })} />}
        <button type="button" class="round sm" aria-label={`Remove ${n.toLowerCase()}`} onClick={() => undoable('Set removed', x => { x.exercises[i].sets.splice(j, 1); })}><Icon name="minus" size={18} /></button></div>; })}
      <button type="button" class="add-set" onClick={() => ex(i, x => { const p = x.sets.at(-1); x.sets.push(p ? {...copy(p), index: x.sets.length, type: p.type === 'warmup' ? 'normal' : p.type} : newSets(1)[0]); })}><Icon name="plus" size={18} />Add set</button></section>; })}</div>
    {!r.exercises.length && <Empty icon="dumbbell" title="No exercises yet" text="Choose a few at once. Sets, weights and rest can be adjusted right here." />}
    <button type="button" class={'btn ' + (r.exercises.length ? 'secondary' : 'primary')} onClick={add}><Icon name="plus" size={18} />Add exercises</button></div></div>
  </Pane>;
}
