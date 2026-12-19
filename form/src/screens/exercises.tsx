import {useEffect, useMemo, useRef, useState} from 'preact/hooks';
import {computed} from '@preact/signals';
import {commit, data, find} from '../data/store';
import {prefs, setPrefs} from '../data/prefs';
import type {Exercise} from '../data/types';
import {clean, date, plural, toUnit, whole} from '../domain/format';
import {exerciseHistory, records} from '../domain/analytics';
import {PREFIX, catalog, catalogState, choose, entryIdFor, equipmentKinds, equipmentName, groupArt, groupNames, groupOf, imageKey, known, loadCatalog, loadDetails, muscleName, search, title, type Details, type Entry} from '../domain/library';
import {identity, type Pick as Choice} from '../domain/session';
import {active} from '../domain/schedule';
import {saveRoutine} from '../domain/training';
import {Figure, MuscleArt, Thumb} from '../ui/figure';
import {Icon} from '../ui/icon';
import {Empty, Row, Skeleton, Stat} from '../ui/bits';
import {Bars} from '../ui/strokes';
import {Pane} from '../ui/shell';
import {menu, sheet, toast} from '../ui/overlay';
import {go, route} from '../ui/router';
import {Sections, type Section} from './workouts';
import {attempt, resultText, secondsText, unitFor} from './shared';

interface Mine { key: string; title: string; exercise: Pick<Exercise, 'title' | 'exercise_template_id'>; sessions: number; last: number; group: string; text: string }
/** Exercises this person has done or planned, most used first. Works without the library. */
export const mine = computed<Mine[]>(() => {
  const m = new Map<string, Mine>(), add = (e: Exercise, sessions: number, last: number) => { const key = identity(e); if (m.has(key) || !clean(e.title)) return; const group = groupOf(e); m.set(key, {key, title: clean(e.title), exercise: e, sessions, last, group, text: `${clean(e.title)} ${group}`.toLowerCase()}); };
  for (const r of records(data.value.workouts).sort((a, b) => b.sessions - a.sessions)) add(r.exercise, r.sessions, r.last);
  for (const r of data.value.routines) for (const e of r.exercises) add(e, 0, 0);
  return [...m.values()];
});

