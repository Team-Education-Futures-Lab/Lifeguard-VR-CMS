<script setup>
// Course window over the tab "Ontdekken" (specs/009 FR-017, FR-018, contracts/ui.md § Details van
// een cursus): a summary of the live version of a course another organisation shares, with a
// "Sluiten" button. The organisation can add the course (specs/010 US1); with an own copy already, a
// hint (specs/011 FR-021). Own courses are no longer in "Ontdekken" (specs/016 FR-008); who took
// an own course over is on its card in "Mijn cursussen" (specs/016 FR-031).
import { ref } from 'vue'
import { addReference } from '../api/courseReferences'
import { HAS_COPY_HINT, addConfirmationBody } from '../lib/courseReference'
import { formatPublishedAt } from '../lib/publication'
import { confirmDialog, toast } from '../lib/ui'
import { useCourseReferences } from '../stores/courseReferences'
import Modal from './Modal.vue'
import { ORIGIN_ICON } from '../lib/origin'
import OriginIcon from './OriginIcon.vue'
import VideoModePill from './VideoModePill.vue'

const props = defineProps({ course: { type: Object, required: true } })
const emit = defineEmits(['close', 'filter-owner', 'added', 'unavailable'])
const references = useCourseReferences()
const busy = ref(false)

async function add() {
  const c = props.course
  const ok = await confirmDialog({
    title: 'Cursus toevoegen aan jouw organisatie?',
    body: addConfirmationBody(c),
    confirmLabel: 'Toevoegen',
  })
  if (!ok) return
  busy.value = true
  try {
    references.add(await addReference(c.id))
    toast('Cursus toegevoegd aan jouw cursussen')
    emit('added', c.id)
  } catch (error) {
    if (error.status === 404) emit('unavailable', c.id)
    else if (error.code === 'course_already_added') {
      toast(error.message)
      emit('added', c.id)
    } else if (error.status !== 401) toast(error.message)
  } finally {
    busy.value = false
  }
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
        <span class="pill" data-test="library-origin">
          <OriginIcon :origin="{ icon: ORIGIN_ICON.shared, text: '' }" :size="18" decorative />
          <span class="truncate">Gedeeld door
            <button
              type="button"
              class="org"
              :title="`Toon alleen cursussen van ${course.owner.name}`"
              data-test="owner"
              @click.stop="emit('filter-owner', course.owner)"
            >{{ course.owner.name }}</button></span>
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
    </div>
    <template #foot>
      <template v-if="course.takenOver">
        <span class="added" data-test="already-taken-over">Al overgenomen</span>
        <RouterLink
          :to="{ path: '/course-library', query: { tab: 'taken-over', open: String(course.id) } }"
          class="btn btn-ghost"
          data-test="view-taken-over"
        >Bekijken</RouterLink>
      </template>
      <template v-else>
        <span v-if="course.hasCopy" class="has-copy" data-test="has-copy-hint">{{ HAS_COPY_HINT }}</span>
        <button type="button" class="btn" :disabled="busy" data-test="add-course" @click="add">Toevoegen aan mijn organisatie</button>
      </template>
      <button type="button" class="btn btn-primary" data-test="details-close" @click="emit('close')">Sluiten</button>
    </template>
  </Modal>
</template>

<style scoped>
.view { display: grid; gap: 8px; }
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
.has-copy { align-self: center; font-size: 0.85rem; color: var(--muted); }
.added { align-self: center; padding: 2px 9px; border-radius: 999px; font-size: 0.78rem; font-weight: 600; background: var(--surface-2); color: var(--muted); }
</style>
