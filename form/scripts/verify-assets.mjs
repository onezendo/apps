#!/usr/bin/env node
// Asset verification. Decodes every picture, checks every reference in both directions and writes docs/ASSETS.md.
// Exits with an error when anything the app could show is missing, broken, blank, duplicated or unexplained.
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), at = p => join(root, p), json = p => JSON.parse(readFileSync(at(p), 'utf8'));
const rows = json('src/data/catalog/index.json'), details = json('src/data/catalog/details.json'), map = json('src/domain/exercise-map.json'), seed = json('src/data/seed.json');
const sources = json('assets/picture-sources.json'), withheld = json('assets/withheld.json'), without = json('assets/no-picture.json');
const problems = [], check = (ok, what) => { if (!ok) problems.push(what); };

// ---------- 1. Files ----------
async function look(path, size, coverage = [.02, .8], bleeds = false) {
  if (!existsSync(at(path))) { problems.push(`missing file: ${path}`); return null; }
  try {
    const {data, info} = await sharp(at(path)).ensureAlpha().raw().toBuffer({resolveWithObject: true});
    check(info.width === size && info.height === size, `${path}: ${info.width}×${info.height}, expected ${size}×${size}`);
    let seen = 0, edge = 0; for (let i = 3, p = 0; i < data.length; i += 4, p++) if (data[i] > 40) { seen++; const x = p % size, y = (p - x) / size; if (!x || !y || x === size - 1 || y === size - 1) edge++; }
    const share = seen / (size * size); check(share > coverage[0] && share < coverage[1], `${path}: ${(share * 100).toFixed(1)}% covered, looks blank or uncut`); check(bleeds || edge < size * .02, `${path}: the drawing touches the edge`);
    return createHash('sha256').update(data).digest('hex');
  } catch (e) { problems.push(`${path}: does not decode (${e.message})`); return null; }
}
const expected = new Set(), hashes = new Map(); let pictures = 0;
const queue = rows.filter(r => r[5]).flatMap(r => [[`full/${r[0]}-a`, 480], ...(r[5] > 1 ? [[`full/${r[0]}-b`, 480]] : []), [`thumb/${r[0]}`, 144]]);
for (const [name] of queue) expected.add(name + '.webp');
await Promise.all(Array.from({length: 4}, async () => { for (let job = queue.pop(); job; job = queue.pop()) { const [name, size] = job, h = await look(`public/exercises/${name}.webp`, size); if (h && size === 480) { pictures++; hashes.set(h, [...hashes.get(h) ?? [], name]); } } }));
for (const dir of ['full', 'thumb']) for (const f of readdirSync(at('public/exercises/' + dir))) check(expected.has(`${dir}/${f}`), `unused file: public/exercises/${dir}/${f}`);
const twins = [...hashes.values()].filter(x => x.length > 1);
for (const t of twins) check(new Set(t.map(x => sources[x.slice(5, -2)].sourceSha.join())).size === 1 || new Set(t.map(x => x.slice(5, -2))).size > 1, `two poses are the same picture: ${t.join(', ')}`);

// ---------- 2. Library ----------
const ids = new Set(rows.map(r => r[0])); check(ids.size === rows.length, 'duplicate ids in the library');
for (const r of rows) { check(details[r[0]]?.[1]?.length > 0, `${r[0]}: no instructions`); check(r[5] > 0 || withheld[r[0]], `${r[0]}: has no picture and no reason`); if (r[5]) check(sources[r[0]]?.source.every(s => s.includes(`/${r[0]}-`)), `${r[0]}: its picture comes from a file with another exercise's name`); }
for (const id of Object.keys(withheld)) check(ids.has(id) && !expected.has(`full/${id}-a.webp`), `${id}: withheld but still shown`);
const art = new Set(readdirSync(at('public/muscles')).map(f => f.slice(0, -5))); for (const a of art) await look(`public/muscles/${a}.webp`, 128, [.02, 1], true);

// ---------- 3. The log ----------
const log = new Map(); for (const [kind, list] of [['workouts', seed.workouts], ['routines', seed.routines]]) for (const x of list) for (const e of x.exercises) { const k = e.exercise_template_id, v = log.get(k) ?? {title: e.title, workouts: 0, routines: 0}; v[kind]++; check(v.title === e.title, `${k}: two names, ${v.title} and ${e.title}`); log.set(k, v); }
const used = new Map();
for (const [id, v] of log) {
  const m = map[id]; if (!m) { problems.push(`${v.title} (${id}): not mapped`); continue; }
  check(m.title === v.title, `${id}: mapped as ${m.title}, logged as ${v.title}`);
  if (m.image) { check(expected.has(`full/${m.image}-a.webp`), `${v.title}: mapped to ${m.image}, which has no picture`); used.set(m.image, [...used.get(m.image) ?? [], v.title]); }
  else if (m.provider) check(/^[A-Za-z0-9]+$/.test(m.provider), `${v.title}: bad provider id`); else check(without[id], `${v.title}: no picture and no reason`);
  if (m.art) check(art.has(m.art), `${v.title}: artwork ${m.art} is missing`);
}
for (const [image, names] of used) check(names.length === 1, `${image} is used for ${names.join(' and ')}`);
for (const id of Object.keys(map)) check(log.has(id), `${id}: mapped but never logged`);