const Meta = ({e}: {e: Entry}) => <small>{e.group} · {equipmentName(e.equipment)}</small>;
/** One list for browsing and for picking. Your own exercises come first and never need the library to load. */
export function Browser({onPick, selected, picked, focus}: {onPick: (c: Choice, key: string) => void; selected?: string; picked?: ReadonlySet<string>; focus?: boolean}) {
  const [query, setQuery] = useState(''), [group, setGroup] = useState(''), [kit, setKit] = useState(''), [limit, setLimit] = useState(40), end = useRef<HTMLDivElement>(null), state = catalogState.value;
  useEffect(() => { void loadCatalog(); }, []);
  useEffect(() => { setLimit(40); }, [query, group, kit]);
  const own = mine.value, words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const yours = kit ? own.filter(x => { const e = catalog.value.get(entryIdFor(x.exercise) ?? ''); return !!e && search([e], {query: '', group: '', equipment: kit}).length > 0 && (!group || x.group === group) && words.every(w => x.text.includes(w)); }) : own.filter(x => (!group || x.group === group) && words.every(w => x.text.includes(w)));
  const taken = useMemo(() => new Set(own.map(x => x.key)), [own]);
  const found = useMemo(() => search(catalog.value.values(), {query, group, equipment: kit}).filter(e => !taken.has(choose(e).exercise_template_id!)), [catalog.value, query, group, kit, taken]);
  useEffect(() => { if (!end.current || found.length <= limit) return; const o = new IntersectionObserver(x => { if (x.some(y => y.isIntersecting)) setLimit(n => n + 60); }, {rootMargin: '600px'}); o.observe(end.current); return () => o.disconnect(); }, [found.length, limit]);
  const exact = words.length > 0 && [...yours.map(x => x.title), ...found.slice(0, 5).map(e => e.name)].some(t => t.toLowerCase() === query.trim().toLowerCase());
  const filter = (label: string, value: string, set: (v: string) => void, list: string[], all: string) => <button type="button" class="chip" data-on={!!value || undefined} aria-haspopup="menu" onClick={e => menu(e, label, [{label: all, icon: 'x', checked: !value, run: () => set('')}, ...list.map(x => ({label: x, icon: label === 'Muscle' ? 'target' as const : 'dumbbell' as const, checked: value === x, run: () => set(x)}))])}>{value || label}<Icon name="chevron-down" size={16} /></button>;
  return <div class="browser">
    <div class="search"><Icon name="search" size={18} /><input type="search" value={query} placeholder="Search exercises" aria-label="Search exercises" enterkeyhint="search" data-autofocus={focus || undefined} onInput={e => setQuery(e.currentTarget.value)} />{query && <button type="button" class="round sm" aria-label="Clear search" onClick={() => setQuery('')}><Icon name="x" size={16} /></button>}</div>
    <div class="chips">{filter('Muscle', group, setGroup, groupNames, 'All muscles')}{filter('Equipment', kit, setKit, equipmentKinds, 'All equipment')}{(group || kit) && <button type="button" class="chip quiet" onClick={() => { setGroup(''); setKit(''); }}>Clear</button>}</div>
    {yours.length > 0 && <section aria-label="Your exercises"><header class="week-head"><h2>Yours</h2><small>{yours.length}</small></header><div class="card list">{yours.map(x => <button key={x.key} type="button" class="exercise-row" aria-current={selected === x.key || undefined} aria-pressed={picked ? picked.has(x.key) : undefined} onClick={() => onPick({title: x.title, ...(x.exercise.exercise_template_id ? {exercise_template_id: x.exercise.exercise_template_id} : {})}, x.key)}>
      <Thumb exercise={x.exercise} /><span class="row-text"><strong>{x.title}</strong><small>{x.group === 'Other' ? 'Custom' : x.group}{x.sessions ? ` · ${plural(x.sessions, 'session')}` : ' · planned'}</small></span>{picked ? <span class="tick" aria-hidden="true">{picked.has(x.key) && <Icon name="check" size={16} />}</span> : <Icon name="chevron-right" size={18} class="row-go" />}</button>)}</div></section>}
    {state === 'error' ? <Empty icon="wifi-off" title="The library didn’t load" text="Your own exercises still work. Check your connection, then try again."><button type="button" class="btn secondary" onClick={() => loadCatalog()}>Try again</button></Empty>
      : state !== 'ready' ? <Skeleton rows={6} label="Loading the exercise library" />
        : found.length > 0 && <section aria-label="Library"><header class="week-head"><h2>Library</h2><small>{found.length}</small></header><div class="card list">{found.slice(0, limit).map(e => { const c = choose(e), key = c.exercise_template_id!; return <button key={e.id} type="button" class="exercise-row" aria-current={selected === key || undefined} aria-pressed={picked ? picked.has(key) : undefined} onClick={() => onPick(c, key)}>
          <Thumb exercise={c} /><span class="row-text"><strong>{e.name}</strong><Meta e={e} /></span>{picked ? <span class="tick" aria-hidden="true">{picked.has(key) && <Icon name="check" size={16} />}</span> : <Icon name="chevron-right" size={18} class="row-go" />}</button>; })}</div><div ref={end} /></section>}
    {state === 'ready' && !yours.length && !found.length && <Empty icon="search" title="No match" text={words.length ? `Nothing in the library matches “${query.trim()}”.` : 'Nothing matches these filters.'} />}
    {(picked !== undefined || focus) && words.length > 0 && !exact && <button type="button" class="btn secondary" onClick={() => { const t = query.trim().slice(0, 120); onPick({title: t}, t); }}><Icon name="plus" size={18} />Add “{query.trim().slice(0, 40)}” as your own</button>}
  </div>;
}

/** Choose one exercise, or several at once when building a routine. */
export async function pickExercises(label: string, many: boolean): Promise<Choice[]> {
  const got = await sheet<Choice[]>(label, close => <Picker many={many} close={close} />, true);
  return got ?? [];
}
function Picker({many, close}: {many: boolean; close: (v?: Choice[]) => void}) {
  const [chosen, set] = useState<Map<string, Choice>>(new Map());
  const pick = (c: Choice, key: string) => { if (!many) { close([c]); return; } const n = new Map(chosen); if (n.has(key)) n.delete(key); else n.set(key, c); set(n); };
  return <><div class="sheet-scroll"><Browser onPick={pick} picked={many ? new Set(chosen.keys()) : undefined} focus /></div>{many && <div class="sheet-foot"><button type="button" class="btn primary" disabled={!chosen.size} onClick={() => close([...chosen.values()])}>{chosen.size ? `Add ${plural(chosen.size, 'exercise')}` : 'Choose exercises'}</button></div>}</>;
}

export function ExerciseList({primary = true, section = 'exercises'}: {primary?: boolean; section?: Section}) {
  return <Pane id="exercises" title="Workouts" label="Exercises" primary={primary}><Sections value={section} /><Browser selected={route.value.page === 'exercise' ? route.value.id : undefined} onPick={(_, key) => go('exercise', key)} /></Pane>;
}

/** Everything known about the exercise behind a log identifier, a library id or a custom name. */
function resolve(key: string): {ref: Choice; entry: Entry | null; found: boolean} {
  const own = mine.value.find(x => x.key === key), id = key.startsWith(PREFIX) ? key.slice(PREFIX.length) : known[key]?.image, entry = id ? catalog.value.get(id) ?? null : null;
  return {ref: own ? {title: own.title, exercise_template_id: own.exercise.exercise_template_id} : known[key] ? {title: known[key].title, exercise_template_id: key} : entry ? choose(entry) : {title: key}, entry, found: !!own || !!known[key] || !!entry};
}

