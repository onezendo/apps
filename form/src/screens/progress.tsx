import {useMemo, useState} from 'preact/hooks';
import {data} from '../data/store';
import {prefs} from '../data/prefs';
import {DAY, addDays, clean, date, dayDiff, duration, plural, shortDate, startOfDay, toUnit, weight, whole} from '../domain/format';
import {milestones, muscles, records, strength, suspects, weekStreak, weekly, type ExerciseRecord, type MetricKey} from '../domain/analytics';
import {groupArt, groupOf} from '../domain/library';
import {dayLetters, plannedOn, weekOrder} from '../domain/schedule';
import {frame} from '../platform/layout';
import {MuscleArt, Thumb} from '../ui/figure';
import {Icon} from '../ui/icon';
import {Empty, Segmented, change} from '../ui/bits';
import {Bars} from '../ui/strokes';
import {Pane} from '../ui/shell';
import {sheet} from '../ui/overlay';
import {go} from '../ui/router';
import {WorkoutRow, resultText, secondsText, unitFor} from './shared';

const Delta = ({now, before, of}: {now: number; before: number; of: string}) => { const c = change(now, before); return <small data-tone={c.tone}>{c.text === 'Same' ? `Same as ${of}` : c.text === 'New' ? `Nothing ${of}` : c.text === '—' ? '' : `${c.text} on ${of}`}</small>; };

function Weekly() {
  const [key, setKey] = useState<MetricKey>('volume'), [chosen, pick] = useState<number | null>(null), unit = prefs.value.unit, span = frame.value.column >= 312 ? 12 : 10, weeks = weekly(data.value.workouts, span, new Date()), latest = weeks.findLastIndex(x => x.totals.count), at = Math.min(chosen ?? (latest < 0 ? span - 1 : latest), span - 1), w = weeks[at], before = weeks[at - 1];
  const show = (v: number) => key === 'ms' ? duration(v) : key === 'volume' ? whole(toUnit(v, unit)) : whole(v), word = {volume: unit, sets: 'sets', reps: 'reps', ms: '', count: ''}[key];
  const name = (x: typeof w) => x.current ? 'This week' : `${date(x.start)} – ${date(addDays(x.end, -1))}`;
  return <section class="card" data-metric={key} aria-labelledby="weekly-title"><header class="card-head"><h2 id="weekly-title">Week by week</h2><small>{span} weeks</small></header>
    <div class="readout"><p><strong>{show(w.totals[key])}</strong>{word && <span>{word}</span>}</p><small>{name(w)}{w.totals.count ? ` · ${plural(w.totals.count, 'workout')}` : ''}</small>{before && w.totals[key] > 0 && before.totals[key] > 0 && <Delta now={w.totals[key]} before={before.totals[key]} of="the week before" />}</div>
    <Bars values={weeks.map(x => x.totals[key])} names={weeks.map(x => `${name(x)}: ${show(x.totals[key])} ${word}`)} selected={at} onSelect={pick} label="Weeks" height={104} tone="accent" />
    <div class="axis" aria-hidden="true"><span>{date(weeks[0].start)}</span><span>{date(weeks[span / 2].start)}</span><span>This week</span></div>
    <Segmented<MetricKey> label="Measure" value={key} onChange={setKey} options={[{id: 'volume', label: 'Volume'}, {id: 'sets', label: 'Sets'}, {id: 'reps', label: 'Reps'}, {id: 'ms', label: 'Time'}]} /></section>;
}

