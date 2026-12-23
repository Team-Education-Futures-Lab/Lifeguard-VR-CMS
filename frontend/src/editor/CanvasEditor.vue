<script setup>
// The canvas with the panel of the selected step (one view since specs/020 FR-028), with the
// connections of the prototype (specs/005 FR-019, FR-020, research R6): arrows, connection points,
// and a menu at a connection point that opens with one click or after dragging to an empty spot.
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { VueFlow, useVueFlow, MarkerType } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { MiniMap } from '@vue-flow/minimap'
import { useEditor } from './context'
import { findNode, outgoing, positionBelow, NODE_W } from '../lib/course'
import { BLOCK_TYPES, blockName } from '../lib/blockTypes'
import { modalOpen } from '../lib/dialogFocus'
import { LETTERS } from '../lib/util'
import { edgeColour, laneOffsets } from './edgeStyle'
import { lastCanvasView } from './lastView'
import Icon from '../components/Icon.vue'
import VideoNode from './VideoNode.vue'
import QuestionNode from './QuestionNode.vue'
import CourseEdge from './CourseEdge.vue'
import ConnectMenu from './ConnectMenu.vue'
import Inspector from './Inspector.vue'

const ed = useEditor()
const flowId = 'course-flow-' + ed.course.id
const { screenToFlowCoordinate, setCenter, fitView, zoomIn, zoomOut, onInit, getViewport, setViewport, viewport } = useVueFlow(flowId)
const wrap = ref(null)
// A mouse movement up to this many pixels on the screen is still a click (specs/022 FR-006). Vue Flow
// measures in the scale of the canvas, so the zoom is taken out.
const CLICK_MARGIN = 5

const nodes = computed(() =>
  ed.course.nodes.map((n) => ({ id: n.id, type: n.type, position: { x: n.x, y: n.y }, data: { node: n }, selected: ed.selectedId === n.id, ariaLabel: blockName(n, ed.stepVideos) })),
)
// Connections into the same step get their own lane, so they do not overlap (punt 4).
const edges = computed(() => {
  const list = ed.course.nodes.flatMap((n) =>
    outgoing(n).map((o) => {
      const index = o.answer ? n.answers.indexOf(o.answer) : null
      return { n, o, index, colour: edgeColour(index) }
    }),
  )
  const byTarget = {}
  for (const e of list) (byTarget[e.o.target] ??= []).push(e)
  for (const group of Object.values(byTarget)) {
    group.sort((x, y) => x.n.x - y.n.x)
    laneOffsets(group.length).forEach((offset, i) => (group[i].offset = offset))
  }
  return list.map(({ n, o, index, colour, offset }) => ({
    id: `${n.id}__${o.handle}`,
    source: n.id,
    target: o.target,
    sourceHandle: o.handle,
    targetHandle: 'in',
    type: 'course',
    markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: colour },
    data: { source: n.id, handle: o.handle, letter: index === null ? null : LETTERS[index], colour, offset },
  }))
})

function centerOn(id, duration = 300) {
  const n = findNode(ed.course, id)
  if (n) setCenter(n.x + NODE_W[n.type] / 2, n.y + 100, { zoom: 0.9, duration })
}

// Start view: fit everything, unless that makes the blocks too small; then start at the start step.
// Right after the editor was built again for the same course (a new draft after publishing,
// specs/006 contracts/ui.md § Na afloop), the canvas keeps its zoom and position.
onInit(() =>
  setTimeout(async () => {
    const r = ed.focusRequest
    if (r && Date.now() - r.t < 3000) return centerOn(r.id, 0)
    const last = lastCanvasView.value
    if (last && last.courseId === ed.course.id && Date.now() - last.t < 5000) return setViewport(last.viewport)
    await fitView({ padding: 0.2, maxZoom: 1 })
    if (getViewport().zoom >= 0.75 || !wrap.value) return
    const start = findNode(ed.course, ed.course.startId) ?? ed.course.nodes[0]
    if (!start) return
    const z = 0.85
    const box = wrap.value.getBoundingClientRect()
    setViewport({ x: box.width / 2 - (start.x + NODE_W[start.type] / 2) * z, y: 60 - start.y * z, zoom: z })
  }, 30),
)
watch(() => ed.focusRequest, (r) => {
  if (!r) return
  if (r.id) centerOn(r.id)
  // After "Canvas ordenen" the blocks move first; fit once they are in place.
  else setTimeout(() => fitView({ padding: 0.2, duration: 300, maxZoom: 1 }), 30)
})

