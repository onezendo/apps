import {useMemo, useState} from 'preact/hooks';
import {commit, data, find, messageOf, newId} from '../data/store';
import {prefs} from '../data/prefs';
import {copy, num, same, type Exercise, type TrainingSet, type Workout} from '../data/types';
import {clean, date, dayDiff, duration, fromUnit, plural, relativeDay, toUnit, volume, weight} from '../domain/format';
import {strokes, suspects} from '../domain/analytics';
import {identity, metricOf} from '../domain/session';
import {asRoutine, correctWorkout, lasted, routineFromWorkout, saveRoutine, summarize, workoutProblem} from '../domain/training';
import {Thumb} from '../ui/figure';
import {Icon} from '../ui/icon';
import {Empty, NumberInput, Stat, change} from '../ui/bits';
import {confirm, menu, toast} from '../ui/overlay';
import {Strokes} from '../ui/strokes';
import {Pane} from '../ui/shell';
import {back, go} from '../ui/router';
import {attempt, fromTime, justFinished, kindLetter, removeWorkout, resultText, setLabel, start, timeUnit, toTime, unitFor} from './shared';
import {draftFrom} from './edit';

function UpdatePlan({w}: {w: Workout}) {
  const r = find.routine(w.routine_id), plan = useMemo(() => r ? routineFromWorkout(r, w) : null, [r, w]), t = Date.parse(w.start_time), all = data.value.workouts;
  if (!r || !plan || !plan.changed || all.some(x => x.routine_id === r.id && Date.parse(x.start_time) > t) || suspects(all).some(x => x.workout.id === w.id)) return null; // only the latest session, and never a likely typo, is worth planning from
  return <section class="card callout" aria-labelledby="plan-title"><div><h2 id="plan-title">Plan next time with this</h2><p class="meta">Update {plural(plan.changed, 'target')} in {clean(r.title)} to what you did {dayDiff(Date.now(), t) ? `on ${date(t)}` : 'today'}.</p></div>
    <button type="button" class="btn secondary" onClick={async () => { if (await attempt(() => commit(d => saveRoutine(d, plan.routine, r)))) toast(`${clean(r.title)} updated`, {action: 'Undo', run: () => void attempt(() => commit(d => { const i = d.routines.findIndex(x => x.id === r.id); if (i >= 0) d.routines[i] = r; return d; }))}); }}>Update routine</button></section>;
}

