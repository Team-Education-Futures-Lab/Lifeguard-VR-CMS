import { test } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { createCompleteCourse, openCourse, openStep, draftSteps, saveCourse } from '../../helpers/course.js';
const t = createTracker();
test.afterEach(() => t.cleanup());
test('beeld', async ({ browser }) => {
  const { api, page, course } = await createCompleteCourse(t, browser, 'Vlijn');
  const steps = draftSteps(course);
  const [v1, v2] = steps.filter((s) => s.stepType === 'video');
  v1.nextStepKey = v2.key; v2.positionY = v1.positionY + 330;
  await saveCourse(api, course, steps);
  await openCourse(page, course.id);
  await page.waitForTimeout(600);
  await openStep(page, 'Wat doe je?');
  await page.screenshot({ path: 'C:/Users/guusv/AppData/Local/Temp/claude/s/102996776746/scratchpad/v-lijn.png' });
});
