// Optional device features. Each one is used when present and quietly skipped when not.
import {prefs} from '../data/prefs';

// ---------- Motion ----------
/** True when the person has asked their device for less motion. */
export const calm = (): boolean => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const glide = (): ScrollBehavior => calm() ? 'auto' : 'smooth';

// ---------- Rest alert ----------
let audio: AudioContext | null = null;
/** Browsers only allow sound that starts from a touch, so the first tap in a workout prepares it. */
export function readySound(): void {
  try { const A = window.AudioContext ?? (window as any).webkitAudioContext; audio ??= new A(); if (audio!.state === 'suspended') void audio!.resume(); } catch { /* no audio */ }
}
export function restAlert(): void {
  if (!prefs.value.restAlert) return;
  try { navigator.vibrate?.([180, 90, 180]); } catch { /* no vibration */ }
  if (!audio) return;
  try {
    const t = audio.currentTime;
    for (const [at, hz] of [[0, 784], [.16, 1175]] as const) {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = hz;
      g.gain.setValueAtTime(.0001, t + at); g.gain.exponentialRampToValueAtTime(.22, t + at + .02); g.gain.exponentialRampToValueAtTime(.0001, t + at + .34);
      o.connect(g).connect(audio.destination); o.start(t + at); o.stop(t + at + .36);
    }
  } catch { /* no audio */ }
}

// ---------- Keep screen on ----------
let lock: {release(): Promise<void>} | null = null, wanted = false;
async function hold(): Promise<void> {
  try {
    if (wanted && prefs.value.keepAwake && !document.hidden && !lock) {
      const l = await (navigator as any).wakeLock?.request('screen');
      if (!l) return;
      if (!wanted) { await l.release(); return; }
      lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; });
    } else if ((!wanted || !prefs.value.keepAwake) && lock) { const l = lock; lock = null; await l.release(); }
  } catch { lock = null; }
}
export function keepAwake(on: boolean): void { wanted = on; void hold(); }
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden) void hold(); });

// ---------- Saving a file ----------
export type SaveResult = 'shared' | 'saved' | 'cancelled' | 'blocked';
const framed = (): boolean => { try { return window.self !== window.top; } catch { return true; } };
/** Share sheet on phones, a download elsewhere. Embedded previews can do neither, so the caller offers Copy. */
export async function saveFile(name: string, text: string, type = 'application/json'): Promise<SaveResult> {
  const blob = new Blob([text], {type});
  try {
    const file = new File([blob], name, {type});
    if (navigator.canShare?.({files: [file]}) && matchMedia('(pointer: coarse)').matches) { await navigator.share({files: [file], title: name}); return 'shared'; }
  } catch (e) { if ((e as Error)?.name === 'AbortError') return 'cancelled'; }
  if (framed()) return 'blocked';
  const url = URL.createObjectURL(blob), a = Object.assign(document.createElement('a'), {href: url, download: name});
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
  return 'saved';
}
export async function copyText(text: string): Promise<boolean> { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }
