<script setup>
// One text that is changed in place on a card (specs/023 research R7, data-model.md § Tekst op de
// card). It is cut off to two lines; a click shows the whole text in a field on top of the card, so
// nothing moves. Leaving the field saves, Escape does not. It knows nothing of videos: the parent
// gives `save(text)`. A text that cannot be changed opens the same way, only to read it.
// No pencil: the background on hover and the focus line are enough (specs/026 FR-008).
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { createAutosave } from '../lib/autosave'
import { isOffline } from '../lib/connection'
import { limitCharacters } from '../lib/textLength'
import { toast } from '../lib/ui'
import { unmark } from '../lib/unmarked'
import Icon from './Icon.vue'

const props = defineProps({
  // Which text: also the names for tests.
  field: { type: String, required: true, validator: (v) => ['name', 'description'].includes(v) },
  value: { type: String, default: '' },
  max: { type: Number, required: true },
  // "Naam van Zwembad"
  label: { type: String, required: true },
  // (text) => Promise; not used when readonly.
  save: { type: Function, default: undefined },
  required: { type: Boolean, default: false },
  multiline: { type: Boolean, default: false },
  readonly: { type: Boolean, default: false },
  placeholder: { type: String, default: '' },
  // That it is saved is only said to a screen reader; a failure is always shown.
  quiet: { type: Boolean, default: false },
})
// true when the field opens, false when it closes.
const emit = defineEmits(['editing'])

const NOUN = { name: 'naam', description: 'beschrijving' }
const FAILED = 'Niet opgeslagen. Probeer het opnieuw.'
const FAILED_OFFLINE = 'Niet opgeslagen: er is geen internetverbinding. Probeer het opnieuw als je weer verbinding hebt.'
const SAVED_MS = 2000
const MESSAGE_MS = 8000

const id = useId()
const root = ref(null)
const opener = ref(null)
const input = ref(null)
const editing = ref(false)
const draft = ref('')
// The confirmed text until the server has it.
const pending = ref(null)
const state = ref('') // '' | saving | saved | failed
const message = ref('') // why the text is not what was typed
const shown = computed(() => pending.value ?? props.value ?? '')

let timer = null
function later(ms, action) {
  clearTimeout(timer)
  timer = setTimeout(action, ms)
}

/** The text the way the server stores it. */
const clean = (text) => (props.multiline ? text.replace(/\r\n?/g, '\n') : text.replace(/\s*[\r\n]+\s*/g, ' ')).trim()

let unmounted = false
let lastError = null
const offline = ref(false) // at the moment the last save failed
const autosave = createAutosave({
  isDirty: () => pending.value !== null,
  async save() {
    const text = pending.value
    try {
      await props.save(text)
    } catch (error) {
      lastError = error
      offline.value = isOffline(error)
      throw error
    }
    if (pending.value === text) pending.value = null
  },
  onState(now) {
    if (now === 'failed') return onFailed()
    state.value = now
    if (now === 'saved') later(SAVED_MS, () => state.value === 'saved' && (state.value = ''))
  },
})

function onFailed() {
  const text = pending.value
  pending.value = null
  if (unmounted) {
    // 401 and 404 have a message of their own.
    if (![401, 404].includes(lastError?.status)) {
      toast(`${props.label}: ${offline.value ? 'niet opgeslagen, want er is geen internetverbinding.' : 'niet opgeslagen. Probeer het opnieuw.'}`)
    }
    return
  }
  state.value = 'failed'
  // Someone may already be typing again: that text stays.
  if (!editing.value) {
    draft.value = text
    editing.value = true
    nextTick(grow)
  }
}

