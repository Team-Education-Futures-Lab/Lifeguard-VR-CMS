<script setup>
// The course editor on a local copy of the draft, with "Opslaan", undo/redo and a
// question before leaving with unsaved changes (specs/004 FR-009, FR-009a, FR-020a, research R10).
// The bar has the title menu, one button for the publication and who sees the course (specs/021
// contracts/ui.md, specs/009 and specs/020 contracts/ui.md).
import { ref, computed, nextTick, onMounted, onBeforeUnmount, watch } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'
import { changeCourseAvailability, getCourse, publishCourse, saveCourse, saveCourseDetails, unpublishCourse } from '../api/courses'
import { listOtherOrganisations } from '../api/videos'
import { toEditor } from '../lib/courseMapping'
import { confirmAndDeleteCourse } from '../lib/courseDelete'
import { useCourseHistory } from '../lib/history'
import { confirmDialog, toast } from '../lib/ui'
import { provideEditor } from './context'
import Icon from '../components/Icon.vue'
import CanvasEditor from './CanvasEditor.vue'
import { modalOpen } from '../lib/dialogFocus'
import CompletenessStatus from './CompletenessStatus.vue'
import PublishButton from './PublishButton.vue'
import PublishDialog from './PublishDialog.vue'
import AvailabilityButton from './AvailabilityButton.vue'
import CourseMenu from './CourseMenu.vue'
import UnpublishDialog from './UnpublishDialog.vue'
import AvailabilityDialog from '../components/AvailabilityDialog.vue'
import SharedVideosWarningDialog from '../components/SharedVideosWarningDialog.vue'
import VideoModePill from '../components/VideoModePill.vue'

// `notice`: a short message to show right away, after a publication that gave a new draft.
const props = defineProps({ doc: Object, notice: { type: String, default: '' } })
// A publication made a new draft (new ids): the view loads the editor again with it (research R14).
const emit = defineEmits(['published'])
const initial = toEditor(props.doc)
const course = ref(initial.course)
const history = useCourseHistory(() => course.value)
const ed = provideEditor({
  course,
  stepVideos: initial.stepVideos,
  doc: props.doc,
  history,
  save: (payload) => saveCourse(props.doc.id, payload),
  saveDetails: (details) => saveCourseDetails(props.doc.id, details),
  publish: (choices) => publishCourse(props.doc.id, choices),
  unpublish: () => unpublishCourse(props.doc.id),
})

const courseMenu = ref(null)
const publishButton = ref(null)

// Short feedback after a successful save (verbeterronde 005, punt 1): a check with "Opgeslagen", or
// "Opgeslagen, nog n punten open" so that open messages never read as a failed save.
const FLASH_MS = 2500
const savedFlash = ref('')
let flashTimer = null
function flash(message) {
  savedFlash.value = message
  clearTimeout(flashTimer)
  flashTimer = setTimeout(() => (savedFlash.value = ''), FLASH_MS)
}
async function onSave() {
  if (!(await ed.saveDraft())) return
  const open = ed.issues.issues.length
  flash(open === 0 ? 'Opgeslagen' : `Opgeslagen, nog ${open} ${open === 1 ? 'punt' : 'punten'} open`)
}
if (props.notice) flash(props.notice)
// The open title menu says it itself (specs/021 research R9).
watch(
  () => ed.detailsState,
  (state) => state === 'saved' && !ed.detailsOpen && flash('Opgeslagen'),
)

const SAVE_LABELS = ['Opslaan', 'Opslaan…', 'Opgeslagen']
const saveLabel = computed(() => (ed.saving ? 'Opslaan…' : ed.canSave ? 'Opslaan' : 'Opgeslagen'))

