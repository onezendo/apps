// The log that ships with FORM is a real one. Every routine, workout and exercise in it has to work, not just the ones
// the other journeys happen to open.
import {readFileSync} from 'node:fs';
import {at, expect, go, primary, stored, test} from './helpers';

const names = ['Sunday Pull', 'Saturday Push', 'Friday Legs', 'Thursday Pull', 'Wednesday Push', 'Tuesday Legs', 'Monday Recovery'];
/** Text that only appears when a number or a name went missing on the way to the screen. */
const broken = /NaN|undefined|\bnull\b|Infinity|\[object|(?<![\d:])0 s\b|(?<!\d)0:00(?!:)|× 0\b|−0\b|\$\{/;

for (const name of names) test(`one button gets through ${name}`, async ({app}) => {
  const {page, open} = await app({screen: at(name.includes('Pull') ? 'FP' : 'FL1')}); await open('workouts');
  const card = page.locator('.routine', {hasText: name}); await card.getByRole('button', {name: /^Start/}).click();
  await expect(page.locator('.stage')).toBeVisible();
  const plan = (await stored(page)).formSession.exercises, total = plan.flatMap((e: any) => e.sets).length;
  for (let i = 0; i < total; i++) {
    await expect(page.locator('.stage-title')).toContainText(`${i} of ${total} sets`);
    expect(await page.locator('.now, .sets, .values').allInnerTexts().then(x => x.join('\n'))).not.toMatch(broken);
    // The picture is shown whole: large above the sets, or small beside the name, never scrolled in half or run into the name.
    const cut = await page.evaluate(() => { const f = document.querySelector('.stage .figure .pose img, .stage .figure .art, .stage .figure')!.getBoundingClientRect(), b = (document.documentElement.dataset.columns === '2' ? document.querySelector('.stage-what') : document.querySelector('.stage-body'))!.getBoundingClientRect(); const note = document.querySelector<HTMLElement>('.stage .figure-note'), under = note?.offsetParent ? note.getBoundingClientRect().bottom - document.querySelector('.now')!.getBoundingClientRect().top : 0; return Math.max(b.top - f.top, f.bottom - b.bottom, under); });
    expect(cut, `picture cut off at set ${i + 1}`).toBeLessThanOrEqual(0.5);
    await expect(page.locator('.sets [data-on]')).toBeInViewport({ratio: .9});
    await primary(page).click();
  }
  await expect(primary(page)).toHaveText(/Finish workout/); await primary(page).click();
  await expect(page.getByText('Workout saved')).toBeVisible(); expect(await page.locator('.pane').first().innerText()).not.toMatch(broken);
  const done = (await stored(page)).workouts.at(-1); expect(done.exercises.map((e: any) => e.sets.length)).toEqual(plan.map((e: any) => e.sets.length));
  for (const e of done.exercises) for (const t of e.sets) { if (e.title === 'Dead Hang') expect(t).toMatchObject({duration_seconds: 20, reps: null}); else expect(t.reps, e.title).toBeGreaterThan(0); }
});

test('every routine, workout and exercise opens with all its numbers', async ({app}) => {
  test.slow();
  const {page, open} = await app(); await open('workouts');
  const log = JSON.parse(readFileSync(new URL('../../src/data/seed.json', import.meta.url), 'utf8'));
  const ids = new Set<string>([...log.workouts, ...log.routines].flatMap((w: any) => w.exercises.map((e: any) => e.exercise_template_id ?? e.title)));
  const pages = ['today', 'history', 'progress', 'records', 'profile', 'data', 'about', ...log.routines.flatMap((r: any) => [`routine-${r.id}`, `edit-${r.id}`]), ...log.workouts.flatMap((w: any, i: number) => [`workout-${w.id}`, ...(i % 5 ? [] : [`fix-${w.id}`])]), ...[...ids].map(x => `exercise-${x}`)];
  for (const route of pages) {
    await page.evaluate(r => { location.hash = r; }, route);
    await expect(page.locator('.pane[aria-busy=true]')).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => document.querySelector('.pane[data-primary], .pane')!.textContent!.length), {message: route}).toBeGreaterThan(40);
    const seen = await page.evaluate(() => ({text: document.querySelector('main')!.innerText + [...document.querySelectorAll('main input')].map(x => ' ' + (x as HTMLInputElement).value).join(''), wide: document.documentElement.scrollWidth - innerWidth}));
    expect(seen.text, route).not.toMatch(broken); expect(seen.text, route).not.toMatch(/is gone|isn’t here|didn’t load/); expect(seen.wide, route).toBeLessThanOrEqual(0);
  }
});

