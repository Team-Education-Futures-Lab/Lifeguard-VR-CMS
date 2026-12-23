<script setup>
// The window "Video toevoegen" (specs/023 contracts/ui.md § 4, research R2): one video at a time.
// "Uploaden" starts the upload of that video and shows the next one at once. Every file is checked in
// the browser when the window opens; "Uploaden" stays off while a file is being checked or is invalid
// (specs/002 FR-013). The type, 360° or flat, is shown but cannot be chosen (specs/012 FR-003).
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { listOtherOrganisations } from '../api/videos'
import { formatSize } from '../lib/format'
import { checkVideo } from '../lib/videoCheck'
import { createPreview } from '../lib/videoPreview'
import AvailabilityMenu from './AvailabilityMenu.vue'
import AvailabilityPicker, { isAvailabilityValid } from './AvailabilityPicker.vue'
import DescriptionField from './DescriptionField.vue'
import Icon from './Icon.vue'
import Modal from './Modal.vue'
import UploadRefusals from './UploadRefusals.vue'

const props = defineProps({
  files: { type: Array, required: true },
  settings: { type: Object, required: true },
})
// 'upload': start this one video.
const emit = defineEmits(['upload', 'close'])

const startName = (file) => file.name.replace(/\.mp4$/i, '').slice(0, 255)
// The videos that were not started yet; the first one is in the window.
const entries = reactive(
  props.files.map((file, index) => ({
    key: index + 1,
    file,
    name: startName(file),
    description: '',
    // Always private at first, whatever the server's default is (specs/023 FR-011).
    availability: { visibility: 'private', accessOrganisationIds: [] },
    check: { status: 'checking' },
    preview: null,
  })),
)
const entry = computed(() => entries[0])
const started = ref(0)
const total = computed(() => started.value + entries.length)
const step = computed(() => (total.value > 1 ? `${started.value + 1} van ${total.value}` : ''))
const invalid = computed(() => entry.value?.check.status === 'invalid')

const descriptionMax = computed(() => props.settings.descriptionMaxLength ?? 1000)
const organisations = ref([])

onMounted(() => {
  listOtherOrganisations()
    .then((list) => (organisations.value = list))
    .catch(() => (organisations.value = []))
  for (const item of entries) {
    checkVideo(item.file, props.settings)
      .then((result) => (item.check = result))
      .catch(() => (item.check = { status: 'unknown' }))
    createPreview(item.file).then((url) => (item.preview = url)).catch(() => {})
  }
})

const canUpload = computed(
  () => Boolean(entry.value) && ['ok', 'unknown'].includes(entry.value.check.status) && isAvailabilityValid(entry.value.availability),
)

// The focus starts in "Naam", or on the bin when all you can do is take the video out.
const form = ref(null)
const announcement = ref('')
const focusStep = () => form.value?.querySelector(invalid.value ? '[data-test="remove-entry"]' : '[data-test="entry-name"]')?.focus()
watch(
  () => entry.value?.key,
  async (key) => {
    if (!key) return
    announcement.value = `${step.value ? `Video ${step.value}` : 'Video'}: ${entry.value.file.name}`
    await nextTick()
    focusStep()
  },
)
// The check of the first video ends after the window opened. Never while someone is already typing.
watch(invalid, async (now) => {
  if (!now || entry.value.name !== startName(entry.value.file)) return
  if (document.activeElement?.dataset.test !== 'entry-name') return
  await nextTick()
  focusStep()
})

function next() {
  entries.shift()
  if (entries.length === 0) emit('close')
}

function submit() {
  if (!canUpload.value) return
  const { file, name, description, availability } = entry.value
  emit('upload', {
    file,
    name,
    description,
    visibility: availability.visibility,
    accessOrganisationIds: availability.visibility === 'selective' ? availability.accessOrganisationIds : [],
  })
  started.value++
  next()
}

// The bin skips one video, the cross closes the window; what was started goes on (specs/026
// contracts/ui.md § 3). The second click of a double click would take out the next video unseen.
const onRemove = (event) => event.detail <= 1 && next()
// Nor does it take the focus from the next video: that step has another height, so it lands anywhere.
const onSecondPress = (e) => e.detail > 1 && !e.target.closest('input, textarea') && e.preventDefault()

// A double click, or Enter held down, would start the next video unseen.
const onUploadClick = (e) => e.detail > 1 && e.preventDefault()
const onEnter = (e) => e.repeat && e.target.tagName !== 'TEXTAREA' && e.preventDefault()
</script>

