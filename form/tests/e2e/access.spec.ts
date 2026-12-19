import AxeBuilder from '@axe-core/playwright';
import type {Page} from '@playwright/test';
import {at, complete, expect, startToday, test} from './helpers';

// Routes are #names, so axe takes ordinary links for skip links.
const check = async (page: Page, where: string) => (await new AxeBuilder({page: page as any}).disableRules(['skip-link']).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()).violations.map(v => `${where}: ${v.id}: ${v.nodes.slice(0, 2).map(n => n.target.join(' ') + ' ' + (n.any[0]?.message ?? n.all[0]?.message ?? n.none[0]?.message ?? '')).join(' | ')}`);
for (const theme of ['light', 'dark', 'obsidian']) for (const screen of [at('FP'), at('UP')]) test(`no accessibility violations: ${theme}, ${screen.name}`, async ({app}) => {
  test.setTimeout(120000);
  const {page, open} = await app({screen, storage: {'form.theme.v1': theme}}), out: string[] = [];
  for (const r of ['today', 'workouts', 'exercises', 'history', 'progress', 'records', 'profile', 'name', 'units', 'rest', 'theme', 'data', 'about', 'exercise-D57C2EC7', 'edit-new']) { await open(r); await page.waitForTimeout(80); out.push(...await check(page, r)); }
  await open(); await startToday(page); await complete(page, 2); out.push(...await check(page, 'workout'));
  await page.getByRole('button', {name: 'Workout options'}).click(); out.push(...await check(page, 'menu')); await page.keyboard.press('Escape'); await expect(page.locator('dialog')).toHaveCount(0);
  await page.getByRole('button', {name: 'Finish', exact: true}).click(); out.push(...await check(page, 'sheet')); await page.getByRole('dialog').getByRole('button', {name: 'Finish workout'}).click(); await page.waitForTimeout(400); out.push(...await check(page, 'summary'));
  expect(out).toEqual([]);
});

test('everything can be done from a keyboard', async ({app}) => {
  const {page, open} = await app({screen: at('UL')}); await open();
  const focus = () => page.evaluate(() => { const e = document.activeElement; return e && e !== document.body ? e.getAttribute('aria-label') ?? e.textContent!.trim() : ''; });
  for (let i = 0; i < 40 && !/Start workout/.test(await focus()); i++) await page.keyboard.press('Tab');
  await page.keyboard.press('Enter'); await expect(page.locator('.stage')).toBeVisible();
  await page.getByRole('textbox', {name: 'Reps'}).focus(); await page.keyboard.type('9'); await page.keyboard.press('Enter'); await page.getByRole('button', {name: 'Complete set', exact: true}).focus(); await page.keyboard.press('Enter'); await expect(page.locator('.stage-title')).toContainText('1 of 21');
  const options = page.getByRole('button', {name: 'Workout options'}); await options.focus(); await page.keyboard.press('Enter'); await expect(page.getByRole('menuitem').first()).toBeFocused(); await page.keyboard.press('ArrowDown'); await expect(page.getByRole('menuitem').nth(1)).toBeFocused(); await page.keyboard.press('Escape'); await expect(options).toBeFocused();
  await page.getByRole('button', {name: 'Leave this open and go back'}).press('Enter'); await page.getByRole('link', {name: 'Progress'}).focus(); await page.keyboard.press('Enter'); await expect(page.getByRole('heading', {name: 'Progress'})).toBeFocused();
  await page.getByRole('radio', {name: 'Volume', exact: true}).focus(); await page.keyboard.press('ArrowRight'); await expect(page.getByRole('radio', {name: 'Sets', exact: true})).toBeFocused(); await expect(page.getByRole('radio', {name: 'Sets', exact: true})).toHaveAttribute('aria-checked', 'true');
});

test('the dock follows a finger and only moves on release', async ({app}) => {
  const {page, open} = await app({screen: at('UP')}); await open(); const dock = (await page.locator('.dock').boundingBox())!;
  await page.mouse.move(dock.x + 30, dock.y + 29); await page.mouse.down(); await page.mouse.move(dock.x + 150, dock.y + 29, {steps: 6}); await expect(page.locator('.dock')).toHaveAttribute('data-drag', ''); await expect(page).toHaveURL(/#today$/);
  await page.mouse.up(); await expect(page).toHaveURL(/#progress$/); await page.goBack(); await expect(page).toHaveURL(/#today$/);
});
