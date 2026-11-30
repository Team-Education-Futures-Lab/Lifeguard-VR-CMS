// Hulpfuncties voor de tests van spec 012 (platte video's naast 360°-video's).
import { expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createCourse, draftSteps, saveCourse } from '../../helpers/course.js';
import { openLibraryAs, uploadVideos } from '../../helpers/video-upload.js';

/**
 * Een organisatie met twee platte video's en één 360°-video (geüpload via het scherm) en een cursus waarvan beide
 * videoblokken een platte video hebben (via de API). Geeft org, api, page (op /videos), het concept en de video's
 * terug: { flatA, flatB, round } met id en naam.
 */
export async function flatCourseSetup(t, browser, tag) {
  const org = await t.organisation({ name: uniqueName(`E2E-012-${tag}`) });
  const api = await t.login(org.loginCode);
  const page = await openLibraryAs(t, browser, org);
  const names = {
    flatA: uniqueName(`012-${tag} plat A`),
    flatB: uniqueName(`012-${tag} plat B`),
    round: uniqueName(`012-${tag} rond`),
  };
  await uploadVideos(page, [
    { file: 'not-360-640x360.mp4', name: names.flatA, visibility: 'private' },
    { file: 'portrait-360x640.mp4', name: names.flatB, visibility: 'private' },
    { file: 'valid-512x256.mp4', name: names.round, visibility: 'private' },
  ]);
  const { videos } = await (await api.get('/api/organisation/videos')).json();
  const video = (key) => {
    const found = videos.find((v) => v.name === names[key]);
    return { id: found.id, name: found.name, videoMode: found.videoMode };
  };
  const created = await createCourse(api, { name: uniqueName(`012-${tag} cursus`) });
  const course = await saveCourse(api, created, withVideos(created, video('flatA').id, video('flatB').id));
  return { org, api, page, course, videos: { flatA: video('flatA'), flatB: video('flatB'), round: video('round') } };
}

/** De onderdelen van een concept met `first` in het eerste en `second` in het tweede videoblok. */
export function withVideos(doc, first, second) {
  const videoSteps = doc.steps.filter((s) => s.stepType === 'video').map((s) => s.id);
  return draftSteps(doc).map((s) => {
    if (s.stepType !== 'video') return s;
    return { ...s, videoId: s.id === videoSteps[0] ? first : second };
  });
}

/** Zet beide videoblokken via de API op deze video's. */
export async function setVideos(api, courseId, first, second) {
  const doc = await (await api.get(`/api/organisation/courses/${courseId}`)).json();
  return saveCourse(api, doc, withVideos(doc, first, second));
}

/** Het type van alle cursussen van een Quest (spec 007, `videoMode`): Map cursus-id → '360' | 'flat'. */
export async function questModes(t, questLinkCode) {
  const api = await t.anonymousApi();
  const res = await api.get('/api/quest/v1/courses', { headers: { Authorization: `Bearer ${questLinkCode}` } });
  expect(res.status()).toBe(200);
  const { courses } = await res.json();
  return new Map(courses.map((c) => [c.id, c.videoMode]));
}