export function WorkoutDetail({id, primary = true}: {id: string; primary?: boolean}) {
  const w = find.workout(id), up = primary && {page: 'history', label: 'History'};
  if (!w) return <Pane id={'workout-' + id} title="Workout" primary={primary} back={up}><Empty icon="circle-alert" title="This workout is gone" text="It was deleted, or it belongs to a different training log."><button type="button" class="btn secondary" onClick={() => go('history', '', true)}>See your history</button></Empty></Pane>;
  const all = data.value.workouts, s = summarize(w, all), unit = prefs.value.unit, t = Date.parse(w.start_time), name = clean(w.title) || 'Workout', fresh = justFinished.value === w.id;
  const before = all.filter(x => x.id !== w.id && x.routine_id && x.routine_id === w.routine_id && Date.parse(x.start_time) < t).sort((a, b) => Date.parse(b.start_time) - Date.parse(a.start_time))[0], prior = before && summarize(before, []);
  const odd = suspects(all).filter(x => x.workout.id === w.id), won = new Map(s.records.map(x => [x.id, x]));
  const note = (a: number, b?: number) => b === undefined ? {} : {note: change(a, b).text === 'Same' ? 'same as last' : change(a, b).text + ' on last', tone: change(a, b).tone};
  const actions = <>{!fresh && <button type="button" class="round" aria-label="Correct this workout" onClick={() => go('fix', w.id)}><Icon name="pencil" /></button>}<button type="button" class="round" aria-label={`More for ${name}`} aria-haspopup="menu" onClick={e => menu(e, name, [fresh && {label: 'Correct this workout', icon: 'pencil', run: () => go('fix', w.id)}, {label: 'Do it again', icon: 'repeat', run: () => start({workout: w.id})}, {label: 'Save as a routine', icon: 'list', run: () => draftFrom(asRoutine(w, newId(), prefs.value.restSeconds))}, {label: 'Delete', icon: 'trash-2', danger: true, run: () => removeWorkout(w)}])}><Icon name="ellipsis" /></button>{fresh && <button type="button" class="btn sm primary" onClick={() => { justFinished.value = null; go('today', '', true); }}>Done</button>}</>;
  return <Pane id={'workout-' + id} title={name} large primary={primary} back={up} actions={actions}>
    <div class="title-block"><p class="eyebrow" data-tone={fresh ? 'good' : undefined}>{fresh ? 'Workout saved' : `${relativeDay(t)} · ${date(t, 'time')}`}</p><h2 class="large">{name}</h2><p class="meta">{date(t, 'long')}{new Date(t).getFullYear() === new Date().getFullYear() ? '' : `, ${new Date(t).getFullYear()}`}</p></div>
    <Strokes items={strokes(w)} height={40} spread draw={fresh} label={`${s.sets} sets across ${s.exercises} exercises`} />
    <dl class="stats"><Stat label="Time" value={duration(s.duration)} {...note(s.duration, prior?.duration)} /><Stat label="Volume" value={volume(s.volume, unit).split(' ')[0]} unit={unit} {...note(s.volume, prior?.volume)} /><Stat label="Sets" value={String(s.sets)} {...note(s.sets, prior?.sets)} /><Stat label="Reps" value={s.reps.toLocaleString('en-US')} {...note(s.reps, prior?.reps)} /></dl>
    {odd.map((x, i) => <section key={i} class="card callout" data-tone="warn"><div><h2>{weight(x.value, unitFor(x.exercise))} looks like a typo</h2><p class="meta">{clean(x.exercise.title)}. You usually use about {weight(x.usual, unitFor(x.exercise))}.</p></div><button type="button" class="btn secondary" onClick={() => go('fix', w.id)}>Correct it</button></section>)}
    {s.records.length > 0 && <section class="card" aria-labelledby="pr-title"><header class="card-head"><h2 id="pr-title">{plural(s.records.length, 'new record')}</h2><small>Estimated 1RM</small></header><div class="record-list">{s.records.map(x => <button key={x.id} type="button" class="row" onClick={() => go('exercise', x.id)}><Icon name="trophy" size={18} class="gold" /><span class="row-text"><span>{clean(x.name)}</span><small>was {weight(x.previous, unit)}</small></span><span class="row-value strong">{weight(x.value, unit)}</span></button>)}</div></section>}
    <UpdatePlan w={w} />
    {w.description && <p class="prose">{w.description}</p>}
    <section aria-labelledby="done-title"><h2 id="done-title" class="section-title">{plural(s.exercises, 'exercise')}</h2><div class="stack">{w.exercises.map((e, i) => { const u = unitFor(e); return <section key={i} class="card done-exercise"><button type="button" class="exercise-row" onClick={() => go('exercise', identity(e))}><Thumb exercise={e} size={48} /><span class="row-text"><strong>{clean(e.title)}</strong><small>{plural(e.sets.length, 'set')}{won.has(identity(e)) ? ' · new record' : ''}</small></span><Icon name="chevron-right" size={18} class="row-go" /></button>
      <ol class="result-list">{e.sets.map((x, j) => <li key={j} data-kind={kindLetter[x.type ?? ''] ? x.type : undefined}><b>{setLabel(e.sets, j)}</b><span>{resultText(x, u)}</span></li>)}</ol>{e.notes && <p class="note">{e.notes}</p>}</section>; })}</div></section>
    {!fresh && <button type="button" class="btn secondary" onClick={() => start({workout: w.id})}><Icon name="repeat" size={18} />Do it again</button>}
    {!w.routine_id && fresh && <button type="button" class="btn secondary" onClick={() => draftFrom(asRoutine(w, newId(), prefs.value.restSeconds))}><Icon name="list" size={18} />Save as a routine</button>}
  </Pane>;
}