// Windows from the bar: publishing for the first time, "Van bril halen", and the availability.
const dialog = ref(null) // null | 'publish' | 'unpublish' | 'availability'
const live = computed(() => ed.publication.publication)
const shared = computed(() => ed.availability.visibility !== 'private')
// The other active organisations for "Selectief" (specs/009 FR-003), loaded when a
// dialog with the picker opens. Without them only "Selectief" cannot be chosen.
const organisations = ref([])
async function loadOrganisations() {
  try {
    organisations.value = await listOtherOrganisations()
    return true
  } catch {
    organisations.value = []
    return false
  }
}
/** Who took the course over at this moment: that decides whether restricting it asks something. */
async function loadReceivers() {
  try {
    ed.receivers = (await getCourse(props.doc.id)).receivers ?? []
    return true
  } catch {
    return false
  }
}
// The setting chosen in one of the two availability buttons (specs/020 FR-016, specs/021 FR-018).
const availabilityTo = ref('private')
let choosing = false
// Chosen in the title menu: that closes when there is something to ask, and gets the focus back.
let fromMenu = false
async function pickAvailability(visibility) {
  if (choosing || dialog.value) return
  if (visibility !== 'selective' && visibility === ed.availability.visibility) return
  choosing = true
  fromMenu = ed.detailsOpen
  const restricts = visibility !== 'public' && Boolean(live.value)
  const loaded = await Promise.all([loadOrganisations(), restricts ? loadReceivers() : true])
  choosing = false
  // Without the organisations there is nothing to choose from, and no way to tell who loses the course.
  if (loaded.includes(false) && (visibility === 'selective' || restricts)) {
    toast('Opslaan is niet gelukt. Probeer het opnieuw.')
    return
  }
  availabilityTo.value = visibility
  dialog.value = 'availability'
}
async function closeAvailability() {
  dialog.value = null
  if (!fromMenu || ed.detailsOpen) return
  await nextTick()
  courseMenu.value?.focus()
}
function courseGone() {
  closeAvailability()
  toast('Deze cursus is niet meer beschikbaar.')
}
function availabilitySaved(result) {
  ed.applyAvailability(result)
  closeAvailability()
}

// "Publiceren" and "Bijwerken" (specs/006 US1–US3, specs/021 US1, research R4): everything is saved
// first. Only a course that is not live yet asks for a confirmation.
async function onPublish() {
  const ready = await ed.preparePublish()
  if (ready === 'nothing') flash('Alles is al bijgewerkt')
  if (ready !== 'ready') publishButton.value?.focusIfLost()
  else if (live.value) sendPublish()
  else dialog.value = 'publish'
}
async function sendPublish(acknowledgedVideoIds) {
  dialog.value = null
  const wasLive = Boolean(live.value)
  const lastNumber = ed.publication.lastPublishedVersionNumber
  const result = await ed.publish(acknowledgedVideoIds)
  publishButton.value?.focusIfLost()
  if (!result) return
  const number = result.publication?.versionNumber
  // FR-017: the last published version went live again, with its own number.
  const again = !wasLive && number === lastNumber
  const message = wasLive
    ? `Bijgewerkt naar versie ${number}`
    : again
      ? `Versie ${number} staat weer op de VR-brillen`
      : `Gepubliceerd als versie ${number}`
  if (result.draftVersionNumber !== ed.draftVersionNumber) {
    emit('published', result, message)
    return
  }
  ed.applyPublication(result)
  flash(message)
}
// The warning about restricted videos (specs/009 US3): "Doorgaan" only confirms the videos,
// "Annuleren" stops; the saved draft stays as it is.
function continueSharing() {
  const { videos } = ed.shareWarning
  ed.shareWarning = null
  sendPublish(videos.map((video) => video.id))
}

async function confirmUnpublish() {
  dialog.value = null
  if (await ed.unpublish()) flash('Cursus is van de bril gehaald')
  publishButton.value?.focusIfLost()
}
function openStep(nodeId) {
  ed.publishIssues = null
  ed.open(nodeId)
}

// A colleague published meanwhile (research R14): only a reload helps. The page may be left
// without the question about unsaved changes, those changes cannot be saved anyway.
let reloading = false

// Deleting from the title menu (specs/018 US4, specs/021 FR-021): the same confirmation as in "Mijn
// cursussen", then back there. Unsaved changes go with the course, so no question about them (FR-017).
const router = useRouter()
let leaving = false
async function onDelete() {
  ed.detailsOpen = false
  const deleted = await confirmAndDeleteCourse(
    {
      id: props.doc.id,
      name: course.value.name.trim() || ed.savedDetails.name,
      status: ed.publication.status,
      visibility: ed.availability.visibility,
      receiverCount: ed.receivers.length,
    },
    // No title may be saved on a deleted course.
    { beforeDelete: ed.cancelDetails },
  )
  if (!deleted) {
    ed.resumeDetails()
    await nextTick()
    courseMenu.value?.focus()
    return
  }
  leaving = true
  router.push({ path: '/course-library', query: { tab: 'mine' } })
}
function reload() {
  reloading = true
  window.location.reload()
}

