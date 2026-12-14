<script setup>
// Owner of a video (specs/003 FR-009, FR-025b): a coloured pill for another organisation, which
// filters the library on that organisation when clicked, and a neutral "Eigen" pill for own videos.
// With the same origin icon as everywhere (specs/018 US6): a building for own, a globe for others.
import { computed } from 'vue'
import { videoOrigin } from '../lib/origin'
import OriginIcon from './OriginIcon.vue'

const props = defineProps({ owner: { type: Object, required: true } })
const emit = defineEmits(['filter'])
const origin = computed(() => videoOrigin(props.owner))
</script>

<template>
  <span v-if="owner.isOwn" class="pill own" data-test="owner"><OriginIcon :origin="origin" :size="14" decorative data-test="owner-icon" /><span class="text">Eigen</span></span>
  <button
    v-else
    type="button"
    class="pill other"
    :title="`Toon alleen video's van ${owner.name}`"
    data-test="owner"
    @click.stop="emit('filter', owner)"
  >
    <OriginIcon :origin="origin" :size="14" decorative data-test="owner-icon" /><span class="text">{{ owner.name }}</span>
  </button>
</template>

<style scoped>
.pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  padding: 2px 9px;
  border-radius: 999px;
  font: inherit;
  font-size: 0.78rem;
  font-weight: 600;
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.text { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
/* Fixed colours, independent of the house style, so other organisations always stand out. */
.other {
  border: 1px solid var(--pill-other-border);
  background: var(--pill-other-bg);
  color: var(--pill-other-fg);
  cursor: pointer;
}
.other:hover { background: var(--pill-other-bg-hover); }
.other:focus-visible { outline: 2px solid var(--pill-other-fg); outline-offset: 1px; }
.own {
  border: 1px solid var(--line);
  background: var(--surface-2);
  color: var(--muted);
  font-weight: 500;
}
</style>
