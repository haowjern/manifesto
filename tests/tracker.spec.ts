import { expect, test } from '@playwright/test';
import { enabledLocales, isEnabledLocale } from '../app/i18n/messages';
import { pledgeUpdates } from '../app/pledge-updates';
import { draftPledgeIds, pledges } from '../app/pledges';

const electionHeadings = [...new Map(pledges.map(({ election, year }) => [election, year])).entries()]
  .sort(([, a], [, b]) => b - a)
  .map(([election, year]) => `${election} · ${year}`);
const multipleElections = electionHeadings.length > 1;
const multipleParties = new Set(pledges.map(pledge => pledge.pledgedBy)).size > 1;

test('filters pledges by coalition and restores the selection from the URL', async ({ page }) => {
  await page.goto('/');
  const party = page.getByRole('combobox', { name: 'Party or coalition' });
  const bn = pledges.filter(pledge => pledge.pledgedBy === 'bn');
  await party.selectOption({ label: 'Barisan Nasional' });
  await expect(page).toHaveURL(/\?party=bn$/);
  await expect(page.locator('#count')).toHaveText(`Showing ${bn.length} of ${pledges.length} pledges`);
  await expect(page.getByRole('group', { name: /^Pakatan Harapan ·/ })).toHaveCount(0);

  await page.getByRole('combobox', { name: 'Status' }).selectOption('Fulfilled');
  await page.reload();
  await expect(party).toHaveValue('bn');
  const fulfilled = bn.filter(pledge => pledge.status === 'Fulfilled');
  await expect(page.locator('#count')).toHaveText(`Showing ${fulfilled.length} of ${pledges.length} pledges`);
  await expect(page.locator('#list summary:visible .pledge-maker')).toHaveText(fulfilled.map(() => 'Barisan Nasional'));
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(party).toHaveValue('');
  expect(new URL(page.url()).search).toBe('');
});

test('opens the pledge update history from the header and links to an expanded pledge', async ({ page }) => {
  test.skip(!pledgeUpdates.length, 'The update history needs a Git checkout.');
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Recent updates' })).toHaveCount(0);
  const banner = page.getByRole('banner');
  const description = await banner.locator('p').innerText();
  await banner.getByRole('link', { name: 'Update history', exact: true }).click();
  await expect(banner.getByRole('link', { name: 'OpenManifesto' })).toHaveAttribute('href', '/');
  await expect(banner.getByText(description, { exact: true })).toBeVisible();
  const main = page.getByRole('main');
  await expect(main.getByRole('link', { name: 'Back to the pledge tracker' })).toHaveAttribute('href', '/');
  await expect(main.getByRole('heading', { level: 1, name: 'Update history', exact: true })).toBeVisible();
  const history = main.locator('.update-list > li');
  await expect(history).toHaveCount(pledgeUpdates.length);
  const timestamp = history.first().locator('time');
  await expect(timestamp).toHaveAttribute('datetime', pledgeUpdates[0].publishedOn);
  await expect(timestamp).toHaveText(/^\d{1,2} [A-Za-z]+ \d{4} · \d{1,2}:\d{2}$/);
  const publicIds = new Set(pledges.map(pledge => pledge.id));
  const entry = pledgeUpdates.find(update => publicIds.has(update.pledgeId));
  expect(entry).toBeDefined();
  await page.locator(`#update-${entry!.id}`).getByRole('link').click();
  await expect(page.locator(`details#${entry!.pledgeId}`)).toHaveAttribute('open', '');
});

test('serves English by default and shows only enabled languages', async ({ page }) => {
  for (const path of ['/', '/en/']) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page).toHaveTitle('OpenManifesto');
    const language = page.getByRole('combobox', { name: 'Language', exact: true });
    if (enabledLocales.length > 1) {
      await expect(language).toHaveValue('en');
      await expect(language.getByRole('option')).toHaveCount(enabledLocales.length);
    } else {
      await expect(language).toHaveCount(0);
      await expect(page.getByRole('banner').getByText('English', { exact: true })).toBeVisible();
    }
  }
  if (!isEnabledLocale('ms')) {
    const response = await page.goto('/ms/');
    expect(response?.status()).toBe(404);
  }
});

