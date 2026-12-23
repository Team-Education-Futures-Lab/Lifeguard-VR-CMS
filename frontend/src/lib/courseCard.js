// One shape for the card of every kind of course (specs/015 data-model.md § Kaartobject), so
// CourseCard.vue never has to tell an own course, an own copy and a taken-over course apart.
import { defaultStyle } from '../config/defaultStyle'
import { ORIGIN_ICON, ORIGIN_MEANING } from './origin'

// The icons live in origin.js since specs/018; exported here too for the existing imports.
export { ORIGIN_ICON }

/** "1 video · 2 vragen", with a curly apostrophe in the plural like the rest of the app. */
export function countsText(videoStepCount, questionStepCount) {
  const videos = `${videoStepCount} ${videoStepCount === 1 ? 'video' : 'video’s'}`
  const questions = `${questionStepCount} ${questionStepCount === 1 ? 'vraag' : 'vragen'}`
  return `${videos} · ${questions}`
}

/**
 * The card of an own course or an own copy (`basedOn`, specs/011). `logoUrl` is the logo of the
 * own organisation (the style store; the default logo without an own logo). Only a copy names its
 * origin: that an own course is own speaks for itself (specs/024 FR-019).
 */
export function fromOwnCourse(course, { logoUrl, organisationName } = {}) {
  const kind = course.basedOn ? 'copy' : 'own'
  return {
    kind,
    name: course.name,
    videoMode: course.videoMode ?? null,
    origin: course.basedOn?.ownerName ?? '',
    originMeaning: ORIGIN_MEANING[kind] ?? '',
    icon: ORIGIN_ICON[kind],
    thumbnailUrl: course.thumbnailUrl ?? null,
    logoUrl: logoUrl || defaultStyle.logoUrl,
    logoAlt: organisationName ? `Logo ${organisationName}` : 'Logo',
    description: course.description ?? '',
    videoStepCount: Number(course.videoStepCount ?? 0),
    questionStepCount: Number(course.questionStepCount ?? 0),
  }
}

/** The card of a taken-over course (specs/010), from its chosen version. */
export function fromReference(reference) {
  return {
    kind: 'takenOver',
    name: reference.name,
    videoMode: reference.videoMode ?? null,
    origin: reference.owner.name,
    originMeaning: ORIGIN_MEANING.takenOver,
    owner: { id: reference.owner.id, name: reference.owner.name },
    icon: ORIGIN_ICON.takenOver,
    thumbnailUrl: reference.thumbnailUrl ?? null,
    // No own logo, or the owner no longer exists: the default logo (specs/015 FR-017).
    logoUrl: reference.owner.logoUrl || defaultStyle.logoUrl,
    logoAlt: `Logo ${reference.owner.name}`,
    description: reference.description ?? '',
    videoStepCount: Number(reference.version?.videoStepCount ?? 0),
    questionStepCount: Number(reference.version?.questionStepCount ?? 0),
  }
}

/** The card of a course another organisation shares, in "Ontdekken" (specs/016 FR-012, research R4). */
export function fromLibraryCourse(course) {
  return {
    kind: 'shared',
    name: course.name,
    videoMode: course.videoMode ?? null,
    origin: course.owner.name,
    originMeaning: ORIGIN_MEANING.shared,
    owner: { id: course.owner.id, name: course.owner.name },
    icon: ORIGIN_ICON.shared,
    thumbnailUrl: course.thumbnailUrl ?? null,
    logoUrl: course.owner.logoUrl || defaultStyle.logoUrl,
    logoAlt: `Logo ${course.owner.name}`,
    description: course.description ?? '',
    videoStepCount: Number(course.videoStepCount ?? 0),
    questionStepCount: Number(course.questionStepCount ?? 0),
  }
}
