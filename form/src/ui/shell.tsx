// The frame around every screen: calibrated panes, the dock, and the bar that leads back to a running workout.
import {signal} from '@preact/signals';
import type {ComponentChildren} from 'preact';
import {useEffect, useLayoutEffect, useRef, useState} from 'preact/hooks';
import {session} from '../data/store';
import {clean, clock, countdown} from '../domain/format';
import {strokes} from '../domain/analytics';
import {counts, elapsed, nextOpen, restLeft} from '../domain/session';
import {frame} from '../platform/layout';
import {Icon, type IconName} from './icon';
import {back, go, href, movement, route, type Tab} from './router';
import {Strokes} from './strokes';

/** One clock for everything that counts. It only runs while something is being timed. */
export const tick = signal(Date.now());
let timer = 0;
export function useClock(on: boolean): number {
  useEffect(() => {
    if (!on) return;
    tick.value = Date.now();
    users++;
    timer ||= window.setInterval(() => { tick.value = Date.now(); }, 250);
    const wake = () => { tick.value = Date.now(); };
    document.addEventListener('visibilitychange', wake);
    return () => { document.removeEventListener('visibilitychange', wake); if (--users === 0) { clearInterval(timer); timer = 0; } };
  }, [on]);
  return on ? tick.value : Date.now();
}
let users = 0;

const places = new Map<string, number>();
export interface PaneProps {
  title: string; children: ComponentChildren; id: string; actions?: ComponentChildren; foot?: ComponentChildren;
  /** Where this screen came from. Absent on the four tabs and on the detail side of a split. */
  back?: {page: string; id?: string; label: string} | false;
  /** The content opens with its own large title, so the bar names the screen only after that has scrolled away. */
  large?: boolean;
  primary?: boolean; label?: string; class?: string; busy?: boolean;
}
export function Pane({title, children, actions, back: up, primary = true, large, foot, id, label, class: c, busy}: PaneProps) {
  const scroller = useRef<HTMLDivElement>(null), heading = useRef<HTMLHeadingElement>(null), seen = useRef(false), [away, setAway] = useState(0), H = primary ? 'h1' : 'h2';
  const level = (y: number) => y > (large ? 56 : 2) ? 2 : y > 2 ? 1 : 0;
  useLayoutEffect(() => {
    const el = scroller.current!;
    el.scrollTop = movement.value === 'pop' ? places.get(id) ?? 0 : 0;
    setAway(level(el.scrollTop));
    if (movement.value !== 'none' && (primary || seen.current)) heading.current?.focus({preventScroll: true});
    seen.current = true;
  }, [id]);
  useEffect(() => { if (primary) document.title = `${title} · FORM`; }, [title, primary]);
  const onScroll = () => { if (!scroller.current) return; /* the last event can arrive after the screen has gone */ const y = scroller.current.scrollTop, now = level(y); places.set(id, y); if (now !== away) setAway(now); };
  return <section class={'pane' + (c ? ' ' + c : '')} data-primary={primary || undefined} data-large={large || undefined} data-move={movement.value} aria-label={label ?? title} aria-busy={busy}>
    <header class="bar" data-away={away || undefined}>
      {up ? <button type="button" class="round" aria-label={`Back to ${up.label}`} onClick={() => back(up.page, up.id)}><Icon name="chevron-left" size={22} /></button> : primary && <span class="signature" aria-hidden="true" />}
      <H ref={heading} tabIndex={-1}>{title}</H>
      {actions && <div class="bar-actions">{actions}</div>}
    </header>
    <div class="pane-scroll" ref={scroller} onScroll={onScroll}><div class="pane-body" key={id}>{children}</div></div>
    {foot && <div class="pane-foot">{foot}</div>}
  </section>;
}

/** List and detail. Folded: one at a time. Unfolded: side by side, with the gutter centred on the fold. */
export function Split({list, detail, show}: {list: ComponentChildren; detail: ComponentChildren; show: 'list' | 'detail'}) {
  return frame.value.columns === 1 ? <>{show === 'list' ? list : detail}</> : <div class="split">{list}{detail}</div>;
}