function onNodeClick({ node, event }) {
  if (event?.target?.closest?.('.vue-flow__handle')) return
  ed.select(node.id)
}
// Enter or space on a block with the focus opens its panel. Vue Flow's own keys are off: they would
// move a block without the course knowing, with English instructions (specs/022 research R8).
function onBlockKey(e) {
  if (!e.target.classList?.contains('vue-flow__node')) return
  e.preventDefault()
  ed.select(e.target.dataset.id)
}
function onDragStop(e) {
  for (const fn of e.nodes ?? [e.node]) {
    const n = findNode(ed.course, fn.id)
    if (n) {
      n.x = Math.round(fn.position.x)
      n.y = Math.round(fn.position.y)
    }
  }
}

// Connecting: drag from a connection point onto a block. One click on a connection point (no
// movement), or dragging onto an empty spot, opens the menu (FR-020).
let pending = null
let lastConnectEnd = 0
const menu = ref(null)
const connecting = ref(false) // while dragging a connection, whole blocks become drop targets
function onConnectStart({ nodeId, handleId, event }) {
  connecting.value = true
  pending = { source: nodeId, handle: handleId, connected: false, x: event?.clientX, y: event?.clientY }
}
function onConnect(c) {
  if (pending) pending.connected = true
  ed.connect(c.source, c.sourceHandle, c.target)
}
function onConnectEnd(event) {
  connecting.value = false
  lastConnectEnd = performance.now()
  const p = pending
  pending = null
  if (!p || p.connected || !event) return
  const pt = event.changedTouches ? event.changedTouches[0] : event
  const moved = Math.hypot(pt.clientX - (p.x ?? pt.clientX), pt.clientY - (p.y ?? pt.clientY)) > 12
  const box = wrap.value.getBoundingClientRect()
  const flow = moved ? screenToFlowCoordinate({ x: pt.clientX, y: pt.clientY }) : null
  menu.value = {
    x: Math.min(pt.clientX - box.left, box.width - 250),
    y: Math.min(pt.clientY - box.top, box.height - 120),
    pos: flow ? { x: Math.round(flow.x - NODE_W.video / 2), y: Math.round(flow.y) } : positionBelow(ed.course, findNode(ed.course, p.source), p.handle),
    source: p.source,
    handle: p.handle,
  }
}
function createFromMenu(type) {
  const m = menu.value
  menu.value = null
  ed.select(ed.addLinked(m.source, m.handle, type, m.pos).id)
}
function removeFromMenu() {
  const m = menu.value
  menu.value = null
  ed.disconnect(m.source, m.handle)
}
function onPaneClick() {
  if (performance.now() - lastConnectEnd < 300) return // releasing a connection also clicks the pane
  ed.clearSelection()
  menu.value = null
}
// A video cannot be connected to itself (FR-003).
const isValidConnection = (c) => !(findNode(ed.course, c.source)?.type === 'video' && c.source === c.target)

function addAtCenter(type) {
  const box = wrap.value.getBoundingClientRect()
  const p = screenToFlowCoordinate({ x: box.left + box.width / 2, y: box.top + box.height / 2 })
  ed.select(ed.addNode(type, { x: Math.round(p.x - 110), y: Math.round(p.y - 90) }).id)
}

function onKey(e) {
  if (e.target.closest('input, textarea, select, [contenteditable]') || menu.value || modalOpen()) return
  if (e.key === 'Delete' || e.key === 'Backspace') {
    // On a button in the panel these keys are not about the block (specs/022 research R7).
    if (e.target.closest('aside.panel')) return
    if (ed.selectedId) ed.removeNode(ed.selectedId)
    else if (ed.selectedEdge) {
      const [source, handle] = ed.selectedEdge.split('__')
      ed.disconnect(source, handle)
      ed.selectedEdge = null
    } else return
    e.preventDefault()
  }
  if (e.key === 'Escape') ed.clearSelection()
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  lastCanvasView.value = { courseId: ed.course.id, viewport: getViewport(), t: Date.now() }
})

const selectedNode = computed(() => (ed.selectedId ? findNode(ed.course, ed.selectedId) : null))
</script>

