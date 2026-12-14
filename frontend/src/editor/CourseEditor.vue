<script setup>
// The course editor on a local copy of the draft, with "Opslaan als concept", undo/redo and a
// question before leaving with unsaved changes (specs/004 FR-009, FR-009a, FR-020a, research R10),
// and "Publiceren" / "Onpubliceren" with the publication status (specs/006 contracts/ui.md), with
// who sees the course in the course library (specs/009 contracts/ui.md).
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'
import { changeCourseAvailability, publishCourse, saveCourse, unpublishCourse } from '../api/courses'
import { listOtherOrganisations } from '../api/videos'
import { toEditor } from '../lib/courseMapping'
import { confirmAndDeleteCourse } from '../lib/courseDelete'
import { useCourseHistory } from '../lib/history'
import { confirmDialog } from '../lib/ui'
import { isPlayerOpen } from '../lib/videoPlayer'
import { provideEditor } from './context'
import Icon from '../components/Icon.vue'
import Modal from '../components/Modal.vue'
import DescriptionField from '../components/DescriptionField.vue'
import CanvasEditor from './CanvasEditor.vue'
import OverviewList from './OverviewList.vue'
import CompletenessStatus from './CompletenessStatus.vue'
import PublicationStatus from '../components/PublicationStatus.vue'
import PublishDialog from './PublishDialog.vue'
import PublishMenu from './PublishMenu.vue'
import CourseMenu from './CourseMenu.vue'
import UnpublishDialog from './UnpublishDialog.vue'
import CourseAvailabilityDialog from './CourseAvailabilityDialog.vue'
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
  publish: (choices) => publishCourse(props.doc.id, choices),
  unpublish: () => unpublishCourse(props.doc.id),
})

const settingsMessage = computed(() => {
  if (!course.value.name.trim() || !course.value.description.trim()) return 'Vul een naam en een beschrijving in.'
  return ed.fieldErrors.name ?? ed.fieldErrors.description ?? ''
})

// Short feedback after a successful save (verbeterronde 005, punt 1): a check with "Concept
// opgeslagen", or "Opgeslagen, nog n punten open" so that open (red) messages never read as a
// failed save. The button turns green for a moment; with prefers-reduced-motion only the text shows.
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
  flash(open === 0 ? 'Concept opgeslagen' : `Opgeslagen, nog ${open} ${open === 1 ? 'punt' : 'punten'} open`)
}
if (props.notice) flash(props.notice)

const SAVE_LABELS = ['Opslaan als concept', 'Opslaan…', 'Opgeslagen']
const saveLabel = computed(() => (ed.saving ? 'Opslaan…' : ed.dirty ? 'Opslaan als concept' : 'Opgeslagen'))

// Publishing and unpublishing (specs/006 US1–US4, verbeterronde V2–V5), from the menu next to
// the status. The confirmation comes first; with messages of the completeness check the
// "Nog niet klaar" dialog opens straight away instead (FR-007).
const dialog = ref(null) // null | 'publish' | 'unpublish' | 'availability'
const live = computed(() => ed.publication.publication)
const shared = computed(() => ed.availability.visibility !== 'private')
// The other active organisations for "Selectief beschikbaar" (specs/009 FR-003), loaded when a
// dialog with the picker opens. Without them only "Selectief beschikbaar" cannot be chosen.
const organisations = ref([])
async function loadOrganisations() {
  try {
    organisations.value = await listOtherOrganisations()
  } catch {
    organisations.value = []
  }
}
// The choice to show again in the confirmation after "Annuleren" in the warning (contracts/ui.md).
const choiceAfterWarning = ref(null)
async function openWithOrganisations(name) {
  await loadOrganisations()
  dialog.value = name
}
function onPublish() {
  if (ed.issues.issues.length) ed.publish()
  else {
    choiceAfterWarning.value = null
    openWithOrganisations('publish')
  }
}
async function confirmPublish(choices) {
  dialog.value = null
  const wasLive = Boolean(live.value)
  const lastNumber = ed.publication.lastPublishedVersionNumber
  const result = await ed.publish(choices)
  if (!result) return
  const number = result.publication?.versionNumber
  // FR-017: the last published version went live again, with its own number.
  const message = !wasLive && number === lastNumber ? `Versie ${number} staat weer op de VR-brillen` : `Gepubliceerd als versie ${number}`
  if (result.draftVersionNumber !== ed.draftVersionNumber) {
    emit('published', result, message)
    return
  }
  ed.applyPublication(result)
  flash(message)
}
// The warning about restricted videos (specs/009 US3): "Doorgaan" sends the same choice again with
// the videos confirmed, "Annuleren" goes back to the confirmation with the choice still filled in.
function continueSharing() {
  const { videos, choices } = ed.shareWarning
  ed.shareWarning = null
  confirmPublish({ ...choices, acknowledgedVideoIds: videos.map((video) => video.id) })
}
function cancelSharing() {
  choiceAfterWarning.value = ed.shareWarning.choices
  ed.shareWarning = null
  dialog.value = 'publish'
}
function availabilitySaved(result) {
  dialog.value = null
  ed.applyAvailability(result)
}

