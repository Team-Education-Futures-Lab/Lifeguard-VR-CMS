<script setup>
// Shell for everything an organisation sees, in its own house style (FR-026).
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '../stores/auth'
import { confirmDialog } from '../lib/ui'
import { useStyle } from '../stores/style'
import { useCourseReferences } from '../stores/courseReferences'
import { noticeCountLabel } from '../lib/courseReference'
import { useUploads } from '../stores/uploads'
import Icon from './Icon.vue'
import OrgLogo from './OrgLogo.vue'
import UploadIndicator from './UploadIndicator.vue'
import VideoUploader from './VideoUploader.vue'

const auth = useAuth()
const style = useStyle()
const uploads = useUploads()
const references = useCourseReferences()
const route = useRoute()
const router = useRouter()

const inEditor = computed(() => route.path.startsWith('/courses/'))
// "Cursusbibliotheek" is also the active item in the editor of a course (specs/016 FR-002).
const inLibrary = computed(() => route.path === '/course-library' || route.path.startsWith('/courses'))

// Up to 900 px the items are behind a menu button (specs/016 FR-025, research R9): a disclosure
// button with the links below each other, closed by a choice, Escape, the button or a click outside.
const menuOpen = ref(false)
const menuButton = ref(null)
const menuPanel = ref(null)
function closeMenu({ focus = false } = {}) {
  if (!menuOpen.value) return
  menuOpen.value = false
  if (focus) nextTick(() => menuButton.value?.focus())
}
function onKey(event) {
  if (event.key === 'Escape' && menuOpen.value) closeMenu({ focus: true })
}
function onPointer(event) {
  if (!menuOpen.value) return
  if (menuPanel.value?.contains(event.target) || menuButton.value?.contains(event.target)) return
  closeMenu()
}
// Not on fullPath: the course library adds its tab to the address after loading, and that closed the menu.
watch(() => route.path, () => closeMenu())
onMounted(() => {
  document.addEventListener('keydown', onKey)
  document.addEventListener('pointerdown', onPointer)
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKey)
  document.removeEventListener('pointerdown', onPointer)
})
// The list of uploads is never shown to another organisation in this tab (specs/026 FR-022).
watch(() => auth.organisation?.id, (id) => id && uploads.claim(id), { immediate: true })

const branding = computed(() => ({ logo: style.logoUrl }))

onMounted(() => {
  style.loadStyle().catch(() => style.applyDefault())
  // The counter of new versions of taken-over courses (specs/010 FR-012); no polling.
  references.load()
})

async function logout() {
  // Logging out interrupts running uploads; they can be resumed later (FR-006c).
  if (uploads.hasActive) {
    const ok = await confirmDialog({
      title: 'Uitloggen?',
      body: 'Er loopt nog een upload. Als je uitlogt, wordt de upload onderbroken. Je kunt hem later hervatten door hetzelfde bestand opnieuw te kiezen.',
      confirmLabel: 'Uitloggen',
    })
    if (!ok) return
  }
  await uploads.abortAll()
  const target = await auth.logout()
  style.applyDefault()
  references.reset()
  router.push(target)
}
</script>

