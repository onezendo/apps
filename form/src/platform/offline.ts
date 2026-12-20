// Working without a connection, and moving to a new version. The service worker (public/sw.js) does the storing;
// this file only decides what to ask it for and when to tell the person something.
import {signal} from '@preact/signals';
import {atlas, fileFor} from '../ui/media';
import {catalog, loadCatalog, pictureFor} from '../domain/library';
import type {Dataset} from '../data/types';

declare const __BUILD__: string;
export const build = Number(__BUILD__);
export const online = signal(typeof navigator === 'undefined' ? true : navigator.onLine);
/** Embedded previews have no service worker, so nothing about offline use is offered there. */
export const supported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof caches !== 'undefined' && !atlas && /^https?:$/.test(location.protocol);
const MEDIA = 'form-media-v1';

export interface Saving { state: 'idle' | 'working' | 'done' | 'failed'; done: number; total: number }
export const saving = signal<Saving>({state: 'idle', done: 0, total: 0});
const url = (path: string) => new URL(path, document.baseURI).href;

async function keep(paths: string[], report?: (done: number) => void, stop?: () => boolean): Promise<number> {
  const cache = await caches.open(MEDIA), have = new Set((await cache.keys()).map(r => r.url)), todo = paths.map(url).filter(u => !have.has(u));
  let done = paths.length - todo.length, failed = 0;
  report?.(done);
  const next = async (): Promise<void> => {
    for (let u = todo.shift(); u && !stop?.(); u = todo.shift()) {
      try { const r = await fetch(u); if (!r.ok) throw Error(String(r.status)); await cache.put(u, r); done++; report?.(done); } catch { failed++; if (failed > 20) todo.length = 0; }
    }
  };
  await Promise.all(Array.from({length: 6}, next));
  return paths.length - done;
}
/** Pictures for the exercises someone actually uses are stored quietly, so a gym without signal looks the same. */
export async function keepMine(d: Dataset): Promise<void> {
  if (!supported || !navigator.onLine || (navigator as any).connection?.saveData || !navigator.serviceWorker.controller) return;
  const ids = new Map<string, number>();
  await loadCatalog();
  for (const r of d.routines) for (const e of r.exercises) { const p = pictureFor(e); if (p.kind === 'library') ids.set(p.id, p.poses); }
  try { await keep([...ids].flatMap(([id, poses]) => [fileFor(id, 'thumb'), fileFor(id, 'a'), ...(poses > 1 ? [fileFor(id, 'b')] : [])])); } catch { /* storage refused; pictures still load online */ }
}
const everything = async (): Promise<string[]> => { await loadCatalog(); return [...catalog.value.values()].filter(e => e.poses).flatMap(e => [fileFor(e.id, 'thumb'), fileFor(e.id, 'a'), ...(e.poses > 1 ? [fileFor(e.id, 'b')] : [])]); };
let stopped = false;
export async function saveLibrary(): Promise<void> {
  if (!supported || saving.value.state === 'working') return;
  stopped = false;
  try {
    const all = await everything(); saving.value = {state: 'working', done: 0, total: all.length};
    const missing = await keep(all, done => { if (done % 12 === 0 || done === all.length) saving.value = {state: 'working', done, total: all.length}; }, () => stopped);
    saving.value = stopped ? {state: 'idle', done: all.length - missing, total: all.length} : {state: missing ? 'failed' : 'done', done: all.length - missing, total: all.length};
  } catch { saving.value = {...saving.value, state: 'failed'}; }
}
export const stopSaving = () => { stopped = true; };
export async function libraryStatus(): Promise<void> {
  if (!supported || saving.value.state === 'working') return;
  try { const all = await everything(), have = new Set((await (await caches.open(MEDIA)).keys()).map(r => r.url)), done = all.filter(p => have.has(url(p))).length; saving.value = {state: done === all.length ? 'done' : 'idle', done, total: all.length}; } catch { /* leave as it was */ }
}
export async function removeLibrary(d: Dataset): Promise<void> { try { await caches.delete(MEDIA); } finally { saving.value = {...saving.value, state: 'idle', done: 0}; void keepMine(d).then(libraryStatus); } }

/** Ask the browser not to clear this site's storage on its own. Returns null when it can't say. */
export async function protect(ask: boolean): Promise<boolean | null> {
  try { const s = navigator.storage; if (!s?.persisted) return null; return (await s.persisted()) || (ask && s.persist ? await s.persist() : false); } catch { return null; }
}

/** Clear the offline copy of the build this one replaced. A build in the folder above is still in use, so its copy stays:
    its worker answers the very first visit here and files this page as its own, which is put right again. */
async function settle(script: string): Promise<void> {
  const own = url('./');
  for (const name of (await caches.keys()).filter(k => k.startsWith('form-offline-'))) {
    const cache = await caches.open(name), keys = (await cache.keys()).map(r => r.url), home = keys.find(u => u !== own && u.endsWith('/') && own.startsWith(u));
    if (!home) { await caches.delete(name); continue; }
    const mine = keys.filter(u => u.startsWith(own)), saved = await (await cache.match(home))?.text() ?? '';
    if (!mine.length && !saved.includes(script)) continue;
    const fresh = await fetch(home, {cache: 'no-store'}); if (!fresh.ok) continue;
    const html = await fresh.clone().text(), files = [...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map(m => new URL(m[1], home).href).filter(u => u.startsWith(home));
    await cache.put(home, fresh);
    await Promise.allSettled(files.map(u => cache.add(new Request(u, {cache: 'no-store'}))));
    await Promise.all(mine.map(u => cache.delete(u)));
  }
}

/** Look for a newer release now and then. It installs in the background; the person chooses when to switch to it. */
export function watchVersion(tell: (reload: () => void) => void): void {
  addEventListener('online', () => { online.value = true; }); addEventListener('offline', () => { online.value = false; });
  if (!supported || !import.meta.env.PROD) return;
  const had = !!navigator.serviceWorker.controller; let told = false;
  // A worker also changes hands right after an upgrade, when this page is already the new one. Compare what it would serve.
  const own = document.querySelector<HTMLScriptElement>('script[type=module][src]')?.src.split('/').pop() ?? '';
  const different = async () => { try { return !(await (await fetch('./', {cache: 'no-store'})).text()).includes(own); } catch { return false; } };
  navigator.serviceWorker.addEventListener('controllerchange', async () => { if (had && !told && await different() && !told) { told = true; tell(() => location.reload()); } });
  const begin = async () => {
    // Earlier builds kept their own offline copy. Their worker can still write to it while it hands over, so clear it a little later.
    setTimeout(() => { void settle(own).catch(() => { /* tried again on the next visit */ }); }, 6000);
    try {
      const reg: ServiceWorkerRegistration | undefined = await navigator.serviceWorker.register('sw.js'); let last = Date.now();
      if (!reg) return; // some managed browsers accept the call and do nothing
      const look = () => { if (!document.hidden && navigator.onLine && Date.now() - last > 5 * 60000) { last = Date.now(); reg.update().catch(() => { /* try again later */ }); } };
      document.addEventListener('visibilitychange', look); setInterval(look, 10 * 60000);
    } catch { /* FORM works without it, only not offline */ }
  };
  if (document.readyState === 'complete') void begin(); else addEventListener('load', () => void begin());
}
