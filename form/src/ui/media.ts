// Where exercise pictures are served from. Production uses one file per picture. The embedded preview packs the same
// files into sheets; the build checks that both resolve to the same pixels.
declare const __ATLAS__: boolean;
export interface Cell { url: string; x: number; y: number; cols: number; rows: number }
type Sheets = {cols: number; rows: number; full: string[]; thumb: string[]};

let sheets: {index: Map<string, number>; meta: Sheets; thumb: {cols: number; rows: number}} | null = null;
export const atlas = __ATLAS__;
export async function readyMedia(): Promise<void> {
  if (!atlas || sheets) return;
  const r = await fetch('atlas/index.json'), j = await r.json();
  sheets = {meta: j, thumb: j.thumbGrid, index: new Map([...j.full.map((k: string, i: number) => ['f:' + k, i] as const), ...j.thumb.map((k: string, i: number) => ['t:' + k, i] as const)])};
}
export const fileFor = (id: string, pose: 'a' | 'b' | 'thumb'): string => pose === 'thumb' ? `exercises/thumb/${id}.webp` : `exercises/full/${id}-${pose}.webp`;
export function cellFor(id: string, pose: 'a' | 'b' | 'thumb'): Cell | null {
  if (!sheets) return null;
  const thumb = pose === 'thumb', i = sheets.index.get(thumb ? 't:' + id : `f:${id}-${pose}`), g = thumb ? sheets.thumb : sheets.meta;
  if (i === undefined) return null;
  const per = g.cols * g.rows, n = i % per;
  return {url: `atlas/${thumb ? 'thumb' : 'full'}-${Math.floor(i / per)}.webp`, x: n % g.cols, y: Math.floor(n / g.cols), cols: g.cols, rows: g.rows};
}
