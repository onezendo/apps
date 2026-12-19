import {expect, test as base, type BrowserContext, type Page} from '@playwright/test';

export interface Screen { name: string; width: number; height: number; angle: number; id: string; env: 'Native' | 'Safari' | 'Unknown'; touch?: boolean }
const duo = (id: string, w: number, h: number, sw: number, sh: number, angle: number): Screen[] => [{name: `${id} full screen`, id, env: 'Native', width: w, height: h, angle}, {name: `${id} Safari`, id, env: 'Safari', width: sw, height: sh, angle}];
/** The ten calibrated Duo configurations from FORM Lab. */
export const screens: Screen[] = [...duo('FP', 466, 678, 382, 678, 0), ...duo('FL1', 678, 466, 594, 466, 90), ...duo('FL2', 678, 466, 594, 466, 270), ...duo('UP', 669, 951, 669, 869, 0), ...duo('UL', 951, 669, 867, 669, 90)];
export const others: Screen[] = [{name: 'iPhone', id: 'Unknown', env: 'Unknown', width: 390, height: 844, angle: 0}, {name: 'small iPhone', id: 'Unknown', env: 'Unknown', width: 320, height: 568, angle: 0}, {name: 'iPhone sideways', id: 'Unknown', env: 'Unknown', width: 844, height: 390, angle: 90}, {name: 'desktop', id: 'Unknown', env: 'Unknown', width: 1280, height: 800, angle: 0}];
export const at = (id: string, env: 'Native' | 'Safari' = 'Native'): Screen => screens.find(s => s.id === id && s.env === env)!;
/** Saturday morning. The log that ships with FORM ends on 27 November, and Saturday Push is planned for today. */
export const NOW = new Date(2026, 11, 19, 9, 0, 0);

export interface Options { screen?: Screen; now?: Date; storage?: Record<string, string>; worker?: boolean }
export interface App { page: Page; context: BrowserContext; open: (route?: string) => Promise<void>; rotate: (s: Screen) => Promise<void>; errors: string[] }

export const test = base.extend<{app: (o?: Options) => Promise<App>}>({
  app: async ({browser}, use) => {
    const open: {context: BrowserContext; errors: string[]}[] = [];
    await use(async (o = {}) => {
      const s = o.screen ?? at('FP'), errors: string[] = [];
      const context = await browser.newContext({viewport: {width: s.width, height: s.height}, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: o.worker ? 'allow' : 'block', acceptDownloads: true});
      await context.addInitScript(([angle, seed]) => {
        const w = window as any; w.__angle = angle;
        // On the prototype: WebKit may hand out a new screen.orientation object at any time.
        const angleNow = () => Number(sessionStorage.getItem('test-angle') ?? w.__angle);
        if (w.ScreenOrientation) Object.defineProperty(w.ScreenOrientation.prototype, 'angle', {configurable: true, get: angleNow});
        Object.defineProperty(window, 'orientation', {configurable: true, get: angleNow});
        if (!sessionStorage.getItem('test-seeded')) { sessionStorage.setItem('test-seeded', '1'); for (const [k, v] of Object.entries(seed as Record<string, string>)) localStorage.setItem(k, v); }
      }, [s.angle, o.storage ?? {}] as const);
      const page = await context.newPage();
      if (!o.worker) await page.clock.install({time: o.now ?? NOW});
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_INTERNET_DISCONNECTED|ERR_FAILED|static\.exercisedb/.test(m.text() + m.location().url)) errors.push(m.text()); });
      await context.route('https://static.exercisedb.dev/**', r => r.abort());
      open.push({context, errors});
      return {page, context, errors,
        open: async (route = 'today') => { await page.goto('./#' + route); await page.waitForSelector('.pane:not([aria-busy=true]), .stage'); },
        rotate: async to => { await page.evaluate(a => sessionStorage.setItem('test-angle', String(a)), to.angle); await page.setViewportSize({width: to.width, height: to.height}); await expect(page.locator('html')).toHaveAttribute('data-profile', to.id); await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); }};
    });
    for (const x of open) { expect(x.errors, 'no page errors').toEqual([]); await x.context.close(); }
  }
});
export {expect};

export const KEY = {standard: 'form.demo.import.v1', personal: 'form.hevy.import.v1', mode: 'form.training.mode.v1', prefs: 'form.preferences.v1', previous: 'form.backup.previous.v1'};
export const stored = (page: Page, key = KEY.standard): Promise<any> => page.evaluate(k => JSON.parse(localStorage.getItem(k) ?? 'null'), key);
export const go = async (page: Page, name: 'Today' | 'Workouts' | 'Progress' | 'Profile') => { await page.getByRole('navigation', {name: 'Main'}).getByRole('link', {name}).click(); };
export const primary = (page: Page) => page.locator('.stage-go .btn.primary');
export const startToday = async (page: Page) => { await page.getByRole('button', {name: 'Start workout'}).first().click(); await expect(page.locator('.stage')).toBeVisible(); };
/** Complete the next `n` sets with whatever is offered. */
export const complete = async (page: Page, n = 1) => { for (let i = 0; i < n; i++) { const before = await page.locator('.stage-title p span').nth(1).textContent(); await primary(page).click(); await expect(page.locator('.stage-title p span').nth(1)).not.toHaveText(before!); } };