const local = (iso: string): string => { const d = new Date(iso), p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
export function FixWorkout({id}: {id: string}) {
  const original = find.workout(id), [draft, setDraft] = useState<Workout | null>(() => original && copy(original)), [base] = useState(() => original && copy(original));
  if (!draft || !base) return <Pane id={'fix-' + id} title="Correct workout" back={{page: 'history', label: 'History'}}><Empty icon="circle-alert" title="This workout is gone" text="It was deleted, or it belongs to a different training log." /></Pane>;
  const edit = (f: (w: Workout) => void) => { const n = copy(draft); f(n); setDraft(n); }, minutes = Math.round(lasted(draft) / 60000), changed = !same(draft, base), odd = new Set(suspects(data.value.workouts).filter(x => x.workout.id === id).map(x => x.value));
  const setTimes = (start: string, ms: number) => edit(w => { w.start_time = start; w.end_time = new Date(Date.parse(start) + ms + (num(w.paused_ms) ? w.paused_ms : 0)).toISOString(); });
  const close = async () => { if (!changed || await confirm({title: 'Discard your changes?', body: 'The workout stays as it was recorded.', action: 'Discard', danger: true, cancel: 'Keep editing'})) back('workout', id); };
  const save = async () => { const problem = workoutProblem(draft); if (problem) { toast(problem, {tone: 'error'}); return; } try { await commit(d => correctWorkout(d, base, draft)); back('workout', id); toast('Workout corrected'); } catch (e) { toast(messageOf(e), {tone: 'error'}); } };
  const set = (i: number, j: number, f: (t: TrainingSet) => void) => edit(w => f(w.exercises[i].sets[j]));
  const cell = (e: Exercise, i: number, t: TrainingSet, j: number) => { const m = num(t.reps) ? 'reps' : metricOf(base.exercises[i] ?? e), n = `Set ${j + 1}`; return m === 'duration' ? <NumberInput whole={timeUnit(e).whole} value={toTime(e, t.duration_seconds)} label={`${n} ${timeUnit(e).unit}`} placeholder="—" onCommit={v => set(i, j, x => { x.duration_seconds = fromTime(e, v); })} /> : m === 'distance' ? <NumberInput value={t.distance_meters ?? null} label={`${n} metres`} placeholder="—" onCommit={v => set(i, j, x => { x.distance_meters = v; })} /> : <NumberInput whole value={t.reps ?? null} label={`${n} reps`} placeholder="—" onCommit={v => set(i, j, x => { x.reps = v; })} />; };
  return <Pane id={'fix-' + id} title="Correct workout" class="editing" actions={<><button type="button" class="btn sm secondary" onClick={close}>{changed ? 'Discard' : 'Close'}</button><button type="button" class="btn sm primary" disabled={!changed} onClick={save}>Save</button></>}>
    <div class="grid two"><div class="stack form-side"><div class="field"><label for="fix-name">Name</label><input id="fix-name" type="text" maxLength={120} value={draft.title} onInput={e => { const v = e.currentTarget.value; edit(w => { w.title = v; }); }} /></div>
    <div class="field-pair"><div class="field"><label for="fix-start">Started</label><input id="fix-start" type="datetime-local" value={local(draft.start_time)} onChange={e => { const d = new Date(e.currentTarget.value); if (!Number.isNaN(+d)) setTimes(d.toISOString(), lasted(draft)); }} /></div>
      <div class="field"><label>Minutes</label><NumberInput whole allowEmpty={false} value={minutes} label="Duration in minutes" onCommit={v => setTimes(draft.start_time, (v ?? 0) * 60000)} /></div></div></div>
    <div class="stack">{draft.exercises.map((e, i) => { const u = unitFor(e); return <section key={i} class="card edit-exercise" aria-label={clean(e.title)}><header><Thumb exercise={e} size={48} /><span class="row-text"><strong>{clean(e.title)}</strong><small>{plural(e.sets.length, 'set')}</small></span></header>
      {e.sets.length > 0 && <div class="edit-head" data-mode="reps" aria-hidden="true"><span>Set</span><span>{u}</span><span>{{reps: 'Reps', duration: timeUnit(e).head, distance: 'Metres'}[metricOf(base.exercises[i] ?? e)]}</span><span /></div>}
      {e.sets.map((t, j) => <div key={j} class="edit-set" data-mode="reps" data-odd={num(t.weight_kg) && odd.has(t.weight_kg) || undefined}><span class="set-kind" data-kind={kindLetter[t.type ?? ''] ? t.type : undefined}>{setLabel(e.sets, j)}</span><NumberInput value={num(t.weight_kg) ? toUnit(t.weight_kg, u) : null} label={`Set ${j + 1} weight in ${u}`} placeholder="—" onCommit={v => set(i, j, x => { x.weight_kg = v === null ? null : fromUnit(v, u); })} />{cell(e, i, t, j)}
        <button type="button" class="round sm" aria-label={`Remove set ${j + 1}`} onClick={() => { const was = draft; edit(w => { w.exercises[i].sets.splice(j, 1); }); toast('Set removed', {action: 'Undo', run: () => setDraft(was)}); }}><Icon name="minus" size={18} /></button></div>)}
      <button type="button" class="add-set" onClick={() => edit(w => { const x = w.exercises[i].sets, p = x.at(-1); x.push({...(p ? copy(p) : {type: 'normal', weight_kg: null, reps: null}), index: x.length}); })}><Icon name="plus" size={18} />Add set</button></section>; })}</div></div>
  </Pane>;
}
