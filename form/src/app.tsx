import {Component, type ComponentChildren} from 'preact';
import {useEffect} from 'preact/hooks';
import {data, log, phase, session} from './data/store';
import {loadCatalog} from './domain/library';
import {active, today} from './domain/schedule';
import {online} from './platform/offline';
import {restAlert} from './platform/device';
import {frame} from './platform/layout';
import {Icon} from './ui/icon';
import {Overlays, toast} from './ui/overlay';
import {Dock, LiveBar, Pane, Split} from './ui/shell';
import {Skeleton} from './ui/bits';
import {go, route} from './ui/router';
import {Today} from './screens/today';
import {HistoryList, RoutineDetail, RoutineList} from './screens/workouts';
import {ExerciseDetail, ExerciseList, mine} from './screens/exercises';
import {EditRoutine} from './screens/edit';
import {FixWorkout, WorkoutDetail} from './screens/workout';
import {SessionScreen} from './screens/session';
import {Progress, Records} from './screens/progress';
import {Damaged, Failed, ProfileList, currentSub, exportLog, subPage} from './screens/profile';

/** A fault in one screen never takes the rest with it, and never touches the log. */
class Guard extends Component<{children: ComponentChildren; at: string}, {error: Error | null; at: string}> {
  state = {error: null as Error | null, at: this.props.at};
  static getDerivedStateFromProps(p: {at: string}, s: {at: string}) { return p.at === s.at ? null : {error: null, at: p.at}; }
  componentDidCatch(error: Error) { console.error(error); this.setState({error}); }
  render() {
    return this.state.error ? <Pane id="error" title="This screen stopped working"><p class="prose">Your training log is safe. Reload FORM to carry on. If it keeps happening, save a backup first.</p><div class="stack"><button type="button" class="btn primary" onClick={() => location.reload()}><Icon name="refresh-cw" size={18} />Reload</button><button type="button" class="btn secondary" onClick={() => void exportLog()}><Icon name="download" size={18} />Save a backup</button></div></Pane> : this.props.children;
  }
}

const listOf: Record<string, 'workouts' | 'exercises' | 'history'> = {workouts: 'workouts', routine: 'workouts', edit: 'workouts', exercises: 'exercises', exercise: 'exercises', history: 'history', workout: 'history', fix: 'history'};
function Workouts() {
  const r = route.value, two = frame.value.columns === 2, list = listOf[r.page], d = data.value;
  // Unfolded, the detail side is never blank: it opens on the plan for today, the latest workout or the most-used exercise.
  const t = today(d), featured = t.kind === 'planned' || t.kind === 'rotation' ? t.routine : t.kind === 'rest' ? t.next.routine : active(d)[0];
  const id = r.id || (r.page === 'workouts' ? featured?.id : r.page === 'history' ? [...d.workouts].sort((a, b) => Date.parse(b.start_time) - Date.parse(a.start_time))[0]?.id : mine.value[0]?.key) || '';
  const lists = {workouts: <RoutineList />, exercises: <ExerciseList />, history: <HistoryList />}[list], alone = !two;
  // Editing takes the whole width: the list beside it would only invite losing your place.
  if (r.page === 'edit') return <EditRoutine key={'e' + r.id} id={r.id} />;
  if (r.page === 'fix') return <FixWorkout key={'f' + r.id} id={r.id} />;
  const detail = !id ? null : list === 'workouts' ? <RoutineDetail id={id} primary={alone} /> : list === 'history' ? <WorkoutDetail id={id} primary={alone} /> : <ExerciseDetail id={id} primary={alone} parent={{page: 'exercises', label: 'Exercises'}} />;
  return detail ? <Split list={lists} detail={detail} show={r.id ? 'detail' : 'list'} /> : lists;
}
function Profile() {
  const two = frame.value.columns === 2, open = currentSub() || (two ? 'data' : ''), Page = subPage(open);
  return Page ? <Split list={<ProfileList open={two ? open : undefined} />} detail={<Page key={open} primary={!two} />} show={currentSub() ? 'detail' : 'list'} /> : <ProfileList />;
}

/** Fires once when rest ends, whichever screen is open. A rest that ended while the phone was asleep stays quiet. */
function RestWatch() {
  const s = session.value, until = s && s.pausedAt === null ? s.restUntil : 0;
  useEffect(() => {
    const left = until - Date.now();
    if (left <= 0) return;
    const t = setTimeout(() => {
      if (Date.now() - until > 2500) return;
      restAlert();
      if (route.value.page !== 'session') toast('Rest is over', {action: 'Open', run: () => go('session')});
    }, left);
    return () => clearTimeout(t);
  }, [until]);
  return null;
}

const Offline = () => online.value ? null : <p class="offline" role="status"><Icon name="wifi-off" size={14} />Offline. Everything you record is saved here.</p>;

export function App() {
  const r = route.value, p = phase.value, stage = r.page === 'session' && p === 'ready';
  useEffect(() => { if (p === 'ready' && (r.tab === 'workouts' || r.page === 'today')) void loadCatalog(); }, [p, r.tab]);
  if (p === 'corrupt' || p === 'failed') return <><main class="view">{p === 'corrupt' ? <Damaged /> : <Failed />}</main><Overlays /></>;
  return <><RestWatch />
    <main class="view" data-stage={stage || undefined} data-log={log.value}>
      {p === 'loading' ? <Pane id="loading" title="FORM" busy><Skeleton rows={5} label="Opening your training log" /></Pane>
        : <Guard at={r.page + r.id}>{stage ? <SessionScreen /> : r.page === 'today' ? <Today /> : r.page === 'progress' ? <Progress /> : r.page === 'records' ? <Records /> : r.tab === 'profile' ? <Profile /> : <Workouts />}</Guard>}</main>
    {!stage && <div class="chrome"><Offline /><LiveBar /><Dock /></div>}
    <Overlays /></>;
}
