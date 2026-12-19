// The shipping app's own modules (Build 239), loaded unchanged from the repository root for side-by-side comparison.
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
(globalThis as any).FormDemo ??= undefined;
export const legacy = {
  demo: require('../../../src/demo-data.js'), engine: require('../../../src/active-engine.js'), progress: require('../../../src/progress.js'),
  history: require('../../../src/workout-history.js'), backup: require('../../../src/data-backup.js'), prefs: require('../../../src/preferences.js'),
  muscles: require('../../../src/muscles.js'), catalog: require('../../../src/exercise-catalog.js'), hardware: require('../../../src/hardware.js'),
  layout: require('../../../src/layout.js'), corners: require('../../../src/corners.js')
};
export const fresh = () => legacy.demo.fresh();
export function fakeStore(entries: Record<string, string> = {}) {
  const m = new Map(Object.entries(entries));
  return {getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); }, map: m};
}
/** Small deterministic generator so a failing sequence can be replayed. */
export function random(seed: number) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