<template>
  <div class="shell" :class="{ 'in-editor': inEditor }">
    <header class="topbar">
      <RouterLink to="/" class="topbar-org">
        <OrgLogo :org="auth.organisation" :branding="branding" :size="28" on-brand />
        <span class="topbar-name">{{ auth.organisation?.name }}</span>
      </RouterLink>
      <nav class="nav org-nav" aria-label="Hoofdmenu">
        <RouterLink to="/course-library" :class="{ on: inLibrary }" :aria-current="inLibrary ? 'page' : undefined">
          Cursusbibliotheek
          <span
            v-if="references.noticeCount > 0"
            class="count"
            data-test="notice-count"
            :aria-label="noticeCountLabel(references.noticeCount)"
            :title="noticeCountLabel(references.noticeCount)"
          >{{ references.noticeCount }}</span>
        </RouterLink>
        <RouterLink to="/videos" active-class="on">Videobibliotheek</RouterLink>
        <RouterLink to="/classroom" active-class="on">Klassikale les</RouterLink>
        <RouterLink to="/settings/style" active-class="on">Huisstijl</RouterLink>
        <RouterLink to="/quest" active-class="on">Quest koppelen</RouterLink>
      </nav>
      <button class="btn btn-sm topbar-logout org-logout" @click="logout">Uitloggen</button>

      <!-- Narrow screens: the counter stays in the bar, the items go behind the menu button. -->
      <span
        v-if="references.noticeCount > 0"
        class="menu-count"
        data-test="menu-notice-count"
        :title="noticeCountLabel(references.noticeCount)"
        aria-hidden="true"
      >{{ references.noticeCount }}</span>
      <button
        ref="menuButton"
        type="button"
        class="menu-button"
        aria-label="Menu"
        :aria-expanded="menuOpen ? 'true' : 'false'"
        aria-controls="org-menu"
        data-test="menu-button"
        @click="menuOpen = !menuOpen"
      >
        <Icon :name="menuOpen ? 'x' : 'menu'" :size="22" />
      </button>
      <nav v-show="menuOpen" id="org-menu" ref="menuPanel" class="menu-panel" aria-label="Hoofdmenu (smal scherm)" data-test="menu-panel" @click="$event.target.closest('a') && closeMenu()">
        <RouterLink to="/course-library" :class="{ on: inLibrary }">
          Cursusbibliotheek
          <span v-if="references.noticeCount > 0" class="count" :aria-label="noticeCountLabel(references.noticeCount)">{{ references.noticeCount }}</span>
        </RouterLink>
        <RouterLink to="/videos" active-class="on">Videobibliotheek</RouterLink>
        <RouterLink to="/classroom" active-class="on">Klassikale les</RouterLink>
        <RouterLink to="/settings/style" active-class="on">Huisstijl</RouterLink>
        <RouterLink to="/quest" active-class="on">Quest koppelen</RouterLink>
        <button type="button" class="menu-logout" @click="logout">Uitloggen</button>
      </nav>
    </header>

    <main class="main">
      <RouterView :key="auth.organisation?.id" />
    </main>
    <UploadIndicator />
    <VideoUploader />
  </div>
</template>

<style scoped>
/* The menu button and its panel exist only up to 900 px (specs/016 FR-025, research R9). */
.menu-button,
.menu-count,
.menu-panel { display: none; }
.topbar { position: relative; }

@media (max-width: 900px) {
  .org-nav,
  .org-logout { display: none; }
  .topbar-name { max-width: none; }
  .topbar-org:has(+ .nav a.on:first-child)::before { clip-path: var(--slanted-right); }
  .menu-count,
  .menu-button { margin-left: auto; }
  .menu-count + .menu-button { margin-left: 12px; }
  .menu-count {
    display: inline-grid;
    place-items: center;
    min-width: 20px;
    height: 20px;
    padding: 0 6px;
    border-radius: 999px;
    background: var(--surface);
    color: var(--fg);
    font-size: 0.75rem;
    font-weight: 700;
    flex-shrink: 0;
  }
  .menu-button {
    display: inline-grid;
    place-items: center;
    width: 40px;
    height: 40px;
    flex-shrink: 0;
    border: 1px solid var(--line-strong);
    border-radius: var(--r-sm);
    background: var(--surface);
    color: var(--fg);
    cursor: pointer;
  }
  .menu-button:hover { background: var(--surface-2); }
  .menu-button:focus-visible { outline: 2px solid var(--fg); outline-offset: 2px; }
  .menu-panel {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    z-index: 50;
    display: grid;
    padding: 6px 0;
    background: var(--brand-2);
    box-shadow: var(--shadow-lg);
  }
  .menu-panel a,
  .menu-logout {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 20px;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-weight: 500;
    text-align: left;
    text-decoration: none;
    cursor: pointer;
  }
  .menu-panel a:hover,
  .menu-logout:hover { background: color-mix(in srgb, currentColor 14%, transparent); }
  .menu-panel a.on { font-weight: 700; background: var(--brand); color: var(--brand-ink); }
  .menu-panel a:focus-visible,
  .menu-logout:focus-visible { outline: 2px solid currentColor; outline-offset: -4px; }
  .menu-logout { margin-top: 6px; border-top: 1px solid color-mix(in srgb, currentColor 30%, transparent); }
  .menu-panel .count {
    display: inline-grid;
    place-items: center;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 999px;
    background: var(--surface);
    color: var(--fg);
    font-size: 0.72rem;
    font-weight: 700;
  }
}
</style>
