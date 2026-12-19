import {render} from 'preact';
import {effect} from '@preact/signals';
import './styles/index.css';
import {App} from './app';
import {data, listen, phase, refresh} from './data/store';
import {theme} from './data/prefs';
import {showAngle, watchFrame} from './platform/layout';
import {keepMine, watchVersion} from './platform/offline';
import {readyMedia} from './ui/media';
import {toast} from './ui/overlay';
import {watchRoute} from './ui/router';

declare const __ATLAS__: boolean;
const root = document.documentElement;
if (__ATLAS__) { // Embedded preview: the Duo viewer tells the app how its drawing of the device is turned.
  const angle = new URLSearchParams(location.search).get('angle'); if (angle !== null) showAngle(Number(angle));
  addEventListener('message', e => { if (e.source === parent && e.source !== window && typeof e.data?.formAngle === 'number') showAngle(e.data.formAngle); });
}
watchFrame(root);
watchRoute();
listen();

// Theme: the chosen one, or whatever the device uses right now. The browser's own bars follow the canvas.
const night = matchMedia('(prefers-color-scheme: dark)');
const paint = () => {
  const t = theme.value === 'system' ? (night.matches ? 'dark' : 'light') : theme.value;
  root.dataset.scheme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'light' ? '#f5f5f7' : '#000000');
};
effect(paint);
night.addEventListener('change', paint);

await readyMedia();
render(<App />, document.getElementById('app')!);
void refresh().then(() => {
  const idle = (window as any).requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1500));
  if (phase.value === 'ready') idle(() => void keepMine(data.value));
});
watchVersion(reload => toast('A new version of FORM is ready', {action: 'Reload', run: reload, ms: 20000}));
