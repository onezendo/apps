// Small shared pieces. Anything used on two screens belongs here.
import type {ComponentChildren} from 'preact';
import {useEffect, useRef, useState} from 'preact/hooks';
import {Icon, type IconName} from './icon';

export function Segmented<T extends string>({options, value, onChange, label, class: c}: {options: {id: T; label: string}[]; value: T; onChange: (v: T) => void; label: string; class?: string}) {
  const at = Math.max(0, options.findIndex(o => o.id === value));
  return <div class={'segmented' + (c ? ' ' + c : '')} role="radiogroup" aria-label={label} style={{'--n': options.length, '--at': at}}
    onKeyDown={e => { const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!by) return; e.preventDefault(); const i = (at + by + options.length) % options.length; onChange(options[i].id); ((e.currentTarget as HTMLElement).querySelectorAll('button')[i] as HTMLElement).focus(); }}>
    <span class="segmented-lens" aria-hidden="true" />
    {options.map((o, i) => <button key={o.id} type="button" role="radio" aria-checked={i === at} tabIndex={i === at ? 0 : -1} onClick={() => onChange(o.id)}>{o.label}</button>)}</div>;
}

export const Switch = ({label, detail, checked, onChange}: {label: string; detail?: string; checked: boolean; onChange: (v: boolean) => void}) => (
  <label class="row switch-row"><span class="row-text"><span>{label}</span>{detail && <small>{detail}</small>}</span><input type="checkbox" role="switch" class="switch" checked={checked} onChange={e => onChange(e.currentTarget.checked)} /></label>
);
export const Choice = ({label, detail, checked, onPick, swatch}: {label: string; detail?: string; checked: boolean; onPick: () => void; swatch?: string}) => (
  <button type="button" class="row" role="radio" aria-checked={checked} onClick={onPick}>{swatch && <span class="swatch" data-swatch={swatch} aria-hidden="true" />}<span class="row-text"><span>{label}</span>{detail && <small>{detail}</small>}</span>{checked && <Icon name="check" />}</button>
);
export const Row = ({icon, label, detail, value, onClick, selected, danger, lead}: {icon?: IconName; lead?: ComponentChildren; label: string; detail?: string; value?: string; onClick: () => void; selected?: boolean; danger?: boolean}) => (
  <button type="button" class="row" onClick={onClick} aria-current={selected || undefined} data-danger={danger || undefined}>{icon && <span class="row-icon"><Icon name={icon} size={20} /></span>}{lead}<span class="row-text"><span>{label}</span>{detail && <small>{detail}</small>}</span>{value && <span class="row-value">{value}</span>}<Icon name="chevron-right" size={18} class="row-go" /></button>
);

export const Empty = ({icon, title, text, children}: {icon: IconName; title: string; text: string; children?: ComponentChildren}) => (
  <div class="empty"><span class="empty-mark" aria-hidden="true"><Icon name={icon} size={24} /></span><h2>{title}</h2><p>{text}</p>{children && <div class="empty-actions">{children}</div>}</div>
);
export const Skeleton = ({rows = 4, label = 'Loading'}: {rows?: number; label?: string}) => <div class="skeleton" role="status" aria-label={label}>{Array.from({length: rows}, (_, i) => <i key={i} />)}</div>;

export const Stat = ({label, value, unit, note, tone}: {label: string; value: string; unit?: string; note?: string; tone?: 'good' | 'bad'}) => (
  <div class="stat"><dt>{label}</dt><dd><strong>{value}</strong>{unit && <span> {unit}</span>}</dd>{note && <dd class="stat-note" data-tone={tone}>{note}</dd>}</div>
);
/** "+12%" against the period before; words when there is nothing to compare. */
export function change(now: number, before: number): {text: string; tone?: 'good' | 'bad'} {
  if (!before) return {text: now ? 'New' : '—'};
  const p = Math.round((now / before - 1) * 100);
  return {text: p === 0 ? 'Same' : `${p > 0 ? '+' : '−'}${Math.abs(p)}%`, tone: p > 0 ? 'good' : p < 0 ? 'bad' : undefined};
}

/** Text that only commits a valid number. Accepts a decimal comma, keeps what was typed while editing, restores on nonsense. */
export function NumberInput({value, onCommit, label, whole, placeholder, disabled, class: c, name, allowEmpty = true}: {
  value: number | null; onCommit: (v: number | null) => void; label: string; whole?: boolean; placeholder?: string; disabled?: boolean; class?: string; name?: string; allowEmpty?: boolean;
}) {
  const shown = value === null ? '' : String(value), [text, setText] = useState(shown), editing = useRef(false);
  useEffect(() => { if (!editing.current) setText(shown); }, [shown]);
  const read = (t: string): number | null | undefined => { const raw = t.trim().replace(',', '.'); if (raw === '') return allowEmpty ? null : undefined; const n = Number(raw); return Number.isFinite(n) && n >= 0 && n < 100000 && (!whole || Number.isInteger(n)) ? n : undefined; };
  const commit = () => { editing.current = false; const v = read(text); if (v === undefined) setText(shown); else if (v !== value) onCommit(v); else setText(shown); };
  return <input class={c} type="text" inputMode={whole ? 'numeric' : 'decimal'} autocomplete="off" enterkeyhint="done" name={name} aria-label={label} value={text} placeholder={placeholder} disabled={disabled}
    aria-invalid={read(text) === undefined || undefined} onFocus={e => { editing.current = true; e.currentTarget.select(); }} onInput={e => setText(e.currentTarget.value)} onBlur={commit}
    onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { e.stopPropagation(); editing.current = false; setText(shown); e.currentTarget.blur(); } }} />;
}
