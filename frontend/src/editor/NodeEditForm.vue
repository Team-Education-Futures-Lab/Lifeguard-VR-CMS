<script setup>
// Edit form for one step. Used in the side panel.
// "Daarna" for a video step and "Gaat naar" per answer set the connections (specs/005 FR-021).
import { computed } from 'vue'
import { useEditor } from './context'
import { addAnswer, nodeLabel, removeAnswer, setCorrect } from '../lib/course'
import { LETTERS } from '../lib/util'
import { taskRows } from '../lib/taskList'
import { limitCharacters } from '../lib/textLength'
import Icon from '../components/Icon.vue'
import DescriptionField from '../components/DescriptionField.vue'
import BlockSelect from './BlockSelect.vue'
import VideoPicker from './VideoPicker.vue'

const props = defineProps({ node: Object })
const ed = useEditor()

const isStart = computed(() => ed.course.startId === props.node.id)
// The tasks this block had when it was opened. A solved one stays, so nothing below it moves
// (specs/027 US1).
const tasks = computed(() => taskRows(ed.openBlock?.tasks ?? [], ed.issues.issues))

// Possible next steps: every other step in route order, and a question itself at the end (specs/005
// FR-003, specs/027 US7).
const targets = computed(() => {
  const option = (n) => ({ id: n.id, type: n.type, label: nodeLabel(n, ed.stepVideos) })
  const others = ed.ordered.filter((n) => n.id !== props.node.id).map(option)
  return props.node.type === 'question' ? [...others, { ...option(props.node), hint: 'Dit is hetzelfde blok' }] : others
})
function setTarget(handle, value) {
  value ? ed.connect(props.node.id, handle, value) : ed.disconnect(props.node.id, handle)
}
const lostNotice = computed(() => !props.node.videoId && ed.lostVideoNotices.has(props.node.id))

const idp = computed(() => 'f-' + props.node.id)

// Limits of FR-026, counted like the server (code points).
const TEXT_MAX = 1000
const ANSWER_MAX = 255

/** The server's message for a field of this step after a failed save, if any. */
const stepIndex = computed(() => ed.course.nodes.indexOf(ed.course.nodes.find((n) => n.id === props.node.id)))
const errorAt = (field) => ed.fieldErrors[`steps.${stepIndex.value}.${field}`]

function setAnswerText(answer, event) {
  const limited = limitCharacters(event.target.value, ANSWER_MAX)
  event.target.value = limited
  answer.text = limited
}
</script>

