import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { card, editOnCard, expectAvailability, openLibraryAs, pickOnCard, uploadVideos } from '../../helpers/video-upload.js';
import { insideScreen } from './helpers.js';

// Spec 023, US3: een video aanpassen op de kaart.

const t = createTracker();
test.afterEach(() => t.cleanup());

const saved = (page, name, field) => expect(card(page, name).locator(`.${field} [data-test="save-state"]`)).toHaveText('Opgeslagen');
const videosOf = async (page) => (await (await page.request.get('/api/organisation/videos')).json()).videos.filter((v) => v.owner.isOwn);

/** Organisatie A met deze video's: [{ file, name, visibility }]. */
async function library(browser, tag, videos) {
  const org = await t.organisation({ name: uniqueName(`E2E-023-${tag}`) });
  const page = await openLibraryAs(t, browser, org);
  await uploadVideos(page, videos);
  return { org, page };
}

test('naam, beschrijving en beschikbaarheid staan er na verversen nog', async ({ browser }) => {
  test.setTimeout(90_000);
  const other = await t.organisation({ name: uniqueName('E2E-023-ander') });
  const { page } = await library(browser, 'bewaren', [{ file: 'valid-512x256.mp4', name: 'Oude naam' }]);

  await editOnCard(page, 'Oude naam', 'name', 'Nieuwe naam');
  await saved(page, 'Nieuwe naam', 'name');
  await editOnCard(page, 'Nieuwe naam', 'description', 'Regel een\nRegel twee');
  await saved(page, 'Nieuwe naam', 'description');
  await pickOnCard(page, 'Nieuwe naam', 'public'); // ruimer: zonder vraag
  await expectAvailability(page, 'Nieuwe naam', 'Publiek');
  await expect(card(page, 'Nieuwe naam').locator('[data-test="availability-button"]')).toHaveText('Publiek'); // spec 027
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Niemand gebruikt de video in een cursus, dus beperken vraagt niets (spec 026).
  await pickOnCard(page, 'Nieuwe naam', 'selective');
  const dialog = page.getByRole('dialog', { name: 'Organisaties kiezen' });
  await expect(dialog).toContainText('Jouw eigen organisatie houdt altijd toegang.');
  await dialog.getByLabel(other.name, { exact: true }).check();
  await dialog.locator('[data-test="availability-save"]').click();
  await expectAvailability(page, 'Nieuwe naam', 'Selectief');

  await page.reload();
  await expect.poll(() => card(page, 'Nieuwe naam').locator('[data-test="description"]').evaluate((el) => el.textContent)).toBe('Regel een\nRegel twee');
  await expectAvailability(page, 'Nieuwe naam', 'Selectief');
});

test('een lege naam komt stil terug (spec 026), en na een fout blijft de tekst staan', async ({ browser }) => {
  test.setTimeout(60_000);
  const { page } = await library(browser, 'fouten', [{ file: 'valid-512x256.mp4', name: 'Blijft' }]);
  await editOnCard(page, 'Blijft', 'name', '   ');
  await expect(card(page, 'Blijft').locator('[data-test="name"]')).toHaveText('Blijft');
  await expect(card(page, 'Blijft').locator('[data-test="text-problem"]')).toHaveCount(0);

  await page.route('**/api/organisation/videos/*', (route) => (route.request().method() === 'PATCH' ? route.abort() : route.continue()));
  await editOnCard(page, 'Blijft', 'description', 'Niet kwijtraken');
  await expect(card(page, 'Blijft').locator('[data-test="save-error"]')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('[data-test="description-input"]')).toHaveValue('Niet kwijtraken');
  await page.unroute('**/api/organisation/videos/*');
  await page.locator('[data-test="save-retry"]').click();
  await expect(card(page, 'Blijft').locator('[data-test="description"]')).toHaveText('Niet kwijtraken');
  // De card toont de tekst al vóór het bewaren klaar is.
  await expect.poll(async () => (await videosOf(page))[0]).toMatchObject({ name: 'Blijft', description: 'Niet kwijtraken' });
});

