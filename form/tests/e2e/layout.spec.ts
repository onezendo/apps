import {CAMERA_RADIUS, references, type ProfileId} from '../../src/platform/hardware';
import {at, complete, expect, go, others, screens, startToday, test} from './helpers';
import type {Page} from '@playwright/test';

const ROUTES = ['today', 'workouts', 'exercises', 'history', 'progress', 'records', 'profile', 'data', 'theme', 'exercise-D57C2EC7', 'edit-new'];
/** Everything a person reads or touches, with the box it is painted in after clipping by scroll areas. */
const visible = (page: Page) => page.evaluate(() => {
  const out: {what: string; x: number; y: number; r: number; b: number; control: boolean}[] = [];
  const clip = (e: Element) => { let x = 0, y = 0, r = innerWidth, b = innerHeight; for (let p = e.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/auto|scroll|hidden|clip/.test(s.overflowX + s.overflowY)) { const q = p.getBoundingClientRect(); x = Math.max(x, q.x); y = Math.max(y, q.y); r = Math.min(r, q.right); b = Math.min(b, q.bottom); } } return {x, y, r, b}; };
  const open = document.querySelector('dialog[open]'), root = open ?? document.querySelector('#app')!;
  for (const e of root.querySelectorAll('*')) {
    const control = e.matches('a, button, input, textarea, [role=radio], [role=switch]'), text = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim()), picture = e.matches('img, svg.icon');
    if (!control && !text && !picture) continue;
    const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.opacity === '0' || e.closest('.sr, [aria-hidden=true].signature')) continue;
    let a = e; let faint = false; while (a && a !== root) { if (getComputedStyle(a).opacity === '0') faint = true; a = a.parentElement!; } if (faint) continue;
    const c = clip(e), boxes = text && !control ? (() => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()]; })() : [e.getBoundingClientRect()];
    for (const q of boxes) { const x = Math.max(c.x, q.x), y = Math.max(c.y, q.y), r = Math.min(c.r, q.right), b = Math.min(c.b, q.bottom); if (r - x > 1 && b - y > 1) out.push({what: `${e.tagName}.${String((e as HTMLElement).className?.toString?.() ?? '').split(' ')[0]} "${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 30)}"`, x, y, r, b, control}); }
  }
  return out;
});
type Box = Awaited<ReturnType<typeof visible>>[number];
const overCamera = (boxes: Box[], id: ProfileId) => { const c = references[id].camera; if (!c) return []; return boxes.filter(q => { const dx = Math.max(q.x - c[0], 0, c[0] - q.r), dy = Math.max(q.y - c[1], 0, c[1] - q.b); return Math.hypot(dx, dy) < CAMERA_RADIUS; }).map(q => q.what); };
/** Fixed controls must fit inside the display's round corners. Scrolling content may pass under them, as everywhere. */
const inCorners = (page: Page, id: ProfileId, w: number, h: number) => page.evaluate(([c, w, h]) => {
  const out: string[] = [];
  for (const e of document.querySelectorAll<HTMLElement>('.live, .dock, .bar button, .bar h1, .stage-head button, .stage-foot button, .stage-foot .stepper, .toast, dialog[open] .sheet-body')) {
    const q = e.getBoundingClientRect(); if (!q.width) continue; const own = Math.min(parseFloat(getComputedStyle(e).getPropertyValue('--r')) || parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0, q.width / 2, q.height / 2);
    ([[q.left + own, q.top + own, c[0], 0, 0], [q.right - own, q.top + own, c[1], w, 0], [q.right - own, q.bottom - own, c[2], w, h], [q.left + own, q.bottom - own, c[3], 0, h]] as const).forEach(([x, y, r, cx, cy], i) => {
      const ox = cx ? cx - r : r, oy = cy ? cy - r : r, dx = cx ? x - ox : ox - x, dy = cy ? y - oy : oy - y;
      if (dx > 0 && dy > 0 && Math.hypot(dx, dy) + own > r + .6) out.push(`corner ${i + 1} cuts ${e.className || e.tagName} by ${(Math.hypot(dx, dy) + own - r).toFixed(1)}`);
    });
  }
  return out;
}, [references[id].corners as readonly number[], w, h] as const);
const sideways = (page: Page) => page.evaluate(() => [...document.querySelectorAll('.pane-scroll, .stage, .stage-body, .stage-what, .stage-do, .sheet-scroll, html')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.className + ' ' + (e.scrollWidth - e.clientWidth)));
const cut = (page: Page) => page.evaluate(() => [...document.querySelectorAll('.dock a span, .segmented button, .btn, .chip, .stat strong, .readout strong, .stepper-value input, .tag')].filter(e => e.getClientRects().length && e.scrollWidth > e.clientWidth + 1).map(e => `${e.className || e.tagName} "${e.textContent}"`));