test('combines available filters and shows status totals for each public election', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#count')).toHaveText(`Showing ${pledges.length} of ${pledges.length} pledges`);
  const results = page.getByRole('region', { name: 'Pledge results' });
  await expect(results.getByRole('heading', { level: 2 })).toHaveText(electionHeadings);
  await expect(results.getByText('Parliament 15 · 2022–2027 if it serves a full term')).toBeVisible();
  const statusLabels = ['Fulfilled', 'Partially fulfilled', 'In progress', 'Not started', 'Unfulfilled'];
  const manifestoSummary = (election: string, maker: string) => results.getByRole('region', { name: new RegExp(`^${election}`) })
    .getByRole('group', { name: new RegExp(`^${maker} ·`) });
  const statusSummary = (election: string, maker: string) => manifestoSummary(election, maker)
    .getByRole('list', { name: 'Pledges by status' }).getByRole('listitem');
  const expectedStatusTotals = (election: string, maker: string) => {
    const records = pledges.filter(pledge => pledge.election === election && pledge.pledgeMaker.name === maker);
    return statusLabels.flatMap(status => {
      const count = records.filter(pledge => pledge.status === status).length;
      const percent = new Intl.NumberFormat('en', { style: 'percent' });
      return count === 0 ? [] : [`${count} ${status} · ${percent.format(count / records.length)}`];
    });
  };
  for (const manifesto of new Set(pledges.map(pledge => `${pledge.election}:${pledge.pledgeMaker.name}`))) {
    const [election, maker] = manifesto.split(':');
    await expect(statusSummary(election, maker)).toHaveText(expectedStatusTotals(election, maker));
    const segments = manifestoSummary(election, maker).locator('.status-bar > span');
    const segmentStatuses = await segments.evaluateAll(elements => elements.map(element => element.getAttribute('data-status')));
    expect(segmentStatuses).toEqual(statusLabels.filter(status =>
      pledges.some(pledge => pledge.election === election && pledge.pledgeMaker.name === maker && pledge.status === status)));
  }
  const manifesto = results.getByRole('group', {
    name: `Pakatan Harapan · ${pledges.filter(pledge => pledge.election === 'GE15' && pledge.pledgedBy === 'ph').length} manifesto pledges`,
  });
  await expect(manifesto.locator('.status-bar > [data-status="Fulfilled"]')).toHaveCSS('background-color', 'rgb(30, 58, 138)');
  await expect(manifesto.locator('.status-bar > [data-status="In progress"]')).toHaveCSS('background-color', 'rgb(255, 204, 0)');
  const breakdown = manifesto.locator('.status-bar > span');
  const statusCounts = await breakdown.evaluateAll(segments =>
    segments.map(segment => Number((segment as HTMLElement).style.flexGrow)));
  expect(statusCounts.reduce((total, count) => total + count, 0))
    .toBe(pledges.filter(pledge => pledge.election === 'GE15' && pledge.pledgedBy === 'ph').length);
  await expect(manifesto.getByText('Delivery under the Unity Government')).toHaveCount(0);
  const padu = results.locator('#ge15-bn-enact-legal-protections-for-gig-workers');
  await expect(padu.locator('summary')).toContainText('Barisan Nasional');
  await expect(results.getByRole('region', { name: 'Government Operations', exact: true })
    .getByText('Restore the Parliamentary Service Act')).toBeVisible();

  const electionFilter = page.getByRole('combobox', { name: 'Election', exact: true });
  if (multipleElections) {
    await electionFilter.selectOption('GE15');
    await expect(results.getByRole('heading', { level: 2 })).toHaveText(['GE15 · 2022']);
  } else {
    await expect(electionFilter).toHaveCount(0);
  }
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('Fulfilled');
  await page.getByRole('searchbox', { name: 'Search pledges' }).fill('Restore the Parliamentary Service Act');
  await expect(page.getByText(/^Showing 1 of \d+ pledges$/)).toBeVisible();
  await expect(statusSummary('GE15', 'Pakatan Harapan')).toHaveText(expectedStatusTotals('GE15', 'Pakatan Harapan'));
  await expect(results.getByText('Restore the Parliamentary Service Act')).toBeVisible();
  await expect(results.getByRole('heading', { level: 3 })).toHaveText(['Government Operations']);

  const subsidyCard = page.locator('#ge15-introduce-a-subsidy-card-or-digital-wallet-for-farmers-to-buy-agricultural-inputs');
  await page.getByRole('searchbox', { name: 'Search pledges' }).fill('Introduce a subsidy card');
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('Not started');
  await expect(subsidyCard.locator('summary').getByText('Not started', { exact: true })).toBeVisible();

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

test('shows the festive food pledge in progress and documents each completed period', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('combobox', { name: 'Status', exact: true }).getByRole('option', { name: 'Recurring' })).toHaveCount(0);
  const pledge = page.locator('#ge15-coordinate-with-suppliers-to-prevent-food-shortages-including-during-festive-seasons');
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('In progress');
  await expect(pledge.locator('summary').getByText('In progress', { exact: true })).toBeVisible();
  const rowStatus = pledge.locator('summary .pledge-status');
  await expect(rowStatus).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  expect(await rowStatus.evaluate(label => getComputedStyle(label, '::before').backgroundColor)).toBe('rgb(255, 204, 0)');
  await expect(pledge.locator('summary').getByText('Recurring pledge', { exact: true })).toHaveCount(0);
  await pledge.locator(':scope > summary').click();
  await expect(pledge.getByText('Assessed through Deepavali 2026')).toHaveCount(0);
  const timeline = pledge.getByRole('region', { name: 'Timeline' });
  await expect(timeline.locator('.timeline')).toHaveCount(1);
  await expect(timeline.getByRole('heading')).toHaveText(['Timeline']);
  await expect(timeline.locator('.timeline-period > p')).toHaveCount(20);
  await expect(timeline.getByText(/Kaamatan and Gawai 2026/)).toHaveCount(1);
  await expect(timeline.locator('details, summary')).toHaveCount(0);
  const aidilfitri = timeline.getByRole('listitem').filter({ hasText: 'Aidilfitri 2025' });
  await expect(aidilfitri).toContainText('Egg supplies were reported adequate during Aidilfitri 2025');
  await expect(aidilfitri).toContainText('a shortage of local white rice');
  await expect(aidilfitri.locator('.timeline-date')).toHaveText('30 Apr 2025');
  await expect(aidilfitri.locator('.timeline-date + .timeline-status')).toHaveText('In progress');
  await expect(aidilfitri.locator('.timeline-status')).toHaveCSS('color', 'rgb(147, 91, 0)');
  await expect(aidilfitri.locator('.timeline-status')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(aidilfitri).toHaveCSS('--timeline-status-color', '#935b00');
  expect(await aidilfitri.evaluate(entry => getComputedStyle(entry, '::before').backgroundColor)).toBe('rgb(255, 204, 0)');
  await expect(timeline.getByText('Tracker assessment', { exact: true })).toHaveCount(0);
  await expect(timeline.getByText('2 Mar 2025', { exact: true })).toBeVisible();
  await expect(timeline.getByText('4 Sep 2025', { exact: true })).toBeVisible();
  await expect(aidilfitri.getByRole('link', { name: /egg supply and subsidies/ })).toBeVisible();
  const christmas = timeline.getByRole('listitem').filter({ hasText: 'Christmas 2022' });
  await expect(christmas).toContainText('1,220 of 4,732 premises');
  await expect(christmas).toContainText('zero complaints');
});

