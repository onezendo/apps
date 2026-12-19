import {useState} from 'preact/hooks';
import {data, session} from '../data/store';
import {prefs} from '../data/prefs';
import type {Routine} from '../data/types';
import {addDays, clean, clock, compact, date, duration, plural, relativeDay, startOfDay, toUnit, volume, weight} from '../domain/format';
import {rolling, strokes, totals} from '../domain/analytics';
import {dayLetters, dayNames, expectedLength, plannedOn, today, upcoming} from '../domain/schedule';
import {counts, elapsed, nextOpen} from '../domain/session';
import {lasted, summarize} from '../domain/training';
import {pictureFor} from '../domain/library';
import {frame} from '../platform/layout';
import {Figure} from '../ui/figure';
import {Icon} from '../ui/icon';
import {Pane, useClock} from '../ui/shell';
import {Strokes} from '../ui/strokes';
import {Stat, change} from '../ui/bits';
import {go} from '../ui/router';
import {WorkoutRow, ago, muscleLine, start} from './shared';

const lead = (r: {exercises: Routine['exercises']}) => r.exercises.find(e => e.sets.some(s => s.type !== 'warmup') && pictureFor(e).kind === 'library') ?? r.exercises.find(e => pictureFor(e).kind === 'library');

function Hero() {
  const d = data.value, s = session.value, now = useClock(!!s), t = today(d, new Date());
  if (s) {
    const c = counts(s), pic = s.exercises[nextOpen(s)?.exercise ?? 0] ?? null;
    return <section class="card hero" aria-label="Workout in progress">
      <div class="hero-text"><p class="eyebrow" data-tone="live">In progress · {clock(elapsed(s, now))}</p><h2>{clean(s.title)}</h2><p class="meta">{c.done} of {c.total} sets done</p></div>
      {pic && pictureFor(pic).kind === 'library' && <Figure exercise={pic} controls={false} />}
      <Strokes items={strokes(s)} height={36} live now={nextOpen(s)} spread label={`${c.done} of ${c.total} sets done`} />
      <button type="button" class="btn primary lg" onClick={() => go('session')}><Icon name="play" size={18} />Resume workout</button></section>;
  }
  if (t.kind === 'none') return <section class="card hero" aria-label="Get started"><div class="hero-text wide"><p class="eyebrow">Welcome to FORM</p><h2>Build your first routine</h2><p class="meta">Choose exercises, set your targets and pick the days you train. Or just start lifting and save it as a routine afterwards.</p></div>
    <button type="button" class="btn primary lg" onClick={() => go('edit', 'new')}><Icon name="plus" size={18} />New routine</button>
    <button type="button" class="btn secondary" onClick={() => start({})}>Start an empty workout</button>
    <button type="button" class="disclose" onClick={() => go('data')}>Bring in your workouts from Hevy</button></section>;
  if (t.kind === 'done') {
    const w = t.workout, sum = summarize(w, d.workouts);
    return <section class="card hero" aria-label="Today’s workout, finished"><div class="hero-text wide"><p class="eyebrow" data-tone="good">Done today</p><h2>{clean(w.title)}</h2><p class="meta">{duration(sum.duration)} · {volume(sum.volume, prefs.value.unit)} · {plural(sum.sets, 'set')}</p></div>
      <Strokes items={strokes(w)} height={36} spread label={`${sum.sets} sets`} />
      <button type="button" class="btn secondary" onClick={() => go('workout', w.id)}>See workout</button></section>;
  }
  const rest = t.kind === 'rest', r = rest ? t.next.routine : t.routine, length = expectedLength(r, d.workouts, lasted), pic = lead(r), sets = r.exercises.reduce((a, e) => a + e.sets.length, 0);
  const when = rest ? `Rest day · next ${relativeDay(t.next.date) === 'Tomorrow' ? 'tomorrow' : 'on ' + date(t.next.date, 'weekday')}` : t.kind === 'planned' ? 'Planned for today' : 'Ready when you are';
  return <section class="card hero" data-rest={rest || undefined} aria-label={when}>
    <a class="hero-text" href={'#routine-' + r.id} onClick={e => { e.preventDefault(); go('routine', r.id); }}><p class="eyebrow">{when}</p><h2>{clean(r.title)}</h2><p class="meta">{muscleLine(r) || 'No exercises yet'}</p></a>
    {pic && <Figure exercise={pic} controls={false} />}
    <Strokes items={strokes(r)} height={36} spread label={`${sets} planned sets across ${r.exercises.length} exercises`} />
    <p class="facts"><span>{plural(r.exercises.length, 'exercise')}</span><span>{plural(sets, 'set')}</span>{length && <span>{length.measured ? '' : 'about '}{duration(length.ms)}</span>}{!rest && t.last > 0 && <span>last {ago(t.last)}</span>}</p>
    <button type="button" class={'btn lg ' + (rest ? 'secondary' : 'primary')} onClick={() => start({routine: r.id})}><Icon name="play" size={18} />{rest ? 'Start it today' : 'Start workout'}</button></section>;
}

