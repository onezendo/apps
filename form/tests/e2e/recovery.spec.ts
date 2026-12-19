import {readFileSync} from 'node:fs';
import {KEY, at, complete, expect, go, primary, startToday, stored, test} from './helpers';

test('a workout survives reload, rotation and a closed app', async ({app}) => {
  const a = await app(), {page} = a;
  await a.open(); await startToday(page); await complete(page, 3);
  await page.getByRole('button', {name: 'More, weight'}).click(); // dialled in, not completed
  await expect.poll(async () => (await stored(page)).formSession.exercises[1].sets[1].weight_kg).toBe(42.5);
  await page.reload();
  await expect(page.locator('.stage-title')).toContainText('3 of 21 sets');
  await expect(page.getByRole('textbox', {name: 'Weight'})).toHaveValue('42.5');
  await expect(page.locator('.rest [role=timer]')).toHaveText(/^2:5\d$/);
  for (const s of [at('FL1'), at('UL'), at('UP'), at('FL2'), at('FP')]) {
    await a.rotate(s);
    await expect(page.locator('.stage-title')).toContainText('3 of 21 sets');
    await expect(page.getByRole('textbox', {name: 'Weight'})).toHaveValue('42.5');
    await expect(page.locator('.sets [data-on]')).toBeInViewport();
    await expect(primary(page)).toBeInViewport({ratio: 1});
  }
  // The browser is gone; the same device opens FORM again.
  const saved = await page.evaluate(() => ({...localStorage}));
  const b = await app({storage: saved as Record<string, string>, now: new Date(2026, 11, 19, 9, 20)});
  await b.open();
  await expect(b.page.getByText(/In progress/)).toBeVisible();
  await b.page.getByRole('button', {name: 'Resume workout'}).click();
  await expect(b.page.locator('.stage-title')).toContainText('3 of 21 sets');
});

test('a workout found the next day can end when the last set did', async ({app}) => {
  const a = await app(); await a.open(); await startToday(a.page); await a.page.clock.fastForward(20 * 60000); await complete(a.page, 2);
  const saved = await a.page.evaluate(() => ({...localStorage}));
  const b = await app({storage: saved as Record<string, string>, now: new Date(2026, 11, 20, 8, 0)});
  await b.open('session');
  await b.page.getByRole('button', {name: 'Finish', exact: true}).click();
  const ask = b.page.getByRole('dialog', {name: 'When did you finish?'});
  await expect(ask).toContainText('19 sets aren’t done and won’t be saved');
  await ask.getByRole('button', {name: /After my last set, 9:20/}).click();
  await expect(b.page.getByText('Workout saved')).toBeVisible();
  const w = (await stored(b.page)).workouts.at(-1);
  expect(Math.round((Date.parse(w.end_time) - Date.parse(w.start_time)) / 60000)).toBe(20);
});

test('leaving the workout keeps it one tap away, and rest still ends on time', async ({app}) => {
  const {page, open} = await app(); await open(); await startToday(page); await complete(page);
  await page.getByRole('button', {name: 'Leave this open and go back'}).click();
  await go(page, 'Progress');
  const bar = page.getByRole('link', {name: /Return to Saturday Push/});
  await expect(bar).toContainText(/Rest 1:\d\d/);
  await page.clock.runFor(91000);
  await expect(page.getByText('Rest is over')).toBeVisible();
  await expect(bar).not.toContainText('Rest');
  await bar.click(); await expect(page.locator('.stage')).toBeVisible();
  await page.goBack(); await expect(page).toHaveURL(/#progress$/);
  await go(page, 'Workouts');
  await page.locator('.routine', {hasText: 'Friday Legs'}).getByRole('button', {name: /Start/}).click();
  await expect(page.getByRole('dialog', {name: 'A workout is already running'})).toBeVisible();
  await page.getByRole('button', {name: 'Return to it'}).click(); await expect(page.locator('.stage-title')).toContainText('Saturday Push');
});

test('two windows stay on the same workout', async ({app}) => {
  const {page, context, open} = await app(); await open(); await startToday(page); await complete(page);
  const other = await context.newPage(); await other.goto('./#session'); await expect(other.locator('.stage-title')).toContainText('1 of 21 sets');
  await complete(other); await expect(page.locator('.stage-title')).toContainText('2 of 21 sets');
  await other.getByRole('button', {name: 'Workout options'}).click(); await other.getByRole('menuitem', {name: 'Discard workout'}).click(); await other.getByRole('dialog').getByRole('button', {name: 'Discard workout'}).click();
  await expect(page.getByText('Nothing in progress')).toBeVisible();
});

test('a damaged log is never overwritten and can be rescued', async ({app}) => {
  const broken = '{"workouts":[{"id":1', {page, open} = await app({storage: {[KEY.standard]: broken}});
  await page.goto('./'); await expect(page.getByRole('heading', {name: 'Your log can’t be read'})).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', {name: 'Save a copy of the damaged data'}).click()]);
  expect(readFileSync((await file.path())!, 'utf8')).toBe(broken);
  expect(await page.evaluate(k => localStorage.getItem(k), KEY.standard)).toBe(broken);
  const backup = {format: 'form-backup', version: 1, training: {workouts: [], routines: [{id: 'r', title: 'Rescued', exercises: []}]}, preferences: null, theme: null};
  await page.locator('input[type=file]').setInputFiles({name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup))});
  await page.getByRole('button', {name: 'Use this backup'}).click();
  await open('workouts'); await expect(page.getByRole('heading', {name: 'Rescued'}).first()).toBeVisible();
  expect((await stored(page, KEY.previous)).raw).toBe(broken);
});

test('a full device says so and keeps the last good state', async ({app}) => {
  const {page, open} = await app(); await open(); await startToday(page); await complete(page);
  await page.evaluate(() => { const set = Storage.prototype.setItem; (window as any).__set = set; Storage.prototype.setItem = function (k, v) { if (k.startsWith('form.demo')) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v); }; });
  await primary(page).click();
  await expect(page.getByText(/no room left/)).toBeVisible();
  await expect(page.locator('.stage-title')).toContainText('1 of 21 sets');
  await page.evaluate(() => { Storage.prototype.setItem = (window as any).__set; });
  await complete(page); await expect(page.locator('.stage-title')).toContainText('2 of 21 sets');
});
