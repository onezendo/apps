import {readFileSync} from 'node:fs';
import {KEY, at, expect, go, stored, test} from './helpers';

for (const screen of [at('FP'), at('UP')]) test(`build, edit and manage a routine: ${screen.name}`, async ({app}) => {
  const {page, open} = await app({screen}); await open('workouts');
  await page.getByRole('button', {name: 'New routine'}).click();
  await expect(page.getByRole('button', {name: 'Save', exact: true})).toBeDisabled();
  await page.getByRole('button', {name: 'Add exercises'}).click();
  const picker = page.getByRole('dialog', {name: 'Add exercises'});
  await picker.locator('section[aria-label="Your exercises"] .exercise-row').nth(0).click(); await picker.locator('section[aria-label="Your exercises"] .exercise-row').nth(1).click();
  await picker.getByRole('searchbox').fill('box jump'); await picker.locator('section[aria-label=Library] .exercise-row').first().click();
  await picker.getByRole('button', {name: 'Add 3 exercises'}).click();
  await page.getByRole('button', {name: 'Save', exact: true}).click();
  await expect(page.getByText('Give the routine a name.')).toBeVisible();
  await page.getByLabel('Name', {exact: true}).fill('Power'); await page.getByRole('button', {name: 'Monday', exact: true}).click(); await page.getByRole('button', {name: 'Thursday', exact: true}).click();

  const card = page.locator('.edit-exercise').first();
  await card.getByRole('textbox', {name: 'Set 1 weight in kg'}).fill('82,5'); await card.getByRole('textbox', {name: 'Set 1 lowest reps'}).fill('12'); await card.getByRole('textbox', {name: 'Set 1 highest reps'}).fill('6'); await card.getByRole('textbox', {name: 'Set 1 highest reps'}).press('Enter');
  await page.getByRole('button', {name: 'Save', exact: true}).click(); await expect(page.getByText(/lower rep limit is above/)).toBeVisible();
  await card.getByRole('textbox', {name: 'Set 1 lowest reps'}).fill('4');
  await card.getByRole('button', {name: 'Add set'}).click(); await expect(card.locator('.edit-set')).toHaveCount(4);
  await card.getByRole('button', {name: 'Remove set 4'}).click(); await page.locator('.toast').getByRole('button', {name: 'Undo'}).click(); await expect(card.locator('.edit-set')).toHaveCount(4);

  // The draft outlives a reload.
  await page.reload(); await expect(page.getByLabel('Name', {exact: true})).toHaveValue('Power'); await expect(page.locator('.edit-exercise')).toHaveCount(3);
  await page.locator('.edit-exercise').nth(2).getByRole('button', {name: /^More for/}).click(); await page.getByRole('menuitem', {name: 'Move up'}).click();
  await page.getByRole('button', {name: 'Save', exact: true}).click(); await expect(page.getByText('Routine created')).toBeVisible();
  const r = (await stored(page)).routines.at(-1);
  expect(r).toMatchObject({title: 'Power', schedule_days: [1, 4]}); expect(r.exercises[1].title).toMatch(/box jump/i); expect(r.exercises.map((e: any) => e.index)).toEqual([0, 1, 2]);
  expect(r.exercises[0].sets[0]).toMatchObject({weight_kg: 82.5, rep_range: {start: 4, end: 6}});

  const menu = async (item: string) => { await page.getByRole('button', {name: 'More for Power', exact: true}).click(); await page.getByRole('menuitem', {name: item, exact: true}).click(); };
  await menu('Archive'); await page.locator('.toast').getByRole('button', {name: 'Undo'}).click(); await expect.poll(async () => !!(await stored(page)).routines.at(-1).archived).toBe(false);
  await menu('Duplicate'); await expect(page.getByText('Routine duplicated')).toBeVisible();
  expect((await stored(page)).routines.at(-1)).toMatchObject({title: 'Power (copy)', schedule_days: []});
  await page.getByRole('button', {name: 'More for Power (copy)', exact: true}).click(); await page.getByRole('menuitem', {name: 'Delete'}).click(); await page.getByRole('button', {name: 'Delete routine'}).click();
  await expect(page.getByText('Power (copy) deleted')).toBeVisible(); expect((await stored(page)).routines).toHaveLength(8);
  await page.locator('.toast').getByRole('button', {name: 'Undo'}).click(); await expect.poll(async () => (await stored(page)).routines.length).toBe(9);
});

