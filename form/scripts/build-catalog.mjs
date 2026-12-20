#!/usr/bin/env node
// Build the in-app exercise catalog from RepDB's free tier (English only).
// index.json: what lists, search and images need. details.json: instructions and tips, loaded on demand.
// usage: node scripts/build-catalog.mjs <repdb checkout>
import {readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = process.argv[2];
if (!src) { console.error('usage: build-catalog.mjs <repdb checkout>'); process.exit(1); }
const rows = JSON.parse(readFileSync(join(src, 'exercises.json'), 'utf8')).exercises;

// Illustrations that were checked by eye and do not show the named movement. Shown with muscle artwork instead.
const withheld = JSON.parse(readFileSync(join(root, 'assets/withheld.json'), 'utf8'));

// How long instead of how many. Holds and carries are timed in seconds, steady cardio in minutes. The library marks holds;
// of its cardio, these three are usually counted.
const counted = new Set(['burpees', 'jumping-jacks', 'mountain-climbers']);
const intervals = new Set(['battle-ropes', 'battle-rope-double-slam', 'heel-flicks', 'high-knees']);
const timed = r => r.force_type === 'static' ? 's' : r.category !== 'cardio' || counted.has(r.id) ? '' : intervals.has(r.id) ? 's' : 'min';
for (const id of [...counted, ...intervals]) if (rows.find(r => r.id === id)?.category !== 'cardio') throw Error('Not a cardio exercise in this library: ' + id);

const out = join(root, 'src/data/catalog');
mkdirSync(out, {recursive: true});
const index = [], details = {};
for (const r of [...rows].sort((a, b) => a.name_en.localeCompare(b.name_en))) {
  const flat = r.images.flat, poses = withheld[r.id] ? 0 : flat.start && flat.peak ? 2 : 1;
  for (const s of ['a', 'b'].slice(0, poses)) {
    const file = join(root, 'public/exercises/full', `${r.id}-${s}.webp`);
    if (!existsSync(file)) throw Error('Missing image for ' + r.id);
  }
  // [id, name, equipment, primary muscles, secondary muscles, poses, category, level, mechanic, timed]
  index.push([r.id, r.name_en, r.equipment ?? 'bodyweight', r.primary_muscles ?? [], r.secondary_muscles ?? [], poses,
    r.category, r.difficulty, r.mechanic, timed(r)]);
  details[r.id] = [r.description_en, r.instructions_en, r.tips_en ?? []];
}
writeFileSync(join(out, 'index.json'), '[\n' + index.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
writeFileSync(join(out, 'details.json'), '{\n' + Object.entries(details).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n');

const muscles = join(root, 'public/muscles');
mkdirSync(muscles, {recursive: true});
for (const m of new Set(rows.flatMap(r => [...(r.primary_muscles ?? []), ...(r.secondary_muscles ?? [])]))) {
  const name = m.replaceAll('_', '-') + '.webp', file = join(src, 'images/muscles', name);
  if (existsSync(file)) copyFileSync(file, join(muscles, name));
  else console.warn('no muscle icon for', m);
}
console.log(index.length, 'exercises;', index.filter(x => x[5]).length, 'with illustrations');
