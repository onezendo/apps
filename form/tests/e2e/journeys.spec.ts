import {KEY, at, complete, expect, go, primary, startToday, stored, test} from './helpers';

for (const screen of [at('FP'), at('FL1'), at('UP'), at('UL', 'Safari')]) test(`train from start to finish: ${screen.name}`, async ({app}) => {
  const {page, open} = await app({screen});
  await open();
  await expect(page.getByRole('heading', {name: 'Saturday Push'}).first()).toBeVisible();
  await startToday(page);
  const s = () => stored(page).then(d => d.formSession);

  // Values offered from the plan, changed with the steppers and by typing.
  const weight = page.getByRole('textbox', {name: 'Weight'}), reps = page.getByRole('textbox', {name: 'Reps'});
  await expect(weight).toHaveValue('20');
  await page.getByRole('button', {name: 'More, weight'}).click();
  await page.getByRole('button', {name: 'More, weight'}).click();
  await expect(weight).toHaveValue('25');
  await reps.fill('8'); await reps.press('Enter');
  await complete(page);
  expect((await s()).exercises[0].sets[0]).toMatchObject({weight_kg: 25, reps: 8, completed: true});

  // Rest runs, can be moved, and can be skipped.
  const rest = page.locator('.rest [role=timer]');
  await expect(rest).toHaveText(/^1:(30|2\d)$/);
  await page.getByRole('button', {name: '15 seconds more'}).click();
  await expect(rest).toHaveText(/^1:(4[0-5]|3\d)$/);
  await page.clock.fastForward(60000);
  await expect(rest).toHaveText(/^0:[34]\d$/);
  await page.getByRole('button', {name: 'Skip'}).click();
  await expect(rest).toHaveCount(0);

  // A completed set can be taken back, and completed again from its own tick.
  const tick = page.locator('.check').first();
  await tick.click(); await expect(tick).toHaveAttribute('aria-pressed', 'false');
  await tick.click(); await expect(tick).toHaveAttribute('aria-pressed', 'true');

  // Pausing stops the clock and locks the values.
  await page.getByRole('button', {name: 'Workout options'}).click(); await page.getByRole('menuitem', {name: 'Pause'}).click(); await expect(page.getByRole('button', {name: 'Resume workout'})).toBeVisible();
  const frozen = await page.locator('.stage-title [role=timer]').textContent();
  await page.clock.fastForward(120000);
  await expect(page.locator('.stage-title [role=timer]')).toHaveText(frozen!);
  await page.getByRole('button', {name: 'Resume workout'}).click();
  await expect(page.locator('.values')).toBeVisible();

  // Add an exercise, then finish early.
  await page.getByRole('button', {name: 'Workout options'}).click(); await page.getByRole('menuitem', {name: 'Add exercises'}).click();
  const picker = page.getByRole('dialog', {name: 'Add exercises'});
  await picker.getByRole('searchbox').fill('goblet squat');
  await picker.locator('section[aria-label=Library] .exercise-row').first().click();
  await picker.getByRole('button', {name: 'Add 1 exercise'}).click();
  await expect(page.locator('.now h2')).toContainText(/goblet squat/i);
  await reps.fill('10'); await weight.fill('24'); await reps.focus();
  await complete(page);
  const before = (await s()).exercises.at(-1);
  expect(before.exercise_template_id).toMatch(/^repdb_/); expect(before.sets[0]).toMatchObject({weight_kg: 24, reps: 10});

  await page.getByRole('button', {name: 'Finish', exact: true}).click();
  await page.getByRole('dialog', {name: 'Finish now?'}).getByRole('button', {name: 'Finish workout'}).click();
  await expect(page.getByText('Workout saved')).toBeVisible();
  const log = await stored(page), w = log.workouts.at(-1);
  expect(log.formSession).toBeUndefined(); expect(log.workouts).toHaveLength(36);
  expect(w.exercises.map((e: any) => e.sets.length)).toEqual([1, 1]);
  expect(w.paused_ms).toBeGreaterThanOrEqual(119000);
  expect(w.exercises[0].sets[0]).not.toHaveProperty('completed');

  await page.getByRole('button', {name: 'Done'}).click();
  await expect(page.getByText('Done today')).toBeVisible();
  await go(page, 'Workouts'); await page.getByRole('radio', {name: 'History'}).click();
  await expect(page.locator('.workout-row').first()).toContainText('Saturday Push');
});

