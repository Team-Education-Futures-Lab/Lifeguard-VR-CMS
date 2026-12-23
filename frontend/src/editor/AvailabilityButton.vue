<script setup>
// The button with who sees the course, in the bar and in the title menu (specs/020 US2, FR-013 – FR-019,
// specs/021 FR-018). It always shows the stored availability, also before the course is published. An
// own copy is never shared (specs/011 FR-013): the button then only says why.
import { computed } from 'vue'
import { useEditor } from './context'
import { COPY_NOT_SHARED } from '../lib/courseReference'
import AvailabilityMenu from '../components/AvailabilityMenu.vue'

// The chosen setting: 'private' | 'selective' | 'public'.
const emit = defineEmits(['pick'])
const ed = useEditor()
const isCopy = computed(() => Boolean(ed.basedOn))
</script>

<template>
  <AvailabilityMenu
    :visibility="isCopy ? 'private' : ed.availability.visibility"
    :locked-reason="isCopy ? COPY_NOT_SHARED : ''"
    :disabled="ed.publishing"
    @pick="emit('pick', $event)"
  />
</template>
