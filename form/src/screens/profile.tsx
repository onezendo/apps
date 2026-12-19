import {useEffect, useRef, useState} from 'preact/hooks';
import {data, damaged, isDurable, log, messageOf, phase, refresh, replaceAll, session, switchLog, undoReplace} from '../data/store';
import {prefs, setPrefs, setTheme, theme, themes, type Theme} from '../data/prefs';
import {keptLog, spaceUsed} from '../data/storage';
import {backupName, buildBackup, readBackup} from '../data/backup';
import {merge, readHevyCsv, readHevyJson} from '../data/hevy';
import {plural, restLabel, shortDate} from '../domain/format';
import {build, libraryStatus, protect, removeLibrary, saveLibrary, saving, stopSaving, supported} from '../platform/offline';
import {copyText, readySound, restAlert, saveFile} from '../platform/device';
import {frame} from '../platform/layout';
import {Icon} from '../ui/icon';
import {Choice, Row, Switch} from '../ui/bits';
import {confirm, toast} from '../ui/overlay';
import {Pane} from '../ui/shell';
import {back, go, route} from '../ui/router';
import {attempt} from './shared';

const themeName: Record<Theme, string> = {system: 'Match device', light: 'Light', dark: 'Dark', obsidian: 'Obsidian'};
const kept = (ok: boolean) => { if (!ok) toast('This applies for now, but this device refused to save it.', {tone: 'error'}); };
const since = () => { const t = data.value.workouts.map(w => Date.parse(w.start_time)); return t.length ? shortDate(Math.min(...t)) : ''; };
const up = {page: 'profile', label: 'Profile'};
type Sub = {primary?: boolean};

export function ProfileList({primary = true, open}: {primary?: boolean; open?: string}) {
  const p = prefs.value, n = data.value.workouts.length, on = (x: string) => open === x;
  return <Pane id="profile" title="Profile" primary={primary}>
    <button type="button" class="card identity" onClick={() => go('name')} aria-current={on('name') || undefined}><span class="avatar" aria-hidden="true">{p.name.trim() ? p.name.trim()[0].toUpperCase() : <Icon name="user-round" size={24} />}</span><span class="row-text"><strong>{p.name.trim() || 'Add your name'}</strong><small>{n ? `${plural(n, 'workout')} since ${since()}` : 'No workouts yet'}</small></span><Icon name="chevron-right" size={18} class="row-go" /></button>
    <h2 class="section-title">Training</h2>
    <div class="card list"><Row icon="scale" label="Units" value={p.unit === 'kg' ? 'Kilograms' : 'Pounds'} selected={on('units')} onClick={() => go('units')} /><Row icon="timer" label="Rest and screen" value={p.autoRest ? restLabel(p.restSeconds) : 'Manual'} selected={on('rest')} onClick={() => go('rest')} /></div>
    <h2 class="section-title">App</h2>
    <div class="card list"><Row icon="palette" label="Appearance" value={themeName[theme.value]} selected={on('theme')} onClick={() => go('theme')} />{supported && <Row icon="download" label="Offline pictures" value={saving.value.state === 'done' ? 'Saved' : saving.value.state === 'working' ? 'Saving' : ''} selected={on('offline')} onClick={() => go('offline')} />}</div>
    <h2 class="section-title">Your data</h2>
    <div class="card list"><Row icon="shield-check" label="Training log" detail="Back up, restore, import from Hevy" selected={on('data')} onClick={() => go('data')} /><Row icon="info" label="About FORM" selected={on('about')} onClick={() => go('about')} /></div>
  </Pane>;
}

