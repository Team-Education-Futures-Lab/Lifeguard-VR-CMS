<script setup>
// The card of one course (specs/015 contracts/ui.md § Kaart): thumbnail with name and origin, the
// logo of the owner, the Quest status (slot) and the description. The same card for an own course,
// an own copy and a taken-over course; it knows nothing of the page it is on (FR-007), so the
// course library and the editor can use it later. `card` comes from lib/courseCard.js.
import { computed, ref, useId, watch } from 'vue'
import { useRouter } from 'vue-router'
import { defaultStyle } from '../config/defaultStyle'
import { countsText } from '../lib/courseCard'
import Icon from './Icon.vue'
import VideoModePill from './VideoModePill.vue'

const props = defineProps({
  card: { type: Object, required: true },
  // A link for the main action (own course: the editor); without it the card emits `open`.
  to: { type: [String, Object], default: null },
})
const emit = defineEmits(['open'])
const router = useRouter()

const descriptionId = useId()
const counts = computed(() => countsText(props.card.videoStepCount, props.card.questionStepCount))
const originTest = computed(() => ({ copy: 'based-on', takenOver: 'taken-over-pill' })[props.card.kind] ?? 'origin')

// A thumbnail or logo that does not load gets the placeholder or the default logo (FR-014, FR-017).
const thumbnailFailed = ref(false)
const logoFailed = ref(false)
watch(() => props.card.thumbnailUrl, () => (thumbnailFailed.value = false))
watch(() => props.card.logoUrl, () => (logoFailed.value = false))
const showThumbnail = computed(() => Boolean(props.card.thumbnailUrl) && !thumbnailFailed.value)
const logoSrc = computed(() => (logoFailed.value ? defaultStyle.logoUrl : props.card.logoUrl || defaultStyle.logoUrl))

/**
 * A click anywhere on the card does what the main element does (research R6). Clicks on a link
 * or button (the main element itself, the delete button) are left to that element.
 */
function onCardClick(event) {
  if (event.target.closest('a, button, input, select, textarea')) return
  if (props.to) router.push(props.to)
  else emit('open')
}
</script>

<template>
  <article class="course-card" :data-kind="card.kind" @click="onCardClick">
    <div class="cc-media">
      <img v-if="showThumbnail" class="cc-thumb" :src="card.thumbnailUrl" alt="" loading="lazy" @error="thumbnailFailed = true" />
      <span v-else class="cc-thumb cc-placeholder" data-test="thumbnail-placeholder" aria-hidden="true"><Icon name="film" :size="22" /></span>
      <span class="cc-title">
        <RouterLink v-if="to" :to="to" class="cc-main" :title="card.name" :aria-describedby="descriptionId">{{ card.name }}</RouterLink>
        <button v-else type="button" class="cc-main" :title="card.name" :aria-describedby="descriptionId" @click="emit('open')">{{ card.name }}</button>
        <VideoModePill :mode="card.videoMode" />
      </span>
      <span class="cc-origin" :title="card.origin">
        <Icon :name="card.icon" :size="13" aria-hidden="true" />
        <span class="cc-origin-text" :data-test="originTest">{{ card.origin }}</span>
      </span>
    </div>

    <div class="cc-logo">
      <img :src="logoSrc" :alt="card.logoAlt" loading="lazy" data-test="owner-logo" @error="logoFailed = true" />
    </div>

    <div class="cc-status">
      <slot name="status" />
      <span class="cc-meta">
        <span data-test="course-counts">{{ counts }}</span>
        <slot name="meta" />
      </span>
    </div>

    <div class="cc-description">
      <p :id="descriptionId" class="cc-text" :title="card.description || undefined" data-test="course-description-text">{{ card.description }}</p>
      <!-- The full text when the card has keyboard focus (contracts/ui.md § Toegankelijkheid). -->
      <span v-if="card.description" class="cc-tip" aria-hidden="true">{{ card.description }}</span>
    </div>

    <div class="cc-actions"><slot name="actions" /></div>
  </article>
