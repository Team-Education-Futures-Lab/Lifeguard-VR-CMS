<script setup>
// The availability of a course: a white icon with its name on the colour of the status (specs/020
// FR-014, FR-020). With `iconOnly` the name is the tooltip and the accessible name, so the status
// is never told by colour alone (FR-030).
import { computed } from 'vue'
import { availabilityStatus } from '../lib/availability'

const props = defineProps({
  // 'private' | 'selective' | 'public'
  visibility: { type: String, required: true },
  iconOnly: { type: Boolean, default: false },
  // Inside a control that already says it: no tooltip or name of its own (specs/021 research R6).
  decorative: { type: Boolean, default: false },
})
const status = computed(() => availabilityStatus(props.visibility))
const naming = computed(() => (props.decorative ? { 'aria-hidden': 'true' } : props.iconOnly ? { role: 'img', title: status.value.label, 'aria-label': status.value.label } : {}))
</script>

<template>
  <span class="availability-badge" :class="{ 'icon-only': iconOnly }" :style="{ backgroundColor: status.color }" v-bind="naming">
    <!-- The icon is a mask, so it takes the colour of the text. -->
    <span class="availability-icon" aria-hidden="true" :style="{ '--icon': `url(&quot;${status.icon}&quot;)` }"></span>
    <template v-if="!iconOnly">{{ status.label }}</template>
  </span>
</template>

<style scoped>
.availability-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  /* In the middle of the text next to it. */
  vertical-align: middle;
  padding: 2px 8px 2px 6px;
  border-radius: var(--r-sm);
  color: #fff;
  font-weight: 500;
  white-space: nowrap;
}
.icon-only { padding: 3px; }
.availability-icon {
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  background: currentColor;
  -webkit-mask: var(--icon) center / contain no-repeat;
  mask: var(--icon) center / contain no-repeat;
}
</style>