const spans = [{id: '42', label: '6 weeks'}, {id: '91', label: '3 months'}, {id: '365', label: '1 year'}] as const;
function Strength() {
  const [span, setSpan] = useState<typeof spans[number]['id']>('42'), [all, showAll] = useState(false), unit = prefs.value.unit, list = strength(data.value.workouts, Number(span), new Date()), shown = all ? list : list.slice(0, 5);
  return <section class="card" data-metric="strength" aria-labelledby="strength-title"><header class="card-head"><h2 id="strength-title">Strength</h2><small>Estimated 1RM</small></header>
    {shown.length ? <div class="trend-list">{shown.map(t => { const d = Math.round(t.change); return <button key={t.id} type="button" class="trend-row" onClick={() => go('exercise', t.id)}>
      <span class="row-text"><strong>{clean(t.name)}</strong><small>{weight(t.first, unit)} to {weight(t.last, unit)}</small></span><Bars float values={t.points.slice(-10).map(p => p.value)} names={[]} label="" height={32} /><b data-tone={d > 0 ? 'good' : d < 0 ? 'bad' : undefined}>{d === 0 ? 'Level' : `${d > 0 ? '+' : '−'}${Math.abs(d)}%`}</b></button>; })}</div>
      : <p class="quiet-note">No exercise was done twice with weight in this period. Two sessions are enough to show a trend.</p>}
    {list.length > 5 && <button type="button" class="disclose" aria-expanded={all} onClick={() => showAll(!all)}>{all ? 'Show fewer' : `Show all ${list.length}`}<Icon name={all ? 'chevron-up' : 'chevron-down'} size={18} /></button>}
    <Segmented label="Period" value={span} onChange={setSpan} options={[...spans]} /></section>;
}

function Muscles() {
  const list = muscles(data.value.workouts, groupOf, 28, new Date()), each = Math.max(1, Math.ceil(Math.max(0, ...list.map(x => x.sets)) / 18)), gone = list.filter(x => !x.sets && x.group !== 'Other').map(x => x.group.toLowerCase());
  return <section class="card" data-metric="muscles" aria-labelledby="muscles-title"><header class="card-head"><h2 id="muscles-title">Muscle groups</h2><small>Working sets, 28 days</small></header>
    {list.some(x => x.sets) ? <><ul class="muscle-rows">{list.filter(x => x.sets).map(x => <li key={x.group}><MuscleArt group={x.group} art={groupArt[x.group] ?? null} size={36} /><span class="muscle-name">{x.group}</span><span class="tally" style={{'--n': Math.max(1, Math.round(x.sets / each))}} aria-hidden="true" /><b>{x.sets}</b><small data-tone={x.sets > x.prior ? 'good' : undefined}>{x.sets === x.prior ? 'same' : `${x.sets > x.prior ? '+' : '−'}${Math.abs(x.sets - x.prior)}`}</small></li>)}</ul>
      <p class="quiet-note">{gone.length ? `No working sets for ${gone.length > 1 ? gone.slice(0, -1).join(', ') + ' or ' + gone.at(-1) : gone[0]} in this period. ` : ''}{each > 1 ? `One stroke is ${each} sets. ` : 'One stroke is one set. '}The change is against the 28 days before.</p></> : <p class="quiet-note">No working sets in the last 28 days. Warm-ups aren’t counted.</p>}</section>;
}

