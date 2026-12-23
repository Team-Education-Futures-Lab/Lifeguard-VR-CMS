<script setup>
// Who sees an own course, shown and changed on its card in the course library (specs/024 US2,
// contracts/ui.md § 4): the same menu and questions as in the editor. It knows nothing of the list.
import { computed, ref } from 'vue'
import { changeCourseAvailability, getCourse } from '../api/courses'
import { listOtherOrganisations } from '../api/videos'
import { availabilityStatus } from '../lib/availability'
import { COPY_NOT_SHARED } from '../lib/courseReference'
import { toast } from '../lib/ui'
import AvailabilityDialog from './AvailabilityDialog.vue'
import AvailabilityMenu from './AvailabilityMenu.vue'

const props = defineProps({
  // { id, name, visibility, basedOn } from the list of own courses
  course: { type: Object, required: true },
  // There are no other organisations to choose.
  selectiveDisabled: { type: Boolean, default: false },
})
// 'changed': the availability on the server is this one. 'gone': the course no longer exists.
const emit = defineEmits(['changed', 'gone'])

const isCopy = computed(() => Boolean(props.course.basedOn))
const label = computed(
  () => `Beschikbaarheid van ${props.course.name}: ${availabilityStatus(props.course.visibility).label}${isCopy.value ? '' : ', wijzigen'}`,
)

// What AvailabilityDialog needs after a choice, from the server at that moment: nobody loses access
// without a question because the card was old (specs/024 research R5).
const change = ref(null) // { to, availability, organisations, receivers, live }
let busy = false
async function pick(to) {
  if (busy || change.value || (to === props.course.visibility && to !== 'selective')) return
  busy = true
  try {
    const [course, organisations] = await Promise.all([getCourse(props.course.id), listOtherOrganisations()])
    const { visibility } = course.availability
    if (visibility !== props.course.visibility) emit('changed', visibility)
    if (to === visibility && to !== 'selective') return
    change.value = {
      to,
      organisations,
      availability: course.availability,
      receivers: course.receivers ?? [],
      live: Boolean(course.publication),
    }
  } catch (error) {
    if (error.status === 404) emit('gone')
    else if (error.status !== 401) toast('Aanpassen lukt nu niet. Probeer het later opnieuw.')
  } finally {
    busy = false
  }
}

function saved(course) {
  change.value = null
  emit('changed', course.availability.visibility)
}
function gone() {
  change.value = null
  emit('gone')
}
</script>

<template>
  <div class="course-availability" data-test="course-availability">
    <AvailabilityMenu
      :visibility="course.visibility"
      :label="label"
      :locked-reason="isCopy ? COPY_NOT_SHARED : ''"
      :selective-disabled="selectiveDisabled && course.visibility !== 'selective'"
      @pick="pick"
    />
    <AvailabilityDialog
      v-if="change"
      subject="course"
      :availability="change.availability"
      :organisations="change.organisations"
      :receivers="change.receivers"
      :live="change.live"
      :to="change.to"
      :save="(choices) => changeCourseAvailability(course.id, choices)"
      @saved="saved"
      @cancel="change = null"
      @gone="gone"
    />
  </div>
</template>