async function addTo(ref: Choice): Promise<void> {
  const list = active(data.value);
  if (!list.length) { toast('Create a routine first', {action: 'New routine', run: () => go('edit', 'new')}); return; }
  const id = await sheet<string>('Add to a routine', close => <div class="rows">{list.map(r => <Row key={r.id} label={clean(r.title)} detail={plural(r.exercises.length, 'exercise')} onClick={() => close(r.id)} />)}</div>), r = find.routine(id);
  if (!r) return;
  const next = {...r, exercises: [...r.exercises, {index: r.exercises.length, ...ref, notes: null, rest_seconds: prefs.value.restSeconds, sets: Array.from({length: 3}, (_, index) => ({index, type: 'normal', weight_kg: null, reps: null}))}]};
  if (await attempt(() => commit(d => saveRoutine(d, next, r)))) toast(`Added to ${clean(r.title)}`, {action: 'Undo', run: () => { const now = find.routine(r.id); if (now) void attempt(() => commit(d => { const i = d.routines.findIndex(x => x.id === r.id); d.routines[i] = r; return d; })); }});
}

async function choosePicture(ref: Choice): Promise<void> {
  const got = await sheet<Entry | null>('Choose a picture', close => <PictureChooser close={close} />, true);
  if (got === undefined) return;
  const images = {...prefs.value.exerciseImages}; if (got) images[imageKey(ref)] = got.id; else delete images[imageKey(ref)];
  toast(setPrefs({exerciseImages: images}) ? (got ? 'Picture set' : 'Picture reset') : 'Set for this visit only. This device refused to save it.');
}
function PictureChooser({close}: {close: (v?: Entry | null) => void}) {
  const [q, set] = useState(''), found = search(catalog.value.values(), {query: q, group: '', equipment: ''}).filter(e => e.poses).slice(0, 60);
  return <><div class="sheet-scroll"><p class="sheet-text">Pick the library picture that shows this exercise the way you do it. Your records aren’t changed.</p><div class="search"><Icon name="search" size={18} /><input type="search" value={q} placeholder="Search pictures" aria-label="Search pictures" data-autofocus onInput={e => set(e.currentTarget.value)} /></div>
    <div class="picture-grid">{found.map(e => <button key={e.id} type="button" onClick={() => close(e)}><Thumb exercise={{title: e.name, exercise_template_id: PREFIX + e.id}} size={88} /><small>{e.name}</small></button>)}</div></div>
    <div class="sheet-foot"><button type="button" class="btn secondary" onClick={() => close(null)}>Use the default</button></div></>;
}

