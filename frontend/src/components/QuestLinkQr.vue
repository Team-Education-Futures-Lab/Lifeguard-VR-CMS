<script setup>
// The quest link code as a QR code for the Quest camera (specs/013 FR-002..FR-006, research R1-R6).
// Made in the browser and drawn as inline svg: the code never leaves the page and is never logged.
import qrcode from 'qrcode-generator'
import { computed } from 'vue'

const props = defineProps({ code: { type: String, required: true } })

// Fixed format agreed with the Quest app (contracts/qr-content.md).
const QR_PREFIX = 'LIFEGUARDVR:'
// 12 px per module: about 8 cm on a usual laptop (research R4). 14 is the fallback if the Quest
// camera cannot read it from 60 cm.
const MODULE_PX = 12
// White border of four modules on every side (ISO/IEC 18004).
const QUIET_ZONE = 4

const qr = computed(() => {
  try {
    const matrix = qrcode(0, 'M')
    // Alphanumeric mode keeps 20 characters in a version 1 code (21x21, research R3).
    matrix.addData(QR_PREFIX + props.code, 'Alphanumeric')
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
    // Deliberately silent: the error would contain the code (FR-003).
    return null
  }
})
</script>

<template>
  <svg
    v-if="qr"
    class="quest-link-qr"
    :viewBox="`0 0 ${qr.size} ${qr.size}`"
    :width="qr.size * MODULE_PX"
    :height="qr.size * MODULE_PX"
    role="img"
    aria-label="QR-code van de koppelcode"
    shape-rendering="crispEdges"
  >
    <rect data-background x="0" y="0" :width="qr.size" :height="qr.size" fill="#fff" />
    <rect v-for="m in qr.modules" :key="`${m.x},${m.y}`" data-module :x="m.x" :y="m.y" width="1" height="1" fill="#000" />
  </svg>
  <p v-else class="error">De QR-code kan niet getoond worden. Typ de code in op de Quest.</p>
</template>

<style scoped>
/* Always black on white, whatever the house style around it (FR-005). */
.quest-link-qr {
  display: block;
  max-width: 100%;
  height: auto;
  background: #fff;
}
</style>