</template>

<style scoped>
/* Wide: four parts next to each other, every card exactly as high (research R7, SC-001). */
.course-card {
  position: relative;
  display: grid;
  grid-template-columns: 220px 88px minmax(200px, 1fr) minmax(240px, 1.3fr) 36px;
  column-gap: 20px;
  align-items: center;
  height: 150px;
  padding: 12px 12px 12px 16px;
  cursor: pointer;
}
.cc-media { display: grid; gap: 4px; min-width: 0; align-content: center; }
.cc-thumb {
  width: 160px;
  height: 80px;
  object-fit: cover;
  border-radius: var(--r);
  background: var(--surface-2);
  display: block;
}
.cc-placeholder { display: grid; place-items: center; color: var(--muted); }
.cc-title { display: flex; align-items: center; gap: 6px; min-width: 0; }
.cc-main {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font: inherit;
  font-weight: 600;
  color: inherit;
  text-decoration: none;
  background: none;
  border: 0;
  padding: 0;
  text-align: left;
  cursor: pointer;
}
.cc-main:focus-visible { outline: none; }
.cc-origin { display: flex; align-items: center; gap: 5px; min-width: 0; font-size: 0.8rem; color: var(--muted); }
.cc-origin-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
[data-kind='takenOver'] .cc-origin { color: var(--brand-text); font-weight: 600; }

.cc-logo { width: 88px; height: 56px; display: grid; place-items: center; }
.cc-logo img { max-width: 72px; max-height: 48px; width: auto; height: auto; object-fit: contain; display: block; }

.cc-status {
  display: grid;
  gap: 3px;
  justify-items: start;
  align-content: center;
  min-width: 0;
  max-height: 100%;
  overflow: hidden;
  font-size: 0.85rem;
}
.cc-meta { display: flex; flex-wrap: wrap; column-gap: 6px; font-size: 0.8rem; color: var(--muted); }

.cc-description { position: relative; min-width: 0; align-self: center; }
.cc-text {
  margin: 0;
  font-size: 0.85rem;
  color: var(--muted);
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  overflow: hidden;
}
.cc-tip {
  display: none;
  position: absolute;
  z-index: 5;
  left: -8px;
  right: -8px;
  bottom: calc(100% + 6px);
  padding: 8px 10px;
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: var(--r);
  box-shadow: var(--shadow-lg);
  font-size: 0.85rem;
  white-space: pre-line;
}
.course-card:has(.cc-main:focus-visible) {
  outline: 2px solid var(--brand);
  outline-offset: -2px;
  border-radius: var(--r-lg);
}
.course-card:has(.cc-main:focus-visible) .cc-tip { display: block; }

.cc-actions { display: grid; justify-items: end; align-self: start; }
/* The delete button: on hover and focus, always on a touch screen (FR-009). */
.cc-actions :slotted(.icon-btn) { opacity: 0; }
.course-card:hover .cc-actions :slotted(.icon-btn),
.cc-actions :slotted(.icon-btn:focus-visible) { opacity: 1; }
@media (hover: none) {
  .cc-actions :slotted(.icon-btn) { opacity: 1; }
}

/* Narrow: the parts below each other, in the same order, without a fixed height (US5). */
@media (max-width: 900px) {
  .course-card {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      'media actions'
      'logo logo'
      'status status'
      'description description';
    row-gap: 8px;
    height: auto;
    padding: 12px;
  }
  .cc-media { grid-area: media; }
  .cc-thumb { width: 100%; max-width: 320px; height: auto; aspect-ratio: 2 / 1; }
  .cc-logo { grid-area: logo; width: auto; height: 32px; justify-content: start; }
  .cc-logo img { max-height: 32px; max-width: 96px; }
  .cc-status { grid-area: status; max-height: none; }
  .cc-description { grid-area: description; }
  .cc-actions { grid-area: actions; }
  /* No hover on a phone or tablet: the delete button is always there (FR-009). */
  .cc-actions :slotted(.icon-btn) { opacity: 1; }
}
</style>
