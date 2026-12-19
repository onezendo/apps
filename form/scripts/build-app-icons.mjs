#!/usr/bin/env node
// FORM's app icon: one warm-up stroke and three working sets, the last one in progress. Same drawing the app uses for a workout.
import {writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const draw = scale => {
  const w = 34 * scale, gap = 42 * scale, full = 236 * scale, warm = 112 * scale, left = 256 - (4 * w + 3 * gap) / 2, base = 256 + full / 2;
  const bar = (i, h, fill) => `<rect x="${(left + i * (w + gap)).toFixed(1)}" y="${(base - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(w / 2).toFixed(1)}" fill="${fill}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#18181b"/>${bar(0, warm, '#8e8e96')}${bar(1, full, '#fff')}${bar(2, full, '#fff')}${bar(3, full, '#0a84ff')}</svg>\n`;
};
writeFileSync(join(out, 'icon.svg'), draw(1.12));
for (const [name, size, scale] of [['icon-180', 180, 1.12], ['icon-192', 192, 1.12], ['icon-512', 512, 1.12], ['icon-maskable-512', 512, .92]]) await sharp(Buffer.from(draw(scale)), {density: 288}).resize(size, size).png({compressionLevel: 9}).toFile(join(out, name + '.png'));