<template>
  <Modal title="Video toevoegen" width="640px" @close="emit('close')">
    <p class="sr-only" role="status" data-test="step-status">{{ announcement }}</p>
    <UploadRefusals />
    <form id="upload-dialog-form" ref="form" class="step" @submit.prevent="submit" @keydown.enter="onEnter" @mousedown="onSecondPress">
      <div v-if="entry" :key="entry.key" class="entry" :class="{ invalid }" data-test="entry">
        <div class="entry-head">
          <span v-if="step" class="counter" data-test="step">{{ step }}</span>
          <button
            type="button"
            class="icon-btn remove"
            :aria-label="`${entry.file.name} uit de lijst halen`"
            title="Uit de lijst halen"
            data-test="remove-entry"
            @click="onRemove"
          >
            <Icon name="trash" :size="18" />
          </button>
        </div>
        <div class="preview" :style="entry.preview ? { backgroundImage: `url(${entry.preview})` } : null" aria-hidden="true">
          <Icon v-if="!entry.preview" name="film" :size="20" />
        </div>
        <div class="details">
          <label class="label" :for="`video-name-${entry.key}`">Naam</label>
          <input
            :id="`video-name-${entry.key}`"
            v-model="entry.name"
            class="input"
            maxlength="255"
            data-autofocus
            data-test="entry-name"
            :aria-describedby="`video-file-${entry.key}`"
          />
          <span :id="`video-file-${entry.key}`" class="muted small file">{{ entry.file.name }} · {{ formatSize(entry.file.size) }}</span>
          <span v-if="entry.check.status === 'checking'" class="muted small" data-test="checking">Bestand wordt gecontroleerd…</span>
          <p v-else-if="invalid" class="problem" role="alert" data-test="problem">{{ entry.check.message }}</p>
          <p v-else-if="entry.check.videoMode === '360'" class="mode small" data-test="video-mode-info">
            <strong>360°-video</strong> — In de VR-bril kijk je er helemaal omheen.
          </p>
          <p v-else-if="entry.check.videoMode === 'flat'" class="mode small" data-test="video-mode-info">
            <strong>Platte video</strong> — In de VR-bril zie je hem op een scherm, zoals een gewone video.
          </p>
          <p v-else class="mode small muted" data-test="video-mode-info">
            Het soort video (360° of plat) wordt na het uploaden bepaald.
          </p>

          <!-- Before the description, so the menu has room below it. -->
          <div class="spaced availability">
            <span class="label">Beschikbaarheid</span>
            <AvailabilityMenu
              class="who"
              :visibility="entry.availability.visibility"
              :selective-disabled="organisations.length === 0"
              @pick="entry.availability = { ...entry.availability, visibility: $event }"
            />
            <AvailabilityPicker
              v-if="entry.availability.visibility === 'selective'"
              v-model="entry.availability"
              :organisations="organisations"
            />
          </div>

          <DescriptionField v-model="entry.description" class="spaced" :id="`video-description-${entry.key}`" :max="descriptionMax" />
        </div>
      </div>
    </form>
    <template #foot>
      <button
        type="submit"
        form="upload-dialog-form"
        class="btn btn-primary"
        :disabled="!canUpload"
        data-test="upload-start"
        @click="onUploadClick"
        @keydown.enter="onEnter"
      >
        Uploaden
      </button>
    </template>
  </Modal>
</template>

<style scoped>
.entry { display: grid; grid-template-columns: 160px minmax(0, 1fr); gap: 10px 14px; align-items: start; }
.entry-head { grid-column: 1 / -1; display: flex; align-items: center; min-height: 34px; }
.counter { font-weight: 600; }
.remove { margin-left: auto; color: var(--err); }
.remove:hover { background: var(--err-soft); color: var(--err); }
.preview {
  aspect-ratio: 2 / 1;
  border-radius: var(--r-sm);
  /* contain: a flat or upright video is shown whole (specs/012 contracts/ui.md). */
  background: var(--surface-2) center / contain no-repeat;
  display: grid;
  place-items: center;
  color: var(--faint);
}
.details { display: grid; gap: 4px; min-width: 0; }
.file { overflow-wrap: anywhere; }
.label { font-size: 0.85rem; font-weight: 500; }
.problem { margin: 4px 0 0; padding: 8px 10px; border-radius: var(--r-sm); background: var(--err-soft); color: var(--err); font-weight: 500; font-size: 0.9rem; }
.mode { margin: 4px 0 0; }
.spaced { margin-top: 8px; }
.availability { display: grid; justify-items: start; gap: 6px; }
.who { width: 160px; }
.who :deep(.availability-button) { width: 100%; justify-content: space-between; }
@media (max-width: 560px) {
  .entry { grid-template-columns: minmax(0, 1fr); }
  .preview { max-width: 200px; width: 100%; }
}
</style>