<template>
  <div class="layout" :class="{ 'has-panel': selectedNode }">
    <div ref="wrap" class="canvas" :class="{ 'is-connecting': connecting }" @keydown.enter="onBlockKey" @keydown.space="onBlockKey">
      <VueFlow
        :id="flowId"
        :nodes="nodes"
        :edges="edges"
        :min-zoom="0.3"
        :max-zoom="1.5"
        :delete-key-code="null"
        :connect-on-click="false"
        :connection-radius="40"
        :node-drag-threshold="CLICK_MARGIN / viewport.zoom"
        disable-keyboard-a11y
        :edges-focusable="false"
        connection-mode="strict"
        :is-valid-connection="isValidConnection"
        :zoom-on-double-click="false"
        @node-click="onNodeClick"
        @node-drag-stop="onDragStop"
        @edge-click="({ edge }) => ed.selectEdge(edge.id)"
        @edge-mouse-enter="({ edge }) => (ed.hoverEdge = edge.id)"
        @edge-mouse-leave="ed.hoverEdge = null"
        @pane-click="onPaneClick"
        @connect-start="onConnectStart"
        @connect="onConnect"
        @connect-end="onConnectEnd"
      >
        <template #node-video="{ data }"><VideoNode :node="data.node" /></template>
        <template #node-question="{ data }"><QuestionNode :node="data.node" /></template>
        <template #edge-course="edgeProps"><CourseEdge v-bind="edgeProps" /></template>
        <Background :gap="24" :size="1.4" pattern-color="var(--dot)" />
        <MiniMap v-if="ed.course.nodes.length > 6" pannable zoomable node-color="#c9cdd2" mask-color="rgba(240,241,243,.7)" />
      </VueFlow>

      <!-- How to start, as long as the course has no blocks. The buttons do the same as those at the
           bottom left (specs/025 FR-013). -->
      <p v-if="!ed.course.nodes.length" class="canvas-hint" data-test="canvas-hint">
        <span>
          Begin met
          <button class="btn" data-test="hint-add-video" @click="addAtCenter('video')">+ {{ BLOCK_TYPES.video.label }}</button>
          of
          <button class="btn" data-test="hint-add-question" @click="addAtCenter('question')">+ {{ BLOCK_TYPES.question.label }}</button>
        </span>
      </p>

      <div class="tools left">
        <button class="btn" data-test="add-video" @click="addAtCenter('video')"><Icon name="plus" :size="15" />{{ BLOCK_TYPES.video.label }}</button>
        <button class="btn" data-test="add-question" @click="addAtCenter('question')"><Icon name="plus" :size="15" />{{ BLOCK_TYPES.question.label }}</button>
      </div>
      <div class="tools right">
        <button class="icon-btn" title="Inzoomen" aria-label="Inzoomen" @click="zoomIn({ duration: 150 })"><Icon name="zoomin" /></button>
        <button class="icon-btn" title="Uitzoomen" aria-label="Uitzoomen" @click="zoomOut({ duration: 150 })"><Icon name="zoomout" /></button>
        <button class="icon-btn" title="Alles in beeld" aria-label="Alles in beeld" @click="fitView({ padding: 0.2, duration: 300, maxZoom: 1 })"><Icon name="fit" /></button>
        <!-- Along the route; in the bar until specs/020 FR-027. -->
        <button class="icon-btn" data-test="tidy" title="Canvas ordenen" aria-label="Canvas ordenen" @click="ed.tidyCanvas()"><Icon name="layout" /></button>
      </div>

      <ConnectMenu
        v-if="menu"
        :source-id="menu.source"
        :handle="menu.handle"
        :x="menu.x"
        :y="menu.y"
        @create="createFromMenu"
        @remove="removeFromMenu"
        @close="menu = null"
      />
    </div>

    <Inspector v-if="selectedNode" class="side" :node="selectedNode" />
  </div>
</template>

<style scoped>
.layout { display: grid; grid-template-columns: minmax(0, 1fr); height: 100%; min-height: 0; }
.layout.has-panel { grid-template-columns: minmax(0, 1fr) 360px; }
.canvas { position: relative; min-height: 0; height: 100%; background: var(--bg); }
.side { min-height: 0; overflow: auto; }
/* Lets every click and drag beside its buttons through to the canvas, and stays clear of the buttons at the bottom. */
.canvas-hint { position: absolute; inset: 0 16px 68px; z-index: 4; display: grid; place-items: center; pointer-events: none; text-align: center; color: var(--muted); font-size: 1.05rem; }
.canvas-hint span { line-height: 2.6; }
.canvas-hint .btn { margin: 0 4px; pointer-events: auto; }
.tools { position: absolute; bottom: 16px; display: flex; gap: 6px; z-index: 5; }
.tools.left { left: 16px; }
.tools.left .btn { box-shadow: var(--shadow); }
.tools.right {
  right: 16px;
  gap: 0;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r);
  box-shadow: var(--shadow);
  padding: 2px;
}
.layout:has(.vue-flow__minimap) .tools.right { bottom: 168px; }
@media (max-width: 1100px) {
  .layout.has-panel { grid-template-columns: minmax(0, 1fr) 320px; }
}
@media (max-width: 820px) {
  .layout.has-panel { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; }
  .layout.has-panel .side { max-height: 45vh; border-top: 1px solid var(--line); border-left: 0; }
}
</style>