test('plan the week from the calendar strip', async ({app}) => {
  const {page, open} = await app(); await open('workouts');
  await page.getByRole('button', {name: /^Wednesday: Wednesday Push/}).click(); await page.getByRole('radio', {name: /Rest day/}).click();
  await expect(page.getByRole('button', {name: 'Wednesday: rest'})).toBeVisible();
  await page.getByRole('button', {name: 'Wednesday: rest'}).click(); await page.getByRole('radio', {name: /Monday Recovery/}).click();
  await expect(page.getByRole('button', {name: 'Wednesday: Monday Recovery'})).toBeVisible();
  const d = await stored(page); expect(d.routines.find((r: any) => /Monday/.test(r.title)).schedule_days).toEqual([1, 3]); expect(d.routines.find((r: any) => /Wednesday/.test(r.title)).schedule_days).toEqual([]);
});

test('an unlikely weight is pointed out and corrected by the person, not by FORM', async ({app}) => {
  const {page, open} = await app(); await open('progress');
  expect(await stored(page), 'looking changes nothing').toBeNull();
  await page.getByRole('region', {name: 'Possible typo'}).getByRole('button', {name: 'Correct it'}).click();
  const odd = page.locator('[data-odd] input').first(); await expect(odd).toHaveValue('8788');
  await odd.fill('235'); await odd.press('Enter'); await page.getByRole('button', {name: 'Save', exact: true}).click();
  await expect(page.getByText('Workout corrected')).toBeVisible();
  await go(page, 'Progress'); await expect(page.getByRole('region', {name: 'Possible typo'})).toHaveCount(0);
});

test('correct, delete and bring back a workout', async ({app}) => {
  const {page, open} = await app(); await open('history');
  await page.locator('.workout-row').first().click(); await page.getByRole('button', {name: 'Correct this workout'}).click();
  await page.getByLabel('Name', {exact: true}).fill('Legs, moved'); await page.getByRole('textbox', {name: 'Duration in minutes'}).fill('75'); await page.getByRole('textbox', {name: 'Duration in minutes'}).press('Enter');
  await page.getByRole('button', {name: 'Save', exact: true}).click(); await expect(page.getByRole('heading', {name: 'Legs, moved'}).first()).toBeAttached();
  await expect(page.getByText('1h 15m').first()).toBeVisible();
  await page.getByRole('button', {name: /^More for/}).click(); await page.getByRole('menuitem', {name: 'Delete'}).click(); await page.getByRole('button', {name: 'Delete workout'}).click();
  await expect(page.getByText('Workout deleted')).toBeVisible(); expect((await stored(page)).workouts).toHaveLength(34);
  await page.locator('.toast').getByRole('button', {name: 'Undo'}).click(); await expect(page.locator('.workout-row').first()).toContainText('Legs, moved');
});

test('the library finds, explains and places exercises', async ({app}) => {
  const {page, open} = await app(); await open('exercises');
  await page.getByRole('searchbox').fill('cable fly'); const first = page.locator('section[aria-label=Library] .exercise-row').first(); await expect(first).toContainText(/cable/i);
  await page.getByRole('button', {name: 'Clear search'}).click();
  await page.getByRole('button', {name: 'Muscle'}).click(); await page.getByRole('menuitemradio', {name: 'Calves'}).click(); await page.getByRole('button', {name: 'Equipment'}).click(); await page.getByRole('menuitemradio', {name: 'Smith machine'}).click();
  await expect(page.locator('.chip[data-on]')).toHaveText(['Calves', 'Smith machine']); await expect(first.locator('small')).toHaveText('Calves · Smith machine');
  for (const t of await page.locator('section[aria-label=Library] .exercise-row small').allTextContents()) expect(t).toBe('Calves · Smith machine');
  await page.getByRole('button', {name: 'Clear', exact: true}).click(); await page.getByRole('searchbox').fill('hip thrust (barbell)'); await page.locator('section[aria-label="Your exercises"] .exercise-row').first().click();
  await expect(page.getByRole('heading', {name: 'How to do it'})).toBeVisible(); await expect(page.locator('.steps li').first()).not.toBeEmpty();
  await expect.poll(() => page.locator('.figure img').first().evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(480);
  await page.getByRole('button', {name: 'Show movement'}).click(); await expect(page.locator('.figure')).toHaveAttribute('data-pose', 'b', {timeout: 4000}); await page.getByRole('button', {name: 'Stop movement'}).click();
  await page.getByRole('button', {name: /^More for/}).click(); await page.getByRole('menuitem', {name: 'Choose a different picture'}).click();
  await page.getByRole('searchbox', {name: 'Search pictures'}).fill('glute bridge'); await page.locator('.picture-grid button').first().click(); await expect(page.getByText('Picture set')).toBeVisible();
  expect(Object.keys((await stored(page, KEY.prefs)).exerciseImages)).toEqual(['D57C2EC7']); expect(await stored(page), 'pictures never touch the log').toBeNull();
  await page.getByRole('button', {name: 'Add to a routine'}).click(); await page.getByRole('dialog').getByRole('button', {name: /Monday Recovery/}).click();
  await expect(page.getByText('Added to Monday Recovery')).toBeVisible(); expect((await stored(page)).routines.find((r: any) => /Monday/.test(r.title)).exercises.at(-1)).toMatchObject({title: 'Hip Thrust (Barbell)', exercise_template_id: 'D57C2EC7'});
});

test('settings apply everywhere and persist', async ({app}) => {
  const {page, open} = await app(); await open('profile');
  await page.getByRole('button', {name: /Add your name/}).click(); await page.getByLabel('What should FORM call you?').fill('Sam'); await page.getByRole('button', {name: 'Save name'}).click();
  await page.getByRole('button', {name: /Units/}).click(); await page.getByRole('radio', {name: /Pounds/}).click(); await page.getByRole('button', {name: 'Back to Profile'}).click();
  await page.getByRole('button', {name: /Appearance/}).click(); await page.getByRole('radio', {name: /Obsidian/}).click(); await expect(page.locator('html')).toHaveAttribute('data-scheme', 'obsidian'); await page.getByRole('button', {name: 'Back to Profile'}).click();
  await page.getByRole('button', {name: /Rest and screen/}).click(); await page.getByRole('switch', {name: /Start rest by itself/}).click(); await page.getByRole('radio', {name: '2:00'}).click();
  await page.reload();
  expect(await stored(page, KEY.prefs)).toMatchObject({name: 'Sam', unit: 'lb', restSeconds: 120, autoRest: false});
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'obsidian');
  await go(page, 'Today'); await page.getByRole('button', {name: 'Start workout'}).first().click();
  await expect(page.getByRole('textbox', {name: 'Weight'})).toHaveValue('44.1');
  await page.getByRole('button', {name: 'More, weight'}).click(); await expect(page.getByRole('textbox', {name: 'Weight'})).toHaveValue('45');
  await page.locator('.stage-go .btn.primary').click(); await expect(page.locator('.stage-title')).toContainText('1 of 21'); await expect(page.locator('.rest')).toHaveCount(0);
  expect((await stored(page)).formSession.exercises[0].sets[0].weight_kg).toBeCloseTo(45 * .45359237, 6);
});