test('filters by CAP topic or subtopic and preserves the filter on reload', async ({ page }) => {
  await page.goto('/');
  const agriculture = page.getByRole('region', { name: 'Agriculture', exact: true });
  const subsidyHeading = page.getByRole('heading', { name: 'Subsidies to Farmers', exact: true, level: 4 });
  const subsidies = agriculture.locator('.pledge-subtopic').filter({ has: subsidyHeading });
  const paddy = page.locator('#ge15-raise-the-paddy-price-subsidy-from-rm360-to-rm500-per-tonne');
  const landAccess = page.locator('#ge15-help-farmers-access-land-for-crops-and-livestock-through-the-national-land-council');
  await expect(subsidies).toBeVisible();
  await expect(subsidies.locator(paddy)).toBeVisible();
  const firstSubtopic = agriculture.locator(':scope > h3 + .pledge-subtopic');
  await expect(firstSubtopic.getByRole('heading', { name: 'Other', exact: true, level: 4 })).toBeVisible();
  await expect(firstSubtopic.locator(landAccess)).toBeVisible();
  const trade = agriculture.getByRole('heading', { name: 'Trade', exact: true, level: 4 });
  await expect(trade).toBeVisible();
  const immigration = pledges.filter(pledge => pledge.cap.majorCode === '09');
  const inProgress = immigration.filter(pledge => pledge.status === 'In progress').length;
  const topic = page.getByRole('combobox', { name: 'Topic' });
  await topic.selectOption('09');
  await expect(topic.locator('option:checked')).toHaveText(`All Immigration (${immigration.length})`);
  await expect(page.locator('#count')).toHaveText(`Showing ${immigration.length} of ${pledges.length} pledges`);
  await expect(page.locator('.pledge-topic:visible > h3')).toHaveText(['Immigration']);
  await expect(page.getByRole('region', { name: 'Immigration', exact: true }).getByRole('heading', { level: 4 })).toHaveCount(0);
  await expect(subsidies).toBeHidden();
  const pledge = page.locator('#ge15-give-malaysian-mothers-the-same-citizenship-rights-as-fathers-for-children-born-abroad');
  await expect(pledge).toBeVisible();
  await topic.selectOption('900');
  await expect(page).toHaveURL(/topic=900/);
  await page.reload();
  await expect(topic).toHaveValue('900');
  await page.getByRole('combobox', { name: 'Status' }).selectOption('In progress');
  await expect(pledge).toBeVisible();
  await expect(page.locator('#count')).toHaveText(`Showing ${inProgress} of ${pledges.length} pledges`);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(topic).toHaveValue('');
  await expect(page).not.toHaveURL(/topic=/);
  await topic.selectOption('402');
  await expect(page.locator('.pledge-topic:visible > h3')).toHaveText(['Agriculture']);
  await expect(subsidies).toBeVisible();
  await expect(paddy).toBeVisible();
  await expect(landAccess).toBeHidden();
  await expect(firstSubtopic).toBeHidden();
  await expect(trade).toBeHidden();
  await expect(page.locator('#ge15-expand-the-young-agropreneur-programme-and-help-young-people-find-roles-in-modern-farming')).toBeHidden();
});

