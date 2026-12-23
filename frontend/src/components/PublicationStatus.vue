<script setup>
// The publication status of a course on its card (specs/006 FR-019), without version or date
// (specs/024 FR-018). Always as text: the dot is never the only signal.
import { computed } from 'vue'
import { statusLabel } from '../lib/publication'

const props = defineProps({
  status: { type: String, default: 'draft' },
})

const label = computed(() => statusLabel(props.status))
</script>

<template>
  <span class="status publication" :class="label.dot" data-test="publication-status" :data-status="status" :title="label.title">{{ label.title }}</span>
</template>

<style scoped>
/* A long status wraps instead of being cut off. */
/* Room for the ring around the dot, which was cut off next to the logo. */
.publication { align-items: baseline; white-space: normal; padding-left: 5px; }
.publication::before { flex-shrink: 0; transform: translateY(-1px); }
</style>
