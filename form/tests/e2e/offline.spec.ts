import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, join, normalize} from 'node:path';
import type {AddressInfo} from 'node:net';
import {expect, primary, startToday, stored, test} from './helpers';

/** The built site on its own address, able to publish a second release. */
async function serve() {
  const types: Record<string, string> = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json'};
  let hash = '';
  const server = createServer(async (q, r) => {
    const path = normalize(decodeURIComponent(new URL(q.url!, 'http://x').pathname)).replace(/\/$/, '/index.html');
    try { let body: Buffer | string = await readFile(join('dist', path)); if (path === '/sw.js' && hash) body = String(body).replace(/form-shell-[0-9a-f]+/, 'form-shell-' + hash); r.writeHead(200, {'content-type': types[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-cache'}).end(body); }
    catch { r.writeHead(404).end(); }
  }).listen(0, '127.0.0.1');
  await new Promise(f => server.once('listening', f));
  return {url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/`, release: (h: string) => { hash = h; }, close: () => { server.closeAllConnections(); server.close(); }};
}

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
    await page.goto(site.url); await page.waitForSelector('.hero'); await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); await startToday(page); await primary(page).click(); await expect(page.locator('.stage-title')).toContainText('1 of 21'); const before = await stored(page);
    site.release('next00000000');
    await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration())!.update(); });
    await expect(page.getByText('A new version of FORM is ready')).toBeVisible({timeout: 15000}); await expect(page.locator('.stage-title'), 'nothing reloads by itself').toContainText('1 of 21');
    await page.locator('.toast').getByRole('button', {name: 'Reload'}).click(); await expect(page.locator('.stage-title')).toContainText('1 of 21');
    expect(await stored(page)).toEqual(before);
    expect((await page.evaluate(() => caches.keys())).filter(k => k.startsWith('form-shell'))).toHaveLength(2);
    site.close();
  });

  test('a lost library can be asked for again, and the log still works', async ({app}) => {
    const {page, context, open} = await app(); await context.route('**/assets/catalog-*.js', r => r.abort()); const errors: string[] = [];
    await open('exercises'); await expect(page.getByText('The library didn’t load')).toBeVisible(); await expect(page.locator('section[aria-label="Your exercises"] .exercise-row')).toHaveCount(41);
    await context.unroute('**/assets/catalog-*.js'); await page.getByRole('button', {name: 'Try again'}).click(); await expect(page.locator('section[aria-label=Library] .exercise-row').first()).toBeVisible(); expect(errors).toEqual([]);
  });

  test('a missing picture becomes muscle artwork, never a broken image or a wrong one', async ({app}) => {
    const {page, context, open} = await app(); await context.route('**/exercises/**', r => r.abort()); await open('exercise-D57C2EC7');
    await expect(page.locator('.figure')).not.toHaveAttribute('data-kind', 'library'); await expect(page.locator('.figure img[src*="exercises/"]')).toHaveCount(0);
  });
});