function onKey(e) {
  // While publishing nothing may change: the editor starts again on the new draft (specs/021 R4).
  if (!(e.ctrlKey || e.metaKey) || ed.publishing || modalOpen() || e.target.closest?.('input, textarea')) return
  const k = e.key.toLowerCase()
  if (k === 'z' && !e.shiftKey) history.undo()
  else if (k === 'y' || (k === 'z' && e.shiftKey)) history.redo()
  else return
  e.preventDefault()
}
// Closing or reloading the page: the browser asks its own question.
function onBeforeUnload(e) {
  if (!ed.dirty || reloading || leaving) return
  e.preventDefault()
  e.returnValue = ''
}
onMounted(() => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('beforeunload', onBeforeUnload)
  // Just published: the editor started again, so the keyboard goes on where it was.
  if (props.notice) publishButton.value?.focusIfLost()
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('beforeunload', onBeforeUnload)
  history.stop()
  ed.stopDetails()
  clearTimeout(flashTimer)
})

// Leaving inside the app (specs/021 US4, research R7): a title that was just typed is saved first, and
// only what is still unsaved gives the question. A lost session sends the user to a login page: never
// block that.
const LOGIN_PATHS = ['/login', '/admin/login']
onBeforeRouteLeave(async (to) => {
  if (leaving || LOGIN_PATHS.includes(to.path)) return true
  await ed.flushDetails()
  if (!ed.dirty) return true
  const answer = await confirmDialog({
    title: 'Wijzigingen niet opgeslagen',
    body: 'Wil je je wijzigingen opslaan voordat je deze pagina verlaat?',
    confirmLabel: to.path === '/course-library' ? 'Opslaan en terug' : 'Opslaan en verlaten',
    extraLabel: 'Niet opslaan',
  })
  if (answer !== true) return answer === 'extra'
  // Only when everything is saved, also what changed meanwhile (FR-032).
  while (ed.dirty) if (!(await ed.saveDraft())) return false
  return true
})
</script>