<template>
  <div class="form">
    <ul v-if="tasks.length" class="issues" data-test="step-issues">
      <li v-for="task in tasks" :key="task.id" :class="{ done: task.done, flagged: !task.done && ed.isFlagged(task) }" data-test="step-task" :data-done="task.done">
        <span class="sign" aria-hidden="true"><Icon v-if="task.done" name="check" :size="14" /></span>
        <span><span v-if="task.done" class="sr-only">Opgelost: </span><span class="task">{{ task.msg }}</span></span>
      </li>
    </ul>

    <!-- At the top, so it is found without scrolling (specs/022 FR-003). -->
    <label class="start">
      <input type="checkbox" :checked="isStart" data-test="start" @change="ed.setStart($event.target.checked ? node.id : null)" />
      Startonderdeel
    </label>

    <div v-if="node.type === 'video'" class="field">
      <span class="label">Video</span>
      <p v-if="lostNotice" class="hint err" data-test="lost-video">Deze video is niet meer beschikbaar en kan niet worden teruggezet.</p>
      <VideoPicker :node="node" :id-base="idp + '-video'" />
      <p v-if="errorAt('videoId')" class="hint err">{{ errorAt('videoId') }}</p>
      <!-- FR-020c: the step stays, without a video. -->
      <button v-if="node.videoId" class="btn btn-sm btn-ghost remove-video" data-test="remove-video" @click="ed.clearVideo(node)">
        Video weghalen
      </button>
    </div>
    <div v-if="node.type === 'video'" class="field">
      <label :for="idp + '-next'">Daarna</label>
      <BlockSelect :id="idp + '-next'" :value="node.next" :options="targets" name="Daarna" test-id="next" @change="setTarget('next', $event)" />
    </div>

    <template v-else>
      <DescriptionField
        :id="idp + '-q'"
        v-model="node.question"
        label="Vraag"
        subject="De vraag"
        test-id="question"
        :max="TEXT_MAX"
        :optional="false"
        :rows="2"
        :invalid="!!errorAt('questionText')"
      />
      <div class="field">
        <span class="label">Antwoorden</span>
        <div class="answers">
          <!-- Right is green, wrong is red, always with a mark (specs/022 FR-009, FR-010). -->
          <div v-for="(a, i) in node.answers" :key="a.id" class="answer" :class="{ correct: a.correct }" data-test="answer-row" :data-correct="a.correct">
            <input
              :id="idp + '-c-' + a.id"
              type="radio"
              class="radio"
              :name="idp + '-correct'"
              :checked="a.correct"
              :aria-label="`Antwoord ${LETTERS[i]} is goed`"
              :title="a.correct ? 'Dit is het goede antwoord' : 'Maak dit het goede antwoord'"
              @change="setCorrect(node, a.id)"
            />
            <span class="mark" aria-hidden="true" data-test="answer-mark"><Icon :name="a.correct ? 'check' : 'x'" :size="16" /></span>
            <input
              :id="idp + '-a-' + a.id"
              :value="a.text"
              class="input"
              :class="{ invalid: !!errorAt(`answers.${i}.answerText`) }"
              :placeholder="`Antwoord ${LETTERS[i]}`"
              data-test="answer"
              @input="setAnswerText(a, $event)"
            />
            <button v-if="node.answers.length > 2" class="icon-btn" :aria-label="`Antwoord ${LETTERS[i]} verwijderen`" :title="`Antwoord ${LETTERS[i]} verwijderen`" @click="removeAnswer(node, a.id)">
              <Icon name="trash" :size="15" />
            </button>
            <p v-if="errorAt(`answers.${i}.answerText`)" class="hint err">{{ errorAt(`answers.${i}.answerText`) }}</p>
            <div class="target">
              <label :for="idp + '-t-' + a.id">Gaat naar</label>
              <BlockSelect
                :id="idp + '-t-' + a.id"
                :value="a.target"
                :options="targets"
                :name="`Na antwoord ${LETTERS[i]}`"
                test-id="target"
                @change="setTarget('a-' + a.id, $event)"
              />
            </div>
          </div>
        </div>
        <button v-if="node.answers.length < 4" class="btn btn-sm btn-ghost add" data-test="add-answer" @click="addAnswer(node)"><Icon name="plus" :size="14" />Antwoord toevoegen</button>
        <p v-if="errorAt('answers')" class="hint err">{{ errorAt('answers') }}</p>
      </div>
    </template>

    <div class="actions">
      <button class="btn btn-sm btn-danger" data-test="remove-step" @click="ed.removeNode(node.id)">Verwijderen</button>
    </div>
  </div>
</template>

<style scoped>
.form { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; }
.form > * { min-width: 0; }
.field { grid-template-columns: minmax(0, 1fr); }
.answers { display: grid; gap: 10px; }
.answer {
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr) auto;
  gap: 6px;
  align-items: center;
  padding: 8px;
  border: 1.5px solid var(--err);
  border-radius: var(--r-sm);
  background: var(--err-soft);
}
.answer.correct { border-color: var(--ok); background: var(--ok-soft); }
.answer .input { background: var(--surface); }
/* An input error stands out from the red of a wrong answer. */
.answer .input.invalid { outline: 2px solid var(--err); outline-offset: 1px; }
.answer .err { grid-column: 3 / -1; margin: 0; font-weight: 600; }
.mark { display: grid; color: var(--err); }
.answer.correct .mark { color: var(--ok); }
.radio { margin: 0; width: 16px; height: 16px; accent-color: var(--brand); }
.target { grid-column: 1 / -1; display: grid; grid-template-columns: minmax(0, 1fr); gap: 2px; }
.target label { font-size: 0.8rem; color: var(--muted); }
.issues { list-style: none; margin: 0; padding: 8px 12px; border-radius: var(--r-sm); background: var(--todo-soft); display: grid; gap: 2px; }
/* The sign has its own column, so a line is as high with a dot as with a check mark. */
.issues li { display: grid; grid-template-columns: 14px minmax(0, 1fr); gap: 6px; font-size: 0.85rem; line-height: 1.5; color: var(--todo); }
.issues li.flagged { color: var(--err); }
.issues li.done { color: var(--ok); }
.done .task { text-decoration: line-through; }
.sign { display: grid; place-items: center; height: 1.5em; line-height: 1; }
.issues li:not(.done) .sign::before { content: '●'; font-size: 0.8em; }
.add { justify-self: start; margin-left: -8px; }
.remove-video { justify-self: start; margin-left: -8px; }
.start { justify-self: start; display: inline-flex; align-items: center; gap: 6px; font-size: 0.9rem; cursor: pointer; }
.start input { accent-color: var(--brand); }
.actions {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: flex-end;
  padding-top: 14px;
  border-top: 1px solid var(--line);
}
</style>
