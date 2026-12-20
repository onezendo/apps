import {cp, mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {expect, test} from './helpers';
import {serve} from './server';

// The real Build 239, from the repository root, replaced by this app at the same address, and back again.
test('an installed Build 239 moves to this edition with its log, and can go back', async ({app, browserName}) => {
  test.skip(browserName === 'webkit', 'Playwright’s WebKit build has no service worker support'); test.setTimeout(90000);
  const old = await mkdtemp(join(tmpdir(), 'form-239-')), root = resolve('..');
  for (const f of ['index.html', 'sw.js', 'version.json', 'manifest.webmanifest', 'lab-icon.svg', 'lab-icon-180.png', 'lab-icon-192.png', 'lab-icon-512.png', 'src', 'vendor']) await cp(join(root, f), join(old, f), {recursive: true});
  expect(JSON.parse(await readFile(join(old, 'version.json'), 'utf8'))).toMatchObject({series: 'form-diagnostic', build: 239});
  const site = await serve(old), {page, errors} = await app({worker: true});
  const log = () => page.evaluate(() => JSON.parse(localStorage.getItem('form.demo.import.v1') ?? 'null'));

  // A workout under way in the old app, with its preferences and theme.
  await page.goto(site.url); await page.waitForSelector('nav'); await page.evaluate(() => navigator.serviceWorker.ready);
  await page.evaluate(() => { localStorage.setItem('form.theme.v1', 'dark'); localStorage.setItem('form.preferences.v1', JSON.stringify({name: 'Sam', unit: 'kg', restSeconds: 120, somethingElse: 1})); }); await page.reload();
  await page.click('nav [data-nav=Workouts]'); await page.locator('.routine-start').first().click(); await page.waitForSelector('#active-paper[open]');
  const before = await log(); expect(before.formSession.title).toMatch(/Pull/); await page.keyboard.press('Escape');

  // The new edition is published at the same address. The old app notices by itself.
  site.publish(resolve('dist'));
  await expect(page.locator('.pane, .stage').first()).toBeVisible({timeout: 20000});
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'dark');
  await expect(page.getByText(/In progress/)).toBeVisible(); expect(await log()).toEqual(before);
  await page.getByRole('button', {name: 'Resume workout'}).click(); await page.locator('.stage-go .btn.primary').click(); await expect(page.locator('.stage-title')).toContainText('1 of 20 sets');
  await page.getByRole('button', {name: 'Finish', exact: true}).click(); await page.getByRole('button', {name: 'Finish workout'}).click(); await expect(page.getByText('Workout saved')).toBeVisible();
  const after = await log(); expect(after.workouts).toHaveLength(36); expect(after.workouts.slice(0, 35)).toEqual(before.workouts); expect(after.routines).toEqual(before.routines);
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).some(k => k.startsWith('form-offline-'))), {message: 'the old cache is cleared', timeout: 15000}).toBe(false);
  await expect(page.getByText('A new version of FORM is ready'), 'it is already running').toHaveCount(0);

  // And back. The old app opens the log this one wrote.
  site.publish(old); await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration())!.update(); });
  await expect(page.getByText('A new version of FORM is ready')).toBeVisible({timeout: 15000}); await page.locator('.toast').getByRole('button', {name: 'Reload'}).click();
  await expect(page.locator('#shell')).toBeVisible({timeout: 15000}); await page.click('nav [data-nav=Workouts]'); await page.click('#history-open');
  await expect(page.locator('#history-host')).toContainText('Sunday Pull'); expect((await log()).workouts).toHaveLength(36);
  expect(errors).toEqual([]); site.close(); await rm(old, {recursive: true, force: true});
});

// The way it is first published: in a folder of the live site, with Build 239 still at the top.
test('both apps live side by side, share the log and keep working offline', async ({app, browserName}) => {
  test.skip(browserName === 'webkit', 'Playwright’s WebKit build has no service worker support'); test.setTimeout(90000);
  const dir = await mkdtemp(join(tmpdir(), 'form-both-')), root = resolve('..');
  for (const f of ['index.html', 'sw.js', 'version.json', 'manifest.webmanifest', 'lab-icon.svg', 'lab-icon-180.png', 'lab-icon-192.png', 'lab-icon-512.png', 'src', 'vendor']) await cp(join(root, f), join(dir, f), {recursive: true});
  await cp(resolve('dist'), join(dir, 'next'), {recursive: true});
  const site = await serve(dir), {page, context, errors} = await app({worker: true}), log = () => page.evaluate(() => JSON.parse(localStorage.getItem('form.demo.import.v1') ?? 'null'));
  await page.goto(site.url); await page.waitForSelector('nav'); await page.evaluate(() => navigator.serviceWorker.ready); await page.reload();
  await page.click('nav [data-nav=Workouts]'); await page.locator('.routine-start').first().click(); await page.waitForSelector('#active-paper[open]'); const before = await log();

  await page.goto(site.url + 'next/'); await expect(page.getByText(/In progress/)).toBeVisible(); expect(await log()).toEqual(before);
  await page.getByRole('button', {name: 'Resume workout'}).click(); await page.locator('.stage-go .btn.primary').click(); await expect(page.locator('.stage-title')).toContainText('1 of 20 sets');
  await page.getByRole('button', {name: 'Finish', exact: true}).click(); await page.getByRole('button', {name: 'Finish workout'}).click(); await expect(page.getByText('Workout saved')).toBeVisible();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller?.scriptURL), {timeout: 15000}).toMatch(/next\/sw\.js$/);
  // The live app's offline copy is its own page again, with nothing from this one in it.
  await expect.poll(() => page.evaluate(async home => { const c = await caches.open('form-offline-v1'), keys = (await c.keys()).map(r => r.url); return [/Content-Security-Policy/.test(await (await c.match(home))!.text()), keys.some(u => u.includes('/next/')), keys.some(u => u.includes('?v='))]; }, site.url), {timeout: 20000}).toEqual([false, false, true]);
  await context.setOffline(true);
  await page.goto(site.url + 'next/#history'); await page.reload(); await expect(page.locator('.workout-row').first()).toBeVisible();
  await page.goto(site.url); await expect(page.locator('#shell')).toBeVisible(); await page.click('nav [data-nav=Workouts]'); await page.click('#history-open'); await expect(page.locator('#history-host')).toContainText('Sunday Pull');
  expect((await log()).workouts).toHaveLength(36); await context.setOffline(false);
  expect(errors).toEqual([]); site.close(); await rm(dir, {recursive: true, force: true});
});
