#!/usr/bin/env node
// Two embedded previews from one build: the app itself (dist-preview), and the app inside a drawing of the Duo (dist-duo).
import {execFileSync} from 'node:child_process';
import {cpSync, existsSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), run = (...a) => execFileSync(a[0], a.slice(1), {cwd: root, stdio: 'inherit'});
if (!existsSync(join(root, '.atlas/atlas/index.json')) || process.argv.includes('--pictures')) run('node', 'scripts/pack-atlas.mjs');
run('npx', 'vite', 'build', '--mode', 'preview', '--logLevel', 'warn');
const about = '<meta name="claude:search" content="FORM, a complete workout app: today’s planned session, routines and a weekly plan, a guided workout screen with sets, weights, reps and rest timer, an illustrated exercise library, history, personal records and progress charts. Opens on a real training log and keeps what you do in your own browser. Also known as: gym log, workout tracker, strength training planner, set and rep counter.">';
const page = join(root, 'dist-preview/index.html'), html = readFileSync(page, 'utf8').replace('<title>FORM</title>', `<title>FORM</title>\n${about}`).replace(/<link rel="(?:manifest|apple-touch-icon)"[^>]*>\n?/g, '');
writeFileSync(page, html);
rmSync(join(root, 'dist-duo'), {recursive: true, force: true}); cpSync(join(root, 'dist-preview'), join(root, 'dist-duo'), {recursive: true});
writeFileSync(join(root, 'dist-duo/app.html'), readFileSync(page, 'utf8')); cpSync(join(root, 'preview/duo.html'), join(root, 'dist-duo/index.html'));
console.log('dist-preview and dist-duo are ready');
