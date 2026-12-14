<script setup>
// Video window of the administrator (specs/014 contracts/ui.md § Venster). Viewing with the list
// of courses; for an active video also changing and deleting, with the same rules, checks and
// confirmations as the owner (FR-009, FR-009a, FR-010). A deleted video is read-only (FR-023).
import { computed, onMounted, reactive, ref } from 'vue'
import { deleteAdminVideo, getAdminVideo, listActiveOrganisations, updateAdminVideo } from '../api/adminVideos'
import { deleteConfirmationText } from '../lib/adminVideoFilters'
import { formatDate, formatDurationHms, formatSize } from '../lib/format'
import { confirmDialog, toast } from '../lib/ui'
import { confirmationText, countLosingAccess } from '../lib/videoAccess'
import AvailabilityPicker, { isAvailabilityValid } from './AvailabilityPicker.vue'
import DescriptionField from './DescriptionField.vue'
import Modal from './Modal.vue'
import PlayButton from './PlayButton.vue'
import VideoModePill from './VideoModePill.vue'

const props = defineProps({
  videoId: { type: Number, required: true },
  descriptionMaxLength: { type: Number, default: 1000 },
  // 'edit' opens the form at once ("Wijzigen" on a card in the list); a deleted video stays read-only.
  initialMode: { type: String, default: 'view' },
})
// `changed`: the overview must reload (saved, deleted, or the video is no longer available).
const emit = defineEmits(['close', 'changed'])

const NOT_AVAILABLE = 'Deze video is niet meer beschikbaar.'
const DELETED_OWNER_NOTE = 'Deze organisatie is verwijderd. Geen enkele organisatie ziet deze video.'
const DELETED_EXPLANATION =
  'Deze video is verwijderd, maar staat nog op de server omdat de cursussen hieronder hem nog gebruiken. Het bestand wordt vanzelf opgeruimd zodra geen enkele cursus hem meer gebruikt.'

const video = ref(null)
const loadError = ref('')
const editing = ref(false)
const busy = ref(false)
const organisations = ref([])
const form = reactive({ name: '', description: '', availability: { visibility: 'private', accessOrganisationIds: [] } })
const fieldErrors = ref({})
const formError = ref('')

const isDeleted = computed(() => video.value?.deletedAt != null)
const availabilityText = computed(() => {
  const v = video.value
  if (!v) return ''
  if (v.visibility === 'public') return 'Algemeen beschikbaar'
  if (v.visibility === 'private') return `Alleen eigen organisatie (${v.owner.name})`
  const names = v.accessOrganisations.map((o) => o.name)
  return names.length > 0
    ? `Selectief beschikbaar: ${names.join(', ')}`
    : 'Selectief beschikbaar: geen organisaties meer gekozen. Alleen de eigenaar ziet deze video.'
})
const canSave = computed(() => !busy.value && isAvailabilityValid(form.availability))

function gone() {
  video.value = null
  editing.value = false
  loadError.value = NOT_AVAILABLE
  emit('changed')
}

onMounted(async () => {
  try {
    video.value = await getAdminVideo(props.videoId)
    if (props.initialMode === 'edit' && !isDeleted.value) await startEditing()
  } catch (err) {
    if (err.status === 404) gone()
    else loadError.value = err.message
  }
})

const currentAvailability = () => ({
  visibility: video.value.visibility,
  accessOrganisationIds: video.value.accessOrganisations.map((o) => o.id),
})

async function startEditing() {
  form.name = video.value.name
  form.description = video.value.description ?? ''
  form.availability = currentAvailability()
  fieldErrors.value = {}
  formError.value = ''
  editing.value = true
  try {
    // "Selectief": every active organisation except the owner (FR-009a).
    const all = await listActiveOrganisations()
    organisations.value = all.filter((o) => o.id !== video.value.owner.id).map((o) => ({ id: o.id, name: o.name }))
  } catch {
    organisations.value = []
  }
}

