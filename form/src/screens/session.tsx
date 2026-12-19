// The running workout. One set is always in focus: its values sit under the thumb, everything else is one tap away.
import {signal} from '@preact/signals';
import {useEffect, useRef} from 'preact/hooks';
import {act, data, session} from '../data/store';
import {prefs} from '../data/prefs';
import {num, type Exercise, type Session} from '../data/types';
import {clean, clock, countdown, date, duration, fromUnit, plural, restLabel, toUnit, volume} from '../domain/format';
import {strokes} from '../domain/analytics';
import {catalogState, groupOf, loadCatalog} from '../domain/library';
import {counts, elapsed, identity, metricOf, nextOpen, previousFor, restLeft, suggest, type Metric, type SessionAction, type SetKind} from '../domain/session';
import {setVolume} from '../domain/training';
import {frame} from '../platform/layout';
import {keepAwake, readySound} from '../platform/device';
import {Figure, Thumb} from '../ui/figure';
import {Icon} from '../ui/icon';
import {Choice, Empty, NumberInput} from '../ui/bits';
import {confirm, menu, sheet, toast} from '../ui/overlay';
import {Strokes} from '../ui/strokes';
import {useClock} from '../ui/shell';
import {back, go, movement} from '../ui/router';
import {attempt, justFinished, kindLetter, kindName, resultText, secondsText, setLabel, unitFor} from './shared';
import {pickExercises} from './exercises';

interface Values { weight: number | null; reps: number | null; duration: number | null; distance: number | null }
interface At { exercise: number; set: number }
/** Where the person is, and what they have dialled in but not completed. Kept outside the screen so leaving it loses nothing. */
const focus = signal<(At & {id: string}) | null>(null);
const draft = signal<{key: string; v: Values} | null>(null);
const hold = signal<{key: string; since: number} | null>(null);

const exists = (s: Session, p: At | null): p is At => !!p && !!s.exercises[p.exercise]?.sets[p.set];
function focused(s: Session): At | null {
  const f = focus.value;
  if (f && f.id === s.id && exists(s, f)) return f;
  const open = nextOpen(s); if (open) return open;
  const x = s.exercises.findLastIndex(e => e.sets.length); return x < 0 ? null : {exercise: x, set: s.exercises[x].sets.length - 1};
}
const look = (s: Session, p: At | null) => { focus.value = p && {id: s.id, exercise: p.exercise, set: p.set}; draft.value = null; hold.value = null; };
const keyOf = (s: Session, p: At) => `${s.id}:${p.exercise}:${p.set}`;

function offered(s: Session, p: At): Values {
  const e = s.exercises[p.exercise], before = previousFor(data.value.workouts, s.exercises, p.exercise)?.exercise, t = e.sets[p.set], d = draft.value;
  if (d?.key === keyOf(s, p)) return d.v;
  if (t.completed) return {weight: t.weight_kg ?? null, reps: t.reps ?? null, duration: t.duration_seconds ?? null, distance: t.distance_meters ?? null};
  // Within one exercise, carry on from what was just done rather than from the plan.
  const twin = e.sets.slice(0, p.set).reverse().find(x => x.completed && (x.type === 'warmup') === (t.type === 'warmup')), v = suggest(t, before?.sets[p.set]);
  return {...v, weight: twin && num(twin.weight_kg) && !num(t.weight_kg) ? twin.weight_kg : v.weight, reps: v.reps ?? (twin && num(twin.reps) ? twin.reps : null)};
}
const payload = (m: Metric, v: Values) => ({weight: v.weight, reps: m === 'reps' ? v.reps : null, ...(m === 'duration' ? {duration: v.duration} : {}), ...(m === 'distance' ? {distance: v.distance} : {})});

const run = (a: SessionAction) => attempt(() => act(a));