test('jumps to visible topics with the desktop sidebar and mobile menu', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Contents' });
  const results = page.getByRole('region', { name: 'Pledge results' });
  const resultsBounds = (await results.boundingBox())!;
  const navBounds = (await nav.boundingBox())!;
  expect(Math.abs(resultsBounds.x + resultsBounds.width / 2 - page.viewportSize()!.width / 2)).toBeLessThan(1);
  expect(navBounds.x + navBounds.width).toBeLessThan(resultsBounds.x);
  const education = page.getByRole('heading', { name: 'Education', level: 3, exact: true });
  const electionLink = nav.getByRole('link', { name: 'GE15 · 2022', exact: true });
  await expect(electionLink).toHaveAttribute('href', '#ge15');
  await expect(nav.locator('.topic-navigation-links > li').filter({
    has: page.getByRole('link', { name: 'GE15 · 2022', exact: true }),
  })
    .getByRole('link', { name: 'Education', exact: true })).toBeVisible();
  await nav.getByRole('link', { name: 'Education', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#topic-ge15-06$/);
  await expect(education).toBeInViewport();
  await expect(education).toBeFocused();
  await expect(nav.getByRole('link', { name: 'Education', exact: true })).toHaveAttribute('aria-current', 'location');
  await page.getByRole('heading', { name: 'Health', level: 3, exact: true })
    .evaluate(heading => heading.scrollIntoView());
  await expect(nav.getByRole('link', { name: 'Health', exact: true })).toHaveAttribute('aria-current', 'location');
  await electionLink.click();
  await expect(page).toHaveURL(/#ge15$/);
  await expect(page.getByRole('heading', { name: 'GE15 · 2022', exact: true })).toBeFocused();

  await page.getByRole('combobox', { name: 'Topic' }).selectOption('06');
  await expect(nav).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear filters' }).click();

  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(nav.locator('details')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 700 });
  const menu = nav.locator('details');
  await expect(menu).toBeVisible();
  await expect(menu.locator('summary')).toHaveText('Contents');
  await expect(menu).not.toHaveAttribute('open', '');
  await menu.locator('summary').click();
  await menu.getByRole('link', { name: 'Health', exact: true }).click();
  await expect(menu).not.toHaveAttribute('open', '');
  await expect(page).toHaveURL(/#topic-ge15-03$/);
  const health = page.getByRole('heading', { name: 'Health', level: 3, exact: true });
  await expect(health).toBeInViewport();
  await expect(health).toBeFocused();
});

test('restores filters and the most recently opened pledge from a shared URL', async ({ page, context }) => {
  await page.goto('/');
  const firstId = 'ge15-restore-the-parliamentary-service-act';
  const lastId = 'ge15-establish-a-malaysian-media-council';
  const search = page.getByRole('searchbox');
  const status = page.getByRole('combobox', { name: 'Status' });
  await search.fill('act');
  await status.selectOption('Fulfilled');
  await page.locator(`#${firstId} summary`).click();
  await search.fill('');
  await page.locator(`#${lastId} summary`).click();
  await search.fill('malaysian');
  if (multipleElections) await page.getByRole('combobox', { name: 'Election' }).selectOption('GE15');
  await expect(page).toHaveURL(new RegExp(`#${lastId}$`));
  const url = page.url();
  const shared = await context.newPage();
  await shared.goto(url);
  await expect(shared.locator(`#${lastId}`)).toHaveAttribute('open', '');
  await expect(shared.locator(`#${firstId}`)).not.toHaveAttribute('open');
  await page.reload();
  await expect(search).toHaveValue('malaysian');
  await expect(status).toHaveValue('Fulfilled');
  if (multipleElections) await expect(page.getByRole('combobox', { name: 'Election' })).toHaveValue('GE15');
  await expect(page.locator(`#${lastId}`)).toBeInViewport();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page).toHaveURL(new RegExp(`/#${lastId}$`));
  await expect(page.locator(`#${lastId}`)).toHaveAttribute('open', '');
  await page.locator(`#${lastId} summary`).click();
  expect(new URL(page.url()).hash).toBe('');
});

test('opens the evidence timeline and links to public sources', async ({ page }) => {
  await page.goto('/');
  const pledge = page.locator('details').filter({ hasText: 'Restore the Parliamentary Service Act' });
  await expect(pledge.getByRole('heading', { name: 'Timeline' })).toBeHidden();
  await pledge.getByText('Restore the Parliamentary Service Act', { exact: true }).click();
  await expect(pledge.getByRole('heading', { name: 'Timeline' })).toBeVisible();
  const entries = pledge.getByRole('listitem');
  await expect(entries.locator('.timeline-date')).toHaveText([
    '2 Nov 2026', '1 Oct 2026', '20 Mar 2025', '20 Jun 2024', '23 Mar 2023', '24 Nov 2022', '2 Nov 2022',
  ]);
  await expect(entries.last().locator('time')).toHaveAttribute('datetime', '2022-11-02');
  await expect(entries.last()).toContainText('Pledged in the manifesto');
  const takingOffice = entries.filter({ hasText: 'Unity Government took office' });
  await expect(takingOffice.locator('time')).toHaveAttribute('datetime', '2022-11-24');
  const commencement = pledge.getByRole('listitem').filter({ hasText: '1 Oct 2026' });
  await expect(commencement.locator('.timeline-date')).toHaveText('1 Oct 2026');
  await expect(commencement.getByRole('paragraph')).toHaveText('The Act took effect.');
  await expect(commencement).toHaveAttribute('data-status', 'Fulfilled');
  await expect(commencement.locator('.timeline-date + .timeline-status').getByText('Fulfilled', { exact: true })).toBeVisible();
  await expect(commencement).toHaveCSS('--timeline-status-color', '#172554');
  await expect(entries.first().locator('.timeline-status')).toHaveCount(0);
  await expect(pledge.getByRole('link', { name: 'Democratic reform, p. 42 (English)' }))
    .toHaveAttribute('hreflang', 'en');
  await expect(commencement.getByRole('link', { name: 'Bernama report (English)' })).toBeVisible();
  await expect(entries.first().getByRole('link', { name: 'Dewan Rakyat Hansard' }))
    .toHaveAttribute('href', 'https://hansard.parlimen.gov.my/hansard/dewan-rakyat/2026-11-02');
});

test('renders pledge citations as links and opens manifesto and evidence destinations', async ({ page }) => {
  await page.goto('/');
  const linksByPledge = await page.locator('.pledge-group-list > details').evaluateAll(rows =>
    Object.fromEntries(rows.map(row => [row.id, Array.from(row.querySelectorAll('a[href]'), link =>
      link.getAttribute('href'))])),
  );
  for (const pledge of pledges) {
    const sourceLanguage = pledge.sources.some(source => source.language === 'en') ? 'en' : pledge.sources[0].language;
    const manifestoUrls = pledge.sources.filter(source => source.language === sourceLanguage).map(source => source.url);
    const evidenceUrls = Array.from(pledge.detail.matchAll(/\]\((https:\/\/[^\s)]+)\)/g), match => match[1]);
    const supportingUrls = [
      pledge.manifesto?.government?.sourceUrl,
      pledge.coalitionContext?.source,
      ...(pledge.recurringReview?.periods.map(period => period.source) ?? []),
    ].filter(Boolean);
    const expected = [...new Set([...manifestoUrls, ...evidenceUrls, ...supportingUrls])];
    expect(linksByPledge[pledge.id], pledge.id).toEqual(expect.arrayContaining(expected));
  }

  const pledge = page.locator('#ge15-bn-enact-legal-protections-for-gig-workers');
  await pledge.locator('summary').click();
  const timeline = pledge.getByRole('region', { name: 'Timeline' });
  for (const name of ['PADU · Offer 45 (Malay)', 'Federal Gazette · P.U. (B) 122/2026']) {
    const link = timeline.getByRole('link', { name, exact: true });
    const href = await link.getAttribute('href');
    expect(href).toMatch(/^https:\/\//);
    const destination = new URL(href!);
    destination.hash = '';
    await page.route(url => url.href === destination.href, route =>
      route.fulfill({ contentType: 'text/html', body: '<p>Source destination</p>' }),
    );
    await link.click();
    await expect(page).toHaveURL(href!);
    await page.goBack();
  }
});

