// FORM's mark, used as its data language: one rounded vertical stroke is one set. Strokes are grouped by exercise and
// taller when the set carries more of that exercise's load. The same drawing is the plan, the live progress and the record.
import type {ComponentChildren} from 'preact';
import type {Stroke} from '../domain/analytics';

/** Decorative when the words beside it already say everything. */
const named = (label: string, role: 'img' | 'group') => label ? {role, 'aria-label': label} : {'aria-hidden': true};

export function Strokes({items, height = 28, now, label, live, onPick, spread, draw}: {
  items: Stroke[]; height?: number; now?: {exercise: number; set: number} | null; label: string; live?: boolean; onPick?: (exercise: number) => void; spread?: boolean;
  /** Draw the strokes one after another: the moment a workout is saved. */ draw?: boolean;
}) {
  const groups: Stroke[][] = [];
  for (const s of items) (groups[s.group] ??= []).push(s);
  const order = new Map(items.map((s, i) => [s, i]));
  const bars = (g: Stroke[]): ComponentChildren => g.map(s => (
    <i key={s.set} data-warm={s.warm || undefined} data-done={!live || s.done || undefined} data-now={now && now.exercise === s.exercise && now.set === s.set || undefined} style={{height: `${Math.round(s.level * 100)}%`, ...(draw ? {'--i': order.get(s)} : {})}} />
  ));
  const body = groups.map((g, i) => g && (onPick
    ? <button key={i} type="button" class="stroke-group" style={{flexGrow: g.length}} onClick={() => onPick(i)} aria-label={`Exercise ${i + 1}, ${g.filter(s => s.done).length} of ${g.length} sets done`} aria-current={now?.exercise === i ? 'step' : undefined}>{bars(g)}</button>
    : <span key={i} class="stroke-group" style={{flexGrow: g.length}}>{bars(g)}</span>));
  return <div class="strokes" data-live={live || undefined} data-spread={spread || undefined} data-draw={draw || undefined} style={{'--stroke-h': height + 'px'}} {...named(label, onPick ? 'group' : 'img')}>{body}</div>;
}

/** Plain strokes for a series of numbers. Amounts stand on zero. With `float`, short strokes of one length sit at their
    value instead, for series such as estimated strength where zero is far away and a cut-off bar would exaggerate. */
export function Bars({values, height = 88, selected, onSelect, names, label, float, tone = 'ink'}: {
  values: number[]; height?: number; selected?: number; onSelect?: (i: number) => void; names: string[]; label: string; float?: boolean; tone?: 'ink' | 'accent';
}) {
  const top = Math.max(...values, 0) || 1, low = Math.min(...values), range = top - low;
  const keys = (e: KeyboardEvent) => {
    if (!onSelect) return;
    const at = selected ?? values.length - 1, to = e.key === 'ArrowLeft' ? at - 1 : e.key === 'ArrowRight' ? at + 1 : e.key === 'Home' ? 0 : e.key === 'End' ? values.length - 1 : -1;
    if (to < 0 || to >= values.length) return;
    e.preventDefault(); onSelect(to);
    ((e.currentTarget as HTMLElement).children[to] as HTMLElement)?.focus();
  };
  const stroke = (v: number) => float ? <i data-float style={{bottom: `${range ? 72 * (v - low) / range : 36}%`}} /> : <i data-zero={v <= 0 || undefined} style={{height: v > 0 ? `${Math.max(7, 100 * v / top)}%` : undefined}} />;
  return onSelect
    ? <div class="bars" data-tone={tone} style={{'--bars-h': height + 'px'}} role="radiogroup" aria-label={label} onKeyDown={keys}>
      {values.map((v, i) => <button key={i} type="button" role="radio" aria-checked={selected === i} aria-label={names[i]} tabIndex={(selected ?? values.length - 1) === i ? 0 : -1} onClick={() => onSelect(i)}>{stroke(v)}</button>)}</div>
    : <div class="bars" data-tone={tone} style={{'--bars-h': height + 'px'}} {...named(label, 'img')}>{values.map((v, i) => <span key={i}>{stroke(v)}</span>)}</div>;
}
