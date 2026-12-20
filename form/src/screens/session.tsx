// The running workout. One set is always in focus: its values sit under the thumb, everything else is one tap away.
import {signal} from '@preact/signals';
import {useEffect, useLayoutEffect, useRef, useState} from 'preact/hooks';
import {act, data, session} from '../data/store';
import {prefs} from '../data/prefs';
import {num, some, type Exercise, type Session, type TrainingSet} from '../data/types';
import {clean, clock, countdown, date, duration, fromUnit, plural, restLabel, toUnit, volume} from '../domain/format';
import {strokes} from '../domain/analytics';
import {catalogState, groupOf, loadCatalog} from '../domain/library';
import {counts, elapsed, identity, metricOf, nextOpen, previousFor, previousSet, restLeft, suggest, type Metric, type SessionAction, type SetKind} from '../domain/session';
import {setVolume} from '../domain/training';
import {frame} from '../platform/layout';
import {glide, keepAwake, readySound} from '../platform/device';
import {Figure, Thumb} from '../ui/figure';
import {Icon} from '../ui/icon';
import {Choice, Empty, NumberInput} from '../ui/bits';
import {confirm, menu, sheet, toast} from '../ui/overlay';
import {Strokes} from '../ui/strokes';
import {useClock} from '../ui/shell';
import {back, go, movement} from '../ui/router';
import {attempt, fromTime, justFinished, kindLetter, kindName, measureFor, resultText, secondsText, setLabel, timeUnit, toTime, unitFor} from './shared';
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
  const twin = e.sets.slice(0, p.set).reverse().find(x => x.completed && (x.type === 'warmup') === (t.type === 'warmup')), v = suggest(t, previousSet(e, p.set, before));
  return {...v, weight: twin && num(twin.weight_kg) && !num(t.weight_kg) ? twin.weight_kg : v.weight, reps: v.reps ?? (twin && num(twin.reps) ? twin.reps : null)};
}
const only = (m: Metric, v: Values) => ({reps: m === 'reps' ? v.reps : null, duration_seconds: m === 'duration' ? v.duration : null, distance_meters: m === 'distance' ? v.distance : null});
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
  for (const c of picks) { const m = measureFor(c); if (!await run({type: 'addExercise', id: s.id, ...c, rest_seconds: prefs.value.restSeconds, ...(m === 'reps' ? {} : {measure: m})})) return; }
  if (picks.length) { const n = session.value!; look(n, {exercise: n.exercises.length - picks.length, set: 0}); }
}

// ---------- Screen ----------
/** A set still to come: its target, or last time's number where the plan leaves one out. */
function ahead(t: TrainingSet, was: TrainingSet | undefined, m: Metric, unit: 'kg' | 'lb'): string {
  const load = t.weight_kg ?? was?.weight_kg, lo = t.rep_range?.start, hi = t.rep_range?.end;
  if (m === 'reps' && !num(t.reps) && (num(lo) || num(hi))) return `${some(t.weight_kg) ? `${toUnit(t.weight_kg, unit)} ${unit} × ` : ''}${[lo, hi].filter(num).filter((n, i, all) => all.indexOf(n) === i).join('–')}${some(t.weight_kg) ? '' : ' reps'}`;
  return resultText({index: 0, weight_kg: load, ...only(m, {weight: null, reps: t.reps ?? null, duration: t.duration_seconds || was?.duration_seconds || null, distance: t.distance_meters || was?.distance_meters || null})}, unit);
}
function Sets({s, p, unit, metric, locked, onToggle}: {s: Session; p: At; unit: 'kg' | 'lb'; metric: Metric; locked: boolean; onToggle: (i: number) => void}) {
  const e = s.exercises[p.exercise], before = previousFor(data.value.workouts, s.exercises, p.exercise)?.exercise, v = offered(s, p);
  return <ol class="sets" aria-label="Sets">{e.sets.map((t, i) => {
    const on = i === p.set, kind = t.type ?? 'normal', was = previousSet(e, i, before);
    const plan = t.completed ? resultText(t, unit) : on ? resultText({index: 0, weight_kg: v.weight, ...only(metric, v)}, unit) : ahead(t, was, metric, unit);
    return <li key={i} data-on={on || undefined} data-done={t.completed || undefined} data-kind={kindLetter[kind] ? kind : undefined}>
      <button type="button" class="set-main" aria-current={on ? 'step' : undefined} onClick={() => look(s, {exercise: p.exercise, set: i})}><b><span class="sr">{kindName[kind] ?? 'Set'} </span>{setLabel(e.sets, i)}</b><span>{plan}</span>{was && <small><span class="sr">, last time </span>{resultText(was, unit)}</small>}{t.completed && <span class="sr">, done</span>}</button>
      <button type="button" class="check" aria-pressed={!!t.completed} disabled={locked} aria-label={t.completed ? `Set ${i + 1} done. Mark as not done` : `Complete set ${i + 1}`} onClick={() => onToggle(i)}><Icon name="check" size={18} /></button></li>;
  })}</ol>;
}