// ---------- Dock ----------
const tabs: {id: Tab; label: string; icon: IconName}[] = [{id: 'today', label: 'Today', icon: 'calendar-check'}, {id: 'workouts', label: 'Workouts', icon: 'dumbbell'}, {id: 'progress', label: 'Progress', icon: 'chart-no-axes-combined'}, {id: 'profile', label: 'Profile', icon: 'user-round'}];
export function Dock() {
  const nav = useRef<HTMLElement>(null), at = tabs.findIndex(t => t.id === route.value.tab), drag = useRef<{id: number; from: number; start: number; moved: boolean} | null>(null), skip = useRef(false);
  const rail = frame.value.rail;
  const place = (i: number, live = false) => { const n = nav.current!; n.style.setProperty('--at', String(i)); n.toggleAttribute('data-drag', live); };
  useLayoutEffect(() => { if (!drag.current) place(at); }, [at, rail]);
  const pos = (e: PointerEvent) => rail ? e.clientY : e.clientX;
  const cell = () => { const r = nav.current!.getBoundingClientRect(); return ((rail ? r.height : r.width) - 8) / tabs.length; };
  const cancel = () => { drag.current = null; place(at); };
  const visit = (t: Tab) => go(t);
  return <nav ref={nav} class="dock" aria-label="Main"
    onPointerDown={e => {
      const b = (e.target as Element).closest('a'); if (e.button || !e.isPrimary || !b) return;
      const i = tabs.findIndex(t => t.id === b.dataset.tab); drag.current = {id: e.pointerId, from: i, start: pos(e), moved: false}; skip.current = false;
      nav.current!.setPointerCapture(e.pointerId); place(i);
    }}
    onPointerMove={e => { const d = drag.current; if (!d || d.id !== e.pointerId) return; const by = pos(e) - d.start; if (!d.moved && Math.abs(by) <= 4) return; d.moved = true; place(Math.max(0, Math.min(tabs.length - 1, d.from + by / cell())), true); }}
    onPointerUp={e => { const d = drag.current; if (!d || d.id !== e.pointerId) return; const i = Math.max(0, Math.min(tabs.length - 1, Math.round(d.from + (d.moved ? (pos(e) - d.start) / cell() : 0)))); drag.current = null; skip.current = true; place(i); visit(tabs[i].id); }}
    onPointerCancel={cancel} onLostPointerCapture={() => { if (drag.current) cancel(); }}
    onClickCapture={e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); if (skip.current && e.detail) { skip.current = false; return; } const b = (e.target as Element).closest('a'); if (b) visit(b.dataset.tab as Tab); }}>
    <span class="dock-lens" aria-hidden="true" />
    {tabs.map(t => <a key={t.id} href={href(t.id)} data-tab={t.id} aria-current={t.id === route.value.tab ? 'page' : undefined} draggable={false}><Icon name={t.icon} size={24} /><span>{t.label}</span></a>)}
  </nav>;
}

/** Shown while a workout runs, so it is never more than one tap away. Today opens with the workout itself. */
export function LiveBar() {
  const s = session.value, now = useClock(!!s);
  if (!s || route.value.page === 'session' || route.value.page === 'today') return null;
  const c = counts(s), rest = restLeft(s, now), paused = s.pausedAt !== null, state = paused ? 'Paused' : rest > 0 ? `Rest ${countdown(rest)}` : clock(elapsed(s, now));
  return <a class="live" href="#session" onClick={e => { e.preventDefault(); go('session'); }} aria-label={`Return to ${clean(s.title)}, ${c.done} of ${c.total} sets done`}>
    <span class="live-text"><strong>{clean(s.title)}</strong><small data-tone={rest > 0 && !paused ? 'live' : undefined}>{state} · {c.done} of {c.total} sets</small></span>
    <Strokes items={strokes(s)} height={22} live now={nextOpen(s)} label="" /><Icon name="chevron-up" size={20} /></a>;
}