/** A real month, with what was done and what is planned. Days open the workout they hold. */
function Calendar() {
  const d = data.value, now = new Date(), [by, move] = useState(0), first = new Date(now.getFullYear(), now.getMonth() + by, 1), lead = (first.getDay() + 6) % 7, count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), streak = weekStreak(d.workouts, now);
  const map = useMemo(() => { const m = new Map<number, string[]>(); for (const w of d.workouts) { const k = startOfDay(Date.parse(w.start_time)).getTime(); m.set(k, [...m.get(k) ?? [], w.id]); } return m; }, [d.workouts]);
  const days = Array.from({length: count}, (_, i) => addDays(first, i)), done = days.filter(x => map.has(startOfDay(x).getTime())).length, oldest = d.workouts.length ? new Date(Math.min(...d.workouts.map(w => Date.parse(w.start_time)))) : now, floor = (oldest.getFullYear() - now.getFullYear()) * 12 + oldest.getMonth() - now.getMonth();
  const openDay = async (ids: string[], day: Date) => { if (ids.length === 1) { go('workout', ids[0]); return; } const id = await sheet<string>(date(day, 'long'), close => <div class="card list">{d.workouts.filter(w => ids.includes(w.id)).map(w => <div key={w.id} onClickCapture={e => { e.preventDefault(); e.stopPropagation(); close(w.id); }}><WorkoutRow w={w} when={false} /></div>)}</div>); if (id) go('workout', id); };
  return <section class="card calendar" data-metric="count" aria-labelledby="calendar-title"><header class="card-head"><h2 id="calendar-title">{date(first, 'month')}</h2><span class="pager"><button type="button" class="round sm" aria-label="Earlier month" disabled={by <= floor} onClick={() => move(by - 1)}><Icon name="chevron-left" size={18} /></button><button type="button" class="round sm" aria-label="Later month" disabled={by >= 0} onClick={() => move(by + 1)}><Icon name="chevron-right" size={18} /></button></span></header>
    <div class="month" role="group" aria-label={`${date(first, 'month')}: ${plural(done, 'training day')}`}>{weekOrder.map((w, i) => <span key={'h' + i} class="month-head" aria-hidden="true">{dayLetters[w]}</span>)}{Array.from({length: lead}, (_, i) => <span key={'b' + i} />)}
      {days.map(x => { const k = startOfDay(x).getTime(), ids = map.get(k), gap = dayDiff(x, now), plan = gap >= 0 && !ids && plannedOn(d, x.getDay()).length > 0, label = `${date(x, 'long')}${ids ? `, ${plural(ids.length, 'workout')}` : plan ? ', planned' : ''}`;
        return ids ? <button key={k} type="button" data-done data-today={gap === 0 || undefined} aria-label={label} onClick={() => openDay(ids, x)}>{x.getDate()}</button> : <span key={k} data-plan={plan || undefined} data-today={gap === 0 || undefined} data-future={gap > 0 || undefined} aria-label={label} role="img">{x.getDate()}</span>; })}</div>
    <p class="quiet-note">{done ? `${plural(done, 'training day')} this month.` : by ? 'No training days that month.' : 'No training days yet this month.'} {streak > 1 ? `You’ve trained ${streak} weeks in a row.` : streak === 1 ? 'One week on the board. Train again next week to start a streak.' : 'Train this week to start a new streak.'}</p></section>;
}

function Latest() {
  const list = milestones(data.value.workouts).slice(0, 4), unit = prefs.value.unit;
  return <section class="card" data-metric="records" aria-labelledby="latest-title"><header class="card-head"><h2 id="latest-title">Latest records</h2><a href="#records" class="link" onClick={e => { e.preventDefault(); go('records'); }}>All records</a></header>
    {list.length ? <div class="record-list">{list.map((m, i) => <button key={i} type="button" class="row" onClick={() => go('exercise', m.id)}><Icon name="trophy" size={18} class="gold" /><span class="row-text"><span>{clean(m.name)}</span><small>{shortDate(Date.parse(m.workout.start_time))} · {resultText(m.set, unitFor(m.exercise))}</small></span><span class="row-value strong">{weight(m.value, unit)}</span></button>)}</div>
      : <p class="quiet-note">Your first session with an exercise sets the mark. Beat it and the record shows up here.</p>}</section>;
}

export function Odd() {
  const list = suspects(data.value.workouts); if (!list.length) return null;
  const x = list[0], u = unitFor(x.exercise);
  return <section class="card callout" data-tone="warn" aria-label="Possible typo"><div><h2>{weight(x.value, u)} looks like a typo</h2><p class="meta">{clean(x.exercise.title)} on {date(Date.parse(x.workout.start_time))}. You usually use about {weight(x.usual, u)}, so this one set is bending your totals.</p></div><button type="button" class="btn secondary" onClick={() => go('fix', x.workout.id)}>Correct it</button></section>;
}

