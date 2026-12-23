<script setup>
// The "Gaat naar" menu: which block comes next, with the icon and colour of its type (specs/022 US3,
// contracts/ui.md § 4). A button with a list below it, after the listbox pattern of WAI-ARIA. The list
// opens inside the panel and scrolls into view. Long names are cut off, with the full name as tooltip.
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { BLOCK_TYPES } from '../lib/blockTypes'
import BlockTypeIcon from '../components/BlockTypeIcon.vue'
import Icon from '../components/Icon.vue'

const props = defineProps({
  value: { type: String, default: null }, // id of the chosen block, or null
  options: { type: Array, required: true }, // [{ id, type, label, hint? }]; the hint explains the option
  name: { type: String, required: true }, // what is chosen, for screen readers: "Daarna"
  testId: { type: String, required: true },
  id: { type: String, default: undefined },
})
const emit = defineEmits(['change'])

const NONE = { id: null, type: null, label: 'Geen volgend onderdeel' }
const TYPING_MS = 700

const root = ref(null)
const button = ref(null)
const list = ref(null)
const open = ref(false)
const rows = computed(() => [NONE, ...props.options])
const chosen = computed(() => rows.value.find((r) => r.id === props.value) ?? NONE)
const fullName = (row) => (row.type ? `${BLOCK_TYPES[row.type].label}: ${row.label}` : row.label)

const elements = () => [...(list.value?.children ?? [])]
const focusRow = (index) => elements()[Math.max(0, Math.min(index, rows.value.length - 1))]?.focus()

async function openList() {
  open.value = true
  window.addEventListener('mousedown', onPointer)
  await nextTick()
  // The whole list first, then the chosen row inside it.
  list.value?.scrollIntoView?.({ block: 'nearest' })
  focusRow(rows.value.indexOf(chosen.value))
}
function close({ focus = true } = {}) {
  open.value = false
  typed = ''
  window.removeEventListener('mousedown', onPointer)
  if (focus) button.value?.focus()
}
function choose(row) {
  close()
  emit('change', row.id)
}
function onPointer(e) {
  if (!root.value?.contains(e.target)) close({ focus: false })
}
onBeforeUnmount(() => window.removeEventListener('mousedown', onPointer))

// Typing the first letters of a name goes to the next name that starts with them, as in a <select>.
let typed = ''
let typedAt = 0
function typeAhead(char, index) {
  const now = Date.now()
  typed = now - typedAt > TYPING_MS ? char : typed + char
  typedAt = now
  const start = typed.length === 1 ? index + 1 : index
  const order = [...rows.value.keys()].map((i) => (start + i) % rows.value.length)
  const found = order.find((i) => rows.value[i].label.toLowerCase().startsWith(typed.toLowerCase()))
  if (found !== undefined) focusRow(found)
}

function onListKey(e) {
  const index = elements().indexOf(document.activeElement)
  const isTyping = typed && Date.now() - typedAt <= TYPING_MS
  if (e.key === 'Tab') return close() // goes on from the button
  if (e.key === 'Escape') {
    e.stopPropagation() // only the list closes, not the panel
    close()
  } else if (e.key === 'Enter' || (e.key === ' ' && !isTyping)) choose(rows.value[index] ?? chosen.value)
  else if (e.key === 'ArrowDown') focusRow(index + 1)
  else if (e.key === 'ArrowUp') focusRow(index - 1)
  else if (e.key === 'Home') focusRow(0)
  else if (e.key === 'End') focusRow(rows.value.length - 1)
  else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) typeAhead(e.key, index)
  else return
  e.preventDefault()
}
</script>

<template>
  <div ref="root" class="block-select">
    <button
      :id="id"
      ref="button"
      type="button"
      class="pick"
      :class="{ unset: !chosen.type }"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-label="`${name}: ${fullName(chosen)}`"
      :title="chosen.label"
      :data-test="testId"
      @click="open ? close() : openList()"
      @keydown.down.prevent="open || openList()"
    >
      <BlockTypeIcon v-if="chosen.type" :type="chosen.type" />
      <span class="name truncate">{{ chosen.label }}</span>
      <Icon name="down" :size="16" />
    </button>
    <ul v-if="open" ref="list" class="list" role="listbox" :aria-label="name" @keydown="onListKey">
      <li
        v-for="row in rows"
        :key="row.id ?? ''"
        class="row"
        role="option"
        tabindex="-1"
        :aria-selected="row.id === chosen.id"
        :aria-label="row.hint ? `${fullName(row)}. ${row.hint}` : fullName(row)"
        :title="row.hint ?? row.label"
        data-test="block-option"
        :data-value="row.id ?? ''"
        @click="choose(row)"
      >
        <BlockTypeIcon v-if="row.type" :type="row.type" />
        <span class="name truncate">{{ row.label }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.block-select { position: relative; min-width: 0; }
.pick,
.row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-width: 0;
  min-height: 40px;
  padding: 6px 10px;
  text-align: left;
  cursor: pointer;
}
.pick { border: 1px solid var(--line-strong); border-radius: var(--r-sm); background: var(--surface); color: var(--fg); font: inherit; }
.pick:hover { border-color: var(--brand); }
.pick.unset { color: var(--muted); }
.name { flex: 1; min-width: 0; }
.list {
  position: absolute;
  z-index: 6;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  max-height: 320px;
  overflow: auto;
  margin: 0;
  padding: 4px;
  list-style: none;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-sm);
  background: var(--surface);
  box-shadow: var(--shadow-lg);
  scroll-margin: 8px;
}
.row { border-radius: 4px; }
.row:hover { background: var(--surface-2); }
.row[aria-selected='true'] { background: var(--brand-soft); font-weight: 500; }
.row:focus-visible { outline: 2px solid var(--brand); outline-offset: -2px; }
</style>
