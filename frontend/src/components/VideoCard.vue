<script setup>
// One video in the video library (specs/023 contracts/ui.md § 6, research R9). The name, description
// and availability of an own video are changed on the card itself; a video of another organisation is
// only shown. The administrator changes every video, on the same card (specs/026 FR-053). The card knows
// nothing of the page: `save(changes)` comes from outside. Each row has a fixed height, so all cards are
// equally high.
import { computed, ref } from 'vue'
import { getVideo, listOtherOrganisations } from '../api/videos'
import { AVAILABILITY_STATUS } from '../lib/availability'
import { formatDurationHms, formatSize } from '../lib/format'
import { toast } from '../lib/ui'
import AvailabilityDialog from './AvailabilityDialog.vue'
import AvailabilityMenu from './AvailabilityMenu.vue'
import Icon from './Icon.vue'
import InlineTextField from './InlineTextField.vue'
import OwnerPill from './OwnerPill.vue'
import VideoModePill from './VideoModePill.vue'

const NAME_MAX = 255

const props = defineProps({
  video: { type: Object, required: true },
  // The other organisations, or null when they are not known (yet).
  organisations: { type: Array, default: null },
  descriptionMaxLength: { type: Number, default: 1000 },
  // (changes) => Promise<video>; only the changed field is in `changes`.
  save: { type: Function, required: true },
  // Only the icon of the availability, where the name of the owner needs the room (specs/027 T050).
  iconOnlyAvailability: { type: Boolean, default: false },
  // Whether it can be changed; without it only an own video.
  editable: { type: Boolean, default: undefined },
  // 'video', or 'adminVideo' for the administrator, who is not the owner.
  subject: { type: String, default: 'video' },
  // (id) => Promise<[video, other organisations]>, asked right before the availability changes.
  loadChoices: { type: Function, default: (id) => Promise.all([getVideo(id), listOtherOrganisations()]) },
})
// 'changed': the server has another availability than the card. 'gone': the video no longer exists.
const emit = defineEmits(['changed', 'editing', 'delete', 'gone', 'filter-owner'])

const canEdit = computed(() => props.editable ?? props.video.owner.isOwn)

// What AvailabilityDialog needs after a choice, from the server at that moment: nobody loses access
// without a question because the card was old (specs/023 research R6).
const change = ref(null) // { to, availability, organisations }
let busy = false
async function pick(to) {
  if (busy || (to === props.video.visibility && to !== 'selective')) return
  busy = true
  try {
    const [video, organisations] = await props.loadChoices(props.video.id)
    emit('changed', { visibility: video.visibility, accessOrganisations: video.accessOrganisations })
    if (to === video.visibility && to !== 'selective') return
    change.value = { to, organisations, availability: { visibility: video.visibility, accessOrganisations: video.accessOrganisations ?? [] } }
  } catch (error) {
    if (error.status === 404) emit('gone')
    else if (error.status !== 401) toast('Aanpassen lukt nu niet. Probeer het later opnieuw.')
  } finally {
    busy = false
  }
}

// Both texts can be open at the same time when saving one of them failed.
const open = { name: false, description: false }
function onEditing(field, now) {
  open[field] = now
  emit('editing', open.name || open.description)
}

const root = ref(null)
defineExpose({ focus: () => (root.value?.querySelector('button') ?? root.value)?.focus() })
</script>

<template>
  <li ref="root" class="video-card" tabindex="-1" data-test="video">
    <img class="th" :src="video.thumbnailUrl" alt="" loading="lazy" draggable="false" />
    <InlineTextField
      field="name"
      :value="video.name"
      :max="NAME_MAX"
      :label="`Naam van ${video.name}`"
      :readonly="!canEdit"
      :save="(name) => save({ name })"
      required
      @editing="onEditing('name', $event)"
    />
    <div class="labels">
      <OwnerPill :owner="video.owner" @filter="emit('filter-owner', $event)" />
      <VideoModePill :mode="video.videoMode" />
      <AvailabilityMenu
        v-if="canEdit"
        class="availability"
        :icon-only="iconOnlyAvailability"
        :visibility="video.visibility"
        :label="`Beschikbaarheid van ${video.name}: ${AVAILABILITY_STATUS[video.visibility].label}, wijzigen`"
        :selective-disabled="organisations?.length === 0 && video.visibility !== 'selective'"
        @pick="pick"
      />
    </div>
    <InlineTextField
      field="description"
      :value="video.description ?? ''"
      :max="descriptionMaxLength"
      :label="`Beschrijving van ${video.name}`"
      :readonly="!canEdit"
      :save="(description) => save({ description })"
      multiline
      placeholder="Beschrijving toevoegen"
      @editing="onEditing('description', $event)"
    />
    <span class="meta">{{ formatDurationHms(video.durationSeconds) }} · {{ formatSize(video.fileSizeBytes) }}</span>
    <slot name="details" />
    <div class="actions">
      <slot name="actions" />
      <button v-if="canEdit" type="button" class="btn btn-danger btn-sm" :aria-label="`Verwijderen: ${video.name}`" data-test="delete" @click="emit('delete')">
        <Icon name="trash" :size="14" />Verwijderen
      </button>
    </div>
    <AvailabilityDialog
      v-if="change"
      :subject="subject"
      :availability="change.availability"
      :organisations="change.organisations"
      :to="change.to"
      :save="save"
      @saved="change = null"
      @cancel="change = null"
      @gone="change = null"
    />
  </li>
</template>

<style scoped>
.video-card {
  --pad: 12px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
  align-content: start;
  min-width: 0;
  padding: var(--pad);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  background: var(--surface);
  box-shadow: var(--shadow);
}
/* The picture fills the top of the card. */
.th {
  width: calc(100% + 2 * var(--pad));
  margin: calc(-1 * var(--pad)) calc(-1 * var(--pad)) 4px;
  aspect-ratio: 2 / 1;
  object-fit: cover;
  border-radius: calc(var(--r-lg) - 1px) calc(var(--r-lg) - 1px) 0 0;
  border-bottom: 1px solid var(--line);
  background: var(--surface-2);
}
.labels { display: flex; gap: 6px; align-items: center; min-width: 0; height: 36px; }
.labels > :deep(.pill) { min-width: 0; flex-shrink: 1; }
.availability { margin-left: auto; flex-shrink: 0; }
/* A bit tighter, so the owner and the type fit next to it on the narrowest card. */
.availability:not(.icon-only) > :deep(.availability-button) { padding: 0 6px; gap: 4px; }
.meta { font-size: 0.82rem; color: var(--muted); white-space: nowrap; }
.actions { display: flex; gap: 8px; height: 30px; }
</style>
