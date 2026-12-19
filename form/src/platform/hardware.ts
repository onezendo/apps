// Duo hardware reference. Values come from FORM Lab (DESIGN.md §00, design/duo/*.svg) and are never adjusted to suit a
// layout. Anything the Lab has not measured is null here and stays null: the interface must work without it.

export type ProfileId = 'FP' | 'FL1' | 'FL2' | 'UP' | 'UL';
export type Env = 'Native' | 'Safari';
export interface Reference {
  full: readonly [number, number];
  safari: readonly [number, number];
  /** Where the Safari drawable area starts inside the full display. */
  offset: readonly [number, number];
  /** Camera centre in full-display points; null = not measured. */
  camera: readonly [number, number] | null;
  /** Corner radii of the display as drawn in the canonical hardware asset: top left, top right, bottom right, bottom left. */
  corners: readonly [number, number, number, number];
  /** Fold line drawn in the canonical hardware asset; null when folded. */
  fold: {axis: 'x' | 'y'; at: number} | null;
}

export const CAMERA_RADIUS = 18.5;
/** Width of the display edge the Lab records as excluded beside the camera. */
export const CAMERA_STRIP = 84;
export const references: Record<ProfileId, Reference> = {
  FP: {full: [466, 678], safari: [382, 678], offset: [0, 0], camera: [418, 48], corners: [8, 59, 59, 8], fold: null},
  FL1: {full: [678, 466], safari: [594, 466], offset: [84, 0], camera: [48, 48], corners: [59, 59, 8, 8], fold: null},
  FL2: {full: [678, 466], safari: [594, 466], offset: [0, 0], camera: [630, 418], corners: [8, 8, 59, 59], fold: null},
  UP: {full: [669, 951], safari: [669, 869], offset: [0, 82], camera: null, corners: [28, 28, 28, 28], fold: {axis: 'x', at: 334.5}},
  UL: {full: [951, 669], safari: [867, 669], offset: [0, 0], camera: null, corners: [28, 28, 28, 28], fold: {axis: 'y', at: 334.5}}
};

export interface Detected { id: ProfileId | 'Unknown'; env: Env | 'Unknown' }
/** Match the reported viewport within 2 px. FL1 and FL2 share a size and are told apart by reported angle. */
export function detect(width: number, height: number, angle: number | null): Detected {
  for (const [id, r] of Object.entries(references) as [ProfileId, Reference][])
    for (const [env, [w, h]] of [['Native', r.full], ['Safari', r.safari]] as const)
      if (Math.abs(width - w) <= 2 && Math.abs(height - h) <= 2 && (id === 'FL1' ? angle === 90 : id === 'FL2' ? angle === 270 : true)) return {id, env};
  return {id: 'Unknown', env: 'Unknown'};
}