// ---------- Values ----------
function Stepper({label, value, unit, step, whole, onChange, disabled, children}: {label: string; value: number | null; unit: string; step: number; whole?: boolean; onChange: (v: number | null) => void; disabled?: boolean; children?: preact.ComponentChildren}) {
  const t = useRef(0), held = useRef(false), latest = useRef(value); latest.current = value;
  const by = (n: number) => { const now = latest.current ?? 0, next = Math.max(0, n > 0 ? Math.floor(now / step + 1e-6) * step + step : Math.ceil(now / step - 1e-6) * step - step); latest.current = Number(next.toFixed(2)); onChange(latest.current); };
  const stop = () => { clearTimeout(t.current); clearInterval(t.current); t.current = 0; };
  useEffect(() => stop, []);
  const press = (n: number) => ({
    onPointerDown: (e: PointerEvent) => { if (e.button || disabled) return; held.current = false; stop(); t.current = window.setTimeout(() => { held.current = true; by(n); t.current = window.setInterval(() => by(n), 90); }, 420); },
    onPointerUp: stop, onPointerLeave: stop, onPointerCancel: stop, onContextMenu: (e: Event) => e.preventDefault(),
    onClick: () => { if (held.current) { held.current = false; return; } by(n); }
  });
  return <div class="stepper" role="group" aria-label={label}>
    <button type="button" aria-label={`Less, ${label.toLowerCase()}`} disabled={disabled || !value} {...press(-1)}><Icon name="minus" size={22} /></button>
    <div class="stepper-value">{children ?? <NumberInput value={value} onCommit={onChange} label={label} whole={whole} placeholder="—" disabled={disabled} />}<small>{unit}</small></div>
    <button type="button" aria-label={`More, ${label.toLowerCase()}`} disabled={disabled} {...press(1)}><Icon name="plus" size={22} /></button></div>;
}

/** Timed sets can be measured here: start, hold, stop. The seconds land in the set. */
function Hold({s, p, value, onStop}: {s: Session; p: At; value: number | null; onStop: (seconds: number) => void}) {
  const key = keyOf(s, p), on = hold.value?.key === key, now = useClock(on);
  if (!on) return <button type="button" class="btn secondary" onClick={() => { readySound(); hold.value = {key, since: Date.now()}; }}><Icon name="timer" size={18} />Time it</button>;
  const sec = Math.floor((now - hold.value!.since) / 1000);
  return <button type="button" class="btn secondary timing" onClick={() => { hold.value = null; onStop(Math.max(1, sec)); }}><Icon name="square" size={16} />Stop at {secondsText(sec)}{value ? <small>of {secondsText(value)}</small> : null}</button>;
}

