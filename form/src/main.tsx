import {render} from 'preact';
import {effect} from '@preact/signals';
import './styles/index.css';
import {App} from './app';
import {data, listen, phase, refresh} from './data/store';
import {theme} from './data/prefs';
import {watchFrame} from './platform/layout';
import {keepMine, watchVersion} from './platform/offline';
import {readyMedia} from './ui/media';
import {toast} from './ui/overlay';
import {watchRoute} from './ui/router';

const root = document.documentElement;
watchFrame(root);
watchRoute();
listen();

// Theme: the chosen one, or whatever the device uses right now. The browser's own bars follow the canvas.
const night = matchMedia('(prefers-color-scheme: dark)');
const paint = () => {
  const t = theme.value === 'system' ? (night.matches ? 'dark' : 'light') : theme.value;
  root.dataset.theme = t;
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
