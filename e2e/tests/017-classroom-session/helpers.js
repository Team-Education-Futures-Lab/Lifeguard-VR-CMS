// Hulpfuncties voor de tests van spec 017 (klassikale les). De Quest-app bestaat nog niet; deze
// nagebootste Quest roept de endpoints uit specs/017-classroom-session/contracts/quest-api-classroom.md
// aan met de koppelcode als Bearer (research R16).
import { request as pwRequest } from '@playwright/test';
import { BASE_URL } from '../../helpers/base-url.js';

/**
 * Een nagebootste Quest voor één cursusversie. Geeft functies die de JSON van het CMS teruggeven;
 * een ander antwoord dan 2xx gooit een fout met de status en de tekst.
 */
export async function fakeQuest({ linkCode, courseId, versionNumber }) {
  const api = await pwRequest.newContext({
    baseURL: BASE_URL,
    ignoreHTTPSErrors: true,
    extraHTTPHeaders: { Authorization: `Bearer ${linkCode}` },
  });
  let sessionId = null;

  async function call(method, path, data) {
    const res = await api.fetch(`/api/quest/v1/class-sessions${path}`, { method, data });
    if (!res.ok()) throw new Error(`${method} ${path}: ${res.status()} ${await res.text()}`);
    return res.status() === 204 ? null : (await res.json()).classSession;
  }

  return {
    get sessionId() {
      return sessionId;
    },
    async start() {
      const session = await call('POST', '', { courseId, versionNumber });
      sessionId = session.id;
      return session;
    },
    state(after) {
      return call('GET', `/${sessionId}${after === undefined ? '' : `?after=${after}`}`);
    },
    openQuestion(stepId) {
      return call('POST', `/${sessionId}/questions`, { stepId });
    },
    answer(answerId) {
      return call('POST', `/${sessionId}/questions/current/player-answer`, { answerId });
    },
    async end() {
      await call('DELETE', `/${sessionId}`);
    },
    /** De vragen van de cursus zoals de Quest ze downloadt (GET /courses/:courseId). */
    async questions() {
      const res = await api.get(`/api/quest/v1/courses/${courseId}`);
      if (!res.ok()) throw new Error(`GET course: ${res.status()}`);
      return (await res.json()).steps.filter((step) => step.type === 'question');
    },
    dispose() {
      return api.dispose();
    },
  };
}
