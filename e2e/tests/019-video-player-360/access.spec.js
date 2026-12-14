// Spec 019, US6: geen toegang, geen video, ook achter nginx (quickstart 10, SC-004).
import { expect, test } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { uniqueName } from '../../helpers/admin.js';
import { createCourse, draftSteps, saveCourse } from '../../helpers/course.js';
import { expectPlaying, libraryCard, openPlayer, organisationWithVideos } from './helpers.js';

const t = createTracker();
test.afterEach(() => t.cleanup());

test('elk adres geeft alleen toegang zoals de thumbnail op die plek', async ({ browser }) => {
  const orgB = await t.organisation({ name: uniqueName('E2E-019-B') });
  const orgC = await t.organisation({ name: uniqueName('E2E-019-C') });
  const own = uniqueName('Alleen eigen');
  const shared = uniqueName('Gedeeld met B');
  const { api: asA, videos } = await organisationWithVideos(t, browser, 'A', [
    { file: 'not-360-640x360.mp4', name: own, visibility: 'private' },
    { file: 'not-360-640x360.mp4', name: shared, visibility: 'selective', organisation: orgB.name },
  ]);
  const ownVideo = videos.find((v) => v.name === own);
  const sharedVideo = videos.find((v) => v.name === shared);
  const asB = await t.login(orgB.loginCode);
  const asC = await t.login(orgC.loginCode);
  const anonymous = await t.anonymousApi();
  const admin = await t.admin();

  // (a) als C: het adres van een video die niet gedeeld is, en van een video die niet bestaat: dezelfde 404.
  const notShared = await asC.get(ownVideo.fileUrl);
  const missing = await asC.get('/api/organisation/videos/999999/file');
  expect(notShared.status()).toBe(404);
  expect(missing.status()).toBe(404);
  expect(await notShared.json()).toEqual(await missing.json());

  // (b) uitgelogd: 401.
  expect((await anonymous.get(ownVideo.fileUrl)).status()).toBe(401);

  // (c) als B speelt de gedeelde video in de bibliotheek; na intrekken: 404.
  const pageB = await t.pageAs(browser, orgB.loginCode);
  await pageB.goto('/videos');
  await openPlayer(libraryCard(pageB, shared));
  await expectPlaying(pageB);
  await pageB.keyboard.press('Escape');
  const restricted = await asA.patch(`/api/organisation/videos/${sharedVideo.id}`, { data: { visibility: 'private' } });
  expect(restricted.status()).toBe(200);
  expect((await asB.get(sharedVideo.fileUrl)).status()).toBe(404);

  // (d) het editoradres van A, opgevraagd door B: 404.
  const created = await createCourse(asA, { name: uniqueName('019 toegang') });
  const course = await saveCourse(asA, created, draftSteps(created).map((s) => (s.stepType === 'video' ? { ...s, videoId: ownVideo.id } : s)));
  const step = course.steps.find((s) => s.stepType === 'video');
  expect(step.video.fileUrl).toBe(`/api/organisation/courses/${course.id}/steps/${step.id}/videos/${ownVideo.id}/file`);
  expect((await asA.get(step.video.fileUrl)).status()).toBe(200);
  const editorAsB = await asB.get(step.video.fileUrl);
  expect(editorAsB.status()).toBe(404);
  expect(await editorAsB.json()).toEqual(await missing.json());

  // (e) een docent op het beheeradres, een beheerder op het organisatieadres: geweigerd.
  expect((await asA.get(`/api/admin/videos/${ownVideo.id}/file`)).status()).toBe(403);
  expect([401, 403]).toContain((await admin.get(ownVideo.fileUrl)).status());
  expect((await admin.get(`/api/admin/videos/${ownVideo.id}/file`)).status()).toBe(200);

  // (f) de interne locatie van nginx is van buiten niet bereikbaar.
  expect((await asA.get(`/internal/videos/videos/${ownVideo.owner.id}/x.mp4`)).status()).toBe(404);

  // (g) een Range-verzoek als eigenaar: 206 van nginx.
  const range = await asA.get(ownVideo.fileUrl, { headers: { Range: 'bytes=0-99' } });
  expect(range.status()).toBe(206);
  expect(range.headers()['content-range']).toMatch(/^bytes 0-99\/\d+$/);
  expect(range.headers()['content-type']).toBe('video/mp4');
  expect(range.headers()['cache-control']).toBe('private, max-age=0, must-revalidate');
  expect((await range.body()).length).toBe(100);
});