function grow() {
  const el = input.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight + 2}px`
}

async function edit() {
  draft.value = shown.value
  message.value = ''
  if (state.value !== 'saving') state.value = ''
  editing.value = true
  await nextTick()
  grow()
  input.value?.focus()
  input.value?.setSelectionRange(draft.value.length, draft.value.length)
}

function onInput(event) {
  if (event.isComposing) return
  const el = event.target
  const typed = props.multiline ? el.value : el.value.replace(/[\r\n]+/g, ' ')
  const limited = limitCharacters(typed, props.max)
  message.value =
    limited === typed ? '' : `De ${NOUN[props.field]} mag maximaal ${props.max} tekens lang zijn; de rest is niet overgenomen.`
  draft.value = limited
  if (el.value !== limited) {
    const caret = el.selectionStart
    el.value = limited
    el.setSelectionRange(caret, caret)
  }
  grow()
}

function close({ focus = false } = {}) {
  editing.value = false
  if (focus) nextTick(() => opener.value?.focus())
}

function commit({ focus = false } = {}) {
  const text = clean(draft.value)
  message.value = ''
  if (state.value === 'failed') state.value = ''
  close({ focus })
  if (text === clean(shown.value)) return
  if (props.required && !text) {
    // The old name is back, and that is all there is to see (specs/026 FR-012).
    if (props.field === 'name') return
    message.value = `Vul een ${NOUN[props.field]} in. De oude ${NOUN[props.field]} is teruggezet.`
    later(MESSAGE_MS, () => !editing.value && (message.value = ''))
    return
  }
  pending.value = text
  autosave.flush()
}

function cancel({ focus = true } = {}) {
  message.value = ''
  if (state.value === 'failed') state.value = ''
  close({ focus })
}

// After a failure the text stays until "Opnieuw proberen" or "Annuleren".
function onFocusOut(event) {
  if (root.value?.contains(event.relatedTarget)) return
  if (expanded.value) expanded.value = false
  if (editing.value && state.value !== 'failed') commit()
}
function onEnter(event) {
  if (props.multiline || event.isComposing) return
  event.preventDefault()
  commit({ focus: true })
  unmark()
}
function onEscape(event) {
  if (event.isComposing || !(editing.value || expanded.value)) return
  event.stopPropagation()
  if (editing.value) cancel()
  expanded.value = false
}

watch(editing, (now) => emit('editing', now), { flush: 'sync' })

// The browser warns before the tab closes while something is not saved.
const unsaved = computed(() => pending.value !== null || (editing.value && clean(draft.value) !== clean(shown.value)))
const warn = (event) => {
  event.preventDefault()
  event.returnValue = ''
}
watch(unsaved, (now) => (now ? window.addEventListener('beforeunload', warn) : window.removeEventListener('beforeunload', warn)))

// Only reading: a button when the text is cut off, else plain text.
const text = ref(null)
const cutOff = ref(false)
const expanded = ref(false)
const measure = () => text.value && (cutOff.value = text.value.scrollHeight > text.value.clientHeight + 1)
let observer = null
onMounted(() => {
  if (!props.readonly) return
  measure()
  if (typeof ResizeObserver === 'undefined') return
  observer = new ResizeObserver(measure)
  observer.observe(root.value)
})
watch(() => props.value, () => props.readonly && nextTick(measure))
const onOutside = (event) => expanded.value && !root.value?.contains(event.target) && (expanded.value = false)
watch(expanded, (now) => (now ? window.addEventListener('mousedown', onOutside) : window.removeEventListener('mousedown', onOutside)))

onBeforeUnmount(() => {
  // Another page: what was typed is still saved.
  if (editing.value) commit()
  unmounted = true
  clearTimeout(timer)
  observer?.disconnect()
  window.removeEventListener('beforeunload', warn)
  window.removeEventListener('mousedown', onOutside)
})
</script>

<template>
  <div ref="root" class="inline-text" :class="field" @focusout="onFocusOut" @keydown.esc="onEscape">
    <template v-if="readonly">
      <button v-if="cutOff" type="button" class="opener" title="Hele tekst tonen" :aria-expanded="expanded" data-test="show-full" @click="expanded = !expanded">
        <span ref="text" class="text" :data-test="field">{{ value }}</span>
      </button>
      <span v-else ref="text" class="text" :data-test="field">{{ value }}</span>
      <!-- The button already has the whole text for a screen reader. -->
      <div v-if="expanded" class="over full" aria-hidden="true" data-test="full-text" @click="expanded = false">{{ value }}</div>
    </template>
    <template v-else>
      <button
        ref="opener"
        type="button"
        class="opener editable"
        :aria-label="`${label} aanpassen`"
        :aria-describedby="multiline && shown ? `${id}-text` : undefined"
        :title="`${label} aanpassen`"
        :data-test="`edit-${field}`"
        @keydown.enter="$event.repeat && $event.preventDefault()"
        @click="edit"
      >
        <span :id="`${id}-text`" class="text" :class="{ empty: !shown }" :data-test="field">{{ shown || placeholder }}</span>
      </button>
      <div v-if="editing" class="over" data-test="editor">
        <textarea
          ref="input"
          class="input"
          rows="1"
          :value="draft"
          :aria-label="label"
          :aria-invalid="state === 'failed' ? 'true' : undefined"
          :aria-describedby="state === 'failed' || message ? `${id}-problem` : undefined"
          :data-test="`${field}-input`"
          @input="onInput"
          @compositionend="onInput"
          @keydown.enter="onEnter"
        ></textarea>
        <div v-if="state === 'failed'" class="failed">
          <p :id="`${id}-problem`" class="problem" role="alert" data-test="save-error"><Icon name="alert" :size="14" />{{ offline ? FAILED_OFFLINE : FAILED }}</p>
          <button type="button" class="btn btn-sm" data-test="save-retry" @click="commit({ focus: true })">Opnieuw proberen</button>
          <button type="button" class="btn btn-sm btn-ghost" data-test="save-cancel" @click="cancel()">Annuleren</button>
        </div>
        <p v-else-if="message" :id="`${id}-problem`" class="problem" role="alert" data-test="text-problem"><Icon name="alert" :size="14" />{{ message }}</p>
      </div>
      <p v-else-if="message" class="over problem" role="alert" data-test="text-problem"><Icon name="alert" :size="14" />{{ message }}</p>
      <!-- Always there, so a screen reader hears what changes. -->
      <span :class="quiet ? 'sr-only' : ['state', state]" role="status" data-test="save-state">
        <template v-if="state === 'saving'">Opslaan…</template>
        <template v-else-if="state === 'saved'"><Icon name="check" :size="13" />Opgeslagen</template>
      </span>
    </template>
  </div>
</template>

<style scoped>
.inline-text { --line: 1.35em; --lines: 2; position: relative; height: calc(var(--lines) * var(--line)); min-width: 0; line-height: var(--line); }
.name { font-size: 0.9rem; font-weight: 500; }
.description { font-size: 0.82rem; }
.opener { display: block; position: relative; width: 100%; max-height: 100%; padding: 0; border: 0; border-radius: 4px; background: none; color: inherit; font: inherit; line-height: inherit; text-align: left; cursor: pointer; }
.editable { cursor: text; }
.opener:hover { background: var(--surface-2); }
/* After Enter nothing is marked (specs/026 research R4). */
:root[data-unmarked] .opener { background: none; outline: none; }
.text {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: var(--lines);
  line-clamp: var(--lines);
  overflow: hidden;
  overflow-wrap: anywhere;
}
.description .text, .description .full { white-space: pre-line; }
.empty { color: var(--muted); }
/* On top of the card: the cards keep their height. */
.over {
  position: absolute;
  top: -6px;
  left: -6px;
  right: -6px;
  z-index: 6;
  padding: 5px;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-sm);
  background: var(--surface);
  box-shadow: var(--shadow-lg);
  overflow-wrap: anywhere;
}
.full { max-height: 50vh; overflow-y: auto; cursor: pointer; }
.input { display: block; width: 100%; min-height: 0; max-height: 50vh; padding: 4px 6px; font: inherit; line-height: inherit; resize: none; }
.failed { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.failed .problem { flex-basis: 100%; }
.problem { display: flex; align-items: flex-start; gap: 5px; margin: 0; color: var(--err); font-size: 0.82rem; font-weight: 500; }
.over > .problem { margin-top: 6px; }
.over.problem { padding: 8px; background: var(--err-soft); }
.problem > svg { margin-top: 2px; flex-shrink: 0; }
.state {
  position: absolute;
  right: 0;
  bottom: -4px;
  z-index: 5;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border-radius: 999px;
  background: var(--surface);
  color: var(--muted);
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.5;
  pointer-events: none;
}
.state.saving, .state.saved { padding: 1px 8px; border: 1px solid var(--line-strong); box-shadow: var(--shadow); }
.state.saved { color: var(--ok); }
</style>