export function NamePage({primary}: Sub) {
  const [v, set] = useState(prefs.value.name);
  return <Pane id="name" title="Your name" primary={primary} back={primary && up}><form class="stack" onSubmit={e => { e.preventDefault(); const ok = setPrefs({name: v.trim()}); if (ok) toast('Name saved'); else kept(ok); if (primary) back('profile'); }}>
    <div class="field"><label for="name">What should FORM call you?</label><input id="name" type="text" maxLength={60} autocomplete="given-name" enterkeyhint="done" value={v} onInput={e => set(e.currentTarget.value)} /></div>
    <p class="hint">Only shown on this device.</p><button type="submit" class="btn primary" disabled={v.trim() === prefs.value.name}>Save name</button></form></Pane>;
}
export function UnitsPage({primary}: Sub) {
  return <Pane id="units" title="Units" primary={primary} back={primary && up}><div class="card list" role="radiogroup" aria-label="Weight unit"><Choice label="Kilograms" detail="Steps of 2.5 kg" checked={prefs.value.unit === 'kg'} onPick={() => kept(setPrefs({unit: 'kg'}))} /><Choice label="Pounds" detail="Steps of 5 lb" checked={prefs.value.unit === 'lb'} onPick={() => kept(setPrefs({unit: 'lb'}))} /></div>
    <p class="hint">This changes how weights are shown and entered. What you’ve recorded stays exactly as it is. An exercise can keep its own unit from the routine editor.</p></Pane>;
}
export function RestPage({primary}: Sub) {
  const p = prefs.value;
  return <Pane id="rest" title="Rest and screen" primary={primary} back={primary && up}>
    <div class="card list"><Switch label="Start rest by itself" detail="The timer begins when you complete a set" checked={p.autoRest} onChange={v => kept(setPrefs({autoRest: v}))} /><Switch label="Tell me when rest is over" detail="Sound and vibration, while FORM is on screen" checked={p.restAlert} onChange={v => { kept(setPrefs({restAlert: v})); if (v) { readySound(); restAlert(); } }} /><Switch label="Keep the screen on" detail="During a workout, where the device allows it" checked={p.keepAwake} onChange={v => kept(setPrefs({keepAwake: v}))} /></div>
    {p.restAlert && <button type="button" class="btn secondary" onClick={() => { readySound(); setTimeout(restAlert, 60); }}><Icon name="volume-2" size={18} />Try the alert</button>}
    <h2 class="section-title">Rest for new exercises</h2>
    <div class="card list" role="radiogroup" aria-label="Rest for new exercises">{[0, 60, 90, 120, 150, 180, 240].concat([0, 60, 90, 120, 150, 180, 240].includes(p.restSeconds) ? [] : [p.restSeconds]).sort((a, b) => a - b).map(s => <Choice key={s} label={s ? restLabel(s) : 'No rest timer'} checked={p.restSeconds === s} onPick={() => kept(setPrefs({restSeconds: s}))} />)}</div>
    <p class="hint">Exercises in your routines keep the rest you gave them.</p></Pane>;
}
export function ThemePage({primary}: Sub) {
  const about: Record<Theme, string> = {system: 'Light by day, dark when your device is', light: 'White cards on a pale canvas', dark: 'Black canvas, blue actions', obsidian: 'Black and white, with one lime accent while you train'};
  return <Pane id="theme" title="Appearance" primary={primary} back={primary && up}><div class="card list" role="radiogroup" aria-label="Theme">{themes.map(t => <Choice key={t} label={themeName[t]} detail={about[t]} swatch={t} checked={theme.value === t} onPick={() => kept(setTheme(t))} />)}</div></Pane>;
}

