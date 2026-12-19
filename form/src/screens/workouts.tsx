import {useState} from 'preact/hooks';
import {commit, data, find, session} from '../data/store';
import {prefs} from '../data/prefs';
import type {Routine} from '../data/types';
import {clean, date, duration, plural, shortDate, toUnit, weight, whole} from '../domain/format';
import {byWeek, changeRoutine, lasted} from '../domain/training';
import {oddTargets, routineSeries, strokes} from '../domain/analytics';
import {active, dayNames, daysOf, expectedLength, lastDone, plannedOn, today, weekOrder} from '../domain/schedule';
import {addDays, startOfDay} from '../domain/format';
import {identity} from '../domain/session';
import {Thumb} from '../ui/figure';
import {Icon} from '../ui/icon';
import {Choice, Empty, Segmented} from '../ui/bits';
import {Bars, Strokes} from '../ui/strokes';
import {Pane} from '../ui/shell';
import {menu, sheet} from '../ui/overlay';
import {go, href, route} from '../ui/router';
import {WorkoutRow, ago, attempt, dayLine, muscleLine, planText, routineAction, start, unitFor} from './shared';

export type Section = 'workouts' | 'exercises' | 'history';
export const Sections = ({value}: {value: Section}) => <Segmented class="sections" label="Workouts" value={value} onChange={v => go(v, '', true)} options={[{id: 'workouts', label: 'Routines'}, {id: 'exercises', label: 'Exercises'}, {id: 'history', label: 'History'}]} />;

/** What each day is for. Tapping a day assigns a routine to it. */
function Week() {
  const d = data.value, day = new Date().getDay();
  const assign = async (wd: number) => {
    const list = active(d), now = plannedOn(d, wd);
    const picked = await sheet<string | null>(dayNames[wd], close => <div class="rows" role="radiogroup" aria-label={`Routine for ${dayNames[wd]}`}>
      <Choice label="Rest day" checked={!now.length} onPick={() => close('')} />
      {list.map(r => <Choice key={r.id} label={clean(r.title)} detail={muscleLine(r)} checked={now.some(x => x.id === r.id)} onPick={() => close(r.id)} />)}</div>);
    if (picked === undefined || picked === null) return;
    await attempt(() => commit(x => {
      for (const r of now) if (r.id !== picked) x = changeRoutine(x, r, {op: 'schedule', days: daysOf(r).filter(y => y !== wd)});
      const r = x.routines.find(y => y.id === picked);
      return r && !now.some(y => y.id === picked) ? changeRoutine(x, r, {op: 'schedule', days: [...daysOf(r), wd]}) : x;
    }));
  };
  const short = (r: Routine) => clean(r.title).replace(new RegExp(`\\b(${dayNames.join('|')})\\b`, 'i'), '').trim() || clean(r.title);
  return <section class="card week" aria-labelledby="week-title"><header class="card-head"><h2 id="week-title">Your week</h2><small>Tap a day to plan it</small></header>
    <div class="week-days">{weekOrder.map(wd => { const r = plannedOn(d, wd); return <button key={wd} type="button" data-today={wd === day || undefined} data-plan={!!r.length || undefined} onClick={() => assign(wd)}>
      <span class="sr">{`${dayNames[wd]}: ${r.length ? r.map(x => clean(x.title)).join(', ') : 'rest'}`}</span><span class="week-letter" aria-hidden="true">{dayNames[wd].slice(0, 1)}</span><i /><span class="week-name" aria-hidden="true">{r.length ? short(r[0]) : 'Rest'}</span></button>; })}</div></section>;
}

function RoutineCard({r, selected, featured, last}: {r: Routine; selected: boolean; featured: boolean; last: number}) {
  const sets = r.exercises.reduce((a, e) => a + e.sets.length, 0), running = session.value?.routine_id === r.id;
  return <article class="card routine" data-selected={selected || undefined} data-archived={r.archived || undefined}>
    <a class="routine-link" href={href('routine', r.id)} aria-current={selected || undefined} onClick={e => { e.preventDefault(); go('routine', r.id); }}>
      <span class="routine-title"><h3>{clean(r.title) || 'Untitled routine'}</h3>{running ? <b class="tag" data-tone="live">Running</b> : featured && <b class="tag">Today</b>}{r.archived && <b class="tag" data-tone="quiet">Archived</b>}</span>
      <span class="meta">{muscleLine(r) || 'No exercises yet'}</span>
      {sets > 0 && <Strokes items={strokes(r)} height={22} label="" />}
      <span class="meta">{plural(r.exercises.length, 'exercise')} · {plural(sets, 'set')}{last ? ` · last ${ago(last)}` : ''}</span></a>
    {!r.archived && <button type="button" class={'round play' + (featured || running ? ' primary' : '')} onClick={() => start({routine: r.id})} aria-label={`${running ? 'Return to' : 'Start'} ${clean(r.title)}`}><Icon name="play" size={18} /></button>}
  </article>;
}

