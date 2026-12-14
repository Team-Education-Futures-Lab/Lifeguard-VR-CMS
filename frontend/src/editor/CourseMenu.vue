<script setup>
// The menu at the name of the course in the editor bar (specs/018 contracts/ui.md § 1–2, research
// R5): the button shows the origin icon (own or own copy) and the name; the menu shows the origin as
// text and "Naam en beschrijving…". Keyboard as a WAI-ARIA menu button. Deleting the course is a
// red trash button in the bar (specs/018, after the manual test).
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useEditor } from './context'
import { courseOrigin } from '../lib/origin'
import Icon from '../components/Icon.vue'
import OriginIcon from '../components/OriginIcon.vue'

const ed = useEditor()
const open = ref(false)
const root = ref(null)
const trigger = ref(null)
const list = ref(null)

const origin = computed(() => courseOrigin({ basedOn: ed.basedOn }))
const name = computed(() => ed.course.name || 'Naamloze cursus')

const menuItems = () => [...(list.value?.querySelectorAll('[role="menuitem"]:not([disabled])') ?? [])]

async function show() {
  open.value = true
  await nextTick()
  menuItems()[0]?.focus()
}
function hide({ focus = false } = {}) {
  open.value = false
  if (focus) trigger.value?.focus()
}
function toggle() {
  if (open.value) hide()
  else show()
}
function choose() {
  hide()
  ed.showSettings = true
}
/** Arrows move between the items (wrapping around), Escape closes, Tab leaves the menu. */
function onMenuKey(e) {
  const items = menuItems()
  const at = items.indexOf(document.activeElement)
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    const step = e.key === 'ArrowDown' ? 1 : -1
    items[(at + step + items.length) % items.length]?.focus()
  } else if (e.key === 'Home' || e.key === 'End') {
    e.preventDefault()
    items[e.key === 'Home' ? 0 : items.length - 1]?.focus()
  } else if (e.key === 'Escape') {
    e.preventDefault()
    hide({ focus: true })
  } else if (e.key === 'Tab') {
    hide()
  }
}
function onTriggerKey(e) {
  if (e.key === 'ArrowDown' && !open.value) {
    e.preventDefault()
    show()
  }
}
const close = (e) => root.value && !root.value.contains(e.target) && hide()
onMounted(() => window.addEventListener('mousedown', close))
onBeforeUnmount(() => window.removeEventListener('mousedown', close))
</script>

<template>
  <div ref="root" class="course-menu">
    <button
      ref="trigger"
      class="trigger"
      data-test="course-menu"
      aria-haspopup="menu"
      :aria-expanded="open"
      :title="name"
      @click="toggle"
      @keydown="onTriggerKey"
    >
      <OriginIcon :origin="origin" :size="18" class="origin" data-test="editor-origin" />
      <span class="name truncate">{{ name }}</span>
      <Icon name="down" :size="14" />
    </button>
    <div v-if="open" ref="list" class="pop" role="menu" :aria-label="name" data-test="course-menu-list" @keydown="onMenuKey">
      <div class="origin-row" role="presentation" data-test="course-menu-origin">
        <OriginIcon :origin="origin" :size="16" decorative />
        <span class="truncate" :title="origin.text">{{ origin.text }}</span>
      </div>
      <button class="item" role="menuitem" data-test="course-menu-settings" @click="choose">Naam en beschrijving…</button>
    </div>
  </div>
</template>

<style scoped>
.course-menu { position: relative; min-width: 0; }
.trigger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  border: 0;
  background: transparent;
  padding: 4px 6px;
  border-radius: var(--r-sm);
  cursor: pointer;
  color: var(--muted);
}
.trigger:hover { background: var(--surface-2); }
.origin { color: var(--muted); }
.name { font-size: 1.05rem; font-weight: 600; color: var(--fg); max-width: 340px; }
.pop {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  width: 300px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r);
  box-shadow: var(--shadow-lg);
  padding: 6px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2px;
  z-index: 40;
}
.origin-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 6px 10px 8px;
  font-size: 0.85rem;
  color: var(--muted);
  border-bottom: 1px solid var(--line);
  margin-bottom: 4px;
}
.item {
  text-align: left;
  border: 0;
  background: transparent;
  padding: 7px 10px;
  border-radius: 5px;
  cursor: pointer;
  font: inherit;
  font-weight: 500;
  color: inherit;
}
.item:hover:not(:disabled),
.item:focus-visible { background: var(--surface-2); outline: none; }
.item:disabled { cursor: default; color: var(--muted); }
</style>