export function OfflinePage({primary}: Sub) {
  const s = saving.value, pct = s.total ? Math.round(100 * s.done / s.total) : 0;
  useEffect(() => { void libraryStatus(); }, []);
  return <Pane id="offline" title="Offline pictures" primary={primary} back={primary && up}>
    <p class="prose">FORM works without a connection after the first visit. Pictures for the exercises in your routines are kept for you. Save the rest if you browse the library where there’s no signal.</p>
    {supported ? <div class="card callout column"><div><h2>{s.state === 'done' ? 'The whole library is saved' : s.state === 'working' ? `Saving, ${pct}%` : 'Save the whole library'}</h2><p class="meta">{s.state === 'done' ? `${s.total.toLocaleString('en-US')} pictures on this device.` : s.state === 'failed' ? 'Some pictures didn’t download. Try again when the connection is better.' : s.total ? `${s.done.toLocaleString('en-US')} of ${s.total.toLocaleString('en-US')} pictures. About 31 MB in all.` : 'About 31 MB.'}</p></div>
      {s.state === 'working' && <div class="meter" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Saving pictures"><i style={{width: pct + '%'}} /></div>}
      {s.state === 'working' ? <button type="button" class="btn secondary" onClick={stopSaving}>Stop</button> : s.state === 'done' ? <button type="button" class="btn secondary" onClick={() => void removeLibrary(data.value)}>Remove from this device</button> : <button type="button" class="btn primary" onClick={() => void saveLibrary()}><Icon name="download" size={18} />Save all pictures</button>}</div>
      : <p class="hint">This browser can’t store pictures for offline use.</p>}</Pane>;
}

// ---------- Training log ----------
export async function exportLog(): Promise<void> {
  const d = data.value; if (!d.workouts.length && !d.routines.length) { toast('There’s nothing to back up yet'); return; }
  const text = JSON.stringify(buildBackup(d, log.value, prefs.value, theme.value)), name = backupName(), r = await saveFile(name, text);
  if (r === 'blocked') { if (await confirm({title: 'This preview can’t save files', body: `Copy the backup and paste it into a file called ${name}. The installed app saves it directly.`, action: 'Copy backup'})) toast(await copyText(text) ? 'Backup copied' : 'This preview can’t copy either. Open FORM in its own tab.'); return; }
  if (r !== 'cancelled') toast(r === 'shared' ? 'Backup shared' : `Saved as ${name}`);
}
export async function importFile(f: File): Promise<void> {
  if (session.value) { toast('Finish or discard the workout in progress first', {tone: 'error'}); return; }
  if (f.size > 25e6) { toast('This file is too large to be a training log', {tone: 'error'}); return; }
  try {
    const text = await f.text();
    let json: unknown; try { json = JSON.parse(text); } catch { json = undefined; }
    const backup = json === undefined ? null : readBackup(json);
    if (backup) {
      const t = backup.training, d = data.value;
      if (!await confirm({title: 'Replace your log with this backup?', body: <>The backup has {plural(t.workouts.length, 'workout')} and {plural(t.routines.length, 'routine')}{backup.exported_at ? `, saved ${shortDate(Date.parse(backup.exported_at))}` : ''}. You have {plural(d.workouts.length, 'workout')} now. Your current log is set aside, so you can undo this.</>, action: 'Replace log'})) return;
      await replaceAll(t); toast('Backup restored', {action: 'Undo', run: () => void attempt(undoReplace, 'Your earlier log is back')}); return;
    }
    const incoming = json === undefined ? {workouts: readHevyCsv(text, data.value), routines: []} : readHevyJson(json);
    if (!incoming) throw Error('This file isn’t a FORM backup or a Hevy export.');
    const m = merge(data.value, incoming);
    if (!m.added && !m.updated && !m.routines) { toast('Everything in this file is already in your log'); return; }
    const parts = [m.added && `${plural(m.added, 'new workout')}`, m.updated && `${plural(m.updated, 'newer version')} of workouts you have`, m.routines && plural(m.routines, 'routine')].filter(Boolean);
    if (!await confirm({title: 'Add these to your log?', body: <>This file adds {parts.join(', ')}.{m.unchanged ? ` ${plural(m.unchanged, 'workout')} already here ${m.unchanged === 1 ? 'stays as it is' : 'stay as they are'}.` : ''} Nothing is removed.</>, action: 'Add to log'})) return;
    await replaceAll(m.data); toast(m.added ? `${plural(m.added, 'workout')} added` : 'Log updated', {action: 'Undo', run: () => void attempt(undoReplace, 'Your earlier log is back')});
  } catch (e) { toast(messageOf(e), {tone: 'error'}); }
}

export function DataPage({primary}: Sub) {
  const file = useRef<HTMLInputElement>(null), d = data.value, earlier = keptLog(log.value), used = spaceUsed(), [safe, setSafe] = useState<boolean | null>(null);
  useEffect(() => { void protect(false).then(setSafe); }, []);
  const other = async (to: 'personal' | 'standard') => {
    if (to === log.value) return;
    if (session.value) { toast('Finish or discard the workout in progress first', {tone: 'error'}); return; }
    if (await confirm({title: to === 'personal' ? 'Open your own log?' : 'Open the standard log?', body: to === 'personal' ? 'A separate log for this device. If you’ve never used it, it starts empty. The log you have open now is kept as it is.' : 'The routines and workouts FORM comes with, plus any changes made to them here. Your own log is kept as it is.', action: 'Open it'})) await attempt(() => switchLog(to));
  };
  return <Pane id="data" title="Training log" primary={primary} back={primary && up}>
    <dl class="stats three"><div class="stat"><dt>Workouts</dt><dd><strong>{d.workouts.length}</strong></dd></div><div class="stat"><dt>Routines</dt><dd><strong>{d.routines.length}</strong></dd></div><div class="stat"><dt>Since</dt><dd><strong>{since() || '—'}</strong></dd></div></dl>
    {!isDurable && <div class="card callout" data-tone="warn"><div><h2>This browser isn’t saving anything</h2><p class="meta">Private browsing or a setting blocks storage. What you record is lost when you close this page.</p></div></div>}
    <h2 class="section-title">Back up</h2>
    <div class="card list"><Row icon="download" label="Save a backup" detail="Workouts, routines and settings in one file" onClick={exportLog} /><Row icon="upload" label="Add a file" detail="A FORM backup, or workouts exported from Hevy" onClick={() => file.current!.click()} />{earlier && <Row icon="undo-2" label="Undo the last restore" detail={`Goes back to your log from ${shortDate(Date.parse(earlier.saved_at))}`} onClick={async () => { if (await confirm({title: 'Go back to your earlier log?', body: 'This puts back the log from before the last restore or import.', action: 'Go back'})) await attempt(undoReplace, 'Your earlier log is back'); }} />}</div>
    <input ref={file} type="file" accept=".json,.csv,application/json,text/csv" hidden onChange={e => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (f) void importFile(f); }} />
    <p class="hint">To bring in workouts from Hevy, open Hevy and go to Profile, Settings, Export & Import Data, Export Data, Export Workouts. Then add the file here. Adding the same file twice changes nothing.</p>
    <h2 class="section-title">Which log is open</h2>
    <div class="card list" role="radiogroup" aria-label="Training log"><Choice label="Standard log" detail="Comes with FORM, with your changes" checked={log.value === 'standard'} onPick={() => void other('standard')} /><Choice label="My own log" detail="Separate, and empty until you use it" checked={log.value === 'personal'} onPick={() => void other('personal')} /></div>
    <p class="hint">Your log is stored only on this device. There’s no account and nothing is uploaded. {safe === false ? <>The browser may clear it if you don’t open FORM for a while, so add FORM to your Home Screen and save a backup now and then. <button type="button" class="link" onClick={async () => { const ok = await protect(true); setSafe(ok); toast(ok ? 'The browser will keep your log' : 'The browser didn’t agree. A Home Screen app or a backup is the safe option.'); }}>Ask the browser to keep it</button></> : safe ? 'The browser has agreed to keep it.' : 'Save a backup now and then.'}{used !== null && used >= .01 ? ` It uses about ${Math.round(used * 100)}% of the room a browser allows.` : ''}</p>
  </Pane>;
}

