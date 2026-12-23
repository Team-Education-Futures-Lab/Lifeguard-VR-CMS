<script setup>
// Changing the availability of a course (specs/009 FR-006, FR-007, contracts/ui.md
// § Beschikbaarheid wijzigen) or a video (specs/023 contracts/ui.md § 5): who sees it. A course does
// not have to be published again for it. Also before the course is live (specs/020 FR-016): then nobody else sees it yet, so nobody loses it.
// Restricting asks something only when others use it: for a course the organisations that took it over
// and lose access (specs/026 FR-054), for a video when the server says so (409 video_in_use_warning,
// specs/026 research R3). A warning about restricted videos (409 shared_videos_warning) asks
// "Doorgaan" before the request is sent again.
// The setting `to` was already chosen in the menu of an availability button (specs/020 FR-016):
// "selective" only asks for the organisations; the others are sent at once and show nothing,
// unless one of those two questions comes up.
import { computed, ref, onMounted, onBeforeUnmount, watch } from 'vue'
import AvailabilityPicker, { isAvailabilityValid } from './AvailabilityPicker.vue'
import Icon from './Icon.vue'
import SharedVideosWarningDialog from './SharedVideosWarningDialog.vue'
import { countLosingReceivers } from '../lib/videoAccess'
import { losingReceiversQuestion } from '../lib/courseReference'
import { useDialogFocus } from '../lib/dialogFocus'
import { toast } from '../lib/ui'

const props = defineProps({
  // 'video', 'adminVideo' or 'course'
  subject: { type: String, required: true, validator: (v) => ['video', 'adminVideo', 'course'].includes(v) },
  // { visibility, accessOrganisations: [{ id, name }] }
  availability: { type: Object, required: true },
  organisations: { type: Array, default: () => [] },
  // The organisations that took the course over (specs/010 FR-019): [{ id, name }].
  receivers: { type: Array, default: () => [] },
  // Whether a course has a live version; without one other organisations do not see it.
  live: { type: Boolean, default: false },
  // 'private' | 'selective' | 'public'
  to: { type: String, required: true },
  // (choices) => Promise<what was saved>
  save: { type: Function, required: true },
})
// 'ask': there is something to see, a choice or a question. 'gone': the course or video no longer exists.
const emit = defineEmits(['saved', 'cancel', 'ask', 'gone'])
const isCourse = computed(() => props.subject === 'course')

const current = computed(() => ({
  visibility: props.availability.visibility,
  accessOrganisationIds: props.availability.accessOrganisations.map((o) => o.id),
}))
const choice = ref({ ...current.value, visibility: props.to })
/** Nothing to fill in: the choice is sent straight away. */
const direct = computed(() => props.to !== 'selective')
const title = computed(() => (direct.value ? 'Beschikbaarheid wijzigen' : 'Organisaties kiezen'))
const valid = computed(() => isAvailabilityValid(choice.value))
const losing = computed(() =>
  isCourse.value && props.live
    ? countLosingReceivers(props.receivers, current.value, choice.value, props.organisations.map((o) => o.id))
    : 0,
)
// "Selectief" whose organisations are all gone.
const nobodyLeft = computed(() => !isCourse.value && current.value.visibility === 'selective' && current.value.accessOrganisationIds.length === 0)
const inUse = ref(null) // { message, organisationCount } of a 409 video_in_use_warning
const restrictText = computed(() => inUse.value?.message ?? losingReceiversQuestion(losing.value))
const askRestrict = ref(false)
const warning = ref(null) // the videos of a 409 shared_videos_warning
const busy = ref(false)

const root = ref(null)
useDialogFocus(root)
watch(() => !direct.value || askRestrict.value || Boolean(warning.value), (visible) => visible && emit('ask'), { immediate: true })

const choices = () => ({
  visibility: choice.value.visibility,
  accessOrganisationIds: choice.value.visibility === 'selective' ? choice.value.accessOrganisationIds : [],
})

