<script setup>
// Course window over the tab "Ontdekken" (specs/009 FR-017, FR-018, contracts/ui.md § Details van
// een cursus): a summary of the live version of a course another organisation shares, with a
// "Sluiten" button. The organisation can take the course over at once; the button shows how that goes
// (specs/024 US1). With an own copy already, a notice above that button (specs/027 US3). Own courses are
// no longer in "Ontdekken" (specs/016 FR-008); who took an own course over is on its card in "Mijn
// cursussen" (specs/016 FR-031).
import { computed, ref, useId } from 'vue'
import { HAS_COPY_NOTICE } from '../lib/courseReference'
import { formatPublishedAt } from '../lib/publication'
import Icon from './Icon.vue'
import Modal from './Modal.vue'
import { ORIGIN_ICON, ORIGIN_MEANING, ownerFilterLabel } from '../lib/origin'
import OriginIcon from './OriginIcon.vue'
import TakeOverButton from './TakeOverButton.vue'
import VideoModePill from './VideoModePill.vue'

const props = defineProps({
  // With `takenOver`: whether the organisation has the course now.
  course: { type: Object, required: true },
  // () => Promise<{ outcome, message }>; the tab does it, so it goes on when this window closes (specs/024 R1).
  takeOver: { type: Function, required: true },
  // The course is being taken over, also when an earlier window asked for it.
  busy: { type: Boolean, default: false },
})
const emit = defineEmits(['close', 'filter-owner'])

const outcome = ref(null) // of the attempt in this window: null, 'done', 'already', 'failed', …
const error = ref('')
const working = ref(false)
const taken = computed(() => props.course.takenOver || ['done', 'already'].includes(outcome.value))
const state = computed(() => (taken.value ? 'done' : props.busy || working.value ? 'busy' : 'idle'))
const announcement = computed(() => (['done', 'already'].includes(outcome.value) ? `“${props.course.name}” is overgenomen.` : ''))
// After taking over the notice is hidden but keeps its room: the button must not move (specs/027 R4).
const withNotice = props.course.hasCopy && !props.course.takenOver
const noticeId = useId()

async function add() {
  error.value = ''
  working.value = true
  const result = await props.takeOver()
  working.value = false
  outcome.value = result.outcome
  error.value = result.message ?? ''
}

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`
</script>

<template>
  <Modal :title="course.name" width="560px" @close="emit('close')">
    <div class="view" data-test="library-details">
      <img v-if="course.thumbnailUrl" class="th" :src="course.thumbnailUrl" :alt="course.name" />
      <div v-else class="th placeholder" aria-hidden="true" />
      <!-- The origin at the same place as in the window of a taken-over course (specs/018 FR-022). -->
      <p class="owner">
        <span class="pill" :title="course.owner.name" data-test="library-origin">
          <OriginIcon :origin="{ icon: ORIGIN_ICON.shared, text: '' }" :size="18" decorative />
          <button
            type="button"
            class="org truncate"
            :aria-label="ownerFilterLabel(ORIGIN_MEANING.shared, course.owner.name)"
            data-test="owner"
            @click.stop="emit('filter-owner', course.owner)"
          >{{ course.owner.name }}</button>
        </span>
        <VideoModePill :mode="course.videoMode" />
      </p>
      <p v-if="course.description" class="description" data-test="details-description">{{ course.description }}</p>
      <dl class="facts">
        <dt>Versie</dt>
        <dd>{{ course.versionNumber }}</dd>
        <dt>Gepubliceerd op</dt>
        <dd>{{ formatPublishedAt(course.publishedAt) }}</dd>
        <dt>Onderdelen</dt>
        <dd>{{ plural(course.stepCount, 'onderdeel', 'onderdelen') }}</dd>
        <dt>Video's</dt>
        <dd>{{ plural(course.videoCount, 'video', "video's") }}</dd>
      </dl>
      <!-- Always there, so a screen reader hears the change. -->
      <p class="sr-only" role="status">{{ announcement }}</p>
    </div>
    <template #foot>
      <div class="foot">
        <p v-if="withNotice" :id="noticeId" class="has-copy" :style="{ visibility: taken ? 'hidden' : undefined }" data-test="has-copy-notice">
          <Icon name="copy" :size="18" />
          <span><strong>{{ HAS_COPY_NOTICE.title }}</strong> {{ HAS_COPY_NOTICE.text }}</span>
        </p>
        <p v-if="error" class="error add-error" role="alert" data-test="add-error">{{ error }}</p>
        <TakeOverButton class="take-over-button" :state="state" :celebrate="outcome === 'done'" :aria-describedby="withNotice && !taken ? noticeId : undefined" @take-over="add" />
        <RouterLink
          v-if="taken"
          :to="{ path: '/course-library', query: { tab: 'taken-over', open: String(course.id) } }"
          class="btn btn-ghost"
          data-test="view-taken-over"
        >Bekijken</RouterLink>
        <button type="button" class="btn btn-primary" data-test="details-close" @click="emit('close')">Sluiten</button>
      </div>
    </template>
  </Modal>
</template>

<style scoped>
.view { position: relative; display: grid; gap: 8px; }
.th { width: 100%; aspect-ratio: 2 / 1; object-fit: cover; border-radius: var(--r); background: var(--surface-2); }
.owner { margin: 0; }
/* Same look as the pill in the window of a taken-over course. */
.pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  vertical-align: middle;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
  background: var(--brand-soft);
  color: var(--brand-text);
}
.org { padding: 0; border: 0; background: none; font: inherit; color: inherit; text-decoration: underline; cursor: pointer; }
.org:focus-visible { outline: 2px solid currentColor; outline-offset: 1px; }
/* Line breaks of the description are kept; it is never rendered as HTML. */
.description { margin: 0; white-space: pre-line; overflow-wrap: anywhere; }
.facts { display: grid; grid-template-columns: max-content 1fr; gap: 4px 16px; margin: 4px 0 0; font-size: 0.9rem; }
.facts dt { color: var(--muted); }
.facts dd { margin: 0; }
.foot { display: flex; flex: 1; flex-wrap: wrap; justify-content: flex-end; gap: 8px; min-width: 0; }
.has-copy {
  display: flex;
  flex-basis: 100%;
  gap: 10px;
  margin: 0 0 4px;
  padding: 10px 12px;
  border-left: 4px solid var(--todo);
  border-radius: var(--r-sm);
  background: var(--todo-soft);
  font-size: 0.9rem;
}
.has-copy > svg { flex-shrink: 0; margin-top: 1px; color: var(--todo); }
.add-error { flex-basis: 100%; margin: 0; }
/* On the left, so "Bekijken" never moves it (specs/024 FR-003). */
.take-over-button { margin-right: auto; }
@media (max-width: 600px) {
  .take-over-button { flex-basis: 100%; }
}
</style>
