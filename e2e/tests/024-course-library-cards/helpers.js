// Hulpfuncties voor de tests van spec 024 (duidelijk overnemen, beschikbaarheid op de card).
import { expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createCompleteCourse } from '../../helpers/course.js';
import { shareCourse } from '../../helpers/sharing.js';

/** Een cursus die een nieuwe organisatie met iedereen deelt, en organisatie B (met API) die hem nog niet heeft. */
export async function sharedWithB(t, browser, tag) {
  const shared = await createCompleteCourse(t, browser, `024-${tag}`);
  await shareCourse(shared.api, shared.course.id, { visibility: 'public' });
  const b = await t.organisation({ name: uniqueName(`E2E-024-${tag}-B`) });
  return { shared, b, api: await t.login(b.loginCode) };
}

/** De card van een eigen cursus in "Mijn cursussen". */
export const ownCard = (page, name) => page.locator('li.row').filter({ hasText: name });

/** De knop met de beschikbaarheid op de card. */
export const availability = (page, name) => ownCard(page, name).locator('[data-test="availability-button"]');

/** Kiest op de card een beschikbaarheid: 'private', 'selective' of 'public'. */
export async function pickOnCard(page, name, value) {
  await availability(page, name).click();
  await ownCard(page, name).locator(`[data-test="pick-${value}"]`).click();
}

/** De cursussen die deze organisatie bij "Publieke cursussen" ziet, als namen. */
export async function visibleTo(api) {
  const res = await api.get('/api/organisation/course-library');
  expect(res.status()).toBe(200);
  return (await res.json()).courses.map((c) => c.name);
}

/** Zegt of de pagina niet breder is dan het scherm. */
export const fitsScreen = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