/** The last seven days and the days ahead: what was done and what is planned, in one line. */
function Rhythm() {
  const d = data.value, now = new Date(), base = startOfDay(now), r = rolling(d.workouts, now, 7), unit = prefs.value.unit;
  const count = frame.value.column >= 336 ? 13 : 11, days = Array.from({length: count}, (_, i) => { const day = addDays(base, i - 6); return {day, ahead: i > 6, today: i === 6, t: i <= 6 ? r.days[i].totals : null, plan: i >= 6 ? plannedOn(d, day.getDay())[0] ?? null : null}; });
  const [picked, pick] = useState(6), at = Math.min(picked, count - 1), sel = days[at], top = Math.max(1, ...days.map(x => x.t?.volume ?? 0));
  const of = (x: typeof sel) => d.workouts.filter(w => startOfDay(Date.parse(w.start_time)).getTime() === x.day.getTime());
  const here = of(sel), name = sel.today ? 'Today' : relativeDay(sel.day, now);
  const say = here.length ? here.map(w => clean(w.title)).join(' and ') + (sel.t!.volume ? ` · ${volume(sel.t!.volume, unit)}` : '') : sel.plan ? `${clean(sel.plan.title)} planned` : sel.ahead || sel.today ? 'Nothing planned' : 'Rest day';
  const open = here[0] ? () => go('workout', here[0].id) : sel.plan ? () => go('routine', sel.plan!.id) : null;
  const last = [...d.workouts].sort((a, b) => Date.parse(b.start_time) - Date.parse(a.start_time))[0];
  const label = (x: typeof sel) => `${dayNames[x.day.getDay()]}, ${date(x.day)}${x.t?.count ? `, ${plural(x.t.count, 'workout')}` : x.plan ? `, ${clean(x.plan.title)} planned` : ''}`;
  return <section class="card rhythm" aria-labelledby="rhythm-title">
    <header class="card-head"><h2 id="rhythm-title">Last 7 days</h2><small>{date(r.start)} – {date(now)}</small></header>
    <div class="rhythm-days" style={{'--days': count}} role="radiogroup" aria-label="Days" onKeyDown={e => { const to = e.key === 'ArrowLeft' ? at - 1 : e.key === 'ArrowRight' ? at + 1 : -1; if (to < 0 || to >= count) return; e.preventDefault(); pick(to); ((e.currentTarget as HTMLElement).children[to] as HTMLElement).focus(); }}>
      {days.map((x, i) => <button key={i} type="button" role="radio" aria-checked={i === at} aria-label={label(x)} tabIndex={i === at ? 0 : -1} data-today={x.today || undefined} data-ahead={x.ahead || undefined} onClick={() => pick(i)}>
        <span class="rhythm-track"><i data-state={x.t?.count ? 'done' : x.plan ? 'plan' : 'none'} style={x.t?.count ? {height: `${Math.round(38 + 62 * x.t.volume / top)}%`} : undefined} /></span><span>{dayLetters[x.day.getDay()]}</span></button>)}</div>
    {open ? <button type="button" class="rhythm-say" onClick={open}><span><b>{name}</b> {say}</span><Icon name="chevron-right" size={16} /></button> : <p class="rhythm-say"><span><b>{name}</b> {say}</span></p>}
    {r.current.count || r.prior.count ? <dl class="stats">{([['Workouts', String(r.current.count), '', r.current.count, r.prior.count], ['Volume', compact(toUnit(r.current.volume, unit)), unit, r.current.volume, r.prior.volume],
      ['Sets', String(r.current.sets), '', r.current.sets, r.prior.sets], ['Time', r.current.ms ? duration(r.current.ms) : '0 min', '', r.current.ms, r.prior.ms]] as const).map(([l, v, u, a, b]) => { const c = change(a, b); return <Stat key={l} label={l} value={v} unit={u} note={r.prior.count ? c.text : undefined} tone={c.tone} />; })}</dl>
      : last ? <p class="quiet-note">No workouts in the last two weeks. Your last was {clean(last.title)} on {date(Date.parse(last.start_time))}.</p> : <p class="quiet-note">Finish a workout and your week starts to fill in.</p>}
  </section>;
}

function Latest() {
  const last = [...data.value.workouts].sort((a, b) => Date.parse(b.start_time) - Date.parse(a.start_time))[0];
  if (!last || today(data.value).kind === 'done') return null; // the finished workout is already at the top
  return <section class="card" aria-labelledby="latest-title"><header class="card-head"><h2 id="latest-title">Last workout</h2><a href="#history" class="link" onClick={e => { e.preventDefault(); go('history'); }}>History</a></header><WorkoutRow w={last} /></section>;
}
/** The session after today's, so tomorrow is never a surprise. */
function UpNext() {
  const d = data.value, next = upcoming(d);
  if (!next || today(d).kind === 'rest') return null;
  const t = totals(d.workouts.filter(w => w.routine_id === next.routine.id).slice(-1)), top = next.routine.exercises.find(e => e.sets.some(s => s.type !== 'warmup' && s.weight_kg)), load = top?.sets.find(s => s.type !== 'warmup' && s.weight_kg);
  return <section class="card" aria-labelledby="next-title"><header class="card-head"><h2 id="next-title">Up next</h2><small>{relativeDay(next.date)}</small></header>
    <a class="next-row" href={'#routine-' + next.routine.id} onClick={e => { e.preventDefault(); go('routine', next.routine.id); }}><span><strong>{clean(next.routine.title)}</strong><small>{top && load ? `Opens with ${clean(top.title)} at ${weight(load.weight_kg!, prefs.value.unit)}` : muscleLine(next.routine)}</small>{t.volume > 0 && <small>Last time {volume(t.volume, prefs.value.unit)} in {duration(t.ms)}</small>}</span><Icon name="chevron-right" size={18} /></a></section>;
}

export function Today() {
  return <Pane id="today" title="Today" actions={<time class="bar-date" dateTime={new Date().toISOString().slice(0, 10)}>{date(new Date(), 'day')}</time>}>
    <div class="grid today"><Hero /><div class="stack"><Rhythm /><UpNext /><Latest /></div></div></Pane>;
}