test('all sets done leads to Finish, and the plan can follow what was lifted', async ({app}) => {
  const {page, open} = await app();
  await open(); await startToday(page);
  await page.locator('.queue .exercise-row').nth(2).click();
  await expect(page.locator('.now h2')).toContainText('Incline Bench Press');
  await page.getByRole('textbox', {name: 'Weight'}).fill('57.5'); await page.getByRole('textbox', {name: 'Reps'}).fill('9');
  await complete(page, 21);
  await expect(primary(page)).toHaveText(/Finish workout/);
  await expect(page.locator('.rest')).toHaveCount(0);
  await primary(page).click();
  await page.getByRole('button', {name: 'Update routine'}).click();
  await expect(page.getByText('Saturday Push updated')).toBeVisible();
  const plan = (d: any) => d.routines.find((r: any) => /Saturday/.test(r.title)).exercises[2].sets[0];
  expect(plan(await stored(page))).toMatchObject({weight_kg: 57.5, reps: 9});
  await page.locator('.toast').getByRole('button', {name: 'Undo'}).click();
  await expect.poll(async () => plan(await stored(page))).toMatchObject({weight_kg: 55, reps: 10});
});

test('start empty, build it up, save it as a routine', async ({app}) => {
  const {page, open} = await app({storage: {[KEY.mode]: 'personal'}});
  await open();
  await expect(page.getByRole('heading', {name: 'Build your first routine'})).toBeVisible();
  await page.getByRole('button', {name: 'Start an empty workout'}).click();
  await page.getByRole('button', {name: 'Add exercises'}).click();
  const picker = page.getByRole('dialog', {name: 'Add exercises'});
  await picker.getByRole('searchbox').fill('Garage sled drag');
  await picker.getByRole('button', {name: /Add “Garage sled drag” as your own/}).click();
  await picker.getByRole('button', {name: 'Add 1 exercise'}).click();
  await primary(page).click();
  await expect(page.getByText('Enter your reps first')).toBeVisible();
  await page.getByRole('textbox', {name: 'Reps'}).fill('12'); await complete(page);
  await page.getByRole('button', {name: 'Add set'}).click(); await complete(page);
  await primary(page).click();
  await page.getByRole('button', {name: 'Save as a routine'}).click();
  await expect(page.getByRole('heading', {name: 'New routine'})).toBeVisible();
  await page.getByLabel('Name', {exact: true}).fill('Garage day'); await page.getByRole('button', {name: 'Wednesday'}).click();
  await page.getByRole('button', {name: 'Save', exact: true}).click();
  await expect(page.getByText('Routine created')).toBeVisible();
  const d = await stored(page, KEY.personal);
  expect(d.workouts).toHaveLength(1); expect(d.routines[0]).toMatchObject({title: 'Garage day', schedule_days: [3]}); expect(d.routines[0].exercises[0].sets.map((t: any) => t.reps)).toEqual([12, 12]);
  expect(await stored(page, KEY.standard), 'the other log is untouched').toBeNull();
});

test('timed sets are measured, warm-ups are marked, exercises move and are replaced', async ({app}) => {
  const {page, open} = await app();
  await open('workouts');
  await page.locator('.routine', {hasText: 'Monday Recovery'}).getByRole('button', {name: /Start/}).click();
  const queue = page.locator('.queue .exercise-row');
  await queue.filter({hasText: 'Dead Hang'}).click();
  await page.getByRole('button', {name: 'Time it'}).click();
  await page.clock.fastForward(33000);
  await page.getByRole('button', {name: /Stop at 33 s/}).click();
  await expect(page.getByRole('textbox', {name: 'Time'})).toHaveValue('33');
  await complete(page);
  expect((await stored(page)).formSession.exercises[1].sets[0]).toMatchObject({duration_seconds: 33, completed: true, reps: null});

  const more = () => page.locator('.now').getByRole('button', {name: /^More for/}).click();
  await more(); await page.getByRole('menuitem', {name: 'Set type'}).click(); await page.getByRole('radio', {name: /Warm-up/}).click();
  await expect(page.locator('.sets li').nth(1)).toHaveAttribute('data-kind', 'warmup');
  await more(); await page.getByRole('menuitem', {name: 'Move earlier'}).click();
  await expect(queue.first()).toContainText('Dead Hang');
  await queue.nth(1).click(); await more(); await page.getByRole('menuitem', {name: 'Replace exercise'}).click();
  const picker = page.getByRole('dialog', {name: 'Replace with'}); await picker.getByRole('searchbox').fill('russian twist'); await picker.locator('.exercise-row').first().click();
  await expect(page.locator('.now h2')).toContainText(/russian twist/i);
  await more(); await page.getByRole('menuitem', {name: 'Remove exercise'}).click();
  await expect(queue).toHaveCount(6); // five exercises and the add button
  await page.getByRole('button', {name: 'Workout options'}).click(); await page.getByRole('menuitem', {name: 'Discard workout'}).click();
  await page.getByRole('dialog').getByRole('button', {name: 'Discard workout'}).click();
  await expect(page).toHaveURL(/#today$/);
  const d = await stored(page); expect(d.formSession).toBeUndefined(); expect(d.workouts).toHaveLength(35);
});
