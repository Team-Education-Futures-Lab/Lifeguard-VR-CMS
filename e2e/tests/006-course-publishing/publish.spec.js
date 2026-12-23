import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import {
  createCompleteCourse, createCourse, draftSteps, expectCourseVersion, expectPublishState, openCourse, publishCourse, publishInEditor, saveCourse,
} from '../../helpers/course.js';

// Scenario 1, 2, 7, 8 en 17: publiceren, een onvolledige cursus, publiceren na opslaan, en dubbel klikken.
// De editor staat op "Canvas + paneel" (zoals in spec 005). Na een nieuwe versie heeft het concept nieuwe id's (R14):
// gebruik dan het document dat publishCourse teruggeeft.
// Bron: docs/e2e plans/e2e-plan-spec-006.md.

const t = createTracker();
test.afterEach(() => t.cleanup());

/** "Versie 1 · 23 november 2026 om 15:02": het nummer exact, de datum en tijd alleen in vorm. */
const versionLine = (n) => new RegExp(`Versie ${n} · \\d{1,2} \\S+ \\d{4} om \\d{2}:\\d{2}`);

test('scenario 1: een onvolledige cursus wordt niet gepubliceerd', async ({ browser }) => {
  // A. Nieuwe cursus (voorbeeld zonder video's), [data-test="publish"]: dialoog
  // "Nog niet klaar om te publiceren" met twee keer "Kies een video"; een regel aanklikken opent het onderdeel.
  // Via de API is de status nog "draft".
  const org = await t.organisation({ name: uniqueName('E2E-006-SC1') });
  const api = await t.login(org.loginCode);
  const course = await createCourse(api, { name: uniqueName('SC1-006 cursus') });
  const page = await t.pageAs(browser, org.loginCode);
  await openCourse(page, course.id);

  await page.locator('[data-test="publish"]').click();
  const dialog = page.getByRole('alertdialog', { name: 'Nog niet klaar om te publiceren' });
  await expect(dialog).toBeVisible();
  const rows = dialog.getByRole('button', { name: /^Kies een video/ });
  await expect(rows).toHaveCount(2);

  await rows.first().click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('complementary').getByRole('heading', { name: 'Videoblok' })).toBeVisible();

  const doc = await (await api.get(`/api/organisation/courses/${course.id}`)).json();
  expect(doc.status).toBe('draft');
  expect(doc.publication).toBeNull();
});

test('scenario 2: een complete cursus publiceren', async ({ browser }) => {
  // A+H. Twee eigen video's in de videoblokken (via de API), "Publiceren", bevestigen: melding "Gepubliceerd als
  // versie 1"; de knop zegt "Gepubliceerd" en het titelmenu "Versie 1 · <datum> om <tijd>" (spec 021), en zo ook
  // in het overzicht. Handmatig: de opmaak van de balk.
  test.setTimeout(90_000);
  const { page, course } = await createCompleteCourse(t, browser, '2');
  await openCourse(page, course.id);
  await expectPublishState(page, 'off');

  await publishInEditor(page);

  await expect(page.getByText('Gepubliceerd als versie 1')).toBeVisible();
  await expectPublishState(page, 'current');
  await expect(page.locator('[data-test="publish-control"]')).toContainText('Gepubliceerd');
  await expectCourseVersion(page, versionLine(1));

  await page.goto('/courses');
  const rowStatus = page.locator('li').filter({ hasText: course.name }).locator('[data-test="publication-status"]');
  await expect(rowStatus).toHaveAttribute('data-status', 'published');
  await expect(rowStatus).toHaveText('Gepubliceerd'); // de versie staat alleen in de editor (spec 024)
});

