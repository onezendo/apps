// Routes live in the address as plain names (#today, #routine-<id>), so Back, reload and shared links all work.
import {signal} from '@preact/signals';

export type Tab = 'today' | 'workouts' | 'progress' | 'profile';
const tabs: Record<string, Tab> = {
  today: 'today', workouts: 'workouts', exercises: 'workouts', history: 'workouts', routine: 'workouts', exercise: 'workouts', workout: 'workouts', edit: 'workouts', fix: 'workouts',
  session: 'workouts', progress: 'progress', records: 'progress', profile: 'profile', name: 'profile', units: 'profile', rest: 'profile', theme: 'profile', data: 'profile', about: 'profile', offline: 'profile'
};
const withId = ['routine', 'exercise', 'workout', 'edit', 'fix'];
export interface Route { page: string; id: string; tab: Tab }

export function parse(hash: string): Route {
  let name = ''; try { name = decodeURIComponent(hash.replace(/^#/, '')); } catch { /* malformed link */ }
  for (const p of withId) if (name.startsWith(p + '-') && name.length > p.length + 1) return {page: p, id: name.slice(p.length + 1), tab: tabs[p]};
  return tabs[name] && !withId.includes(name) ? {page: name, id: '', tab: tabs[name]} : {page: 'today', id: '', tab: 'today'};
}
const read = () => parse(typeof location === 'undefined' ? '' : location.hash);

export const route = signal<Route>(read());
/** How the current screen was reached; drives the direction of its entrance. */
export const movement = signal<'none' | 'push' | 'pop' | 'tab'>('none');
let depth = 0;

export const href = (page: string, id = ''): string => '#' + (id ? `${page}-${encodeURIComponent(id)}` : page);
function sync(kind: typeof movement.value) { const r = read(); if (r.page === route.value.page && r.id === route.value.id) return; movement.value = kind; route.value = r; }

export function go(page: string, id = '', replace = false): void {
  const to = href(page, id);
  if (to === location.hash) return;
  const tab = parse(to).tab !== route.value.tab || !id && page === parse(to).tab;
  if (replace) history.replaceState({depth}, '', to); else history.pushState({depth: ++depth}, '', to);
  sync(replace ? 'none' : tab ? 'tab' : 'push');
}
/** Return to where the person came from; when a link opened this screen directly, go to its parent instead. */
export function back(parent: string, id = ''): void { if (depth > 0) history.back(); else { movement.value = 'pop'; history.replaceState({depth: 0}, '', href(parent, id)); sync('pop'); } }

export function watchRoute(): void {
  depth = (history.state?.depth as number) ?? 0;
  addEventListener('popstate', () => { const d = (history.state?.depth as number) ?? 0, kind = d < depth ? 'pop' : 'push'; depth = d; sync(kind); });
}
