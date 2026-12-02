import { expect, test } from '@playwright/test';
import { enabledLocales, isEnabledLocale } from '../app/i18n/messages';
import { pledges } from '../app/pledges';

const electionHeadings = [...new Map(pledges.map(({ election, year }) => [election, year])).entries()]
  .sort(([, a], [, b]) => b - a)
  .map(([election, year]) => `${election} · ${year}`);
const multipleElections = electionHeadings.length > 1;

test('serves English by default and shows only enabled languages', async ({ page }) => {
  for (const path of ['/', '/en/']) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page).toHaveTitle('OpenManifesto');
    const language = page.getByRole('combobox', { name: 'Language', exact: true });
    await expect(language).toBeVisible();
    await expect(language).toHaveValue('en');
    await expect(language.getByRole('option')).toHaveCount(enabledLocales.length);
  }
  if (!isEnabledLocale('ms')) {
    const response = await page.goto('/ms/');
    expect(response?.status()).toBe(404);
  }
});

test('combines available filters and shows coverage for each public election', async ({ page }) => {
  await page.goto('/');
  const results = page.getByRole('region', { name: 'Pledge results' });
  await expect(results.getByRole('heading', { level: 2 })).toHaveText(electionHeadings);
  for (const election of new Set(pledges.map(pledge => pledge.election))) {
    const records = pledges.filter(pledge => pledge.election === election);
    const assessed = records.filter(pledge => pledge.status !== 'Awaiting review').length;
    const coverage = results.getByRole('region', { name: new RegExp(`^${election}`) })
      .getByRole('list', { name: 'Tracker coverage' });
    await expect(coverage.getByRole('listitem')).toHaveText([
      `${records.length} indexed`,
      `${assessed} assessed`,
      `${records.length - assessed} awaiting review`,
    ]);
  }
  await expect(results.getByText('Restore the Parliamentary Service Act')).toBeVisible();

  const electionFilter = page.getByRole('combobox', { name: 'Election', exact: true });
  if (multipleElections) {
    await electionFilter.selectOption('GE15');
    await expect(results.getByRole('heading', { level: 2 })).toHaveText(['GE15 · 2022']);
  } else {
    await expect(electionFilter).toHaveCount(0);
  }
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('Met');
  await page.getByRole('searchbox', { name: 'Search pledges' }).fill('Restore the Parliamentary Service Act');
  await expect(page.getByText(/^1 of \d+ pledges$/)).toBeVisible();
  await expect(results.getByText('Restore the Parliamentary Service Act')).toBeVisible();

  await page.getByRole('searchbox', { name: 'Search pledges' }).fill('no matching pledge');
  await expect(results.getByText('No pledges match your search and filters.')).toBeVisible();
  await expect(results.getByRole('heading', { level: 2 })).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByRole('searchbox', { name: 'Search pledges' })).toBeFocused();
  await expect(page.getByRole('searchbox', { name: 'Search pledges' })).toHaveValue('');
  if (multipleElections) await expect(electionFilter).toHaveValue('');
  await expect(page.getByRole('combobox', { name: 'Status', exact: true })).toHaveValue('');
  await expect(results.getByText('Restore the Parliamentary Service Act')).toBeVisible();
  await expect(results.getByRole('heading', { level: 2 })).toHaveText(electionHeadings);
});

test('opens the evidence timeline and links to public sources', async ({ page }) => {
  await page.goto('/');
  const pledge = page.locator('details').filter({ hasText: 'Restore the Parliamentary Service Act' });
  await expect(pledge.getByRole('heading', { name: 'Evidence timeline' })).toBeHidden();
  await pledge.getByText('Restore the Parliamentary Service Act', { exact: true }).click();
  await expect(pledge.getByRole('heading', { name: 'Evidence timeline' })).toBeVisible();
  await expect(pledge.getByRole('link', { name: 'Democratic reform, p. 42 (English)' }))
    .toHaveAttribute('hreflang', 'en');
  await expect(pledge.getByRole('link', { name: 'Bernama report (English)' })).toBeVisible();
  await expect(pledge.getByRole('link', { name: 'Dewan Rakyat Hansard' }))
    .toHaveAttribute('href', 'https://hansard.parlimen.gov.my/hansard/dewan-rakyat/2026-11-02');
});

test('shows differing manifesto wording alongside the English edition', async ({ page }) => {
  await page.goto('/');
  const pledge = page.locator('details').filter({ hasText: 'Provide free breakfast to all school students' });
  await pledge.locator('summary').click();
  await expect(pledge.getByText(/describes expanded targeted provision/)).toBeVisible();
  await expect(pledge.getByRole('link', { name: 'Education reform, p. 53 (English)' })).toBeVisible();
  await expect(pledge.getByRole('link', { name: 'Malay edition, p. 13' })).toBeVisible();
  await expect(pledge.getByText('Evidence review is pending.')).toBeVisible();
});

test('can reach the filters and open a pledge with the keyboard', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('searchbox', { name: 'Search pledges' });
  // Start after any language links in the header.
  await search.focus();
  await page.keyboard.type('Restore the Parliamentary Service Act');
  await expect(page.getByText(/^1 of \d+ pledges$/)).toBeVisible();
  await page.keyboard.press('Tab');
  if (multipleElections) {
    await expect(page.getByRole('combobox', { name: 'Election' })).toBeFocused();
    await page.keyboard.press('Tab');
  }
  await expect(page.getByRole('combobox', { name: 'Status' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Clear filters' })).toBeFocused();
  await page.keyboard.press('Tab');
  const pledge = page.locator('details').filter({ hasText: 'Restore the Parliamentary Service Act' });
  await expect(pledge.locator('summary')).toBeFocused();
  await expect(pledge.locator('summary:focus-visible')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(pledge.getByRole('heading', { name: 'Evidence timeline' })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(pledge.getByRole('link', { name: 'Democratic reform, p. 42 (English)' })).toBeFocused();
});

test('offers a return link from an unknown page', async ({ page }) => {
  for (const path of ['/missing-pledge-page/', '/missing/pledge/']) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  }
  await page.getByRole('link', { name: 'Back to the pledge tracker' }).click();
  await expect(page.getByRole('heading', { name: 'GE15 · 2022' })).toBeVisible();
});

test('opens the rating methodology from the footer', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('contentinfo').getByRole('link', { name: 'How we rate pledges' }).click();
  await expect(page).toHaveURL(/\/methodology\/$/);
  await expect(page.getByRole('heading', { name: 'What the ratings mean' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'CC BY 4.0' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to the pledge tracker' }).click();
  await expect(page.getByRole('heading', { name: 'GE15 · 2022' })).toBeVisible();
});

test.describe('narrow touch viewport', () => {
  test.use({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true });

  test('fits the filters and an expanded pledge on screen', async ({ page }) => {
    await page.goto('/');
    const controls = page.locator('.filters input, .filters select');
    await expect(controls).toHaveCount(multipleElections ? 3 : 2);
    for (const control of await controls.all()) {
      const bounds = await control.boundingBox();
      expect(bounds?.width).toBeGreaterThanOrEqual(44);
      expect(bounds?.height).toBeGreaterThanOrEqual(44);
    }
    await page.locator('summary').filter({ hasText: 'Restore the Parliamentary Service Act' }).tap();
    await expect(page.getByRole('heading', { name: 'Evidence timeline' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
});