// ---------- Actions ----------
async function finish(s: Session): Promise<void> {
  const c = counts(s), left = c.total - c.done, last = num(s.last_set_at) ? s.last_set_at : 0, idle = last ? Date.now() - last : 0;
  if (!c.done) { if (await confirm({title: 'Nothing is done yet', body: 'A workout needs at least one completed set to be saved.', action: 'Discard workout', danger: true, cancel: 'Keep going'}) && await run({type: 'cancel', id: s.id})) go('today', '', true); return; }
  let at: number | undefined;
  if (idle > 45 * 60000) {
    const pick = await sheet<'then' | 'now'>('When did you finish?', close => <><p class="sheet-text">Your last set was {clock(idle).split(':').length > 2 ? duration(idle) : plural(Math.round(idle / 60000), 'minute')} ago{left ? `, and ${plural(left, 'set')} ${left === 1 ? 'isn’t' : 'aren’t'} done and won’t be saved` : ''}.</p>
      <div class="sheet-actions"><button type="button" class="btn primary" data-autofocus onClick={() => close('then')}>After my last set, {date(last, 'time')}</button><button type="button" class="btn secondary" onClick={() => close('now')}>Just now</button></div></>);
    if (!pick) return;
    if (pick === 'then') at = last;
  } else if (left && !await confirm({title: 'Finish now?', body: `${plural(left, 'set')} ${left === 1 ? 'isn’t' : 'aren’t'} done. Only completed sets are saved.`, action: 'Finish workout', cancel: 'Keep going'})) return;
  if (!await run({type: 'finish', id: s.id, at})) return;
  look(s, null); focus.value = null; justFinished.value = s.id; go('workout', s.id, true);
}
async function discard(s: Session): Promise<void> {
  const c = counts(s);
  if (await confirm({title: 'Discard this workout?', body: c.done ? `${plural(c.done, 'completed set')} will be lost. This can’t be undone.` : 'Nothing has been recorded yet.', action: 'Discard workout', danger: true, cancel: 'Keep going'}) && await run({type: 'cancel', id: s.id})) { focus.value = null; go('today', '', true); toast('Workout discarded'); }
}
const rests = [0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300];
export async function chooseRest(now: number | null | undefined): Promise<number | undefined> {
  const list = now && !rests.includes(now) ? [...rests, now].sort((a, b) => a - b) : rests;
  return sheet<number>('Rest after each set', close => <div class="rows" role="radiogroup" aria-label="Rest time">{list.map(n => <Choice key={n} label={n ? restLabel(n) : 'No rest timer'} checked={(now ?? 0) === n} onPick={() => close(n)} />)}</div>);
}
async function add(s: Session): Promise<void> {
  const picks = await pickExercises('Add exercises', true);
  for (const c of picks) if (!await run({type: 'addExercise', id: s.id, ...c, rest_seconds: prefs.value.restSeconds})) return;
  if (picks.length) { const n = session.value!; look(n, {exercise: n.exercises.length - picks.length, set: 0}); }
}

// ---------- Screen ----------
function Sets({s, p, unit, metric, locked, onToggle}: {s: Session; p: At; unit: 'kg' | 'lb'; metric: Metric; locked: boolean; onToggle: (i: number) => void}) {
  const e = s.exercises[p.exercise], before = previousFor(data.value.workouts, s.exercises, p.exercise)?.exercise;
  return <ol class="sets" aria-label="Sets">{e.sets.map((t, i) => {
    const on = i === p.set, kind = t.type ?? 'normal', was = before?.sets[i], lo = t.rep_range?.start, hi = t.rep_range?.end;
    const plan = t.completed ? resultText(t, unit) : on ? resultText({...t, weight_kg: offered(s, p).weight, reps: metric === 'reps' ? offered(s, p).reps : null, duration_seconds: offered(s, p).duration, distance_meters: offered(s, p).distance}, unit)
      : !num(t.reps) && (num(lo) || num(hi)) ? `${num(t.weight_kg) && t.weight_kg > 0 ? `${toUnit(t.weight_kg, unit)} ${unit} × ` : ''}${[lo, hi].filter(num).join('–')}${num(t.weight_kg) && t.weight_kg > 0 ? '' : ' reps'}` : resultText({...t, weight_kg: t.weight_kg ?? was?.weight_kg}, unit);
    return <li key={i} data-on={on || undefined} data-done={t.completed || undefined} data-kind={kindLetter[kind] ? kind : undefined}>
      <button type="button" class="set-main" aria-current={on ? 'step' : undefined} onClick={() => look(s, {exercise: p.exercise, set: i})}><b><span class="sr">{kindName[kind] ?? 'Set'} </span>{setLabel(e.sets, i)}</b><span>{plan}</span>{was && <small><span class="sr">, last time </span>{resultText(was, unit)}</small>}{t.completed && <span class="sr">, done</span>}</button>
      <button type="button" class="check" aria-pressed={!!t.completed} disabled={locked} aria-label={t.completed ? `Set ${i + 1} done. Mark as not done` : `Complete set ${i + 1}`} onClick={() => onToggle(i)}><Icon name="check" size={18} /></button></li>;
  })}</ol>;
}

