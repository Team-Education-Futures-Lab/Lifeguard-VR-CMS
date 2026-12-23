import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { createCompleteCourse, expectPublishState, openCourse, openUnpublish } from '../../helpers/course.js';
import { pickAvailability, shareCourse } from '../../helpers/sharing.js';
import { addReference, publishNewVersion, questVersions, takenOverRow, openTakenOver } from '../../helpers/references.js';

// Spec 010, US4 (quickstart 12–17; e2e-plan-spec-010): de eigenaar beperkt, haalt van de bril, publiceert opnieuw en
// verwijdert de cursus, via het scherm met de bevestigingen. B en C houden hun versie op de Quests en zien waarom er
// geen nieuwe versies meer komen; C haalt de cursus daarna zelf weg.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('US4: ontvangers houden hun versie als de eigenaar intrekt', async ({ browser }) => {
  test.setTimeout(240_000);
  const shared = await createCompleteCourse(t, browser, '010-4');
  await shareCourse(shared.api, shared.course.id, { visibility: 'public' });
  const b = await t.organisation({ name: uniqueName('E2E-010-4-B') });
  const c = await t.organisation({ name: uniqueName('E2E-010-4-C') });
  await addReference(await t.login(b.loginCode), shared.course.id);
  await addReference(await t.login(c.loginCode), shared.course.id);
  const owner = shared.page;
  const name = shared.course.name;

  // Scenario 12: beperken tot alleen B met de beschikbaarheidsknop; de bevestiging noemt C als ontvanger.
  await openCourse(owner, shared.course.id);
  await pickAvailability(owner, 'selective');
  const availability = owner.getByRole('dialog', { name: 'Organisaties kiezen' });
  await availability.getByLabel(b.name, { exact: true }).check();
  await availability.locator('[data-test="availability-save"]').click();
  await expect(availability.locator('[data-test="restrict-question"]')).toHaveText(
    '1 organisatie heeft deze cursus overgenomen. Die houdt de huidige versie, maar krijgt geen nieuwe versies meer.',
  );
  await availability.locator('[data-test="restrict-confirm"]').click();
  await expect(owner.getByText('Beschikbaarheid opgeslagen')).toBeVisible();

  // Scenario 13: een nieuwe versie. C houdt versie 1 en ziet waarom; B krijgt een melding.
  await publishNewVersion(shared.api, shared.course.id, 'Wat doe je nu?');
  const pageC = await t.pageAs(browser, c.loginCode);
  await openTakenOver(pageC);
  await expect(takenOverRow(pageC, name).locator('[data-test="withdrawn"]')).toHaveText(
    'De eigenaar deelt deze cursus niet meer met jullie. Jullie houden de huidige versie.',
  );
  expect((await questVersions(t, c.questLinkCode)).get(shared.course.id)).toBe(1);
  const pageB = await t.pageAs(browser, b.loginCode);
  await openTakenOver(pageB);
  await expect(takenOverRow(pageB, name).locator('[data-test="new-version-notice"]')).toHaveText('Nieuwe versie beschikbaar');

  // Scenario 14: van de bril halen via het scherm; de bevestiging noemt beide ontvangers. B ziet "ingetrokken".
  await owner.reload();
  const unpublish = await openUnpublish(owner);
  await expect(unpublish.locator('[data-test="unpublish-receivers"]')).toHaveText(
    '2 organisaties hebben deze cursus overgenomen en houden hun huidige versie.',
  );
  await unpublish.locator('[data-test="unpublish-confirm"]').click();
  await expectPublishState(owner, 'off');
  await pageB.reload();
  await expect(takenOverRow(pageB, name).locator('[data-test="withdrawn"]')).toHaveText(
    'De eigenaar heeft deze cursus ingetrokken. Jullie houden de huidige versie.',
  );
  expect((await questVersions(t, b.questLinkCode)).get(shared.course.id)).toBe(1);

  // Scenario 15: opnieuw publiceren (zelfde inhoud, nog steeds alleen voor B; de waarschuwing over de beperkte
  // video's wordt bevestigd). Bij B verdwijnt de uitleg en komt de melding terug; C deelt de eigenaar nog steeds
  // niet mee.
  const republished = await shareCourse(shared.api, shared.course.id, { visibility: 'selective', accessOrganisationIds: [b.id] });
  expect(republished.publication.versionNumber).toBe(2);
  await pageB.reload();
  await expect(takenOverRow(pageB, name).locator('[data-test="withdrawn"]')).toHaveCount(0);
  await expect(takenOverRow(pageB, name).locator('[data-test="new-version-notice"]')).toHaveText('Nieuwe versie beschikbaar');
  await pageC.reload();
  await expect(takenOverRow(pageC, name).locator('[data-test="withdrawn"]')).toHaveText(
    'De eigenaar deelt deze cursus niet meer met jullie. Jullie houden de huidige versie.',
  );

  // Scenario 16: verwijderen in het cursusoverzicht; de bevestiging noemt de ontvangers. B en C houden hun versie.
  await owner.goto('/courses');
  await owner.locator('li.row').filter({ hasText: name }).getByTitle('Verwijderen').click();
  const confirm = owner.locator('.confirm-backdrop');
  await expect(confirm).toContainText('2 organisaties hebben deze cursus overgenomen en houden hun huidige versie.');
  await confirm.getByRole('button', { name: 'Cursus verwijderen', exact: true }).click();
  await expect(owner.locator('li.row').filter({ hasText: name })).toHaveCount(0);
  await pageB.reload();
  await expect(takenOverRow(pageB, name).locator('[data-test="withdrawn"]')).toHaveText(
    'De eigenaar heeft deze cursus verwijderd. Jullie houden de huidige versie.',
  );
  expect((await questVersions(t, b.questLinkCode)).get(shared.course.id)).toBe(1);
  expect((await questVersions(t, c.questLinkCode)).get(shared.course.id)).toBe(1);

  // Scenario 17: C haalt de verwijderde cursus weg; de bevestiging zegt dat dat niet terug kan. Bij B niets anders.
  await pageC.reload();
  await takenOverRow(pageC, name).locator('button.cc-main').click();
  await pageC.locator('[data-test="remove-reference"]').click();
  const remove = pageC.locator('.confirm-backdrop');
  await expect(remove).toContainText('Je kunt hem daarna niet opnieuw toevoegen, omdat hij niet meer in de cursusbibliotheek staat.');
  await remove.getByRole('button', { name: 'Verwijderen', exact: true }).click();
  await expect(takenOverRow(pageC, name)).toHaveCount(0);
  expect((await questVersions(t, c.questLinkCode)).has(shared.course.id)).toBe(false);
  expect((await questVersions(t, b.questLinkCode)).get(shared.course.id)).toBe(1);
});