test('back up, restore, undo, and merge a Hevy export without duplicates', async ({app}) => {
  const {page, open} = await app(); await open('data');
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', {name: /Save a backup/}).click()]);
  expect(file.suggestedFilename()).toBe('form-backup-2026-12-19.json');
  const backup = JSON.parse(readFileSync((await file.path())!, 'utf8')); expect(backup).toMatchObject({format: 'form-backup', version: 1, counts: {workouts: 35, routines: 7}});
  const input = page.locator('input[type=file]'), add = (name: string, text: string) => input.setInputFiles({name, mimeType: 'text/plain', buffer: Buffer.from(text)});

  const csv = ['"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"',
    '"Saturday Push 🚀","5 Dec 2026, 09:00","5 Dec 2026, 10:05","","Shoulder Press (Dumbbell)",,"Felt ""good"", steady",0,"warmup",20,10,,,', '"Saturday Push 🚀","5 Dec 2026, 09:00","5 Dec 2026, 10:05","","Shoulder Press (Dumbbell)",,"Felt ""good"", steady",1,"normal",42.5,9,,,8'].join('\n');
  await add('workouts.csv', csv); await expect(page.getByRole('dialog')).toContainText('1 new workout'); await page.getByRole('button', {name: 'Add to log'}).click(); await expect(page.getByText('1 workout added')).toBeVisible();
  const w = (await stored(page)).workouts.find((x: any) => x.start_time.startsWith('2026-12-05')); expect(w.exercises[0]).toMatchObject({exercise_template_id: '878CD1D0', notes: 'Felt "good", steady'}); expect(w.routine_id).toBeTruthy();
  await add('workouts.csv', csv); await expect(page.getByText('Everything in this file is already in your log')).toBeVisible();
  await page.getByRole('button', {name: /Undo the last restore/}).click(); await page.getByRole('button', {name: 'Go back'}).click(); await expect(page.locator('.stats').first()).toContainText('35');

  await page.getByRole('radio', {name: /My own log/}).click(); await page.getByRole('button', {name: 'Open it'}).click(); await expect(page.locator('.stats').first()).toContainText('0');
  await add('b.json', JSON.stringify(backup)); await page.getByRole('button', {name: 'Replace log'}).click(); await expect(page.getByText('Backup restored')).toBeVisible();
  expect((await stored(page, KEY.personal)).workouts).toEqual(backup.training.workouts);
  await add('nonsense.txt', 'hello'); await expect(page.getByText('This CSV isn’t a Hevy workout export.')).toBeVisible();
  await add('other.json', '{"a":1}'); await expect(page.getByText('This file isn’t a FORM backup or a Hevy export.')).toBeVisible();
});
