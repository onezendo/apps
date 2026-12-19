// Sheets, menus, confirmations and messages. Built on <dialog>, so focus, Escape and background blocking are the browser's.
import {signal} from '@preact/signals';
import type {ComponentChildren} from 'preact';
import {useEffect, useLayoutEffect, useRef} from 'preact/hooks';
import {clearOfCamera} from '../platform/layout';
import {Icon, type IconName} from './icon';

type Render<T> = (close: (value?: T) => void) => ComponentChildren;
interface Layer { key: number; label: string; kind: 'sheet' | 'menu'; tall?: boolean; anchor?: DOMRect; render: Render<any>; done: (v: any) => void }
const layers = signal<Layer[]>([]);
let next = 1;

function open<T>(l: Omit<Layer, 'key' | 'done'>): Promise<T | undefined> {
  const from = document.activeElement as HTMLElement | null;
  return new Promise(resolve => {
    const key = next++;
    const done = (v: T) => { layers.value = layers.value.filter(x => x.key !== key); resolve(v); requestAnimationFrame(() => { if (from?.isConnected && !document.querySelector('dialog[open]')?.contains(document.activeElement)) from.focus({preventScroll: true}); }); };
    layers.value = [...layers.value, {...l, key, done}];
  });
}
export const sheet = <T,>(label: string, render: Render<T>, tall = false) => open<T>({label, kind: 'sheet', render, tall});

function Surface({layer}: {layer: Layer}) {
  const ref = useRef<HTMLDialogElement>(null), closing = useRef(false);
  const close = (v?: unknown) => {
    const d = ref.current!;
    if (closing.current) return;
    closing.current = true;
    d.dataset.closing = 'true';
    const ms = parseFloat(getComputedStyle(d).getPropertyValue('--leave')) || 0;
    setTimeout(() => { d.close(); layer.done(v); }, ms);
  };
  useLayoutEffect(() => {
    const d = ref.current!;
    d.showModal();
    if (layer.kind === 'menu' && layer.anchor) {
      const a = layer.anchor, w = d.offsetWidth, h = d.offsetHeight, below = a.bottom + 6, fits = below + h <= innerHeight - 8;
      const at = clearOfCamera({left: Math.max(8, Math.min(a.right - w, innerWidth - w - 8)), top: Math.max(8, fits ? below : a.top - h - 6), width: w, height: h});
      d.style.left = at.left + 'px';
      d.style.top = at.top + 'px';
      d.style.transformOrigin = fits ? 'top right' : 'bottom right';
    }
    (d.querySelector<HTMLElement>('[data-autofocus]') ?? (layer.kind === 'menu' ? d.querySelector<HTMLElement>('button:not(:disabled)') : d.querySelector<HTMLElement>('h2')))?.focus({preventScroll: true});
  }, []);
  useEffect(() => { if (layer.kind !== 'menu') return; const away = () => close(); addEventListener('resize', away); return () => removeEventListener('resize', away); }, []);
  const keys = (e: KeyboardEvent) => {
    if (layer.kind !== 'menu' || !['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    const items = [...ref.current!.querySelectorAll<HTMLElement>('button:not(:disabled)')], i = items.indexOf(document.activeElement as HTMLElement);
    e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
  };
  return <dialog ref={ref} class={layer.kind} data-tall={layer.tall || undefined} aria-label={layer.label} onKeyDown={keys} onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === ref.current) close(); }}>
    <div class={layer.kind + '-body'}>{layer.kind === 'sheet' && <header class="sheet-head"><h2 tabIndex={-1}>{layer.label}</h2><button type="button" class="round" aria-label="Close" onClick={() => close()}><Icon name="x" /></button></header>}{layer.render(close)}</div></dialog>;
}

export interface MenuItem { label: string; icon: IconName; run: () => void; danger?: boolean; disabled?: boolean; checked?: boolean }
export async function menu(e: Event, label: string, items: (MenuItem | false | null | undefined)[]): Promise<void> {
  const el = e.currentTarget as HTMLElement;
  el.setAttribute('aria-expanded', 'true');
  const pick = await open<MenuItem>({label, kind: 'menu', anchor: el.getBoundingClientRect(), render: close => <div role="menu">{items.filter((x): x is MenuItem => !!x).map(x => (
    <button key={x.label} type="button" role={x.checked === undefined ? 'menuitem' : 'menuitemradio'} aria-checked={x.checked} disabled={x.disabled} data-danger={x.danger || undefined} onClick={() => close(x)}><Icon name={x.icon} size={18} /><span>{x.label}</span>{x.checked && <Icon name="check" size={18} />}</button>))}</div>});
  el.removeAttribute('aria-expanded');
  pick?.run();
}

export async function confirm(o: {title: string; body?: ComponentChildren; action: string; danger?: boolean; cancel?: string}): Promise<boolean> {
  return !!await sheet<boolean>(o.title, close => <>{o.body && <p class="sheet-text">{o.body}</p>}<div class="sheet-actions">
    <button type="button" class={'btn ' + (o.danger ? 'danger' : 'primary')} data-autofocus onClick={() => close(true)}>{o.action}</button>
    <button type="button" class="btn secondary" onClick={() => close(false)}>{o.cancel ?? 'Cancel'}</button></div></>);
}

// ---------- Messages ----------
interface Toast { key: number; text: string; tone: 'plain' | 'error'; action?: string; run?: () => void }
const current = signal<Toast | null>(null);
let timer = 0;
export function toast(text: string, o: {tone?: Toast['tone']; action?: string; run?: () => void; ms?: number} = {}): void {
  clearTimeout(timer);
  const key = next++;
  current.value = {key, text, tone: o.tone ?? 'plain', action: o.action, run: o.run};
  timer = window.setTimeout(() => { if (current.value?.key === key) current.value = null; }, o.ms ?? (o.action ? 8000 : o.tone === 'error' ? 6000 : 3200));
}
export const clearToast = () => { current.value = null; };

export function Overlays() {
  const t = current.value;
  return <>{layers.value.map(l => <Surface key={l.key} layer={l} />)}
    <div class="toasts" role="status" aria-live="polite">{t && <div key={t.key} class="toast" data-tone={t.tone}>{t.tone === 'error' && <Icon name="circle-alert" size={18} />}<span>{t.text}</span>
      {t.action && <button type="button" onClick={() => { clearToast(); t.run?.(); }}>{t.action}</button>}</div>}</div></>;
}
