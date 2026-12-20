import {expect, primary, startToday, stored, test} from './helpers';
import {serve} from './server';

// These use the real service worker and the real clock.
test.describe('without a connection', () => {
  test('the whole app, a full workout and its pictures work offline', async ({app, browserName}) => {
    test.skip(browserName === 'webkit', 'Playwright’s WebKit build has no service worker support');
    const {page, context, open} = await app({worker: true}); await open('workouts');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await page.reload(); await page.waitForSelector('.routine');
    // Pictures for the routines are kept in the background.
    await expect.poll(() => page.evaluate(async () => (await (await caches.open('form-media-v1')).keys()).length), {timeout: 20000}).toBeGreaterThan(60);
    await context.setOffline(true);
    await page.goto('./#progress'); await page.reload();
    await expect(page.getByRole('heading', {name: 'Progress'})).toBeVisible(); await expect(page.getByText(/Offline\. Everything you record/)).toBeVisible();
    await page.goto('./#workouts'); await page.locator('.routine').filter({hasText: 'Tuesday Legs'}).getByRole('button', {name: /Start/}).click();
    await expect.poll(() => page.locator('.figure img').first().evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(480);
    await primary(page).click(); await expect(page.locator('.stage-title')).toContainText('1 of');
    await page.getByRole('button', {name: 'Finish', exact: true}).click(); await page.getByRole('button', {name: 'Finish workout'}).click(); await expect(page.getByText('Workout saved')).toBeVisible();
    await page.goto('./#exercises'); await page.getByRole('searchbox').fill('zercher'); await expect(page.locator('section[aria-label=Library] .exercise-row').first()).toBeVisible();
    await page.locator('section[aria-label=Library] .exercise-row').first().click(); await expect(page.locator('.steps li').first()).toBeVisible(); await expect(page.locator('.figure')).toContainText(/No exact picture yet|No picture/);
    expect((await stored(page)).workouts).toHaveLength(36);
    await context.setOffline(false); await expect(page.getByText(/Offline\. Everything/)).toHaveCount(0);
  });

  test('a new release installs quietly, waits for the person, and never touches the log', async ({app, browserName}) => {
    test.skip(browserName === 'webkit', 'Playwright’s WebKit build has no service worker support');
    const site = await serve(); const {page} = await app({worker: true});
    await page.goto(site.url); await page.waitForSelector('.hero'); await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); await startToday(page); await primary(page).click(); await expect(page.locator('.stage-title')).toContainText(/1 of \d+ sets/); const before = await stored(page);
    site.release('next00000000');
    await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration())!.update(); });
    await expect(page.getByText('A new version of FORM is ready')).toBeVisible({timeout: 15000}); await expect(page.locator('.stage-title'), 'nothing reloads by itself').toContainText(/1 of \d+ sets/);
    await page.locator('.toast').getByRole('button', {name: 'Reload'}).click(); await expect(page.locator('.stage-title')).toContainText(/1 of \d+ sets/);
    expect(await stored(page)).toEqual(before);
    expect((await page.evaluate(() => caches.keys())).filter(k => k.startsWith('form-shell'))).toHaveLength(2);
    site.close();
  });

  test('a lost library can be asked for again, and the log still works', async ({app}) => {
    const {page, context, open} = await app(); await context.route('**/assets/index-*.json', r => r.abort()); const errors: string[] = [];
    await open('exercises'); await expect(page.getByText('The library didn’t load')).toBeVisible(); await expect(page.locator('section[aria-label="Your exercises"] .exercise-row')).toHaveCount(41);
    await context.unroute('**/assets/index-*.json'); await page.getByRole('button', {name: 'Try again'}).click(); await expect(page.locator('section[aria-label=Library] .exercise-row').first()).toBeVisible(); expect(errors).toEqual([]);
  });

  test('a missing picture becomes muscle artwork, never a broken image or a wrong one', async ({app}) => {
    const {page, context, open} = await app(); await context.route('**/exercises/**', r => r.abort()); await open('exercise-D57C2EC7');
    await expect(page.locator('.figure')).not.toHaveAttribute('data-kind', 'library'); await expect(page.locator('.figure img[src*="exercises/"]')).toHaveCount(0);
  });
});
