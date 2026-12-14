<script setup>
// The icon of an origin (specs/018 contracts/ui.md § 4): `origin` is { icon, text } from lib/origin.js
// or a course card. Without `decorative` the text is the tooltip and the accessible name; with
// `decorative` the text stands next to the icon and a screen reader reads only that text.
import Icon from './Icon.vue'

defineProps({
  origin: { type: Object, required: true },
  size: { type: Number, default: 16 },
  decorative: { type: Boolean, default: false },
})
</script>

<template>
  <span
    class="origin-icon"
    :role="decorative ? undefined : 'img'"
    :aria-label="decorative ? undefined : origin.text"
    :title="decorative ? undefined : origin.text"
    :aria-hidden="decorative ? 'true' : undefined"
  >
    <Icon :name="origin.icon" :size="size" />
  </span>
</template>

<style scoped>
.origin-icon { display: inline-flex; align-items: center; flex-shrink: 0; line-height: 0; }
</style>
