<script setup>
// The course-level result of the completeness check in the editor bar (specs/005 FR-023, specs/020
// US5): a check mark when the course is complete, otherwise a red circle with the number of open
// messages. The circle opens the messages grouped per type; it never blocks saving. The number and
// the name say it too, not only the colour (specs/020 FR-030). The grouped list itself is
// IssueGroups, shared with the dialog "Nog niet klaar om te publiceren" (specs/006 V1).
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useEditor } from './context'
import Icon from '../components/Icon.vue'
import IssueGroups from './IssueGroups.vue'

const ed = useEditor()
const open = ref(false)
const root = ref(null)
const button = ref(null)
const issues = computed(() => ed.issues.issues)
const count = computed(() => (issues.value.length > 99 ? '99+' : String(issues.value.length)))
const name = computed(() => `${issues.value.length} ${issues.value.length === 1 ? 'punt' : 'punten'} nog te doen`)

/** Brings the step of a message into view; course-level messages show the whole canvas. */
function pick(issue) {
  open.value = false
  if (issue.nodeId) ed.open(issue.nodeId)
  else ed.focusRequest = { id: null, t: Date.now() }
}
const close = (e) => root.value && !root.value.contains(e.target) && (open.value = false)
function onKey(e) {
  if (e.key !== 'Escape' || !open.value) return
  open.value = false
  button.value?.focus()
}
onMounted(() => {
  window.addEventListener('mousedown', close)
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  window.removeEventListener('mousedown', close)
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <!-- One fixed size for both states, so a change never moves the bar (specs/018 FR-006). -->
  <div class="completeness">
    <span v-if="!issues.length" class="complete" data-test="complete" role="img" title="Cursus is compleet" aria-label="Cursus is compleet">
      <Icon name="check" :size="20" />
    </span>
    <div v-else ref="root" class="todo-anchor">
      <button ref="button" class="todo-btn" data-test="todo" :title="name" :aria-label="name" :aria-expanded="open" @click="open = !open">
        <span class="count">{{ count }}</span>
      </button>
      <div v-if="open" class="pop" data-test="todo-list">
        <IssueGroups :issues="issues" @pick="pick" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.completeness { width: 42px; height: 36px; }
.complete { display: grid; place-items: center; width: 100%; height: 100%; color: var(--ok); }
.todo-anchor { position: relative; height: 100%; }
.todo-btn {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  border-radius: var(--r-sm);
  background: transparent;
  cursor: pointer;
}
.todo-btn:hover { background: var(--surface-2); }
.count {
  display: grid;
  place-items: center;
  min-width: 26px;
  height: 26px;
  padding: 0 5px;
  border-radius: 13px;
  background: var(--err);
  color: #fff;
  font-size: 0.8rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.pop {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  width: 340px;
  max-height: 65vh;
  overflow: auto;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r);
  box-shadow: var(--shadow-lg);
  padding: 12px;
  display: grid;
  gap: 6px;
  z-index: 40;
}
</style>