export function RoutineList({primary = true}: {primary?: boolean}) {
  const d = data.value, t = today(d), featured = t.kind === 'planned' ? t.routine.id : '', last = lastDone(d.workouts), archived = d.routines.filter(r => r.archived), [all, showAll] = useState(false);
  const selected = route.value.page === 'routine' ? route.value.id : '', list = active(d);
  return <Pane id="workouts" title="Workouts" primary={primary} actions={<button type="button" class="round" aria-label="New routine" onClick={() => go('edit', 'new')}><Icon name="plus" size={22} /></button>}>
    <Sections value="workouts" />
    {list.length > 0 && <Week />}
    {list.length ? <div class="cards" aria-label="Routines">{list.map(r => <RoutineCard key={r.id} r={r} selected={selected === r.id} featured={featured === r.id} last={last.get(r.id) ?? 0} />)}</div>
      : <Empty icon="list" title="No routines yet" text="A routine is a list of exercises with the sets and weights you’re aiming for."><button type="button" class="btn primary" onClick={() => go('edit', 'new')}>New routine</button></Empty>}
    <button type="button" class="btn secondary" onClick={() => session.value ? go('session') : start({})}><Icon name={session.value ? 'play' : 'plus'} size={18} />{session.value ? 'Resume workout' : 'Start an empty workout'}</button>
    {archived.length > 0 && <><button type="button" class="disclose" aria-expanded={all} onClick={() => showAll(!all)}>{all ? 'Hide' : 'Show'} archived routines ({archived.length})<Icon name={all ? 'chevron-up' : 'chevron-down'} size={18} /></button>
      {all && <div class="cards">{archived.map(r => <RoutineCard key={r.id} r={r} selected={selected === r.id} featured={false} last={last.get(r.id) ?? 0} />)}</div>}</>}
  </Pane>;
}

type Key = 'volume' | 'reps' | 'ms';
function Performance({r}: {r: Routine}) {
  const [key, setKey] = useState<Key>('volume'), [at, pick] = useState<number | null>(null), unit = prefs.value.unit;
  const points = routineSeries(data.value.workouts, r.id, key, 12), show = (v: number) => key === 'ms' ? duration(v) : whole(key === 'volume' ? toUnit(v, unit) : v), i = at !== null && at < points.length ? at : points.length - 1;
  if (points.length < 2) return <section class="card" aria-labelledby="perf-title"><header class="card-head"><h2 id="perf-title">Performance</h2></header><p class="quiet-note">{points.length ? 'One session so far. The next one starts the comparison.' : 'Finish this routine once and its history starts here.'}</p></section>;
  const p = points[i], before = points[i - 1];
  return <section class="card" aria-labelledby="perf-title"><header class="card-head"><h2 id="perf-title">Performance</h2><small>Last {points.length} sessions</small></header>
    <div class="readout"><p><strong>{show(p.value)}</strong>{key !== 'ms' && <span>{key === 'volume' ? unit : 'reps'}</span>}</p><small>{date(p.time, 'day')}{before && before.value > 0 ? ` · ${p.value >= before.value ? '+' : '−'}${Math.abs(Math.round((p.value / before.value - 1) * 100))}% on the one before` : ''}</small></div>
    <Bars values={points.map(x => x.value)} names={points.map(x => `${date(x.time, 'day')}: ${show(x.value)}${key === 'volume' ? ' ' + unit : key === 'reps' ? ' reps' : ''}`)} selected={i} onSelect={pick} label="Sessions" />
    <Segmented label="Measure" value={key} onChange={k => setKey(k)} options={[{id: 'volume', label: 'Volume'}, {id: 'reps', label: 'Reps'}, {id: 'ms', label: 'Time'}]} /></section>;
}

