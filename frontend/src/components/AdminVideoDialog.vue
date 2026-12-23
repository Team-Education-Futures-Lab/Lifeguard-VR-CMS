<script setup>
// Video window of the administrator (specs/014 contracts/ui.md § Venster): everything about the video
// and the courses that use it, and deleting an active video (FR-010). Changing happens on the card
// (specs/026 FR-053).
import { computed, onMounted, ref } from 'vue'
import { deleteAdminVideo, getAdminVideo } from '../api/adminVideos'
import { deleteConfirmationText } from '../lib/adminVideoFilters'
import { formatDate, formatDurationHms, formatSize } from '../lib/format'
import { confirmDialog, toast } from '../lib/ui'
import AvailabilityBadge from './AvailabilityBadge.vue'
import Modal from './Modal.vue'
import VideoModePill from './VideoModePill.vue'

const props = defineProps({
  videoId: { type: Number, required: true },
})
// `changed`: the overview must reload (deleted, or the video is no longer available).
const emit = defineEmits(['close', 'changed'])

const NOT_AVAILABLE = 'Deze video is niet meer beschikbaar.'
const DELETED_OWNER_NOTE = 'Deze organisatie is verwijderd. Geen enkele organisatie ziet deze video.'
const DELETED_EXPLANATION =
  'Deze video is verwijderd, maar staat nog op de server omdat de cursussen hieronder hem nog gebruiken. Het bestand wordt vanzelf opgeruimd zodra geen enkele cursus hem meer gebruikt.'

const video = ref(null)
const loadError = ref('')
const isDeleted = computed(() => video.value?.deletedAt != null)
// What the window shows after the badge of the availability.
const availabilityDetail = computed(() => {
  const v = video.value
  if (!v || v.visibility === 'public') return ''
  if (v.visibility === 'private') return `(${v.owner.name})`
  return v.accessOrganisations.map((o) => o.name).join(', ') || 'geen organisaties meer gekozen. Alleen de eigenaar ziet deze video.'
})

function gone() {
  video.value = null
  loadError.value = NOT_AVAILABLE
  emit('changed')
}

onMounted(async () => {
  try {
    video.value = await getAdminVideo(props.videoId)
  } catch (err) {
    if (err.status === 404) gone()
    else loadError.value = err.message
  }
})

async function remove() {
  const ok = await confirmDialog({
    title: 'Video verwijderen?',
    body: deleteConfirmationText(video.value),
    confirmLabel: 'Verwijderen',
    danger: true,
  })
  if (!ok) return
  try {
    await deleteAdminVideo(props.videoId)
    toast('Video verwijderd')
    emit('changed')
    emit('close')
  } catch (err) {
    if (err.status === 404) gone()
    else toast(err.message)
  }
}
</script>

<template>
  <Modal :title="video?.name ?? 'Video'" width="680px" @close="emit('close')">
    <p v-if="loadError" class="error" role="alert" data-test="load-error">{{ loadError }}</p>

    <div v-else-if="video" class="view" data-test="view">
      <img class="th" :src="video.thumbnailUrl" :alt="video.name" />
      <p class="labels">
        <VideoModePill :mode="video.videoMode" />
        <span v-if="isDeleted" class="tag tag-deleted" data-test="deleted-label">Verwijderd op {{ formatDate(video.deletedAt) }}</span>
      </p>
      <p v-if="isDeleted" class="explanation" data-test="deleted-explanation">{{ DELETED_EXPLANATION }}</p>
      <p v-if="video.description" class="description" data-test="description">{{ video.description }}</p>
      <dl class="facts">
        <dt>Eigenaar</dt>
        <dd data-test="owner">
          {{ video.owner.name }}<span v-if="video.owner.deleted" class="tag tag-muted">Organisatie verwijderd</span>
        </dd>
        <dt>Duur</dt><dd>{{ formatDurationHms(video.durationSeconds) }}</dd>
        <dt>Grootte</dt><dd>{{ formatSize(video.fileSizeBytes) }}</dd>
        <dt>Geüpload op</dt><dd>{{ formatDate(video.uploadedAt) }}</dd>
        <dt>Beschikbaarheid</dt>
        <dd data-test="availability-text">
          <AvailabilityBadge :visibility="video.visibility" /> {{ availabilityDetail }}
          <span v-if="video.owner.deleted" class="note" data-test="deleted-owner-note">{{ DELETED_OWNER_NOTE }}</span>
        </dd>
      </dl>

      <h3 class="courses-head">Gebruikt in cursussen</h3>
      <ul v-if="video.courses.length" class="courses" data-test="courses">
        <li v-for="course in video.courses" :key="course.id" data-test="course">
          <span class="course-name">{{ course.name }}</span> · {{ course.ownerName }}<span v-if="course.ownerDeleted" class="muted"> (verwijderd)</span>
          <span v-if="course.courseDeleted" class="tag tag-muted">Cursus verwijderd</span>
          <span v-if="course.usage === 'oldVersionOnly'" class="tag tag-muted">Alleen in een oude versie</span>
          <template v-else-if="!isDeleted && !course.courseDeleted">
            <span v-if="course.published" class="tag tag-published" data-test="course-published">Gepubliceerd</span>
            <span v-else class="tag tag-muted" data-test="course-concept">Concept</span>
          </template>
        </li>
      </ul>
      <p v-else class="muted" data-test="no-courses">Deze video wordt in geen enkele cursus gebruikt.</p>
    </div>

    <template #foot>
      <button v-if="video && !isDeleted" type="button" class="btn btn-danger" data-test="delete" @click="remove">Verwijderen</button>
      <button type="button" class="btn btn-primary" data-test="close" @click="emit('close')">Sluiten</button>
    </template>
  </Modal>
</template>

<style scoped>
.view { display: grid; gap: 8px; }
.th { width: 100%; aspect-ratio: 2 / 1; object-fit: cover; border-radius: var(--r); background: var(--surface-2); }
.labels { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: 0; }
/* Line breaks of the description are kept; it is never rendered as HTML. */
.description { margin: 0; white-space: pre-line; overflow-wrap: anywhere; }
.explanation { margin: 0; padding: 8px 12px; border-radius: var(--r); background: var(--surface-2); font-size: 0.9rem; }
.facts { display: grid; grid-template-columns: max-content 1fr; gap: 4px 16px; margin: 4px 0 0; font-size: 0.9rem; }
.facts dt { color: var(--muted); }
.facts dd { margin: 0; }
.courses-head { margin: 8px 0 0; font-size: 0.95rem; }
.courses { margin: 0; padding-left: 18px; display: grid; gap: 4px; font-size: 0.9rem; }
.course-name { font-weight: 500; }
.tag { margin-left: 6px; }
.tag-muted { color: var(--muted); }
.tag-deleted { color: var(--err); }
.tag-published { color: var(--brand); font-weight: 500; }
.note { display: block; color: var(--muted); font-size: 0.85rem; }
.muted { color: var(--muted); }
.error { padding: 8px 14px; border-radius: var(--r); background: var(--err-soft); color: var(--err); margin: 0; }
</style>