export function ExerciseDetail({id, primary = true, parent}: {id: string; primary?: boolean; parent: {page: string; id?: string; label: string}}) {
  useEffect(() => { void loadCatalog(); }, []);
  const {ref, entry, found} = resolve(id), state = catalogState.value, [info, setInfo] = useState<Details | null | 'error'>(null), entryId = entry?.id ?? '';
  useEffect(() => { let on = true; setInfo(null); if (entryId) loadDetails(entryId).then(x => on && setInfo(x), () => on && setInfo('error')); return () => { on = false; }; }, [entryId]);
  const up = primary && {page: parent.page, id: parent.id, label: parent.label}, name = clean(ref.title);
  if (!found && id.startsWith(PREFIX) && state !== 'ready') return <Pane id={'exercise-' + id} title="Exercise" primary={primary} back={up}>{state === 'error' ? <Empty icon="wifi-off" title="This exercise didn’t load" text="Check your connection, then try again."><button type="button" class="btn secondary" onClick={() => loadCatalog()}>Try again</button></Empty> : <Skeleton rows={5} />}</Pane>;
  if (!found) return <Pane id={'exercise-' + id} title="Exercise" primary={primary} back={up}><Empty icon="search" title="This exercise isn’t here" text="It’s not in the library, your routines or your history. It may belong to a different training log."><button type="button" class="btn secondary" onClick={() => go('exercises', '', true)}>Browse exercises</button></Empty></Pane>;
  const all = exerciseHistory(data.value.workouts, id), rec = records(data.value.workouts).find(x => x.id === id), unit = unitFor(), group = groupOf(ref), est = [...all].reverse().filter(x => x.best !== null).slice(-12), w = (kg: number) => String(toUnit(kg, unit));
  const actions = <button type="button" class="round" aria-label={`More for ${name}`} aria-haspopup="menu" onClick={e => menu(e, name, [{label: 'Add to a routine', icon: 'plus', run: () => addTo(ref)}, {label: prefs.value.exerciseImages[imageKey(ref)] ? 'Change picture' : 'Choose a different picture', icon: 'image', run: () => choosePicture(ref), disabled: state !== 'ready'}])}><Icon name="ellipsis" /></button>;
  return <Pane id={'exercise-' + id} title={name} large primary={primary} back={up} actions={actions}>
    <Figure exercise={ref} class="hero-figure" />
    <div class="title-block"><h2 class="large">{name}</h2><p class="meta">{[group === 'Other' ? 'Custom exercise' : group, entry && equipmentName(entry.equipment), entry && title(entry.level)].filter(Boolean).join(' · ')}</p></div>
    {rec && <dl class="stats three"><Stat label="Sessions" value={String(rec.sessions)} />{rec.weight ? <Stat label="Heaviest" value={w(rec.weight.value)} unit={`${unit} × ${rec.weight.set.reps}`} /> : rec.time ? <Stat label="Longest" value={secondsText(rec.time.value)} /> : <Stat label="Most reps" value={String(rec.reps?.value ?? '—')} />}{rec.oneRepMax ? <Stat label="Est. 1RM" value={w(rec.oneRepMax.value)} unit={unit} /> : <Stat label="Sets" value={whole(rec.sets)} />}</dl>}
    {est.length > 1 && <Trend points={est.map(x => ({time: Date.parse(x.workout.start_time), value: x.best!, set: x.top ? resultText(x.top, unit) : ''}))} />}
    {all.length > 0 && <section aria-labelledby="sessions-title"><h2 id="sessions-title" class="section-title">Sessions</h2><div class="card list">{all.slice(0, 5).map(x => <button key={x.workout.id} type="button" class="row" onClick={() => go('workout', x.workout.id)}><span class="row-text"><span>{date(Date.parse(x.workout.start_time), 'day')}</span><small>{clean(x.workout.title)}</small></span><span class="row-value">{x.top ? resultText(x.top, unit) : plural(x.sets.length, 'set')}</span><Icon name="chevron-right" size={18} class="row-go" /></button>)}</div></section>}
    {entry && <section aria-labelledby="how-title"><h2 id="how-title" class="section-title">How to do it</h2>{info === 'error' ? <p class="quiet-note">The instructions didn’t load. They’ll be here when you’re back online.</p> : !info ? <Skeleton rows={4} /> : <div class="card prose-card"><p>{info.about}</p><ol class="steps">{info.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>{info.tips.length > 0 && <><h3>Keep in mind</h3><ul class="tips">{info.tips.map((t, i) => <li key={i}>{t}</li>)}</ul></>}</div>}</section>}
    {entry ? <section aria-labelledby="muscle-title"><h2 id="muscle-title" class="section-title">Muscles</h2><div class="card muscle-list">{[...entry.primary.map(m => [m, 'Main'] as const), ...entry.secondary.map(m => [m, 'Helps'] as const)].map(([m, role]) => <div key={m}><MuscleArt art={m === 'quadratus_lumborum' || m === 'supraspinatus' || m === 'forearms' ? null : m.replaceAll('_', '-')} /><span>{muscleName(m)}</span><small>{role}</small></div>)}</div></section>
      : group !== 'Other' && <section aria-labelledby="muscle-title"><h2 id="muscle-title" class="section-title">Muscles</h2><div class="card muscle-list"><div><MuscleArt group={group} art={known[id]?.art ?? groupArt[group] ?? null} /><span>{group}</span><small>Main</small></div></div></section>}
    <button type="button" class="btn secondary" onClick={() => addTo(ref)}><Icon name="plus" size={18} />Add to a routine</button>
  </Pane>;
}
function Trend({points}: {points: {time: number; value: number; set: string}[]}) {
  const [at, pick] = useState<number | null>(null), unit = prefs.value.unit, i = at !== null && at < points.length ? at : points.length - 1, p = points[i], first = points[0], diff = Math.round((points.at(-1)!.value / first.value - 1) * 100);
  return <section class="card" aria-labelledby="trend-title"><header class="card-head"><h2 id="trend-title">Estimated 1RM</h2><small data-tone={diff > 0 ? 'good' : diff < 0 ? 'bad' : undefined}>{diff === 0 ? 'Level' : `${diff > 0 ? '+' : '−'}${Math.abs(diff)}%`} over {points.length} sessions</small></header>
    <div class="readout"><p><strong>{toUnit(p.value, unit)}</strong><span>{unit}</span></p><small>{date(p.time, 'day')}{p.set ? ` · top set ${p.set}` : ''}</small></div>
    <Bars float values={points.map(x => x.value)} names={points.map(x => `${date(x.time, 'day')}: ${toUnit(x.value, unit)} ${unit}`)} selected={i} onSelect={pick} label="Sessions" /></section>;
}