function Queue({s, p}: {s: Session; p: At | null}) {
  return <section class="queue" aria-label="All exercises"><header class="week-head"><h3>All exercises</h3><small>{plural(s.exercises.length, 'exercise')}</small></header><div class="card list">
    {s.exercises.map((e, i) => { const done = e.sets.filter(t => t.completed).length, all = done === e.sets.length && done > 0; return <button key={i} type="button" class="exercise-row" aria-current={p?.exercise === i ? 'step' : undefined} onClick={() => { const open = e.sets.findIndex(t => !t.completed); look(s, {exercise: i, set: open < 0 ? Math.max(0, e.sets.length - 1) : open}); document.querySelector('.stage-body')?.scrollTo({top: 0, behavior: 'smooth'}); }}>
      <Thumb exercise={e} size={48} /><span class="row-text"><strong>{clean(e.title)}</strong><small>{all ? 'Done' : done ? `${done} of ${e.sets.length} sets` : plural(e.sets.length, 'set')}</small></span>{all && <Icon name="check" size={18} class="done-mark" />}</button>; })}
    <button type="button" class="exercise-row add" onClick={() => add(s)}><span class="thumb" style={{'--thumb': '48px'}}><Icon name="plus" size={20} /></span><span class="row-text"><strong>Add exercises</strong></span></button></div></section>;
}

/** Counts down between sets, then says what comes next. */
function Rest({s, p}: {s: Session; p: At | null}) {
  const now = useClock(true), left = restLeft(s, now), paused = s.pausedAt !== null, full = Math.max(1, (s.restSeconds ?? 0) * 1000), e = p && s.exercises[p.exercise];
  if (paused) return <div class="rest" data-state="paused"><div class="rest-text"><strong>Paused</strong><small>{left > 0 ? `${countdown(left)} of rest left` : 'The clock is stopped'}</small></div></div>;
  if (left <= 0) return null;
  return <div class="rest" data-state="resting" style={{'--left': Math.min(1, left / full)}}><span class="rest-line" aria-hidden="true" />
    <div class="rest-text"><strong role="timer" aria-label={`Rest, ${countdown(left)} left`}>{countdown(left)}</strong><small>{e ? `Rest, then ${clean(e.title)}` : 'Rest'}</small></div>
    <div class="rest-actions"><button type="button" class="chip" aria-label="15 seconds less" onClick={() => run({type: 'restAdjust', id: s.id, seconds: -15})}>−15</button><button type="button" class="chip" aria-label="15 seconds more" onClick={() => run({type: 'restAdjust', id: s.id, seconds: 15})}>+15</button><button type="button" class="chip" onClick={() => run({type: 'skip', id: s.id})}>Skip</button></div></div>;
}
const Elapsed = ({s}: {s: Session}) => { const now = useClock(true); return <>{clock(elapsed(s, now))}</>; };

