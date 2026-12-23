<script setup>
// A short explanation at a button that shows quickly (specs/027 US5, research R6): 100 ms after pointing,
// at once with the focus, a click or a tap. The delay of a title attribute cannot be set. The button
// refers to it with aria-describedby="<id>", so it is always in the page, also when it is not visible.
import { nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'

const DELAY_MS = 100
const EDGE = 8 // the least room to the edge of the window
const GAP = 6 // between the button and the explanation

const props = defineProps({
  // The button; null until it is in the page.
  target: { type: Object, default: null },
  id: { type: String, required: true },
  text: { type: String, required: true },
})

const tip = ref(null)
const shown = ref(false)
const place = reactive({ left: '0px', top: '0px' })
let hovered = false
let timer = null

function position() {
  const button = props.target.getBoundingClientRect()
  const { offsetWidth: width, offsetHeight: height } = tip.value
  const left = Math.max(EDGE, Math.min(button.left, window.innerWidth - width - EDGE))
  const below = button.bottom + GAP
  const fits = below + height + EDGE <= window.innerHeight
  place.left = `${left}px`
  place.top = `${fits ? below : button.top - GAP - height}px`
}
async function show() {
  clearTimeout(timer)
  if (shown.value) return
  hideOther()
  hideOther = hide
  shown.value = true
  window.addEventListener('keydown', onKeydown, true)
  window.addEventListener('mousedown', onMouseDown, true)
  window.addEventListener('scroll', position, true)
  window.addEventListener('resize', position)
  await nextTick()
  if (shown.value) position()
}
function hide() {
  clearTimeout(timer)
  if (!shown.value) return
  hideOther = () => {}
  shown.value = false
  window.removeEventListener('keydown', onKeydown, true)
  window.removeEventListener('mousedown', onMouseDown, true)
  window.removeEventListener('scroll', position, true)
  window.removeEventListener('resize', position)
}

function onEnter() {
  hovered = true
  clearTimeout(timer)
  if (!shown.value) timer = setTimeout(show, DELAY_MS)
}
/** The mouse gets a moment to go from the button to the explanation. */
function onLeave() {
  hovered = false
  clearTimeout(timer)
  if (document.activeElement !== props.target) timer = setTimeout(hide, DELAY_MS)
}
const onBlur = () => !hovered && hide()
/** Escape closes only the explanation, not what is open around it. */
function onKeydown(event) {
  if (event.key !== 'Escape') return
  event.preventDefault()
  event.stopImmediatePropagation()
  hide()
}
const onMouseDown = (event) => !props.target.contains(event.target) && !tip.value.contains(event.target) && hide()

const LISTENERS = { mouseenter: onEnter, mouseleave: onLeave, focus: show, blur: onBlur, click: show }
const listen = (el, how) => el && Object.entries(LISTENERS).forEach(([name, handler]) => el[how](name, handler))
watch(
  () => props.target,
  (now, before) => {
    listen(before, 'removeEventListener')
    listen(now, 'addEventListener')
  },
  { immediate: true },
)
onBeforeUnmount(() => {
  hide()
  listen(props.target, 'removeEventListener')
})
</script>

<script>
// One explanation at a time, on the whole page: closes the one that is open now.
let hideOther = () => {}
</script>

<template>
  <!-- In the body, so nothing covers it and nothing on the page moves. -->
  <Teleport to="body">
    <div v-show="shown" :id="id" ref="tip" class="quick-tooltip" role="tooltip" :style="place" data-test="quick-tooltip" @mouseenter="onEnter" @mouseleave="onLeave">{{ text }}</div>
  </Teleport>
</template>

<style scoped>
/* Above windows (at most 70) and menus. */
.quick-tooltip {
  position: fixed;
  z-index: 75;
  width: max-content;
  max-width: min(300px, calc(100vw - 16px));
  padding: 8px 10px;
  border-radius: var(--r-sm);
  background: var(--fg);
  color: #fff;
  font-size: 0.85rem;
  line-height: 1.4;
  box-shadow: var(--shadow-lg);
}
</style>