async function save() {
  if (!canSave.value) return
  // Ask first when organisations lose access, exactly as the owner is asked (specs/003 FR-017a).
  const lost = countLosingAccess(currentAvailability(), form.availability, organisations.value.map((o) => o.id))
  if (lost > 0) {
    const ok = await confirmDialog({ title: 'Beschikbaarheid beperken?', body: confirmationText(lost), confirmLabel: 'Wijzigen' })
    if (!ok) return
  }
  busy.value = true
  fieldErrors.value = {}
  formError.value = ''
  try {
    video.value = await updateAdminVideo(props.videoId, {
      name: form.name,
      description: form.description,
      visibility: form.availability.visibility,
      accessOrganisationIds: form.availability.visibility === 'selective' ? form.availability.accessOrganisationIds : [],
    })
    editing.value = false
    toast('Wijzigingen opgeslagen')
    emit('changed')
  } catch (err) {
    if (err.status === 404) gone()
    else if (Object.keys(err.fields ?? {}).length > 0) fieldErrors.value = err.fields
    else formError.value = err.message
  } finally {
    busy.value = false
  }
}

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

    <div v-else-if="video && !editing" class="view" data-test="view">
      <div class="th-wrap">
        <img class="th" :src="video.thumbnailUrl" :alt="video.name" />
        <PlayButton :video="video" size="large" admin />
      </div>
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
          {{ availabilityText }}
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

    <form v-else-if="video && editing" id="admin-video-edit-form" class="edit" novalidate @submit.prevent="save">
      <p class="note" data-test="edit-note">Je wijzigt een video van {{ video.owner.name }}. De wijziging komt in het logboek.</p>
      <label class="label" for="admin-video-edit-name">Naam</label>
      <input id="admin-video-edit-name" v-model="form.name" class="input" maxlength="255" data-test="edit-name" />
      <span v-if="fieldErrors.name" class="problem" role="alert">{{ fieldErrors.name }}</span>

      <DescriptionField v-model="form.description" class="spaced" id="admin-video-edit-description" :max="descriptionMaxLength" :rows="4" />
      <span v-if="fieldErrors.description" class="problem" role="alert">{{ fieldErrors.description }}</span>

      <AvailabilityPicker v-model="form.availability" class="spaced" :organisations="organisations" id-prefix="admin-video-edit" subject="adminVideo" />
      <span v-if="video.owner.deleted" class="note">{{ DELETED_OWNER_NOTE }}</span>
      <span v-if="fieldErrors.accessOrganisationIds || fieldErrors.visibility" class="problem" role="alert">
        {{ fieldErrors.accessOrganisationIds ?? fieldErrors.visibility }}
      </span>
      <p v-if="formError" class="error" role="alert">{{ formError }}</p>
    </form>

    <template #foot>
      <template v-if="editing">
        <button type="button" class="btn btn-ghost" @click="editing = false">Annuleren</button>
        <button type="submit" form="admin-video-edit-form" class="btn btn-primary" :disabled="!canSave" data-test="save">Opslaan</button>
      </template>
      <template v-else>
        <template v-if="video && !isDeleted">
          <button type="button" class="btn btn-danger" data-test="delete" @click="remove">Verwijderen</button>
          <button type="button" class="btn" data-test="edit" @click="startEditing">Wijzigen</button>
        </template>
        <button type="button" class="btn btn-primary" data-test="close" @click="emit('close')">Sluiten</button>
      </template>
    </template>
  </Modal>
</template>

<style scoped>
.view, .edit { display: grid; gap: 8px; }
.th-wrap { position: relative; line-height: 0; }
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
.label { font-size: 0.85rem; font-weight: 500; }
.spaced { margin-top: 8px; }
.problem { color: var(--err); font-weight: 500; font-size: 0.85rem; }
.error { padding: 8px 14px; border-radius: var(--r); background: var(--err-soft); color: var(--err); margin: 0; }
</style>