export function Progress() {
  const ws = data.value.workouts;
  if (!ws.length) return <Pane id="progress" title="Progress"><Empty icon="chart-no-axes-combined" title="Your progress starts with one workout" text="Finish a workout and you’ll see volume, strength and muscle groups build up here."><button type="button" class="btn primary" onClick={() => go('workouts')}>Choose a workout</button><button type="button" class="btn secondary" onClick={() => go('data')}>Import from Hevy</button></Empty></Pane>;
  return <Pane id="progress" title="Progress" actions={<button type="button" class="btn sm secondary" onClick={() => go('records')}><Icon name="trophy" size={16} />Records</button>}><div class="grid two"><div class="stack"><Odd /><Weekly /><Calendar /></div><div class="stack"><Strength /><Muscles /><Latest /></div></div></Pane>;
}

type View = 'bests' | 'timeline';
function best(r: ExerciseRecord, unit: 'kg' | 'lb'): {value: string; text: string} {
  const when = (w?: {start_time: string}) => w ? shortDate(Date.parse(w.start_time)) : '';
  if (r.oneRepMax) return {value: weight(r.oneRepMax.value, unit), text: `${resultText(r.oneRepMax.set, unit)} · ${when(r.oneRepMax.workout)}`};
  if (r.weight) return {value: weight(r.weight.value, unit), text: `${resultText(r.weight.set, unit)} · ${when(r.weight.workout)}`};
  if (r.reps) return {value: plural(r.reps.value, 'rep'), text: when(r.reps.workout)};
  if (r.time) return {value: secondsText(r.time.value), text: when(r.time.workout)};
  if (r.distance) return {value: `${whole(r.distance.value)} m`, text: when(r.distance.workout)};
  return {value: '—', text: 'Warm-ups only so far'};
}
export function Records() {
  const [view, setView] = useState<View>('bests'), [limit, more] = useState(30), ws = data.value.workouts, list = records(ws).sort((a, b) => b.sessions - a.sessions || b.last - a.last), time = milestones(ws), unit = prefs.value.unit, recent = time.filter(m => Date.parse(m.workout.start_time) > Date.now() - 30 * DAY).length;
  return <Pane id="records" title="Records" back={{page: 'progress', label: 'Progress'}}>
    <div class="grid two"><div class="stack form-side"><Segmented label="Records" value={view} onChange={setView} options={[{id: 'bests', label: 'Personal bests'}, {id: 'timeline', label: 'Timeline'}]} /><Odd />
      {view === 'bests' ? list.length > 0 && <p class="hint">Estimated 1RM from your best set of 1 to 12 reps. Other exercises show their heaviest, longest or highest-rep set.</p> : time.length > 0 && <p class="hint">{plural(time.length, 'record')} so far{recent ? `, ${recent} in the last 30 days` : ''}. A first session sets the mark and isn’t counted.</p>}</div>
      <div class="stack">{view === 'bests' ? list.length ? <div class="card list">{list.map(r => { const b = best(r, unit); return <button key={r.id} type="button" class="exercise-row" onClick={() => go('exercise', r.id)}><Thumb exercise={r.exercise} size={48} /><span class="row-text"><strong>{clean(r.name)}</strong><small>{b.text}</small></span><span class="row-value strong">{b.value}</span></button>; })}</div> : <Empty icon="trophy" title="No records yet" text="Finish a workout to set your first marks." />
        : time.length ? <><div class="card list">{time.slice(0, limit).map((m, i) => <button key={i} type="button" class="exercise-row" onClick={() => go('workout', m.workout.id)}><Thumb exercise={m.exercise} size={48} /><span class="row-text"><strong>{clean(m.name)}</strong><small>{shortDate(Date.parse(m.workout.start_time))} · {resultText(m.set, unitFor(m.exercise))}</small></span><span class="row-value"><b>{weight(m.value, unit)}</b><small data-tone="good">+{Number(toUnit(m.value - m.previous, unit).toFixed(1))} {unit}</small></span></button>)}</div>{time.length > limit && <button type="button" class="btn secondary" onClick={() => more(limit + 30)}>Show more</button>}</>
          : <Empty icon="trophy" title="No records yet" text="Beat an earlier session of the same exercise and it’s listed here." />}</div></div>
  </Pane>;
}
