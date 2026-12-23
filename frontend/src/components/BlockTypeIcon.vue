<script setup>
// The coloured round icon of a block type (specs/022 FR-019). Without a name of its own: the type is
// always in the text or the accessible name around it (FR-020).
import { computed } from 'vue'
import { BLOCK_TYPES } from '../lib/blockTypes'
import Icon from './Icon.vue'

const props = defineProps({ type: { type: String, required: true }, size: { type: Number, default: 22 } })
const look = computed(() => BLOCK_TYPES[props.type])
</script>

<template>
  <span
    class="block-type-icon"
    :data-block-type="type"
    aria-hidden="true"
    :style="`background: ${look.color}; color: ${look.ink}; width: ${size}px; height: ${size}px`"
  ><Icon :name="look.icon" :size="Math.round(size * 0.62)" /></span>
</template>

<style scoped>
.block-type-icon { display: inline-grid; place-items: center; border-radius: 50%; flex-shrink: 0; }
</style>