test('sorts pre-election evidence and dated milestones in one timeline', async ({ page }) => {
  const id = 'ge15-introduce-a-subsidy-card-or-digital-wallet-for-farmers-to-buy-agricultural-inputs';
  await page.goto(`/#${id}`);
  const timeline = page.locator(`#${id}`).getByRole('region', { name: 'Timeline' });
  await expect(timeline.locator('.timeline-date')).toHaveText([
    '30 Nov 2026', '29 Jan 2026', '13 Feb 2025', '11 Mar 2024', '2023', '24 Nov 2022', '2 Nov 2022', '2021',
  ]);
  const annualCheck = timeline.getByRole('listitem').filter({ hasText: 'No relevant update found.' });
  await expect(annualCheck.locator('.timeline-date')).toHaveText('2023');
  await expect(annualCheck.getByRole('link', { name: /KADA 2023 annual report/ })).toBeVisible();
  await expect(timeline.locator('.timeline-status')).toHaveCount(0);
});

test('shows the current rating on the evidence date when the timeline has a matching milestone', async ({ page }) => {
  const id = 'ge15-introduce-a-political-financing-law';
  await page.goto(`/#${id}`);
  const timeline = page.locator(`#${id}`).getByRole('region', { name: 'Timeline' });
  const milestone = timeline.getByRole('listitem').filter({ hasText: 'Cabinet memorandum' });
  await expect(milestone.locator('.timeline-date')).toHaveText('1 Dec 2026');
  await expect(milestone.locator('.timeline-date + .timeline-status')).toHaveText('In progress');
  await expect(timeline.getByText('Tracker assessment')).toHaveCount(0);
  await expect(timeline.locator('.timeline-status')).toHaveCount(1);
  await expect(timeline.locator('[data-slot="badge"]')).toHaveCount(0);
});