export function SessionScreen() {
  const s = session.value, save = useRef(0), saying = useRef<HTMLParagraphElement>(null), title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (catalogState.value === 'idle') void loadCatalog(); if (movement.value !== 'none') title.current?.focus({preventScroll: true}); }, []);
  useEffect(() => { keepAwake(!!s && s.pausedAt === null); return () => keepAwake(false); }, [!!s, s?.pausedAt, prefs.value.keepAwake]);
  const p = s ? focused(s) : null;
  const flush = async () => {
    clearTimeout(save.current); save.current = 0;
    const n = session.value, d = draft.value; if (!n || !d || n.pausedAt !== null) return;
    const [id, x, i] = [d.key.slice(0, d.key.lastIndexOf(':', d.key.lastIndexOf(':') - 1)), ...d.key.split(':').slice(-2).map(Number)] as [string, number, number];
    const e = n.exercises[x], t = e?.sets[i]; if (id !== n.id || !t) return;
    const m = metricOf(e, previousFor(data.value.workouts, n.exercises, x)?.exercise);
    await run({type: 'edit', id: n.id, exercise: x, set: i, ...payload(m, d.v)});
  };
  // Keep the set in focus visible when it changes or when the rest bar takes some of the room.
  useEffect(() => { document.querySelector('.sets [data-on]')?.scrollIntoView({block: 'nearest', behavior: movement.value === 'none' ? 'auto' : 'smooth'}); }, [p?.exercise, p?.set, (s?.restUntil ?? 0) > Date.now()]);
  useEffect(() => { const leave = () => { if (save.current) void flush(); }; addEventListener('pagehide', leave); document.addEventListener('visibilitychange', leave); return () => { removeEventListener('pagehide', leave); document.removeEventListener('visibilitychange', leave); leave(); }; }, []);

  if (!s) return <section class="stage" data-primary><header class="stage-head"><button type="button" class="round" aria-label="Back" onClick={() => back('today')}><Icon name="chevron-left" size={22} /></button><div class="stage-title"><h1 ref={title} tabIndex={-1}>No workout running</h1></div></header>
    <div class="stage-body"><div class="stage-what"><Empty icon="dumbbell" title="Nothing in progress" text="It was finished or discarded, maybe in another window."><button type="button" class="btn primary" onClick={() => go('today', '', true)}>Go to Today</button></Empty></div></div></section>;

  const c = counts(s), paused = s.pausedAt !== null, e = p ? s.exercises[p.exercise] : null, t = e && p ? e.sets[p.set] : null, before = p ? previousFor(data.value.workouts, s.exercises, p.exercise) : null, unit = unitFor(e), metric = e ? metricOf(e, before?.exercise) : 'reps', v = p ? offered(s, p) : null, all = c.done === c.total && c.total > 0;
  const put = (patch: Partial<Values>) => { if (!p) return; draft.value = {key: keyOf(s, p), v: {...offered(s, p), ...patch}}; clearTimeout(save.current); save.current = window.setTimeout(() => void flush(), 350); };
  const complete = async (i: number) => {
    if (!p || !e) return;
    readySound();
    const at = {exercise: p.exercise, set: i}, done = !!e.sets[i].completed, values = offered(s, at);
    if (!done && values[metric] === null) { look(s, at); toast(metric === 'reps' ? 'Enter your reps first' : metric === 'duration' ? 'Enter how long it took first' : 'Enter the distance first'); return; }
    clearTimeout(save.current); save.current = 0;
    if (!await run({type: 'complete', id: s.id, ...at, ...payload(metric, values), rest: prefs.value.autoRest && nextOpen({...s, exercises: s.exercises.map((x, a) => a === at.exercise ? {...x, sets: x.sets.map((y, b) => b === i ? {...y, completed: true} : y)} : x)}) !== null})) return;
    const now = session.value!; look(now, done ? at : nextOpen(now, at) ?? at);
    try { navigator.vibrate?.(done ? 8 : 16); } catch { /* no vibration */ }
    if (saying.current) { const k = counts(now); saying.current.textContent = done ? `Set ${i + 1} marked as not done` : `Set ${i + 1} done. ${k.done} of ${k.total}.`; }
  };
  const kinds = async () => { if (!p || !t) return; const k = await sheet<SetKind>('Set type', close => <div class="rows" role="radiogroup" aria-label="Set type">{(['normal', 'warmup', 'dropset', 'failure'] as const).map(x => <Choice key={x} label={kindName[x]} detail={{normal: 'Counts towards your progress', warmup: 'Recorded, but never counts as a record', dropset: 'Less weight straight after the last set', failure: 'Taken until no more reps were possible'}[x]} checked={(t.type ?? 'normal') === x} onPick={() => close(x)} />)}</div>); if (k) await run({type: 'setType', id: s.id, ...p, setType: k}); };
  const removeSet = async () => { if (!p || !e) return; if (e.sets.length === 1) { await removeExercise(); return; } if (await run({type: 'removeSet', id: s.id, ...p})) look(session.value!, {exercise: p.exercise, set: Math.min(p.set, e.sets.length - 2)}); };
  const removeExercise = async () => { if (!p || !e) return; const done = e.sets.filter(x => x.completed).length; if (done && !await confirm({title: `Remove ${clean(e.title)}?`, body: `${plural(done, 'completed set')} will be lost.`, action: 'Remove exercise', danger: true})) return; if (await run({type: 'removeExercise', id: s.id, exercise: p.exercise})) look(session.value!, null); };
  const move = async (to: number) => { if (p && await run({type: 'moveExercise', id: s.id, exercise: p.exercise, to})) look(session.value!, {exercise: to, set: p.set}); };
  const replace = async () => { if (!p) return; const [c2] = await pickExercises('Replace with', false); if (c2 && await run({type: 'replaceExercise', id: s.id, exercise: p.exercise, ...c2})) look(session.value!, {exercise: p.exercise, set: p.set}); };
  const more = (ev: Event) => p && e && menu(ev, clean(e.title), [{label: 'How to do it', icon: 'info', run: () => go('exercise', identity(e))}, {label: `Rest ${restLabel(e.rest_seconds)}`, icon: 'timer', run: async () => { const n = await chooseRest(e.rest_seconds); if (n !== undefined) await run({type: 'setRest', id: s.id, exercise: p.exercise, seconds: n}); }}, {label: 'Set type', icon: 'layers', disabled: paused, run: kinds}, {label: 'Remove this set', icon: 'minus', disabled: paused, run: removeSet},
    {label: 'Replace exercise', icon: 'repeat', disabled: paused || e.sets.some(x => x.completed), run: replace}, {label: 'Move earlier', icon: 'arrow-up', disabled: paused || p.exercise === 0, run: () => move(p.exercise - 1)}, {label: 'Move later', icon: 'arrow-down', disabled: paused || p.exercise === s.exercises.length - 1, run: () => move(p.exercise + 1)}, {label: 'Remove exercise', icon: 'trash-2', danger: true, disabled: paused, run: removeExercise}]);
  const options = (ev: Event) => menu(ev, 'Workout', [{label: paused ? 'Resume' : 'Pause', icon: paused ? 'play' : 'pause', run: () => run({type: paused ? 'resume' : 'pause', id: s.id})}, {label: 'Add exercises', icon: 'plus', disabled: paused, run: () => add(s)}, {label: 'Discard workout', icon: 'trash-2', danger: true, run: () => discard(s)}]);
  const two = frame.value.columns === 2, target = t && metric === 'reps' ? [t.rep_range?.start, t.rep_range?.end].filter(num) : [], work = s.exercises.reduce((a, x) => a + x.sets.reduce((b, y) => b + (y.completed ? setVolume(y) : 0), 0), 0);

  return <section class="stage" data-primary data-paused={paused || undefined} aria-label={`Workout: ${clean(s.title)}`} onPointerDown={readySound}>
    <header class="stage-head"><button type="button" class="round" aria-label="Leave this open and go back" onClick={() => back('today')}><Icon name="chevron-down" size={22} /></button>
      <div class="stage-title"><h1 ref={title} tabIndex={-1}>{clean(s.title)}</h1><p><span role="timer" aria-label="Workout time"><Elapsed s={s} /></span><span>{c.done} of {c.total} sets</span>{work > 0 && <span>{volume(work, prefs.value.unit)}</span>}</p></div>
      <button type="button" class="round" aria-label="Workout options" aria-haspopup="menu" onClick={options}><Icon name="ellipsis" /></button>
      <button type="button" class={'btn sm ' + (all ? 'primary' : 'secondary')} onClick={() => finish(s)}>Finish</button></header>
    {c.total > 0 && <div class="stage-progress"><Strokes items={strokes(s)} height={30} live now={p} spread label="Progress through the workout" onPick={i => { const open = s.exercises[i].sets.findIndex(x => !x.completed); look(s, {exercise: i, set: open < 0 ? Math.max(0, s.exercises[i].sets.length - 1) : open}); }} /></div>}
    <p class="sr" role="status" ref={saying} />
    {e && p && t && v ? <>
      <div class="stage-body">
        <div class="stage-what"><Figure exercise={e} key={identity(e)} />
          <div class="now"><div class="now-text"><h2>{clean(e.title)}</h2><p class="meta">{[kindLetter[t.type ?? ''] ? `${kindName[t.type!]}` : `Set ${setLabel(e.sets, p.set)} of ${e.sets.filter(x => !kindLetter[x.type ?? '']).length}`, target.length ? `${target.join('–')} reps` : groupOf(e) !== 'Other' ? groupOf(e) : '', e.rest_seconds ? `rest ${restLabel(e.rest_seconds)}` : ''].filter(Boolean).join(' · ')}</p></div>
            <button type="button" class="round" aria-label={`More for ${clean(e.title)}`} aria-haspopup="menu" onClick={more}><Icon name="ellipsis" /></button></div>
          {e.notes && <details class="note"><summary>{e.notes}</summary></details>}{two && <Queue s={s} p={p} />}</div>
        <div class="stage-do"><div class="sets-head"><span>Set</span><span>This time</span><span>{before ? `Last, ${date(Date.parse(before.workout.start_time))}` : ''}</span></div>
          <Sets s={s} p={p} unit={unit} metric={metric} locked={paused} onToggle={i => void complete(i)} />
          <button type="button" class="add-set" disabled={paused} onClick={async () => { if (await run({type: 'addSet', id: s.id, exercise: p.exercise})) look(session.value!, {exercise: p.exercise, set: e.sets.length}); }}><Icon name="plus" size={18} />Add set</button></div>
        {!two && <Queue s={s} p={p} />}
      </div>
      <footer class="stage-foot"><Rest s={s} p={nextOpen(s, p)} />
        {!paused && <div class="values">
          <Stepper label="Weight" unit={unit} value={v.weight === null ? null : toUnit(v.weight, unit)} step={unit === 'kg' ? 2.5 : 5} onChange={x => put({weight: x === null ? null : fromUnit(x, unit)})} />
          {metric === 'reps' ? <Stepper label="Reps" unit="reps" value={v.reps} step={1} whole onChange={x => put({reps: x})} /> : metric === 'duration' ? <Stepper label="Time" unit="seconds" value={v.duration} step={5} whole onChange={x => put({duration: x})} /> : <Stepper label="Distance" unit="m" value={v.distance} step={50} onChange={x => put({distance: x})} />}</div>}
        <div class="stage-go">{paused ? <button type="button" class="btn primary lg" onClick={() => run({type: 'resume', id: s.id})}><Icon name="play" size={18} />Resume workout</button>
          : all ? <button type="button" class="btn primary lg" onClick={() => finish(s)}><Icon name="flag" size={18} />Finish workout</button>
            : t.completed ? <><button type="button" class="btn secondary lg" onClick={() => complete(p.set)}><Icon name="undo-2" size={18} />Not done</button><button type="button" class="btn primary lg" onClick={() => look(s, nextOpen(s, p))}>Next set</button></>
              : <>{metric === 'duration' && <Hold s={s} p={p} value={v.duration} onStop={sec => put({duration: sec})} />}<button type="button" class="btn primary lg" onClick={() => complete(p.set)}><Icon name="check" size={20} />Complete set</button></>}</div></footer></>
      : <div class="stage-body"><div class="stage-what"><Empty icon="dumbbell" title="Add your first exercise" text="Pick what you’re doing now. You can save the workout as a routine when you’re done."><button type="button" class="btn primary" onClick={() => add(s)}><Icon name="plus" size={18} />Add exercises</button></Empty></div></div>}
  </section>;
}
export type {Exercise};
