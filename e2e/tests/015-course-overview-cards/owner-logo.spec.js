import { test, expect } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { takenOverRow } from '../../helpers/references.js';
import { ONE_PIXEL_PNG, threeKinds } from './helpers.js';

// Spec 015, US3 (quickstart 3, 9): het logo van de eigenaar op de kaart, anders het standaardlogo.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('US3: logo van de eigenaar, en het NRZ-schild zonder eigen logo', async ({ browser }) => {
  test.setTimeout(240_000);
  const { shared, page, ownNames, sharedName } = await threeKinds(t, browser, 'logo', { withCopy: false });
  const upload = await shared.api.put('/api/organisation/style/logo', {
    multipart: { logo: { name: 'logo.png', mimeType: 'image/png', buffer: ONE_PIXEL_PNG } },
  });
  expect(upload.status()).toBe(200);

  await page.goto('/course-library?tab=taken-over');
  const logo = takenOverRow(page, sharedName).locator('[data-test="owner-logo"]');
  await expect(logo).toHaveAttribute('alt', `Logo ${shared.org.name}`);
  await expect(logo).toHaveAttribute('src', /^\/media\/logos\//);
  // B heeft geen eigen logo: het NRZ-schild.
  await page.goto('/course-library?tab=mine');
  await expect(page.locator('li.row').filter({ hasText: ownNames[0] }).locator('[data-test="owner-logo"]')).toHaveAttribute(
    'src',
    '/default-logo.png',
  );

  // A verwijdert het logo: na herladen het standaardlogo.
  expect((await shared.api.delete('/api/organisation/style/logo')).status()).toBe(200);
  await page.goto('/course-library?tab=taken-over');
  await expect(takenOverRow(page, sharedName).locator('[data-test="owner-logo"]')).toHaveAttribute('src', '/default-logo.png');
});
