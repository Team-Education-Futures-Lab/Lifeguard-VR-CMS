<script setup>
// The shape next to an answer letter (specs/017 contracts/ui.md): colour is never the only cue.
// Only imports lib/classroom, so the phone page can use it too.
import { computed } from 'vue'
import { ANSWER_STYLES, SHAPE_PATHS } from '../lib/classroom'

const props = defineProps({ letter: { type: String, required: true }, size: { type: Number, default: 24 } })
const style = computed(() => ANSWER_STYLES[props.letter] ?? ANSWER_STYLES.A)
</script>

<template>
  <svg class="answer-shape" :width="size" :height="size" viewBox="0 0 24 24" aria-hidden="true" :data-shape="style.shape">
    <path :d="SHAPE_PATHS[style.shape]" fill="currentColor" />
  </svg>
</template>
