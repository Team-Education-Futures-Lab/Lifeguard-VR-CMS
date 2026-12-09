<script setup>
// After voting closes: percentages; after the choice of the player: the correct answer, the choice
// and the own result (specs/017 contracts/ui.md).
import { computed } from 'vue'
import AnswerShape from '../components/AnswerShape.vue'
import { ANSWER_STYLES } from '../lib/classroom'

const props = defineProps({
  question: { type: Object, required: true },
  myAnswerId: { type: Number, default: null },
})

const answered = computed(() => props.question.phase === 'answered')
const percentOf = (id) => props.question.results?.find((r) => r.answerId === id)?.percent ?? 0
const isCorrect = (id) => (props.question.correctAnswerIds ?? []).includes(id)
const playerLetter = computed(() => props.question.answers.find((a) => a.id === props.question.playerAnswerId)?.letter)
const ownResult = computed(() => {
  if (!answered.value || !props.myAnswerId) return null
  return isCorrect(props.myAnswerId) ? 'Jij had het goed!' : 'Helaas, dat was niet goed.'
})
</script>

<template>
  <div class="result-view" data-test="result-view">
    <ul class="results">
      <li v-for="a in question.answers" :key="a.id" class="result-row" :class="{ mine: a.id === myAnswerId }" data-test="result-row">
        <span class="badge" :style="{ background: ANSWER_STYLES[a.letter].background, color: ANSWER_STYLES[a.letter].color }">
          <AnswerShape :letter="a.letter" :size="18" /> {{ a.letter }}
        </span>
        <span class="text">{{ a.text }}</span>
        <span v-if="question.results" class="percent">{{ percentOf(a.id) }}%</span>
        <span v-if="answered && isCorrect(a.id)" class="ok" aria-label="goed antwoord">✓</span>
        <span v-if="a.id === myAnswerId" class="you">jouw keuze</span>
      </li>
    </ul>
    <p v-if="!question.results" data-test="no-votes">Niemand heeft gestemd.</p>
    <template v-if="answered">
      <p v-if="playerLetter" data-test="player">De speler koos {{ playerLetter }}</p>
      <p v-if="ownResult" class="big" data-test="own-result">{{ ownResult }}</p>
      <p v-if="question.feedback" class="feedback" data-test="feedback">{{ question.feedback }}</p>
    </template>
    <p v-else data-test="waiting-player">De speler kiest nu…</p>
  </div>
</template>