async function confirmUnpublish() {
  dialog.value = null
  if (await ed.unpublish()) flash('Cursus is niet meer gepubliceerd')
}
function openStep(nodeId) {
  ed.publishIssues = null
  ed.open(nodeId)
}

// A colleague published meanwhile (research R14): only a reload helps. The page may be left
// without the question about unsaved changes, those changes cannot be saved anyway.
let reloading = false

// Deleting from the menu at the name (specs/018 US4): the same confirmation as in "Mijn cursussen",
// then back there. Unsaved changes go with the course, so no question about them (FR-017).
const router = useRouter()
let leaving = false
async function onDelete() {
  const deleted = await confirmAndDeleteCourse({
    id: props.doc.id,
    name: course.value.name,
    status: ed.publication.status,
    visibility: ed.availability.visibility,
    receiverCount: ed.receivers.length,
  })
  if (!deleted) return
  leaving = true
  router.push({ path: '/course-library', query: { tab: 'mine' } })
}
function reload() {
  reloading = true
  window.location.reload()
}

const VARIANTS = [
  { key: 'popover', label: 'Canvas' },
  { key: 'inspector', label: 'Canvas + paneel' },
  { key: 'list', label: 'Lijst' },
]

function onKey(e) {
  // While the video player is open, no key changes the course (specs/019 FR-009, research R7).
  if (isPlayerOpen()) return
  if (!(e.ctrlKey || e.metaKey) || e.target.closest('input, textarea')) return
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
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('beforeunload', onBeforeUnload)
  history.stop()
  clearTimeout(flashTimer)
})

// Leaving inside the app. A lost session sends the user to a login page: never block that.
const LOGIN_PATHS = ['/login', '/admin/login']
onBeforeRouteLeave((to) => {
  if (!ed.dirty || leaving || LOGIN_PATHS.includes(to.path)) return true
  return confirmDialog({
    title: 'Wijzigingen niet opgeslagen',
    body: 'Je wijzigingen gaan verloren als je deze pagina verlaat.',
    confirmLabel: 'Verlaten',
    danger: true,
  })
})
</script>