test('scenario 7: bijwerken slaat de wijzigingen eerst zelf op', async ({ browser }) => {
  // A. Gepubliceerde cursus; een wijziging zonder opslaan: de knop zegt meteen "Bijwerken". Een klik slaat op en
  // publiceert zonder venster: "Bijgewerkt naar versie 2" (spec 021 FR-006).
  test.setTimeout(90_000);
  const { api, page, course } = await createCompleteCourse(t, browser, '7');
  const doc = await publishCourse(api, course.id);
  const q = doc.steps.find((s) => s.stepType === 'question');
  await openCourse(page, course.id);

  await page.locator(`.vue-flow__node[data-id="s${q.id}"] [data-test="block"]`).click();
  await page.getByRole('complementary').locator('[data-test="question"]').fill('Wat doe je als eerste?');
  await expectPublishState(page, 'outdated');
  await page.locator('[data-test="publish"]').click();

  await expect(page.getByText('Bijgewerkt naar versie 2')).toBeVisible();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expectPublishState(page, 'current');
  await expect(page.locator('[data-test="save"]')).toHaveText('Opgeslagen');
  await expectCourseVersion(page, versionLine(2));
  const after = await (await api.get(`/api/organisation/courses/${course.id}`)).json();
  expect(after.steps.find((s) => s.stepType === 'question').questionText).toBe('Wat doe je als eerste?');
});

test('scenario 8: na een losgekoppeld antwoord wordt niet gepubliceerd', async ({ browser }) => {
  // A. Gepubliceerde cursus (versie 2, via de API); antwoord B loskoppelen ("Verbinding weghalen" in het menu bij de
  // letter), opslaan, publiceren: dialoog "Nog niet klaar om te publiceren" met "Antwoord B is nog niet verbonden".
  // Via de API staat versie 2 nog live.
  test.setTimeout(90_000);
  const { api, page, course } = await createCompleteCourse(t, browser, '8');
  let doc = await publishCourse(api, course.id);
  doc = await saveCourse(api, doc, draftSteps(doc).map((s) => (s.stepType === 'question' ? { ...s, questionText: 'Wat doe je nu?' } : s)));
  doc = await publishCourse(api, course.id);
  expect(doc.publication.versionNumber).toBe(2);
  const q = doc.steps.find((s) => s.stepType === 'question');
  await openCourse(page, course.id);
  const save = page.locator('[data-test="save"]');

  await page.locator(`.vue-flow__node[data-id="s${q.id}"]`).getByTitle('Klik of sleep om antwoord B te verbinden').click();
  await page.getByRole('menu').getByRole('menuitem', { name: 'Verbinding weghalen' }).click();
  await save.click();
  await expect(save).toHaveText('Opgeslagen');

  await page.locator('[data-test="publish"]').click();
  const dialog = page.getByRole('alertdialog', { name: 'Nog niet klaar om te publiceren' });
  await expect(dialog).toContainText('Antwoord B is nog niet verbonden');

  const after = await (await api.get(`/api/organisation/courses/${course.id}`)).json();
  expect(after.publication.versionNumber).toBe(2);
  expect(after.status).toBe('published_changed');
});

test('scenario 17: twee keer snel op "Publiceren" geeft één versie', async ({ browser }) => {
  // A. Complete cursus; in de bevestiging dubbelklikken op "Publiceren": via de API één versie (versie 1, het
  // concept is versie 2). Twintig gelijktijdige verzoeken: B (coursePublish.test.js, SC-006).
  test.setTimeout(90_000);
  const { api, page, course } = await createCompleteCourse(t, browser, '17');
  await openCourse(page, course.id);

  await page.locator('[data-test="publish"]').click();
  await page.getByRole('alertdialog', { name: 'Cursus publiceren?' }).getByRole('button', { name: 'Publiceren' }).dblclick();
  await expect(page.getByText('Gepubliceerd als versie 1')).toBeVisible();

  const doc = await (await api.get(`/api/organisation/courses/${course.id}`)).json();
  expect(doc.publication.versionNumber).toBe(1);
  expect(doc.draftVersionNumber).toBe(2);
});
