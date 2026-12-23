<script setup>
// The confirmation of `confirmDialog` (lib/ui.js, specs/021 contracts/ui.md § 6). Escape and a click
// next to the window are "Annuleren".
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useDialogFocus } from '../lib/dialogFocus'

const props = defineProps({
  // { title, body, confirmLabel, extraLabel, danger, resolve }
  question: { type: Object, required: true },
})
const root = ref(null)
useDialogFocus(root)

// First in line and nobody after it, so a window underneath stays open (research R7).
function onKey(e) {
  if (e.key !== 'Escape') return
  e.preventDefault()
  e.stopImmediatePropagation()
  props.question.resolve(false)
}
onMounted(() => window.addEventListener('keydown', onKey, true))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey, true))
</script>

<template>
  <div class="backdrop confirm-backdrop" @mousedown.self="question.resolve(false)">
    <div ref="root" class="modal" role="alertdialog" aria-modal="true" :aria-label="question.title" style="width: min(460px, 100%)">
      <div class="modal-head"><h2>{{ question.title }}</h2></div>
      <div class="modal-body"><p class="muted">{{ question.body }}</p></div>
      <div class="modal-foot">
        <button class="btn btn-ghost" data-test="confirm-cancel" data-autofocus @click="question.resolve(false)">Annuleren</button>
        <button v-if="question.extraLabel" class="btn" data-test="confirm-extra" @click="question.resolve('extra')">{{ question.extraLabel }}</button>
        <button class="btn" :class="question.danger ? 'btn-danger-solid' : 'btn-primary'" data-test="confirm-ok" @click="question.resolve(true)">
          {{ question.confirmLabel }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Above a window (Modal is teleported to <body>), so a confirmation from a window is visible. */
.confirm-backdrop { z-index: 60; }
</style>