<template>
  <div class="editor">
    <header class="bar">
      <!-- What is about the whole course, right after the title. Everything but the title has a fixed
           width, so only another title moves the buttons after it (specs/021 FR-034, research R8). -->
      <div class="left">
        <RouterLink to="/course-library" class="btn back" data-test="back"><Icon name="arrowleft" />Cursusbibliotheek</RouterLink>
        <div class="title-slot" data-test="title-slot">
          <CourseMenu ref="courseMenu" @pick="pickAvailability" @delete="onDelete" />
          <VideoModePill v-if="ed.videoMode === '360' || ed.videoMode === 'flat'" :mode="ed.videoMode" data-test="editor-video-mode" />
        </div>
        <PublishButton ref="publishButton" class="bar-button" @publish="onPublish" @unpublish="dialog = 'unpublish'" />
        <!-- Who sees the course, also before publishing (specs/020 US2). -->
        <AvailabilityButton class="bar-button" @pick="pickAvailability" />
      </div>

      <div class="right">
        <button class="icon-btn" :disabled="!history.canUndo.value || ed.publishing" title="Ongedaan maken (Ctrl+Z)" aria-label="Ongedaan maken" @click="history.undo()"><Icon name="undo" /></button>
        <button class="icon-btn" :disabled="!history.canRedo.value || ed.publishing" title="Opnieuw (Ctrl+Y)" aria-label="Opnieuw" @click="history.redo()"><Icon name="redo" /></button>
        <CompletenessStatus />
        <!-- Always as wide as the longest label, so saving never moves the bar (specs/018 FR-005). -->
        <button class="btn btn-save bar-button stack-labels" data-test="save" :disabled="!ed.canSave || ed.saving || ed.publishing" @click="onSave">
          <span>{{ saveLabel }}</span>
          <span v-for="l in SAVE_LABELS" :key="l" class="stack-ghost" aria-hidden="true" :data-label="l"></span>
        </button>
        <!-- Under the save button, outside the row: appearing or going never moves the bar (specs/018 R2). -->
        <span class="saved-flash" :class="{ on: savedFlash }" role="status" aria-live="polite" data-test="saved-flash">
          <template v-if="savedFlash"><Icon name="check" :size="15" />{{ savedFlash }}</template>
        </span>
      </div>
    </header>

    <!-- Publishing loads the editor again, so nothing may be typed meanwhile (specs/021 research R4). -->
    <div class="stage" :inert="ed.publishing || undefined">
      <CanvasEditor />
    </div>

    <PublishDialog
      v-if="dialog === 'publish'"
      mode="confirm"
      :visibility="ed.availability.visibility"
      :is-copy="Boolean(ed.basedOn)"
      @confirm="sendPublish()"
      @cancel="dialog = null"
    />
    <SharedVideosWarningDialog
      v-if="ed.shareWarning"
      :videos="ed.shareWarning.videos"
      @continue="continueSharing"
      @cancel="ed.shareWarning = null"
    />
    <AvailabilityDialog
      v-if="dialog === 'availability'"
      subject="course"
      :availability="ed.availability"
      :organisations="organisations"
      :receivers="ed.receivers"
      :live="Boolean(live)"
      :to="availabilityTo"
      :save="(choices) => changeCourseAvailability(props.doc.id, choices)"
      @ask="ed.detailsOpen = false"
      @saved="availabilitySaved"
      @cancel="closeAvailability"
      @gone="courseGone"
    />
    <PublishDialog
      v-if="ed.publishIssues"
      mode="issues"
      :issues="ed.publishIssues"
      @cancel="ed.publishIssues = null"
      @open-step="openStep"
    />
    <UnpublishDialog
      v-if="dialog === 'unpublish'"
      :has-unavailable-video="Boolean(live?.hasUnavailableVideo)"
      :shared="shared"
      :receiver-count="ed.receivers.length"
      @confirm="confirmUnpublish"
      @cancel="dialog = null"
    />
    <Teleport to="body">
      <div v-if="ed.draftReplaced" class="backdrop replaced-backdrop">
        <div class="modal" role="alertdialog" aria-modal="true" aria-label="Cursus is intussen gepubliceerd" data-test="draft-replaced" style="width: min(440px, 100%)">
          <div class="modal-head"><h2>Cursus is intussen gepubliceerd</h2></div>
          <div class="modal-body"><p>{{ ed.draftReplaced }}</p></div>
          <div class="modal-foot"><button class="btn btn-primary" data-test="reload" @click="reload">Pagina opnieuw laden</button></div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.editor { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 16px;
  background: var(--surface);
  border-bottom: 1px solid var(--line);
  position: relative;
  z-index: 20;
}
/* One line, always (specs/021 research R8). */
.left { display: flex; align-items: center; gap: 12px; flex: 1; min-width: 0; height: 40px; }
.left > * { flex-shrink: 0; }
.back { gap: 6px; padding: 0 12px 0 10px; }
.title-slot { display: flex; align-items: center; gap: 6px; flex: 0 1 auto; min-width: 0; max-width: 420px; }
.right { display: flex; align-items: center; gap: 6px; position: relative; flex-shrink: 0; height: 40px; }
.right > * { flex-shrink: 0; }
/* "Publiceren", who sees the course and "Opslaan" are exactly the same size (specs/021 contracts/ui.md § 1). */
.bar-button { width: 160px; height: 40px; }
.bar-button :deep(.availability-button[data-test='availability-button']) { width: 100%; height: 100%; justify-content: space-between; }
/* A small screen: less white space, more room for the title. */
@media (max-width: 1100px) {
  .bar { gap: 6px; padding-inline: 10px; }
  .left { gap: 6px; }
  .right { gap: 2px; }
  .back { gap: 4px; padding: 0 8px 0 6px; }
  .bar-button { width: 150px; }
}
.saved-flash {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border: 1px solid var(--line);
  border-radius: var(--r-sm);
  background: var(--surface);
  box-shadow: var(--shadow);
  color: var(--ok);
  font-size: 0.9rem;
  font-weight: 500;
  white-space: nowrap;
  pointer-events: none;
  visibility: hidden;
}
.saved-flash.on { visibility: visible; }
.saved-flash.on { animation: flash-in 0.25s ease-out; }
@keyframes flash-in { from { opacity: 0; transform: translateY(-2px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) {
  .saved-flash.on { animation: none; }
}
.replaced-backdrop { z-index: 70; }
.stage { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.stage > :deep(*) { flex: 1; min-height: 0; }
</style>
