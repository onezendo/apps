// Layout decisions for a viewport. The ten Duo placements are FORM Lab's calibrated ledger, unchanged.
import {signal} from '@preact/signals';
import {CAMERA_RADIUS, CAMERA_STRIP, detect, references, type Detected, type Env, type ProfileId} from './hardware';

interface Placement { rail: boolean; margin: number; top: number }
export const GAP = 12;
export const placements: Record<ProfileId, Record<Env, Placement>> = {
  FP: {Native: {rail: true, margin: 16, top: 8}, Safari: {rail: false, margin: 16, top: 5}},
  FL1: {Native: {rail: true, margin: 8, top: 76}, Safari: {rail: true, margin: 8, top: 26}},
  FL2: {Native: {rail: true, margin: 8, top: 8}, Safari: {rail: true, margin: 8, top: 5}},
  UP: {Native: {rail: false, margin: 8, top: 8}, Safari: {rail: false, margin: 8, top: 5}},
  UL: {Native: {rail: false, margin: 8, top: 8}, Safari: {rail: false, margin: 8, top: 5}}
};

export type Posture = 'flat' | 'book' | 'laptop';
export interface Segment { x: number; y: number; width: number; height: number }
export interface Frame extends Detected, Placement {
  width: number; height: number;
  /** One column, two equal columns, or a list beside a wider detail. */
  columns: 1 | 2; wide: boolean; landscape: boolean;
  /** Folded on its side, or any phone held sideways: height is the scarce dimension. */
  short: boolean;
  posture: Posture;
  /** Width of one column of content. Decides how many days or weeks fit at a comfortable size. */
  column: number;
  /** Space to leave between two columns or rows so content never sits on the hinge. */
  gutter: number;
  foldAt: {axis: 'x' | 'y'; at: number} | null;
  /** Insets for full-screen surfaces, where no navigation keeps content away from the camera. */
  camera: {headLead: number; headTrail: number; footTrail: number};
  /** Extra room a bar at the bottom needs on its leading side so the display's round corner doesn't cut it. */
  footLead: number;
  /** First-line position for full-screen surfaces. */
  stageTop: number;
}

/** Posture is used only when the browser reports real segments. Nothing is assumed from the screen size. */
export function posture(segments: Segment[], folded: boolean): {posture: Posture; gap: number} {
  if (segments.length === 2 && folded) {
    const [a, b] = segments;
    if (b.x >= a.x + a.width) return {posture: 'book', gap: b.x - a.x - a.width};
    if (b.y >= a.y + a.height) return {posture: 'laptop', gap: b.y - a.y - a.height};
  }
  return {posture: 'flat', gap: 0};
}

/** How far a box with its own corner radius must move in to fit a display corner, `gap` above the edge. */
export function cornerInset(display: number, own: number, gap: number): number {
  const reach = display - own, down = display - gap - own;
  return down <= 0 || reach <= 0 ? 0 : Math.max(0, Math.ceil(display - own - Math.sqrt(Math.max(0, reach * reach - down * down))));
}

export function resolve(width: number, height: number, angle: number | null, segments: Segment[] = [], folded = false): Frame {
  const hit = detect(width, height, angle), landscape = width > height;
  const known = hit.id !== 'Unknown';
  // Other screens get a plain responsive placement. These are ordinary defaults, not hardware measurements.
  const p: Placement = known ? placements[hit.id as ProfileId][hit.env as Env] : {rail: landscape && height < 500, margin: width < 360 ? 12 : 16, top: 12};
  const inner = width - 2 * p.margin - (p.rail ? 66 : 0);
  const ref = known ? references[hit.id as ProfileId] : null;
  const native = hit.env === 'Native';
  const state = posture(segments, folded), gutter = Math.max(GAP, state.gap ? state.gap + 16 : 0), two = inner >= 560;
  const strip = CAMERA_STRIP - p.margin;
  return {...hit, ...p, width, height, landscape, columns: two ? 2 : 1, column: two ? (inner - gutter) / 2 : inner, wide: inner >= 860, short: landscape && height < 520, posture: state.posture,
    gutter,
    foldAt: ref?.fold ? {axis: ref.fold.axis, at: ref.fold.at - (native ? 0 : ref.offset[ref.fold.axis === 'x' ? 0 : 1])} : null,
    camera: {headTrail: native && hit.id === 'FP' ? strip : 0, headLead: native && hit.id === 'FL1' ? strip : 0, footTrail: native && hit.id === 'FL2' ? strip : 0},
    footLead: native ? Math.max(0, cornerInset(ref!.corners[3], 20, p.margin) + 4 - p.margin) : 0,
    // FL1: the first line shares the camera's centre line (y 48), as approved for FL1 Safari.
    stageTop: hit.id === 'FL1' ? 26 : p.top};
}