function Queue({s, p}: {s: Session; p: At | null}) {
  return <section class="queue" aria-label="All exercises"><header class="week-head"><h3>All exercises</h3><small>{plural(s.exercises.length, 'exercise')}</small></header><div class="card list">
    {s.exercises.map((e, i) => { const done = e.sets.filter(t => t.completed).length, all = done === e.sets.length && done > 0; return <button key={i} type="button" class="exercise-row" aria-current={p?.exercise === i ? 'step' : undefined} onClick={() => { const open = e.sets.findIndex(t => !t.completed); look(s, {exercise: i, set: open < 0 ? Math.max(0, e.sets.length - 1) : open}); toTop(glide()); }}>
      <Thumb exercise={e} size={48} /><span class="row-text"><strong>{clean(e.title)}</strong><small>{all ? 'Done' : done ? `${done} of ${e.sets.length} sets` : plural(e.sets.length, 'set')}</small></span>{all && <Icon name="check" size={18} class="done-mark" />}</button>; })}
    <button type="button" class="exercise-row add" onClick={() => add(s)}><span class="thumb" style={{'--thumb': '48px'}}><Icon name="plus" size={20} /></span><span class="row-text"><strong>Add exercises</strong></span></button></div></section>;
}

const metricName: Record<Metric, string> = {reps: 'Reps', duration: 'Time', distance: 'Distance'};
const setWords: Record<string, string> = {warmup: 'a warm-up', dropset: 'a drop set', drop: 'a drop set', failure: 'a set to failure', amrap: 'as many as possible'};
/** Counts down between sets, then says what comes next. The exercise is named only when it isn't the one on screen. */
function Rest({s, p, here}: {s: Session; p: At | null; here: number}) {
  const now = useClock(true), left = restLeft(s, now), paused = s.pausedAt !== null, full = Math.max(1, (s.restSeconds ?? 0) * 1000), e = p && s.exercises[p.exercise];
  if (paused) return <div class="rest" data-state="paused"><div class="rest-text"><strong>Paused</strong><small>{left > 0 ? `${countdown(left)} of rest left` : 'The clock is stopped'}</small></div></div>;
  if (left <= 0) return null;
  return <div class="rest" data-state="resting" style={{'--left': Math.min(1, left / full)}}><span class="rest-line" aria-hidden="true" />
    <div class="rest-text"><strong role="timer" aria-label={`Rest, ${countdown(left)} left`}>{countdown(left)}</strong><small>{!e || !p ? 'Rest' : `Rest, then ${p.exercise !== here ? clean(e.title) : setWords[e.sets[p.set].type ?? ''] ?? `set ${setLabel(e.sets, p.set)}`}`}</small></div>
    <div class="rest-actions"><button type="button" class="chip" aria-label="15 seconds less" onClick={() => run({type: 'restAdjust', id: s.id, seconds: -15})}>−15</button><button type="button" class="chip" aria-label="15 seconds more" onClick={() => run({type: 'restAdjust', id: s.id, seconds: 15})}>+15</button><button type="button" class="chip" onClick={() => run({type: 'skip', id: s.id})}>Skip</button></div></div>;
}
const Elapsed = ({s}: {s: Session}) => { const now = useClock(true); return <>{clock(elapsed(s, now))}</>; };

const toTop = (behavior: ScrollBehavior) => document.querySelectorAll('.stage-body, .stage-what, .stage-do').forEach(x => x.scrollTo({top: 0, behavior}));
/** Scroll no further than it takes to see the set in focus and, past the first few, the one after it. Stops at the top of
    a set, so none is left half showing. */
function reveal(): void {
  const row = document.querySelector<HTMLElement>('.sets [data-on]'), two = frame.value.columns === 2, box = row?.closest<HTMLElement>(two ? '.stage-do' : '.stage-body');
  if (!row || !box) return;
  const name = two ? null : document.querySelector<HTMLElement>('.stage-what[data-small]'), last = two || name ? row.nextElementSibling ?? row : row, rows = [...row.parentElement!.children];
  const origin = box.getBoundingClientRect().top - box.scrollTop, clear = name ? name.offsetHeight + 14 : 4, need = last.getBoundingClientRect().bottom - origin + 14 - box.clientHeight;
  const stops = rows.slice(0, rows.indexOf(row) + 1).map(x => x.getBoundingClientRect().top - origin - clear), to = need <= 0 ? 0 : Math.max(0, stops.find(y => y >= need) ?? stops.at(-1)!);
  box.scrollTo({top: to, behavior: movement.value === 'none' ? 'auto' : glide()});
}
const REST_BAR = 68, GAPS = 22; // the bar with the gap above it; the gaps between picture, name and sets
/** In one column the picture is as large as the sets leave room for. Once the first set is done and they no longer all
    fit, even while resting, it moves beside the name and stays there while the sets scroll. It is never cut in half. */
function usePicture(key: string, set: number, begun: boolean, rests: boolean, paused: boolean) {
  const body = useRef<HTMLDivElement>(null), words = useRef({key: '', height: 0}), [at, put] = useState({key: '', small: false, height: 0});
  const f = frame.value, id = `${key} ${f.width}×${f.height}`, two = f.columns === 2, now = at.key === id ? at : {key: id, small: false, height: 0}; // a new exercise starts large, and is measured that way
  useLayoutEffect(() => {
    const box = body.current, what = box?.querySelector<HTMLElement>('.stage-what'), list = box?.querySelector<HTMLElement>('.sets'), row = list?.children[set] as HTMLElement | undefined;
    if (!box || !what || !list || !row || two || paused) return;
    if (words.current.key !== id) words.current = {key: id, height: what.offsetHeight - parseFloat(getComputedStyle(what).paddingTop)};
    const bar = document.querySelector('.stage-foot .rest') ? REST_BAR : 0, full = box.clientHeight - parseFloat(getComputedStyle(what.parentElement!).paddingTop) - parseFloat(getComputedStyle(box).paddingBottom) + bar;
    const top = words.current.height + GAPS + list.offsetTop - (list.parentElement as HTMLElement).offsetTop, all = top + list.offsetHeight, most = Math.round(Math.min(260, Math.max(110, .22 * f.height)));
    const height = full - all >= 110 ? Math.min(most, Math.floor(full - all)) : most;
    const kind = what.querySelector<HTMLElement>('.figure')?.dataset.kind, none = kind === 'none' || kind === 'muscle'; // a drawing of the muscle says as much when it's small
    const small = none || (begun ? full - (rests ? REST_BAR : 0) < height + all : full - bar < height + top + row.offsetTop - list.offsetTop + row.offsetHeight);
    if (at.key !== id || at.small !== small || at.height !== height) put({key: id, small, height});
  });
  return {body, small: !two && now.small, style: two || !now.height ? undefined : {'--picture': now.height + 'px'}};
}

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
  const doing = s && p ? `${p.exercise}:${identity(s.exercises[p.exercise])}` : '', here = s && p ? s.exercises[p.exercise] : null, shown = useRef(''), soon = useRef(0);
  const picture = usePicture(doing, p?.set ?? 0, !!here?.sets.some(t => t.completed), prefs.value.autoRest && !!here?.rest_seconds, !!s && s.pausedAt !== null);
  // Every exercise starts at its top. After that the set in focus stays in view, also when the rest bar takes some of the room.
  useLayoutEffect(() => { if (shown.current && shown.current !== doing) toTop('auto'); shown.current = doing; }, [doing]);
  useEffect(() => {
    // Measured on the next frame, when the picture has taken its size. A scroll begun before that can't always be called back.
    cancelAnimationFrame(soon.current);
    soon.current = requestAnimationFrame(() => { const moving = document.querySelector('.stage-what')?.getAnimations?.() ?? []; if (moving.length) void Promise.allSettled(moving.map(a => a.finished)).then(reveal); else reveal(); });
  }, [doing, p?.set, picture.small, (s?.restUntil ?? 0) > Date.now()]);
  useEffect(() => { const leave = () => { if (save.current) void flush(); }; addEventListener('pagehide', leave); document.addEventListener('visibilitychange', leave); return () => { removeEventListener('pagehide', leave); document.removeEventListener('visibilitychange', leave); leave(); }; }, []);

  if (!s) return <section class="stage" data-primary><header class="stage-head"><button type="button" class="round" aria-label="Back" onClick={() => back('today')}><Icon name="chevron-left" size={22} /></button><div class="stage-title"><h1 ref={title} tabIndex={-1}>No workout running</h1></div></header>
    <div class="stage-body"><div class="stage-what"><Empty icon="dumbbell" title="Nothing in progress" text="It was finished or discarded, maybe in another window."><button type="button" class="btn primary" onClick={() => go('today', '', true)}>Go to Today</button></Empty></div></div></section>;

  const c = counts(s), paused = s.pausedAt !== null, e = p ? s.exercises[p.exercise] : null, t = e && p ? e.sets[p.set] : null, before = p ? previousFor(data.value.workouts, s.exercises, p.exercise) : null, unit = unitFor(e), metric = e ? metricOf(e, before?.exercise) : 'reps', v = p ? offered(s, p) : null, all = c.done === c.total && c.total > 0;
  const put = (patch: Partial<Values>) => { if (!p) return; draft.value = {key: keyOf(s, p), v: {...offered(s, p), ...patch}}; clearTimeout(save.current); save.current = window.setTimeout(() => void flush(), 350); };
  const complete = async (i: number) => {
    if (!p || !e) return;
    readySound();
    const at = {exercise: p.exercise, set: i}, done = !!e.sets[i].completed, values = offered(s, at);
    if (!done && (metric === 'reps' ? values.reps === null : !values[metric])) { look(s, at); toast(metric === 'reps' ? 'Enter your reps first' : metric === 'duration' ? 'Enter how long it took first' : 'Enter the distance first'); return; }
    clearTimeout(save.current); save.current = 0;
    if (!await run({type: 'complete', id: s.id, ...at, ...payload(metric, values), rest: prefs.value.autoRest && nextOpen({...s, exercises: s.exercises.map((x, a) => a === at.exercise ? {...x, sets: x.sets.map((y, b) => b === i ? {...y, completed: true} : y)} : x)}) !== null})) return;
    const now = session.value!; look(now, done ? at : nextOpen(now, at) ?? at);
    try { navigator.vibrate?.(done ? 8 : 16); } catch { /* no vibration */ }
    if (saying.current) { const k = counts(now); saying.current.textContent = done ? `Set ${i + 1} marked as not done` : `Set ${i + 1} done. ${k.done} of ${k.total}.`; }
  };
  const kinds = async () => { if (!p || !t) return; const k = await sheet<SetKind>('Set type', close => <div class="rows" role="radiogroup" aria-label="Set type">{(['normal', 'warmup', 'dropset', 'failure'] as const).map(x => <Choice key={x} label={kindName[x]} detail={{normal: 'Counts towards your progress', warmup: 'Recorded, but never counts as a record', dropset: 'Less weight straight after the last set', failure: 'Taken until no more reps were possible'}[x]} checked={(t.type ?? 'normal') === x} onPick={() => close(x)} />)}</div>); if (k) await run({type: 'setType', id: s.id, ...p, setType: k}); };
  const measure = async () => { if (!p || !e) return; const u = timeUnit(e); const m = await sheet<Metric>('Measure sets in', close => <div class="rows" role="radiogroup" aria-label="Measure sets in">{(['reps', 'duration', 'distance'] as const).map(x => <Choice key={x} label={metricName[x]} detail={{reps: 'How many you did', duration: `${u.head}, with a stopwatch`, distance: 'Metres'}[x]} checked={metric === x} onPick={() => close(x)} />)}</div>); if (m && m !== metric && await run({type: 'setMeasure', id: s.id, exercise: p.exercise, measure: m})) draft.value = null; };
  const removeSet = async () => { if (!p || !e) return; if (e.sets.length === 1) { await removeExercise(); return; } if (await run({type: 'removeSet', id: s.id, ...p})) look(session.value!, {exercise: p.exercise, set: Math.min(p.set, e.sets.length - 2)}); };
  const removeExercise = async () => { if (!p || !e) return; const done = e.sets.filter(x => x.completed).length; if (done && !await confirm({title: `Remove ${clean(e.title)}?`, body: `${plural(done, 'completed set')} will be lost.`, action: 'Remove exercise', danger: true})) return; if (await run({type: 'removeExercise', id: s.id, exercise: p.exercise})) look(session.value!, null); };
  const move = async (to: number) => { if (p && await run({type: 'moveExercise', id: s.id, exercise: p.exercise, to})) look(session.value!, {exercise: to, set: p.set}); };
  const replace = async () => { if (!p) return; const [c2] = await pickExercises('Replace with', false); if (c2 && await run({type: 'replaceExercise', id: s.id, exercise: p.exercise, ...c2, measure: measureFor(c2)})) look(session.value!, {exercise: p.exercise, set: p.set}); };
  const more = (ev: Event) => p && e && menu(ev, clean(e.title), [{label: 'How to do it', icon: 'info', run: () => go('exercise', identity(e))}, {label: `Rest ${restLabel(e.rest_seconds)}`, icon: 'timer', run: async () => { const n = await chooseRest(e.rest_seconds); if (n !== undefined) await run({type: 'setRest', id: s.id, exercise: p.exercise, seconds: n}); }}, {label: `Measured in ${metricName[metric].toLowerCase()}`, icon: 'ruler', disabled: paused, run: measure}, {label: 'Set type', icon: 'layers', disabled: paused, run: kinds}, {label: 'Remove this set', icon: 'minus', disabled: paused, run: removeSet},
    {label: 'Replace exercise', icon: 'repeat', disabled: paused || e.sets.some(x => x.completed), run: replace}, {label: 'Move earlier', icon: 'arrow-up', disabled: paused || p.exercise === 0, run: () => move(p.exercise - 1)}, {label: 'Move later', icon: 'arrow-down', disabled: paused || p.exercise === s.exercises.length - 1, run: () => move(p.exercise + 1)}, {label: 'Remove exercise', icon: 'trash-2', danger: true, disabled: paused, run: removeExercise}]);
  const options = (ev: Event) => menu(ev, 'Workout', [{label: paused ? 'Resume' : 'Pause', icon: paused ? 'play' : 'pause', run: () => run({type: paused ? 'resume' : 'pause', id: s.id})}, {label: 'Add exercises', icon: 'plus', disabled: paused, run: () => add(s)}, {label: 'Discard workout', icon: 'trash-2', danger: true, run: () => discard(s)}]);
  const two = frame.value.columns === 2, target = t && metric === 'reps' ? [t.rep_range?.start, t.rep_range?.end].filter(num) : [], work = s.exercises.reduce((a, x) => a + x.sets.reduce((b, y) => b + (y.completed ? setVolume(y) : 0), 0), 0);

  return <section class="stage" data-primary data-paused={paused || undefined} aria-label={`Workout: ${clean(s.title)}`} onPointerDown={readySound}>
    <header class="stage-head"><button type="button" class="round" aria-label="Leave this open and go back" onClick={() => back('today')}><Icon name="chevron-down" size={22} /></button>
      <div class="stage-title"><h1 ref={title} tabIndex={-1}>{clean(s.title)}</h1><p><span role="timer" aria-label="Workout time"><Elapsed s={s} /></span><span>{c.done} of {c.total} sets</span>{work > 0 && <span class="extra">{volume(work, prefs.value.unit)}</span>}</p></div>
      <button type="button" class="round" aria-label="Workout options" aria-haspopup="menu" onClick={options}><Icon name="ellipsis" /></button>
      <button type="button" class={'btn sm ' + (all ? 'primary' : 'secondary')} onClick={() => finish(s)}>Finish</button></header>
    {c.total > 0 && <div class="stage-progress"><Strokes items={strokes(s)} height={30} live now={p} spread label="Progress through the workout" onPick={i => { const open = s.exercises[i].sets.findIndex(x => !x.completed); look(s, {exercise: i, set: open < 0 ? Math.max(0, s.exercises[i].sets.length - 1) : open}); }} /></div>}
    <p class="sr" role="status" ref={saying} />
    {e && p && t && v ? <>
      <div class="stage-body" ref={picture.body}><div class="stage-now">
        <div class="stage-what" data-small={picture.small || undefined} style={picture.style}><Figure exercise={e} key={identity(e)} still={picture.small} />
          <div class="now"><div class="now-text"><h2>{clean(e.title)}</h2><p class="meta">{[kindLetter[t.type ?? ''] ? `${kindName[t.type!]}` : `Set ${setLabel(e.sets, p.set)} of ${e.sets.filter(x => !kindLetter[x.type ?? '']).length}`, target.length ? `${[...new Set(target)].join('–')} reps` : groupOf(e) !== 'Other' ? groupOf(e) : '', e.rest_seconds ? `rest ${restLabel(e.rest_seconds)}` : ''].filter(Boolean).join(' · ')}</p></div>
            <button type="button" class="round" aria-label={`More for ${clean(e.title)}`} aria-haspopup="menu" onClick={more}><Icon name="ellipsis" /></button></div>
          {e.notes && <details class="note"><summary>{e.notes}</summary></details>}{two && <Queue s={s} p={p} />}</div>
        <div class="stage-do"><div class="sets-head"><span>Set</span><span>This time</span><span>{before ? `Last, ${date(Date.parse(before.workout.start_time))}` : ''}</span></div>
          <Sets s={s} p={p} unit={unit} metric={metric} locked={paused} onToggle={i => void complete(i)} />
          <button type="button" class="add-set" disabled={paused} onClick={async () => { if (await run({type: 'addSet', id: s.id, exercise: p.exercise})) look(session.value!, {exercise: p.exercise, set: e.sets.length}); }}><Icon name="plus" size={18} />Add set</button></div></div>
        {!two && <Queue s={s} p={p} />}
      </div>
      <footer class="stage-foot"><Rest s={s} p={nextOpen(s, p)} here={p.exercise} />
        {!paused && <div class="values">
          <Stepper label="Weight" unit={unit} value={v.weight === null ? null : toUnit(v.weight, unit)} step={unit === 'kg' ? 2.5 : 5} onChange={x => put({weight: x === null ? null : fromUnit(x, unit)})} />
          {metric === 'reps' ? <Stepper label="Reps" unit="reps" value={v.reps} step={1} whole onChange={x => put({reps: x})} /> : metric === 'duration' ? <Stepper label="Time" unit={timeUnit(e).unit} value={toTime(e, v.duration)} step={timeUnit(e).step} whole={timeUnit(e).whole} onChange={x => put({duration: fromTime(e, x)})} /> : <Stepper label="Distance" unit="m" value={v.distance} step={50} onChange={x => put({distance: x})} />}</div>}
        <div class="stage-go">{paused ? <button type="button" class="btn primary lg" onClick={() => run({type: 'resume', id: s.id})}><Icon name="play" size={18} />Resume workout</button>
          : all ? <button type="button" class="btn primary lg" onClick={() => finish(s)}><Icon name="flag" size={18} />Finish workout</button>
            : t.completed ? <><button type="button" class="btn secondary lg" onClick={() => complete(p.set)}><Icon name="undo-2" size={18} />Not done</button><button type="button" class="btn primary lg" onClick={() => look(s, nextOpen(s, p))}>Next set</button></>
              : <>{metric === 'duration' && <Hold s={s} p={p} value={v.duration} onStop={sec => put({duration: sec})} />}<button type="button" class="btn primary lg" onClick={() => complete(p.set)}><Icon name="check" size={20} />Complete set</button></>}</div></footer></>
      : <div class="stage-body"><div class="stage-what"><Empty icon="dumbbell" title="Add your first exercise" text="Pick what you’re doing now. You can save the workout as a routine when you’re done."><button type="button" class="btn primary" onClick={() => add(s)}><Icon name="plus" size={18} />Add exercises</button></Empty></div></div>}
  </section>;
}
export type {Exercise};