export function AboutPage({primary}: Sub) {
  const f = frame.value, where = f.id === 'Unknown' ? 'Standard layout' : `Duo ${f.id}, ${f.env === 'Native' ? 'full screen' : 'Safari'}`;
  const link = (href: string, text: string) => <a href={href} target="_blank" rel="noopener noreferrer">{text}</a>;
  return <Pane id="about" title="About FORM" primary={primary} back={primary && up}>
    <div class="about-mark"><span class="signature big" aria-hidden="true" /><div><strong>FORM</strong><small>Definitive Edition, build {build}</small></div></div>
    <h2 class="section-title">Privacy</h2><p class="prose">Everything you record stays in this browser on this device. FORM has no account, no analytics and no advertising.</p>
    <h2 class="section-title">Credits</h2><div class="card prose-card"><p>{link('https://repdb.co', 'Exercise data by RepDB (repdb.co)')}. Pictures are shown with their backgrounds removed.</p><p>The Pullover (Machine) demonstration and older library exercises load from {link('https://oss.exercisedb.dev/docs', 'ExerciseDB')} by AscendAPI when you’re online.</p><p>Icons by {link('https://lucide.dev', 'Lucide')}, under the ISC License.</p></div>
    <h2 class="section-title">Good to know</h2><div class="card prose-card"><p>Estimated 1RM uses the Epley formula on sets of 1 to 12 reps. It’s a guide for comparing sessions, not a weight to try.</p><p>Rest alerts play while FORM is on screen. A web app can’t sound an alarm once the phone is locked.</p></div>
    <h2 class="section-title">This screen</h2><div class="card list"><div class="row"><span class="row-text"><span>{where}</span><small>{f.width} × {f.height} points{f.posture !== 'flat' ? `, ${f.posture} posture` : ''}</small></span></div></div>
  </Pane>;
}

