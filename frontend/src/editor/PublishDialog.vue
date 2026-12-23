<script setup>
// The dialogs around publishing (specs/006 contracts/ui.md, specs/021 contracts/ui.md § 2): the short
// confirmation before "Publiceren", with who else will see the course, and "Nog niet klaar om te
// publiceren" with the messages that keep the course from being published, in the same grouped list
// as "nog te doen" (FR-007, verbeterronde V1). A message about a step opens that step.
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import { COPY_NOT_SHARED } from '../lib/courseReference'
import { useDialogFocus } from '../lib/dialogFocus'
import IssueGroups from './IssueGroups.vue'

const props = defineProps({
  // 'confirm' | 'issues'
  mode: { type: String, default: 'confirm' },
  issues: { type: Array, default: () => [] },
  // The stored availability of the course: 'private' | 'selective' | 'public'.
  visibility: { type: String, default: 'private' },
  // An own copy of a taken-over course: never shared (specs/011 FR-013).
  isCopy: { type: Boolean, default: false },
})
const emit = defineEmits(['confirm', 'cancel', 'open-step'])
const root = ref(null)
useDialogFocus(root)

const title = computed(() => (props.mode === 'issues' ? 'Nog niet klaar om te publiceren' : 'Cursus publiceren?'))
const LIBRARY_NOTE = {
  private: 'Andere organisaties zien deze cursus niet.',
  selective: 'De gekozen organisaties zien hem ook in de cursusbibliotheek.',
  public: 'Alle organisaties zien hem ook in de cursusbibliotheek.',
}

function pick(issue) {
  emit('cancel')
  if (issue.nodeId) emit('open-step', issue.nodeId)
}

const onKey = (e) => e.key === 'Escape' && emit('cancel')
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <Teleport to="body">
    <div class="backdrop publish-backdrop" @mousedown.self="emit('cancel')">
      <div ref="root" class="modal" role="alertdialog" aria-modal="true" :aria-label="title" data-test="publish-dialog" :data-mode="mode" style="width: min(480px, 100%)">
        <div class="modal-head"><h2>{{ title }}</h2></div>

        <div v-if="mode === 'confirm'" class="modal-body">
          <p>De cursus komt op de VR-brillen van jullie organisatie.</p>
          <p v-if="isCopy" class="muted small library-note" data-test="copy-not-shared">{{ COPY_NOT_SHARED }}</p>
          <p v-else class="muted small library-note" data-test="library-note">{{ LIBRARY_NOTE[visibility] }}</p>
        </div>

        <div v-else class="modal-body issues">
          <p class="muted small">Los deze punten eerst op. Klik op een punt om het onderdeel te openen.</p>
          <IssueGroups :issues="issues" @pick="pick" />
        </div>

        <div class="modal-foot">
          <template v-if="mode === 'confirm'">
            <button class="btn btn-ghost" data-test="publish-cancel" data-autofocus @click="emit('cancel')">Annuleren</button>
            <button class="btn btn-primary" data-test="publish-confirm" @click="emit('confirm')">Publiceren</button>
          </template>
          <button v-else class="btn btn-primary" data-test="publish-close" @click="emit('cancel')">Sluiten</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.publish-backdrop { z-index: 60; }
.modal-body p { margin: 0 0 10px; }
.modal-body .library-note { margin: 0; }
.issues { display: grid; gap: 6px; max-height: 60vh; overflow: auto; }
.issues p { margin: 0 0 4px; }
</style>