test('shows only rated pledges and handles old awaiting-review links', async ({ page }) => {
  const draftId = [...draftPledgeIds][0];
  await page.goto(`/?status=Awaiting+review${draftId ? `#${draftId}` : ''}`);
  await expect(page.getByRole('combobox', { name: 'Status', exact: true })).toHaveValue('');
  await expect(page.getByRole('option', { name: 'Awaiting review' })).toHaveCount(0);
  await expect(page.locator('details > summary [data-status]')).toHaveCount(pledges.length);
  if (draftId) await expect(page.locator(`#${draftId}`)).toHaveCount(0);
});

test('shows the rating and the delivery date in the timeline', async ({ page }) => {
  await page.goto('/#ge15-amend-section-309-of-the-penal-code-to-decriminalise-suicide-attempts');
  const pledge = page.locator('#ge15-amend-section-309-of-the-penal-code-to-decriminalise-suicide-attempts');
  await expect(pledge.getByRole('term').filter({ hasText: 'Why they pledged it' })).toBeVisible();
  await expect(pledge.getByText(/community support instead of facing criminal punishment/)).toBeVisible();
  await expect(pledge.getByRole('term').filter({ hasText: 'What counts as delivery' })).toBeVisible();
  await expect(pledge.locator('summary').getByText('Fulfilled', { exact: true })).toBeVisible();
  await expect(pledge.locator('summary')).not.toContainText('Assessed as of');
  await expect(pledge.getByRole('region', { name: 'Timeline' }).getByText('10 Sep 2025')).toBeVisible();
  await expect(pledge.getByText('Why this rating?')).toHaveCount(0);

  await page.locator('#ge15-enact-a-government-procurement-act summary').click();
  const procurement = page.locator('#ge15-enact-a-government-procurement-act');
  await expect(procurement.getByText('Why this rating?')).toHaveCount(0);
  await expect(procurement.getByRole('region', { name: 'Timeline' })
    .getByText(/fulfilling the pledge to enact the law/)).toBeVisible();
});

test('shows differing manifesto wording alongside the English edition', async ({ page }) => {
  await page.goto('/');
  const pledge = page.locator('details').filter({ hasText: 'Provide free breakfast to all school students' });
  await pledge.locator('summary').click();
  await expect(pledge.getByText(/describes expanded targeted provision/)).toBeVisible();
  await expect(pledge.getByRole('link', { name: 'Education reform, p. 53 (English)' })).toBeVisible();
  await expect(pledge.getByRole('link', { name: 'Malay edition, p. 13' })).toBeVisible();
});

test('can reach the filters and open a pledge with the keyboard', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('searchbox', { name: 'Search pledges' });
  // Start after any language links in the header.
  await search.focus();
  await page.keyboard.type('Restore the Parliamentary Service Act');
  await expect(page.getByText(/^Showing 1 of \d+ pledges$/)).toBeVisible();
  await page.keyboard.press('Tab');
  if (multipleElections) {
    await expect(page.getByRole('combobox', { name: 'Election' })).toBeFocused();
    await page.keyboard.press('Tab');
  }
  if (multipleParties) {
    await expect(page.getByRole('combobox', { name: 'Party or coalition' })).toBeFocused();
    await page.keyboard.press('Tab');
  }
  await expect(page.getByRole('combobox', { name: 'Topic' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('combobox', { name: 'Status' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Clear filters' })).toBeFocused();
  await page.keyboard.press('Tab');
  const pledge = page.locator('details').filter({ hasText: 'Restore the Parliamentary Service Act' });
  await expect(pledge.locator('summary')).toBeFocused();
  await expect(pledge.locator('summary:focus-visible')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(pledge.getByRole('heading', { name: 'Timeline' })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(pledge.getByRole('link', { name: 'Source', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(pledge.getByRole('listitem').first().getByRole('link', { name: 'Dewan Rakyat Hansard' })).toBeFocused();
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
  await expect(page.getByRole('banner').getByRole('link', { name: 'OpenManifesto' })).toHaveAttribute('href', '/');
  await expect(page.getByRole('main').getByRole('heading', { level: 1, name: 'How we rate pledges' })).toBeVisible();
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
    await expect(controls).toHaveCount(3 + Number(multipleElections) + Number(multipleParties));
    for (const control of await controls.all()) {
      const bounds = await control.boundingBox();
      expect(bounds?.width).toBeGreaterThanOrEqual(44);
      expect(bounds?.height).toBeGreaterThanOrEqual(44);
    }
    await page.locator('summary').filter({ hasText: 'Restore the Parliamentary Service Act' }).tap();
    await expect(page.getByRole('heading', { name: 'Timeline' })).toBeVisible();
    const source = page.getByRole('region', { name: 'Timeline' })
      .getByRole('link', { name: 'Bernama report (English)' });
    expect((await source.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
});
