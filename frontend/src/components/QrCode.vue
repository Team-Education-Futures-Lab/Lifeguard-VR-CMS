<script setup>
// A QR code drawn as inline svg, made in the browser: its content never leaves the page and is
// never logged (specs/013 research R1-R6). Used for the quest link code and for the join link of a
// classroom lesson (specs/017).
import qrcode from 'qrcode-generator'
import { computed } from 'vue'

const props = defineProps({
  text: { type: String, required: true },
  // 'Alphanumeric' keeps short upper-case codes small; 'Byte' for anything else, such as a URL.
  mode: { type: String, default: 'Byte' },
  // 12 px per module: about 8 cm on a usual laptop (specs/013 research R4).
  modulePx: { type: Number, default: 12 },
  label: { type: String, required: true },
  errorText: { type: String, default: 'De QR-code kan niet getoond worden.' },
})

// White border of four modules on every side (ISO/IEC 18004).
const QUIET_ZONE = 4

const qr = computed(() => {
  try {
    const matrix = qrcode(0, 'M')
    matrix.addData(props.text, props.mode)
    matrix.make()
    const count = matrix.getModuleCount()
    const modules = []
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (matrix.isDark(row, col)) modules.push({ x: col + QUIET_ZONE, y: row + QUIET_ZONE })
      }
    }
    return { size: count + 2 * QUIET_ZONE, modules }
  } catch {
    // Deliberately silent: the error would contain the content.
    return null
  }
})
</script>

<template>
  <svg
    v-if="qr"
    class="qr-code"
    :viewBox="`0 0 ${qr.size} ${qr.size}`"
    :width="qr.size * modulePx"
    :height="qr.size * modulePx"
    role="img"
    :aria-label="label"
    shape-rendering="crispEdges"
  >
    <rect data-background x="0" y="0" :width="qr.size" :height="qr.size" fill="#fff" />
    <rect v-for="m in qr.modules" :key="`${m.x},${m.y}`" data-module :x="m.x" :y="m.y" width="1" height="1" fill="#000" />
  </svg>
  <p v-else class="error">{{ errorText }}</p>
</template>

<style scoped>
/* Always black on white, whatever the house style around it. */
.qr-code {
  display: block;
  max-width: 100%;
  height: auto;
  background: #fff;
}
</style>