test('holds are timed in seconds, cardio in minutes, and either can be changed', async ({app}) => {
  const {page, open} = await app(); await open('workouts');
  await page.locator('.routine', {hasText: 'Monday Recovery'}).getByRole('button', {name: /^Start/}).click();
  const add = async (words: string) => { await page.getByRole('button', {name: 'Workout options'}).click(); await page.getByRole('menuitem', {name: 'Add exercises'}).click(); const picker = page.getByRole('dialog', {name: 'Add exercises'}); await picker.getByRole('searchbox').fill(words); await picker.locator('section[aria-label=Library] .exercise-row').first().click(); await picker.getByRole('button', {name: 'Add 1 exercise'}).click(); await expect(page.locator('.now h2')).toContainText(new RegExp(words, 'i')); };
  const last = async () => (await stored(page)).formSession.exercises.at(-1), time = page.getByRole('textbox', {name: 'Time'}), shows = async (text: string) => { await page.locator('.queue .exercise-row').nth(-2).click(); await expect(page.locator('.sets li').first()).toContainText(text); }; // completing the only set moves on to the next exercise

  await add('plank'); await expect(time).toHaveValue(''); await primary(page).click(); await expect(page.getByText(/Enter how long it took first/)).toBeVisible();
  await time.fill('45'); await primary(page).click(); await expect.poll(async () => (await last()).sets[0]).toMatchObject({completed: true, duration_seconds: 45, reps: null});
  await shows('45 s');

  await add('rowing machine'); await time.fill('12.5'); await time.press('Enter'); await page.getByRole('button', {name: 'More, time'}).click(); await expect(time).toHaveValue('13');
  await primary(page).click(); await expect.poll(async () => (await last()).sets[0]).toMatchObject({completed: true, duration_seconds: 780}); await shows('13:00');

  await add('burpees'); await expect(page.getByRole('textbox', {name: 'Reps'})).toBeVisible();
  await page.locator('.now').getByRole('button', {name: /^More for/}).click(); await page.getByRole('menuitem', {name: 'Measured in reps'}).click(); await page.getByRole('radio', {name: /Distance/}).click();
  const far = page.getByRole('textbox', {name: 'Distance'}); await far.fill('400'); await primary(page).click(); await expect.poll(async () => (await last()).sets[0]).toMatchObject({completed: true, distance_meters: 400, reps: null});

  // A held exercise makes way for a counted one.
  await page.locator('.queue .exercise-row').filter({hasText: 'Dead Hang'}).click(); await expect(time).toHaveValue('20');
  await page.locator('.now').getByRole('button', {name: /^More for/}).click(); await page.getByRole('menuitem', {name: 'Replace exercise'}).click();
  const picker = page.getByRole('dialog', {name: 'Replace with'}); await picker.getByRole('searchbox').fill('chin-up'); await picker.locator('section[aria-label=Library] .exercise-row').first().click();
  await expect(page.locator('.now h2')).toContainText(/chin-up/i); await expect(page.getByRole('textbox', {name: 'Reps'})).toHaveValue('');
});

test('a routine keeps times, distances and rep ranges apart', async ({app}) => {
  const {page, open} = await app(); await open('workouts');
  await page.locator('.routine', {hasText: 'Thursday Pull'}).getByRole('link').click(); await page.getByRole('button', {name: 'Edit Thursday Pull'}).click();
  await expect(page.locator('.edit-exercise').first()).toContainText(/Rep range|Reps/); await expect(page.locator('.edit-head', {hasText: 'Seconds'})).toHaveCount(0);

  await page.getByRole('button', {name: 'Add exercises'}).click(); const picker = page.getByRole('dialog', {name: 'Add exercises'});
  for (const x of ['plank', 'treadmill running']) { await picker.getByRole('searchbox').fill(x); await picker.locator('section[aria-label=Library] .exercise-row').first().click(); }
  await picker.getByRole('button', {name: 'Add 2 exercises'}).click();
  const plank = page.locator('.edit-exercise').nth(-2), run = page.locator('.edit-exercise').nth(-1);
  await expect(plank.locator('.edit-head')).toContainText('Seconds'); await expect(plank.getByRole('textbox', {name: 'Set 1 seconds'})).toHaveValue('30');
  await expect(run.locator('.edit-head')).toContainText('Minutes'); await expect(run.locator('.edit-set')).toHaveCount(1); const minutes = run.getByRole('textbox', {name: 'Set 1 minutes'}); await expect(minutes).toHaveValue('10');
  await minutes.fill(''); await minutes.press('Enter'); await expect(minutes, 'an empty time is still a time').toHaveValue(''); await minutes.fill('25'); await minutes.press('Enter');
  await run.getByRole('button', {name: 'Add set'}).click(); await run.getByRole('button', {name: /^More for/}).click(); await page.getByRole('menuitemradio', {name: 'Target distance'}).click(); await expect(run.locator('.edit-head')).toContainText('Metres');
  await run.getByRole('button', {name: /^More for/}).click(); await page.getByRole('menuitemradio', {name: 'Target time'}).click(); await run.getByRole('textbox', {name: 'Set 1 minutes'}).fill('25'); await run.getByRole('textbox', {name: 'Set 1 minutes'}).press('Enter');
  await page.getByRole('button', {name: 'Save', exact: true}).click(); await expect(page.getByText('Routine saved')).toBeVisible();
  const r = (await stored(page)).routines.find((x: any) => /Thursday/.test(x.title)); expect(r.exercises.at(-2).sets.map((t: any) => t.duration_seconds)).toEqual([30, 30, 30]); expect(r.exercises.at(-1).sets.map((t: any) => t.duration_seconds)).toEqual([1500, 600]);
  await expect(page.getByText('3 × 30 s')).toBeVisible(); await expect(page.getByText('2 × 10:00–25:00')).toBeVisible();
  await go(page, 'Today');
});