export function RoutineDetail({id, primary = true}: {id: string; primary?: boolean}) {
  const r = find.routine(id), d = data.value;
  if (!r) return <Pane id={'routine-' + id} title="Routine" primary={primary} back={primary && {page: 'workouts', label: 'Workouts'}}><Empty icon="circle-alert" title="This routine is gone" text="It was deleted, or it belongs to a different training log."><button type="button" class="btn secondary" onClick={() => go('workouts', '', true)}>See your routines</button></Empty></Pane>;
  const sets = r.exercises.reduce((a, e) => a + e.sets.length, 0), length = expectedLength(r, d.workouts, lasted), last = lastDone(d.workouts).get(r.id) ?? 0, running = session.value?.routine_id === r.id, peers = d.routines.filter(x => !!x.archived === !!r.archived), at = peers.findIndex(x => x.id === r.id), name = clean(r.title) || 'Untitled routine';
  const actions = <><button type="button" class="round" aria-label={`Edit ${name}`} onClick={() => go('edit', r.id)}><Icon name="pencil" /></button>
    <button type="button" class="round" aria-label={`More for ${name}`} aria-haspopup="menu" onClick={e => menu(e, name, [{label: 'Duplicate', icon: 'copy', run: () => routineAction(r, 'duplicate')}, {label: 'Move up', icon: 'arrow-up', disabled: at <= 0, run: () => routineAction(r, 'up')}, {label: 'Move down', icon: 'arrow-down', disabled: at >= peers.length - 1, run: () => routineAction(r, 'down')},
      r.archived ? {label: 'Restore from archive', icon: 'archive-restore', run: () => routineAction(r, 'unarchive')} : {label: 'Archive', icon: 'archive', run: () => routineAction(r, 'archive')}, {label: 'Delete', icon: 'trash-2', danger: true, run: () => routineAction(r, 'delete')}])}><Icon name="ellipsis" /></button></>;
  return <Pane id={'routine-' + id} title={name} large primary={primary} back={primary && {page: 'workouts', label: 'Workouts'}} actions={actions}>
    <div class="title-block"><p class="eyebrow">{dayLine(r)}</p><h2 class="large">{name}</h2><p class="meta">{muscleLine(r) || 'No exercises yet'}</p></div>
    {sets > 0 && <Strokes items={strokes(r)} height={40} spread label={`${sets} planned sets across ${r.exercises.length} exercises`} />}
    <p class="facts"><span>{plural(r.exercises.length, 'exercise')}</span><span>{plural(sets, 'set')}</span>{length && <span>{length.measured ? '' : 'about '}{duration(length.ms)}</span>}<span>{last ? `last ${ago(last)}` : 'not done yet'}</span></p>
    {r.description && <p class="prose">{r.description}</p>}
    {oddTargets(r, d.workouts).map((x, i) => <section key={i} class="card callout" data-tone="warn" aria-label="Possible typo"><div><h2>{weight(x.value, unitFor(x.exercise))} looks like a typo</h2><p class="meta">{clean(x.exercise.title)}, set {x.set + 1}. You usually use about {weight(x.usual, unitFor(x.exercise))}.</p></div><button type="button" class="btn secondary" onClick={() => go('edit', r.id)}>Edit routine</button></section>)}
    {!r.archived && <button type="button" class="btn primary lg" onClick={() => start({routine: r.id})}><Icon name="play" size={18} />{running ? 'Resume workout' : 'Start workout'}</button>}
    <section aria-labelledby="ex-title"><h2 id="ex-title" class="section-title">Exercises</h2>
      {r.exercises.length ? <div class="card list">{r.exercises.map((e, i) => <button key={i} type="button" class="exercise-row" onClick={() => go('exercise', identity(e))}><Thumb exercise={e} /><span class="row-text"><strong>{clean(e.title)}</strong><small>{planText(e)}</small>{e.notes && <small class="note">{e.notes}</small>}</span><Icon name="chevron-right" size={18} class="row-go" /></button>)}</div>
        : <Empty icon="dumbbell" title="Nothing in here yet" text="Add the exercises you want to do in this routine."><button type="button" class="btn primary" onClick={() => go('edit', r.id)}>Add exercises</button></Empty>}</section>
    <Performance r={r} /></Pane>;
}

export function HistoryList({primary = true}: {primary?: boolean}) {
  const ws = data.value.workouts, weeks = byWeek(ws), selected = route.value.page === 'workout' ? route.value.id : '', [limit, more] = useState(10), since = ws.length ? Math.min(...ws.map(w => Date.parse(w.start_time))) : 0, from = addDays(startOfDay(new Date()), -27).getTime();
  return <Pane id="history" title="Workouts" label="History" primary={primary}><Sections value="history" />
    {ws.length ? <><dl class="stats three"><div class="stat"><dt>Workouts</dt><dd><strong>{ws.length.toLocaleString('en-US')}</strong></dd></div><div class="stat"><dt>Since</dt><dd><strong>{shortDate(since)}</strong></dd></div><div class="stat"><dt>Last 28 days</dt><dd><strong>{ws.filter(w => Date.parse(w.start_time) >= from).length}</strong></dd></div></dl>
      {weeks.slice(0, limit).map(w => <section key={w.key} aria-label={w.label}><header class="week-head"><h2>{w.label}</h2><small>{plural(w.workouts.length, 'workout')} · {duration(w.ms)}</small></header><div class="card list">{w.workouts.map(x => <WorkoutRow key={x.id} w={x} selected={selected === x.id} />)}</div></section>)}
      {weeks.length > limit && <button type="button" class="btn secondary" onClick={() => more(limit + 10)}>Show earlier weeks</button>}</>
      : <Empty icon="history" title="No workouts yet" text="Every workout you finish is kept here, with its sets and records."><button type="button" class="btn primary" onClick={() => start({})}>Start an empty workout</button><button type="button" class="btn secondary" onClick={() => go('data')}>Import from Hevy</button></Empty>}</Pane>;
}