test('kaarten in een rij zijn even hoog, ook tijdens het aanpassen, en niets valt buiten beeld', async ({ browser }) => {
  test.setTimeout(120_000);
  const { page } = await library(browser, 'hoogte', [
    { file: 'valid-512x256.mp4', name: 'A eerste' },
    { file: 'valid-silent-1024x512.mp4', name: 'B tweede' },
    { file: 'valid-opus-audio-512x256.mp4', name: 'C derde' },
  ]);
  const [a, b] = await videosOf(page).then((videos) => ['A eerste', 'B tweede'].map((name) => videos.find((v) => v.name === name)));
  const longest = `A ${'lange naam met woorden '.repeat(11)}`.slice(0, 254).trim() + 'X';
  await page.request.patch(`/api/organisation/videos/${a.id}`, { data: { name: longest, description: 'Een lange beschrijving. '.repeat(40) } });
  await page.request.patch(`/api/organisation/videos/${b.id}`, { data: { name: 'B' + 'x'.repeat(254) } });

  for (const width of [1280, 1024, 800]) {
    await page.setViewportSize({ width, height: 800 });
    await page.reload();
    await page.locator('[data-test="ownership-own"]').click(); // zonder publieke video's van andere tests
    const cards = page.locator('[data-test="video"]');
    await expect(cards).toHaveCount(3);
    const boxes = () => cards.evaluateAll((all) => all.map((el) => { const { x, y, height } = el.getBoundingClientRect(); return [x, y + window.scrollY, height].map(Math.round); }));
    const before = await boxes();
    expect(new Set(before.map(([, , height]) => height)).size, `${width} px`).toBe(1);

    // Bij het aanpassen is de hele tekst te zien en verschuift er niets.
    await cards.first().locator('[data-test="edit-name"]').click();
    const input = page.locator('[data-test="name-input"]');
    await expect(input).toHaveValue(longest);
    expect(await input.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
    expect(await boxes()).toEqual(before);
    await page.keyboard.press('Escape');

    // Het keuzemenu van de laatste kaart in de rij blijft in beeld.
    for (const one of await cards.all()) {
      await one.locator('[data-test="availability-button"]').click();
      expect(await insideScreen(page, one.getByRole('menu')), `${width} px`).toBe(true);
      await page.keyboard.press('Escape');
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // Naast de knop met tekst is "Eigen" helemaal te lezen (spec 027), ook met een breed lettertype zoals op Linux.
    const readable = () => page.locator('[data-test="owner"] .text').evaluateAll((all) => all.every((el) => el.scrollWidth <= el.clientWidth));
    expect(await readable(), `${width} px`).toBe(true);
    await page.addStyleTag({ content: ":root { --font: Verdana, 'DejaVu Sans', sans-serif; }" });
    expect(await readable(), `${width} px, breed lettertype`).toBe(true);
  }
});

test('alleen het toetsenbord: de focus gaat mee als de kaart verhuist, en na verwijderen naar de kaart ernaast', async ({ browser }) => {
  test.setTimeout(90_000);
  const { page } = await library(browser, 'toetsen', [
    { file: 'valid-512x256.mp4', name: 'Aap' },
    { file: 'valid-silent-1024x512.mp4', name: 'Beer' },
  ]);
  const names = page.locator('[data-test="video"] [data-test="name"]');
  await page.locator('[data-test="ownership-own"]').click(); // zonder publieke video's van andere tests
  await card(page, 'Aap').locator('[data-test="edit-name"]').focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('Zebra');
  await page.keyboard.press('Enter');
  await expect(names).toHaveText(['Beer', 'Zebra']);
  await expect(card(page, 'Zebra').locator('[data-test="edit-name"]')).toBeFocused();

  // Escape zet de oude naam terug.
  await page.keyboard.press('Enter');
  await page.keyboard.type(' anders');
  await page.keyboard.press('Escape');
  await expect(names).toHaveText(['Beer', 'Zebra']);

  await page.keyboard.press('Tab');
  await expect(card(page, 'Zebra').locator('[data-test="availability-button"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowUp'); // van Privé rond naar Publiek
  await page.keyboard.press('Enter');
  await expectAvailability(page, 'Zebra', 'Publiek');

  await card(page, 'Zebra').locator('[data-test="delete"]').focus();
  await page.keyboard.press('Enter');
  const confirm = page.getByRole('alertdialog');
  await expect(confirm).toContainText('Zebra');
  await confirm.getByRole('button', { name: 'Verwijderen' }).focus();
  await page.keyboard.press('Enter');
  await expect(names).toHaveText(['Beer']);
  await expect.poll(() => card(page, 'Beer').evaluate((el) => el.contains(document.activeElement))).toBe(true);
});

test('een andere organisatie kan niets aanpassen, ook niet via de API', async ({ browser }) => {
  test.setTimeout(120_000);
  const visible = uniqueName('023 publiek');
  const hidden = uniqueName('023 privé');
  const { page } = await library(browser, 'eigenaar', [
    { file: 'valid-512x256.mp4', name: visible, visibility: 'public', description: 'Een lange beschrijving van de eigenaar. '.repeat(20) },
    { file: 'valid-silent-1024x512.mp4', name: hidden },
  ]);
  const videos = await videosOf(page);
  const id = (name) => videos.find((v) => v.name === name).id;

  const other = await t.organisation({ name: uniqueName('E2E-023-kijker') });
  const pageB = await openLibraryAs(t, browser, other);
  const shown = card(pageB, visible);
  await expect(shown).toBeVisible();
  for (const name of ['edit-name', 'edit-description', 'availability-button', 'delete']) await expect(shown.locator(`[data-test="${name}"]`)).toHaveCount(0);
  // De hele beschrijving is wel te lezen.
  await shown.locator('.description [data-test="show-full"]').click();
  await expect(shown.locator('[data-test="full-text"]')).toBeVisible();

  const api = await t.login(other.loginCode);
  for (const [name, status] of [[visible, 403], [hidden, 404]]) {
    for (const data of [{ name: 'Gekaapt' }, { description: 'Gekaapt' }, { visibility: 'private' }]) {
      expect((await api.patch(`/api/organisation/videos/${id(name)}`, { data })).status(), `${name} ${JSON.stringify(data)}`).toBe(status);
    }
    expect((await api.delete(`/api/organisation/videos/${id(name)}`)).status()).toBe(status);
  }
  expect((await videosOf(page)).map((v) => v.name).sort()).toEqual([visible, hidden].sort());
});