async function send(acknowledgedVideoIds = []) {
  busy.value = true
  const acknowledged = isCourse.value
    ? { acknowledgedVideoIds }
    : inUse.value && { acknowledgedOrganisationCount: inUse.value.organisationCount }
  try {
    const doc = await props.save({ ...choices(), ...acknowledged })
    warning.value = null
    toast('Beschikbaarheid opgeslagen')
    emit('saved', doc)
  } catch (error) {
    if (error.code === 'shared_videos_warning') {
      warning.value = error.videos
      return
    }
    if (error.code === 'video_in_use_warning') {
      inUse.value = error
      askRestrict.value = true
      return
    }
    if (error.status === 404) {
      emit('gone')
      return
    }
    if (error.status !== 401) toast(error.status === 400 || error.status === 409 ? error.message : 'Opslaan is niet gelukt. Probeer het opnieuw.')
    if (direct.value) emit('cancel')
  } finally {
    busy.value = false
  }
}

function onSave() {
  if (!valid.value) return
  if (losing.value > 0 && !askRestrict.value) {
    askRestrict.value = true
    return
  }
  send()
}

// Without a form there is nothing to go back to.
function cancelRestrict() {
  askRestrict.value = false
  inUse.value = null
  if (direct.value) emit('cancel')
}
function cancelWarning() {
  warning.value = null
  cancelRestrict()
}

const onKey = (e) => e.key === 'Escape' && !warning.value && emit('cancel')
onMounted(() => {
  window.addEventListener('keydown', onKey)
  if (direct.value) onSave()
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <Teleport to="body">
    <div v-if="!direct || askRestrict" class="backdrop availability-backdrop" @mousedown.self="emit('cancel')">
      <!-- The question is a new window for the keyboard: the focus starts at its first button. -->
      <div :key="String(askRestrict)" ref="root" class="modal" role="dialog" aria-modal="true" :aria-label="title" :aria-describedby="askRestrict ? 'restrict-text' : undefined" data-test="availability-dialog" style="width: min(480px, 100%)">
        <div class="modal-head"><h2>{{ title }}</h2></div>
        <div v-if="askRestrict" class="modal-body">
          <div class="caution">
            <Icon name="alert" :size="20" />
            <p id="restrict-text" data-test="restrict-question">{{ restrictText }}</p>
          </div>
        </div>
        <div v-else class="modal-body">
          <p v-if="nobodyLeft" class="caution" data-test="nobody-left"><Icon name="alert" :size="20" />Niemand anders ziet deze video nu.</p>
          <AvailabilityPicker v-model="choice" :organisations="organisations" :subject="subject" />
          <p v-if="isCourse && !live" class="muted small not-live" data-test="availability-not-live">
            Andere organisaties zien deze cursus pas nadat je hem publiceert.
          </p>
        </div>
        <div class="modal-foot">
          <template v-if="askRestrict">
            <button class="btn btn-ghost" data-test="restrict-cancel" @click="cancelRestrict">Annuleren</button>
            <button class="btn btn-primary" data-test="restrict-confirm" :disabled="busy" @click="onSave">Wijzigen</button>
          </template>
          <template v-else>
            <button class="btn btn-ghost" data-test="availability-cancel" @click="emit('cancel')">Annuleren</button>
            <button class="btn btn-primary" data-test="availability-save" :disabled="!valid || busy" @click="onSave">Opslaan</button>
          </template>
        </div>
      </div>
    </div>
    <SharedVideosWarningDialog
      v-if="warning"
      :videos="warning"
      @cancel="cancelWarning"
      @continue="send(warning.map((video) => video.id))"
    />
  </Teleport>
</template>

<style scoped>
.availability-backdrop { z-index: 60; }
.modal-body p { margin: 0; }
/* Stands out with a colour and an icon (specs/023 FR-038). */
.modal-body .caution {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border-left: 4px solid var(--todo);
  border-radius: var(--r-sm);
  background: var(--todo-soft);
  font-weight: 500;
}
.caution > svg { color: var(--todo); }
.modal-body .not-live { margin: 12px 0 0; }
</style>