for (const s of screens) test(`${s.name} is placed as calibrated and clear of hardware`, async ({app}) => {
  const {page, open} = await app({screen: s}); await open();
  const root = page.locator('html'); await expect(root).toHaveAttribute('data-profile', s.id); await expect(root).toHaveAttribute('data-env', s.env);
  const problems: string[] = [], look = async (where: string) => {
    const boxes = await visible(page);
    if (s.env === 'Native') problems.push(...overCamera(boxes, s.id as ProfileId).map(x => `${where}: under the camera: ${x}`), ...(await inCorners(page, s.id as ProfileId, s.width, s.height)).map(x => `${where}: ${x}`));
    problems.push(...(await sideways(page)).map(x => `${where}: scrolls sideways: ${x}`), ...(await cut(page)).map(x => `${where}: text is cut: ${x}`), ...boxes.filter(q => q.r > s.width + 1 || q.x < -1).map(q => `${where}: outside the screen: ${q.what}`));
    return boxes;
  };
  for (const r of ROUTES) { await open(r); await page.waitForTimeout(60); const boxes = await look(r);
    // Beside a rail, content stops before it.
    if (await root.getAttribute('data-rail') === 'true') { const dock = (await page.locator('.dock').boundingBox())!; for (const q of boxes) if (!/dock|Today"|Workouts"|Progress"|Profile"/.test(q.what) && q.r > dock.x + 1 && q.y < dock.y + dock.height && q.b > dock.y && !/^(SPAN|svg)/.test(q.what)) problems.push(`${r}: under the rail: ${q.what}`); }
    // Unfolded upright, no control and no text sits on the fold.
    if (s.id === 'UP') for (const q of boxes) if (q.y > 60 && q.y < s.height - 80 && q.x < 331 && q.r > 338) problems.push(`${r}: on the fold: ${q.what}`);
  }
  await open(); await startToday(page); await complete(page, 3); await page.waitForTimeout(60); await look('workout, resting');
  await expect(page.locator('.stage-go .btn.primary')).toBeInViewport({ratio: 1}); await expect(page.locator('.sets [data-on]')).toBeInViewport({ratio: .9});
  await page.locator('.now .round').click(); await look('exercise menu'); await page.keyboard.press('Escape'); await expect(page.locator('dialog')).toHaveCount(0);
  await page.getByRole('button', {name: 'Workout options'}).click(); await look('workout menu'); await page.keyboard.press('Escape'); await expect(page.locator('dialog')).toHaveCount(0);
  await page.getByRole('button', {name: 'Finish', exact: true}).click(); await look('finish sheet'); await page.keyboard.press('Escape'); await expect(page.locator('dialog')).toHaveCount(0);
  await page.getByRole('button', {name: 'Leave this open and go back'}).click(); await go(page, 'Progress'); await expect(page.locator('.live')).toBeVisible(); await look('workout running elsewhere');
  expect(problems).toEqual([]);
});

for (const s of others) test(`${s.name} gets an ordinary responsive layout`, async ({app}) => {
  const {page, open} = await app({screen: s}); await expect(async () => { await open(); }).toPass(); await expect(page.locator('html')).toHaveAttribute('data-profile', 'Unknown');
  const problems: string[] = [];
  for (const r of ROUTES) { await open(r); await page.waitForTimeout(40); problems.push(...(await sideways(page)).map(x => `${r}: ${x}`), ...(await cut(page)).map(x => `${r}: cut ${x}`)); }
  await open(); await startToday(page); problems.push(...(await sideways(page)), ...(await cut(page))); await expect(page.locator('.stage-go .btn.primary')).toBeInViewport({ratio: 1});
  expect(problems).toEqual([]);
});

test('turning the phone keeps the screen, the place in it and what was typed', async ({app}) => {
  const a = await app(), {page} = a; await a.open('edit-new');
  await page.getByLabel('Name', {exact: true}).fill('Half-typed');
  for (const s of [at('FL2'), at('UP'), at('UL'), at('FL1'), at('FP')]) { await a.rotate(s); await expect(page.getByLabel('Name', {exact: true})).toHaveValue('Half-typed'); }
  await a.open('history'); await page.locator('.workout-row').nth(2).click(); const title = await page.locator('.pane .large').textContent();
  await a.rotate(at('UL')); await expect(page.locator('.pane .large')).toHaveText(title!); await expect(page.locator('.workout-row[aria-current=true]')).toHaveCount(1);
  await a.rotate(at('FP')); await expect(page.locator('.pane .large')).toHaveText(title!); await page.getByRole('button', {name: 'Back to History'}).click(); await expect(page.locator('.workout-row').first()).toBeVisible();
});

for (const screen of [at('FP', 'Safari'), at('FL1'), at('UP'), others[1]]) test(`touch targets are large enough: ${screen.name}`, async ({app}) => {
  const {page, open} = await app({screen}); const small: string[] = [];
  for (const r of [...ROUTES, 'session']) { if (r === 'session') { await open(); await startToday(page); } else await open(r); await page.waitForTimeout(40);
    small.push(...await page.evaluate(r => [...document.querySelectorAll<HTMLElement>('#app :is(a, button, input, [role=radio])')].filter(e => e.getClientRects().length && !e.closest('.prose-card, .hint')).flatMap(e => { const q = e.getBoundingClientRect(), p = getComputedStyle(e, '::after'), grow = p.content !== 'none' && p.position === 'absolute' ? Math.max(0, -parseFloat(p.top)) : 0, h = q.height + 2 * grow, w = q.width + (grow && p.left.startsWith('-') ? 2 * grow : 0); const dense = e.closest('.rhythm-days, .bars, .month, .week-days, .stage-progress'); return h < (dense ? 24 : 43.5) || w < (dense ? 23.9 : 36) ? [`${r}: ${e.className || e.tagName} "${(e.getAttribute('aria-label') ?? e.textContent ?? '').slice(0, 24)}" ${Math.round(w)}×${Math.round(h)}`] : []; }), r)); }
  expect([...new Set(small)]).toEqual([]);
});
