<script setup>
// Menu at a connection point (specs/005 FR-020, specs/022 FR-027): create a connected new block or
// remove the connection. Opens with one click or after dragging to an empty spot; Escape or a click
// outside closes it without a change. An existing block is connected by dragging a line onto it, or
// with "Gaat naar" in the panel.
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useEditor } from './context'
import { targetOf } from '../lib/course'
import { BLOCK_TYPES } from '../lib/blockTypes'
import BlockTypeIcon from '../components/BlockTypeIcon.vue'
import Icon from '../components/Icon.vue'

const props = defineProps({
  sourceId: { type: String, required: true },
  handle: { type: String, required: true },
  x: { type: Number, default: 0 },
  y: { type: Number, default: 0 },
})
const emit = defineEmits(['create', 'remove', 'close'])
const ed = useEditor()
const root = ref(null)
const current = computed(() => targetOf(ed.course, props.sourceId, props.handle))

function onKey(e) {
  if (e.key === 'Escape') {
    e.stopPropagation()
    emit('close')
  }
}
function move(step) {
  const items = [...root.value.querySelectorAll('[role="menuitem"]')]
  const index = items.indexOf(document.activeElement)
  items[(index + step + items.length) % items.length].focus()
}
function onPointer(e) {
  if (root.value && !root.value.contains(e.target)) emit('close')
}
onMounted(() => {
  window.addEventListener('keydown', onKey, true)
  // Registered after the click that opened the menu has finished.
  setTimeout(() => window.addEventListener('mousedown', onPointer), 0)
  nextTick(() => root.value?.querySelector('button')?.focus())
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey, true)
  window.removeEventListener('mousedown', onPointer)
})
</script>

<template>
  <div
    ref="root"
    class="menu"
    :style="{ left: x + 'px', top: y + 'px' }"
    role="menu"
    aria-label="Blok toevoegen"
    data-test="connect-menu"
    @keydown.down.prevent="move(1)"
    @keydown.up.prevent="move(-1)"
  >
    <button v-for="(look, type) in BLOCK_TYPES" :key="type" role="menuitem" :data-test="`new-${type}`" @click="emit('create', type)">
      <BlockTypeIcon :type="type" />{{ look.newLabel }}
    </button>
    <button v-if="current" role="menuitem" class="danger" data-test="remove-connection" @click="emit('remove')">
      <Icon name="x" :size="15" />Verbinding weghalen
    </button>
  </div>
</template>

<style scoped>
.menu {
  position: absolute;
  z-index: 10;
  width: 240px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r);
  box-shadow: var(--shadow-lg);
  padding: 4px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}
.menu button {
  display: flex;
  gap: 8px;
  align-items: center;
  border: 0;
  background: transparent;
  padding: 8px 12px;
  border-radius: 5px;
  cursor: pointer;
  text-align: left;
}
.menu button:hover { background: var(--brand-soft); }
.danger { color: var(--err); border-top: 1px solid var(--line) !important; border-radius: 0 0 5px 5px !important; }
</style>