// ---------- When the log can't be read ----------
export function Damaged() {
  const file = useRef<HTMLInputElement>(null);
  const rescue = async () => { const r = await saveFile(`form-damaged-log-${new Date().toISOString().slice(0, 10)}.json`, damaged.value ?? ''); if (r === 'blocked') toast(await copyText(damaged.value ?? '') ? 'The raw log was copied' : 'This preview can’t save or copy files'); else if (r !== 'cancelled') toast('The raw log was saved'); };
  const replace = async (f: File) => { try { const b = readBackup(JSON.parse(await f.text())); if (!b) throw Error('This file isn’t a FORM backup.'); if (await confirm({title: 'Replace the damaged log?', body: `The backup has ${plural(b.training.workouts.length, 'workout')}. The damaged data is set aside, not deleted.`, action: 'Use this backup'})) { await replaceAll(b.training); toast('Backup restored'); } } catch (e) { toast(e instanceof SyntaxError ? 'This file isn’t a FORM backup.' : messageOf(e), {tone: 'error'}); } };
  return <Pane id="damaged" title="Your log can’t be read"><p class="prose">The training data on this device is damaged. FORM hasn’t changed or deleted anything. Save a copy first, then restore a backup or open the other log.</p>
    <div class="stack"><button type="button" class="btn primary" onClick={rescue}><Icon name="download" size={18} />Save a copy of the damaged data</button><button type="button" class="btn secondary" onClick={() => file.current!.click()}><Icon name="upload" size={18} />Restore from a backup</button><button type="button" class="btn secondary" onClick={() => void attempt(() => switchLog(log.value === 'personal' ? 'standard' : 'personal'))}>Open the {log.value === 'personal' ? 'standard' : 'personal'} log instead</button></div>
    <input ref={file} type="file" accept=".json,application/json" hidden onChange={e => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (f) void replace(f); }} /></Pane>;
}
export const Failed = () => <Pane id="failed" title="FORM couldn’t open"><p class="prose">The training log didn’t load. Your data hasn’t been changed.</p><button type="button" class="btn primary" onClick={() => { phase.value = 'loading'; void refresh(); }}><Icon name="refresh-cw" size={18} />Try again</button></Pane>;

const pages: Record<string, (p: Sub) => preact.JSX.Element> = {name: NamePage, units: UnitsPage, rest: RestPage, theme: ThemePage, data: DataPage, about: AboutPage, offline: OfflinePage};
export const subPage = (id: string) => pages[id];
export const currentSub = () => pages[route.value.page] ? route.value.page : '';
