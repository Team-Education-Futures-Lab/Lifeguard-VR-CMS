<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { useDialogFocus } from '../lib/dialogFocus'
import { ui } from '../lib/ui'
import Icon from './Icon.vue'
defineProps({ title: String, width: { type: String, default: '520px' } })
const emit = defineEmits(['close'])
const root = ref(null)
useDialogFocus(root)
// Not the second click of a double click: the first one can have changed the height of the window, and
// then the second lands next to it. The focus stays in the window too.
const onBackdrop = (e) => (e.detail > 1 ? e.preventDefault() : emit('close'))
const onEdge = (e) => e.detail > 1 && e.preventDefault()
// While a confirmation is open on top, Escape belongs to that confirmation.
const onKey = (e) => e.key === 'Escape' && !ui.confirm && emit('close')
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <Teleport to="body">
    <div class="backdrop" @mousedown.self="onBackdrop">
      <div ref="root" class="modal" role="dialog" aria-modal="true" :aria-label="title" :style="{ width: `min(${width}, 100%)` }">
        <div class="modal-head" @mousedown.self="onEdge">
          <slot name="head"><h2>{{ title }}</h2></slot>
          <button class="icon-btn" aria-label="Sluiten" title="Sluiten" @click="emit('close')"><Icon name="x" /></button>
        </div>
        <div class="modal-body" @mousedown.self="onEdge"><slot /></div>
        <div v-if="$slots.foot" class="modal-foot"><slot name="foot" /></div>
      </div>
    </div>
  </Teleport>
</template>
