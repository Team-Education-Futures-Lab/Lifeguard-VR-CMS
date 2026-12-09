<script setup>
// The 2-4 answer buttons, together filling the screen (specs/017 contracts/ui.md): colour, letter,
// shape and text. After a vote the chosen one stays and the rest turn grey (FR-023: first choice counts).
import AnswerShape from '../components/AnswerShape.vue'
import { ANSWER_STYLES } from '../lib/classroom'

defineProps({
  answers: { type: Array, required: true },
  chosen: { type: Number, default: null },
  disabled: { type: Boolean, default: false },
})
defineEmits(['choose'])

function styleOf(letter, chosen, id) {
  if (chosen && chosen !== id) return { background: '#D4D4D4', color: '#555555' }
  const s = ANSWER_STYLES[letter]
  return { background: s.background, color: s.color }
}
</script>

<template>
  <div class="answer-buttons" :class="answers.length <= 2 ? 'stack' : 'grid'">
    <button
      v-for="a in answers"
      :key="a.id"
      class="answer-button"
      :class="{ chosen: chosen === a.id }"
      :style="styleOf(a.letter, chosen, a.id)"
      :disabled="disabled || (chosen !== null && chosen !== undefined)"
      :aria-pressed="chosen === a.id ? 'true' : 'false'"
      data-test="answer-button"
      @click="$emit('choose', a.id)"
    >
      <span class="letter"><AnswerShape :letter="a.letter" :size="28" /> {{ a.letter }}</span>
      <span class="text">{{ a.text }}</span>
    </button>
  </div>
</template>
