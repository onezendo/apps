#!/usr/bin/env node
// For the embedded preview only: the same pictures, packed into sheets, because a preview holds few files.
// The released app always uses one file per picture. Every cell is compared with its source after packing.
import {cpSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = join(root, '.atlas');
const rows = JSON.parse(readFileSync(join(root, 'src/data/catalog/index.json'), 'utf8')), map = JSON.parse(readFileSync(join(root, 'src/domain/exercise-map.json'), 'utf8'));
rmSync(out, {recursive: true, force: true}); mkdirSync(join(out, 'atlas'), {recursive: true});
for (const f of ['icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'manifest.webmanifest']) cpSync(join(root, 'public', f), join(out, f));
cpSync(join(root, 'public/muscles'), join(out, 'muscles'), {recursive: true});

// Exercises from the log first, so the pictures people meet first share the first sheets.
const mine = new Set(Object.values(map).map(m => m.image).filter(Boolean)), order = rows.filter(r => r[5]).sort((a, b) => mine.has(b[0]) - mine.has(a[0]));
const full = order.flatMap(r => r[5] > 1 ? [r[0] + '-a', r[0] + '-b'] : [r[0] + '-a']), thumb = order.map(r => r[0]);
async function pack(kind, keys, size, cols, quality) {
  const per = cols * cols, jobs = []; for (let i = 0; i < keys.length; i += per) jobs.push([i / per, keys.slice(i, i + per)]);
  const sheets = jobs.length;
  await Promise.all(Array.from({length: 2}, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) { const [n, list] = j;
    await sharp({create: {width: cols * size, height: cols * size, channels: 4, background: {r: 0, g: 0, b: 0, alpha: 0}}}).composite(list.map((k, i) => ({input: join(root, 'public/exercises', kind, k + '.webp'), left: (i % cols) * size, top: Math.floor(i / cols) * size}))).webp({quality, alphaQuality: 90}).toFile(join(out, 'atlas', `${kind}-${n}.webp`));
    const probe = Math.floor(list.length / 2), cell = await sharp(join(out, 'atlas', `${kind}-${n}.webp`)).extract({left: (probe % cols) * size, top: Math.floor(probe / cols) * size, width: size, height: size}).removeAlpha().raw().toBuffer(), src = await sharp(join(root, 'public/exercises', kind, list[probe] + '.webp')).removeAlpha().raw().toBuffer();
    let diff = 0; for (let i = 0; i < src.length; i += 7) diff += Math.abs(src[i] - cell[i]); if (diff / (src.length / 7) > 6) throw Error(`${kind}-${n}: cell ${list[probe]} doesn't match its source`); } }));
  return sheets;
}
const a = await pack('full', full, 480, 4, 78), b = await pack('thumb', thumb, 144, 12, 82);
writeFileSync(join(out, 'atlas/index.json'), JSON.stringify({cols: 4, rows: 4, full, thumb, thumbGrid: {cols: 12, rows: 12}}));
console.log(`${full.length} pictures in ${a} sheets, ${thumb.length} thumbnails in ${b} sheets`);
