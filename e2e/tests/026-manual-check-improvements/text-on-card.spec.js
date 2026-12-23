import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createCourse } from '../../helpers/course.js';
import { createTracker } from '../../helpers/org-api.js';
import { card, openLibraryAs, uploadVideos } from '../../helpers/video-upload.js';

// Spec 026, US2: teksten aanpassen op een video- en een cursuskaart.

const t = createTracker();
test.afterEach(() => t.cleanup());

const OFFLINE = 'Niet opgeslagen: er is geen internetverbinding. Probeer het opnieuw als je weer verbinding hebt.';
const NOTHING = 'rgba(0, 0, 0, 0)';
const looks = (locator) =>
  locator.evaluateAll((all) =>
    all.map((el) => {
      const { backgroundColor, outlineStyle } = getComputedStyle(el);
      return `${backgroundColor} ${outlineStyle}`;
    }),
  );
/** Geen enkele tekst op een kaart heeft een vlak of een focuslijn. */
const expectNothingMarked = async (page) => expect(new Set(await looks(page.locator('.opener')))).toEqual(new Set([`${NOTHING} none`]));
const centre = async (locator) => {
  const { x, y, width, height } = await locator.boundingBox();
  return [x + Math.min(20, width / 2), y + height / 2];
};

test('na Enter is op de videokaarten niets gemarkeerd, en Tab gaat verder vanaf dezelfde kaart', async ({ browser }) => {
  test.setTimeout(120_000);
  const org = await t.organisation({ name: uniqueName('E2E-026-enter') });
  const page = await openLibraryAs(t, browser, org);
  await uploadVideos(page, [
    { file: 'valid-512x256.mp4', name: 'Aap' },
    { file: 'valid-silent-1024x512.mp4', name: 'Beer' },
  ]);
  await page.locator('[data-test="ownership-own"]').click(); // zonder publieke video's van andere tests
  const names = page.locator('[data-test="video"] [data-test="name"]');
  const title = (name) => card(page, name).locator('[data-test="edit-name"]');

  for (const [from, to, order, held] of [
    ['Aap', 'Zebra', ['Beer', 'Zebra'], false],
    ['Beer', 'Zwaan', ['Zebra', 'Zwaan'], true],
  ]) {
    // De muis blijft op de titel staan; de kaart verhuist, dus daarna ligt er een andere titel onder.
    const [x, y] = await centre(title(from));
    await page.mouse.move(x - 2, y);
    await page.mouse.move(x, y);
    expect((await looks(title(from)))[0]).not.toContain(NOTHING);
    await page.mouse.click(x, y);
    await page.locator('[data-test="name-input"]').fill(to);
    await page.keyboard.down('Enter');
    if (held) for (let i = 0; i < 3; i++) await page.keyboard.down('Enter'); // herhalingen van dezelfde toets
    await page.keyboard.up('Enter');
    await expect(names).toHaveText(order);
    await expect(page.locator('[data-test="name-input"]')).toHaveCount(0);
    await expect(title(to)).toBeFocused();
    expect(await page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.closest('.opener')?.textContent.trim(), [x, y])).toBe(order[0]);
    await expectNothingMarked(page);

    // Tab en Shift+Tab gaan verder vanaf deze kaart, met een zichtbare focuslijn.
    await page.keyboard.press('Tab');
    const availability = card(page, to).locator('[data-test="availability-button"]');
    await expect(availability).toBeFocused();
    await expect(availability).toHaveCSS('outline-style', 'solid');
    await page.keyboard.press('Shift+Tab');
    await expect(title(to)).toBeFocused();
    await expect(title(to)).toHaveCSS('outline-style', 'solid');
    await title(to).blur();
  }
});

test('bewegen met de muis markeert weer, en een lege titel komt stil terug', async ({ browser }) => {
  test.setTimeout(90_000);
  const org = await t.organisation({ name: uniqueName('E2E-026-muis') });
  await createCourse(await t.login(org.loginCode), { name: 'Cursus een' });
  const page = await t.pageAs(browser, org.loginCode);
  await page.goto('/course-library?tab=mine');
  const title = page.locator('li.row [data-test="edit-name"]');
  const [x, y] = await centre(title);
  await page.mouse.click(x, y);
  await page.locator('[data-test="name-input"]').fill('Cursus twee');
  await page.keyboard.press('Enter');
  await expect(title).toHaveText('Cursus twee');
  await expect(title).toBeFocused();
  await expectNothingMarked(page);
  // Ook de rand om de hele kaart is er niet.
  await expect(page.locator('.course-card')).toHaveCSS('outline-style', 'none');
  await page.mouse.move(x + 3, y);
  await page.mouse.move(x + 6, y);
  await expect.poll(async () => (await looks(title))[0]).not.toContain(NOTHING);

  await title.click();
  await page.locator('[data-test="name-input"]').fill('   ');
  await page.keyboard.press('Enter');
  await expect(title).toHaveText('Cursus twee');
  await expect(page.locator('[data-test="text-problem"]')).toHaveCount(0);
  await expectNothingMarked(page);

  // Nergens een potlood, ook niet bij aanwijzen en focus.
  await title.hover();
  await title.focus();
  await expect(page.locator('.opener svg')).toHaveCount(0);
});

test('zonder netwerk zegt de kaart dat, bij een andere fout niet', async ({ browser }) => {
  test.setTimeout(90_000);
  const org = await t.organisation({ name: uniqueName('E2E-026-netwerk') });
  await createCourse(await t.login(org.loginCode), { name: 'Cursus een' });
  const page = await openLibraryAs(t, browser, org);
  await uploadVideos(page, [{ file: 'valid-512x256.mp4', name: 'Aap' }]);

  for (const [path, change] of [['/videos', 'video'], ['/course-library?tab=mine', 'cursus']]) {
    await page.goto(path);
    if (change === 'video') await page.locator('[data-test="ownership-own"]').click();
    const title = page.locator('[data-test="edit-name"]');
    await expect(title).toHaveCount(1);
    const error = page.locator('[data-test="save-error"]');

    await page.context().setOffline(true);
    await title.click();
    await page.locator('[data-test="name-input"]').fill(`Nieuwe ${change}`);
    await page.keyboard.press('Enter');
    await expect(error).toHaveText(OFFLINE);
    await expect(page.locator('[data-test="name-input"]')).toHaveValue(`Nieuwe ${change}`);
    await page.context().setOffline(false);
    // De nieuwe naam staat er al tijdens het bewaren, dus wachten op de server.
    const saved = page.waitForResponse((r) => ['PATCH', 'PUT'].includes(r.request().method()) && r.ok());
    await page.locator('[data-test="save-retry"]').click();
    await saved;
    await expect(title).toHaveText(`Nieuwe ${change}`);
    await expect(error).toHaveCount(0);

    await page.route('**/api/organisation/**', (route) =>
      ['PATCH', 'PUT'].includes(route.request().method())
        ? route.fulfill({ status: 500, json: { error: { code: 'internal', message: 'x' } } })
        : route.continue(),
    );
    await title.click();
    await page.locator('[data-test="name-input"]').fill('Mislukt');
    await page.keyboard.press('Enter');
    await expect(error).toHaveText('Niet opgeslagen. Probeer het opnieuw.');
    await page.locator('[data-test="save-cancel"]').click();
    await page.unroute('**/api/organisation/**');
  }
});