/** Set by the Duo viewer, which shows this app inside a drawing of the device. Real devices report their own angle. */
let shownAngle: number | null = null;
export function showAngle(angle: number): void { shownAngle = angle; dispatchEvent(new Event('resize')); }

function read(): Frame {
  const w = window as any;
  const raw = w.viewport?.segments ?? w.visualViewport?.segments ?? [];
  const segments = Array.from(raw as ArrayLike<DOMRect>, s => ({x: s.x, y: s.y, width: s.width, height: s.height}));
  const angle: number | null = shownAngle ?? screen.orientation?.angle ?? w.orientation ?? null; // older browsers report −90 for 270
  return resolve(innerWidth, innerHeight, angle === null ? null : (angle + 360) % 360, segments, (navigator as any).devicePosture?.type === 'folded');
}

export const frame = signal<Frame>(resolve(390, 844, 0));
export function watchFrame(root: HTMLElement): void {
  const typing = () => /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '');
  const apply = () => {
    // An on-screen keyboard shortens the window. That is not a rotation, so the layout stays put.
    if (frame.value.width === innerWidth && innerHeight < frame.value.height && typing()) return;
    const f = read(), s = root.style;
    if (JSON.stringify(f) !== JSON.stringify(frame.value)) frame.value = f;
    Object.assign(root.dataset, {profile: f.id, env: f.env, rail: String(f.rail), columns: String(f.columns), wide: String(f.wide), landscape: String(f.landscape), short: String(f.short), posture: f.posture});
    for (const [k, v] of Object.entries({width: f.width, height: f.height, margin: f.margin, top: f.top, gutter: f.gutter, 'stage-top': f.stageTop,
      'cam-head-lead': f.camera.headLead, 'cam-head-trail': f.camera.headTrail, 'cam-foot-trail': f.camera.footTrail, 'foot-lead': f.footLead})) s.setProperty('--' + k, v + 'px');
  };
  apply();
  addEventListener('resize', apply);
  screen.orientation?.addEventListener?.('change', apply);
  (navigator as any).devicePosture?.addEventListener?.('change', apply);
}

/** Keep a floating surface off the measured camera, with the same clearance the navigation uses. Unknown cameras are left alone. */
export function clearOfCamera(box: {left: number; top: number; width: number; height: number}, f: Frame = frame.value): {left: number; top: number} {
  const ref = f.env === 'Native' && f.id !== 'Unknown' ? references[f.id].camera : null, pad = CAMERA_RADIUS + 8;
  if (!ref) return box;
  const [x, y] = ref, hits = (l: number, t: number) => l < x + pad && l + box.width > x - pad && t < y + pad && t + box.height > y - pad;
  if (!hits(box.left, box.top)) return box;
  const tries = [{left: box.left, top: y + pad}, {left: box.left, top: y - pad - box.height}, {left: x - pad - box.width, top: box.top}, {left: x + pad, top: box.top}];
  return tries.find(p => p.left >= 8 && p.top >= 8 && p.left + box.width <= f.width - 8 && p.top + box.height <= f.height - 8) ?? box;
}