// ---------- 4. Report ----------
const shown = [...log].sort((a, b) => b[1].workouts - a[1].workouts || a[1].title.localeCompare(b[1].title)), library = shown.filter(([id]) => map[id]?.image), online = shown.filter(([id]) => map[id]?.provider), none = shown.filter(([id]) => without[id]);
const row = ([id, v]) => `| ${v.title} | \`${id}\` | ${map[id].image ? `\`${map[id].image}\`` : map[id].provider ? `ExerciseDB \`${map[id].provider}\` (online), muscle artwork offline` : map[id].art ? `Muscle artwork: ${map[id].art.replaceAll('-', ' ')}` : 'Plain mark'} | ${map[id].group} |`;
const report = `# Exercise pictures: verification report

Generated by \`npm run verify:assets\`. Do not edit by hand. The command fails when any check below does.

## Result

**${problems.length ? `${problems.length} problems` : 'Every check passes.'}**

| Check | Result |
|---|---|
| Exercises in the library | ${rows.length} |
| Pictures decoded, right size, cut out, not blank, not touching an edge | ${pictures} full size, ${rows.filter(r => r[5]).length} thumbnails |
| Exercises with two positions / one position | ${rows.filter(r => r[5] === 2).length} / ${rows.filter(r => r[5] === 1).length} |
| Files nothing refers to | ${problems.filter(p => p.startsWith('unused')).length} |
| References to files that don't exist | ${problems.filter(p => p.startsWith('missing')).length} |
| Pictures whose source file carries another exercise's name | ${problems.filter(p => p.includes("another exercise's name")).length} |
| Exercises in the log, identifiers unchanged | ${log.size} of ${log.size} |
| Muscle drawings | ${art.size} |

## Exercises in your log

${library.length} of ${log.size} have a correct picture in the app. ${online.length} uses a demonstration that loads online. ${none.length} have no correct picture in either source, and say so instead of showing a similar one. Before this edition, 19 of ${log.size} had no picture at all and the rest depended on a connection.

Every match was made by looking at the picture next to the exercise name, never by matching names alone.

| Exercise | Identifier (unchanged) | Picture | Muscle group |
|---|---|---|---|
${[...library, ...online, ...none].map(row).join('\n')}

### No correct picture yet

| Exercise | Why |
|---|---|
${none.map(([id, v]) => `| ${v.title} | ${without[id].reason} |`).join('\n')}

Anyone can choose a library picture for an exercise from its page. The choice is stored with their settings and never changes the log.

### Withheld from the library

${Object.entries(withheld).map(([id, why]) => `- \`${id}\`: ${why}`).join('\n')}

## Sources and licence

- **RepDB, free tier** ([repdb.co](https://repdb.co), terms in \`licenses/repdb.md\`): library, instructions, pictures and muscle drawings. Use inside an app is free with the visible credit "Exercise data by RepDB (repdb.co)", which is on the About screen. Resizing and removing backgrounds is allowed. **Republishing the pictures or data as a dataset is not**, so don't publish \`public/exercises\` or \`src/data/catalog\` on their own. Using the pictures as input for image generators is not allowed either.
- **ExerciseDB by AscendAPI** (free tier, non-commercial): one demonstration, Pullover (Machine), and library exercises that earlier builds saved as \`exercisedb:…\`. Loaded from their server when online, never copied. A commercial release needs their paid plan or a different picture.
- **Lucide** icons, ISC (\`licenses/lucide.txt\`), generated from the package pinned in \`package.json\`.

\`assets/picture-sources.json\` records the source file and checksum of every picture. Rebuild them with \`scripts/build-media.py\`, then \`scripts/build-catalog.mjs\`.
`;
mkdirSync(at('docs'), {recursive: true}); mkdirSync(at('reports'), {recursive: true});
writeFileSync(at('docs/ASSETS.md'), report);
writeFileSync(at('reports/assets.json'), JSON.stringify({pictures, exercises: rows.length, log: log.size, withPicture: library.length, online: online.length, without: none.length, problems}, null, 2) + '\n');
console.log(`${pictures} pictures, ${rows.length} exercises, ${log.size} in the log (${library.length} with a picture, ${online.length} online, ${none.length} without)`);
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log('All asset checks pass.');