<template>
  <div class="editor">
    <header class="bar">
      <RouterLink to="/course-library" class="icon-btn" title="Terug naar de cursusbibliotheek" aria-label="Terug naar de cursusbibliotheek"><Icon name="left" /></RouterLink>
      <!-- Origin icon, name and the menu with the origin and "Naam en beschrijving…" (specs/018). -->
      <CourseMenu />
      <VideoModePill v-if="ed.videoMode === '360' || ed.videoMode === 'flat'" :mode="ed.videoMode" data-test="editor-video-mode" />
      <div class="publication-bar">
        <PublicationStatus
          :status="ed.publication.status"
          :publication="ed.publication.publication"
        />
        <PublishMenu
          @publish="onPublish"
          @unpublish="dialog = 'unpublish'"
          @change-availability="openWithOrganisations('availability')"
        />
      </div>

      <div class="seg" role="radiogroup" aria-label="Weergave">
        <button
          v-for="v in VARIANTS"
          :key="v.key"
          role="radio"
          :aria-checked="ed.variant === v.key"
          :class="{ on: ed.variant === v.key }"
          @click="ed.variant = v.key; ed.modalId = null"
        >{{ v.label }}</button>
      </div>

      <div class="right">
        <button class="icon-btn" :disabled="!history.canUndo.value" title="Ongedaan maken (Ctrl+Z)" @click="history.undo()"><Icon name="undo" /></button>
        <button class="icon-btn" :disabled="!history.canRedo.value" title="Opnieuw (Ctrl+Y)" @click="history.redo()"><Icon name="redo" /></button>
        <!-- Deleting the course, with the same confirmation as in "Mijn cursussen" (specs/018 US4). -->
        <button
          class="icon-btn delete-course"
          data-test="delete-course"
          title="Cursus verwijderen"
          aria-label="Cursus verwijderen"
          :disabled="ed.saving || ed.publishing"
          @click="onDelete"
        ><Icon name="trash" /></button>
        <CompletenessStatus />
        <button class="btn btn-tidy" data-test="tidy" title="Zet de blokken volgens de route" @click="ed.tidyCanvas()">
          <Icon name="layout" :size="16" />Canvas ordenen
        </button>
        <!-- Always as wide as the longest label, so saving never moves the bar (specs/018 FR-005). -->
        <button class="btn btn-primary save stack-labels" :class="{ 'just-saved': savedFlash }" data-test="save" :disabled="!ed.dirty || ed.saving" @click="onSave">
          <span>{{ saveLabel }}</span>
          <span v-for="l in SAVE_LABELS" :key="l" class="stack-ghost" aria-hidden="true" :data-label="l"></span>
        </button>
        <!-- Under the save button, outside the row: appearing or going never moves the bar (specs/018 R2). -->
        <span class="saved-flash" :class="{ on: savedFlash }" role="status" aria-live="polite" data-test="saved-flash">
          <template v-if="savedFlash"><Icon name="check" :size="15" />{{ savedFlash }}</template>
        </span>
      </div>
    </header>

    <div class="stage">
      <CanvasEditor v-if="ed.variant !== 'list'" :key="ed.variant" :mode="ed.variant" />
      <OverviewList v-else />
    </div>

    <PublishDialog
      v-if="dialog === 'publish'"
      mode="confirm"
      :live-version-number="live ? live.versionNumber : null"
      :availability="ed.availability"
      :organisations="organisations"
      :receivers="ed.receivers"
      :initial-choice="choiceAfterWarning"
      :is-copy="Boolean(ed.basedOn)"
      @confirm="confirmPublish"
      @cancel="dialog = null"
    />
    <SharedVideosWarningDialog
      v-if="ed.shareWarning"
      :videos="ed.shareWarning.videos"
      @continue="continueSharing"
      @cancel="cancelSharing"
    />
    <CourseAvailabilityDialog
      v-if="dialog === 'availability'"
      :availability="ed.availability"
      :organisations="organisations"
      :receivers="ed.receivers"
      :save="(choices) => changeCourseAvailability(props.doc.id, choices)"
      @saved="availabilitySaved"
      @cancel="dialog = null"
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

    <!-- Name and description change the local copy: they count as changes and fall under undo (US5). -->
    <Modal v-if="ed.showSettings" title="Cursus" @close="ed.showSettings = false">
      <div class="settings">
        <DescriptionField
          id="cs-name"
          v-model="course.name"
          label="Naam"
          subject="De naam"
          test-id="settings-name"
          :max="255"
          :optional="false"
          :multiline="false"
          :invalid="!course.name.trim() || !!ed.fieldErrors.name"
        />
        <DescriptionField
          id="cs-desc"
          v-model="course.description"
          test-id="settings-description"
          :max="1000"
          :optional="false"
          :rows="4"
          :invalid="!course.description.trim() || !!ed.fieldErrors.description"
        />
        <p v-if="settingsMessage" class="hint err" data-test="settings-error">{{ settingsMessage }}</p>
      </div>
      <template #foot><button class="btn btn-primary" @click="ed.showSettings = false">Klaar</button></template>
    </Modal>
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
  flex-wrap: wrap;
  position: relative;
  z-index: 20;
}
.seg { margin-left: auto; }
.right { display: flex; align-items: center; gap: 6px; position: relative; }
.right > * { flex-shrink: 0; }
.delete-course:not(:disabled) { color: var(--err); }
/* The status in the bar can have two lines (published: "Versie N · datum"); the bar is always that
   high, so publishing never makes it higher (specs/018 FR-006). */
.publication-bar { min-height: 40px; }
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
.btn-tidy { gap: 6px; font-weight: 600; }
.save { transition: background-color 0.3s, border-color 0.3s; }
.save.just-saved { background: var(--ok); border-color: var(--ok); color: #fff; }
.saved-flash.on { animation: flash-in 0.25s ease-out; }
@keyframes flash-in { from { opacity: 0; transform: translateY(-2px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) {
  .save { transition: none; }
  .saved-flash.on { animation: none; }
}
.settings { display: grid; gap: 16px; }
.publication-bar { display: flex; align-items: center; gap: 10px; }
.replaced-backdrop { z-index: 70; }
.stage { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.stage > :deep(*) { flex: 1; min-height: 0; }
@media (max-width: 900px) {
  .seg { margin-left: 0; order: 3; }
  .right { margin-left: auto; }
}
</style>
