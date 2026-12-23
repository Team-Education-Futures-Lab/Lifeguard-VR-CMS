<script setup>
// The confirmation before "Van bril halen" (specs/006 FR-015, specs/021 contracts/ui.md § 2).
// When the live version has a video that is no longer available, it says that publishing again
// needs another video (FR-012, constitution V).
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { useDialogFocus } from '../lib/dialogFocus'
import { receiversSentence } from '../lib/courseReference'

defineProps({
  // The number of organisations that took the course over; they keep their version (specs/010 FR-019).
  receiverCount: { type: Number, default: 0 },
  hasUnavailableVideo: { type: Boolean, default: false },
  // The course is shared in the course library (specs/009 FR-025).
  shared: { type: Boolean, default: false },
})
const emit = defineEmits(['confirm', 'cancel'])
const root = ref(null)
useDialogFocus(root)

const onKey = (e) => e.key === 'Escape' && emit('cancel')
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <Teleport to="body">
    <div class="backdrop unpublish-backdrop" @mousedown.self="emit('cancel')">
      <div ref="root" class="modal" role="alertdialog" aria-modal="true" aria-label="Cursus van de bril halen?" data-test="unpublish-dialog" style="width: min(460px, 100%)">
        <div class="modal-head"><h2>Cursus van de bril halen?</h2></div>
        <div class="modal-body">
          <p>
            De cursus is daarna niet meer te downloaden op de VR-brillen. Brillen die hem al hebben, kunnen hem blijven
            gebruiken. Je concept en eerdere versies blijven bewaard.
          </p>
          <p v-if="shared" data-test="unpublish-library-note">Andere organisaties zien hem dan ook niet meer in de cursusbibliotheek.</p>
          <p v-if="receiverCount" data-test="unpublish-receivers">{{ receiversSentence(receiverCount) }}</p>
          <p v-if="hasUnavailableVideo" class="warn" data-test="unpublish-video-warning">
            Let op: een video in deze cursus is niet meer beschikbaar. Opnieuw publiceren kan pas met een andere video.
          </p>
        </div>
        <div class="modal-foot">
          <button class="btn btn-ghost" data-test="unpublish-cancel" data-autofocus @click="emit('cancel')">Annuleren</button>
          <button class="btn btn-danger-solid" data-test="unpublish-confirm" @click="emit('confirm')">Van bril halen</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.unpublish-backdrop { z-index: 60; }
.modal-body p { margin: 0 0 10px; }
.warn { color: var(--err); }
</style>
