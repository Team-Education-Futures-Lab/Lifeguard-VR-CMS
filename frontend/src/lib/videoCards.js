// The videos on a page with cards that are changed on the card itself: the video library and the
// overview of the administrator (specs/023 research R8, specs/026 FR-053). A change is put in the list
// itself, so the page stays as it is.
import { computed, nextTick, reactive, ref, shallowRef, watch } from 'vue'
import { toast } from './ui'

const LOAD_FAILED = "De video's konden niet worden geladen. Probeer het later opnieuw."
const ids = (list) => list.map((video) => video.id)

/**
 * `list()` and `update(id, changes)` are requests, `view(videos)` gives the videos to show and `sort()`
 * how they are sorted now. `lastFocus()` gets the focus when the last card goes.
 */
export function useVideoCards({ list, update, view, sort, lastFocus = () => null }) {
  const videos = ref([])
  const loaded = ref(false)
  const loadError = ref('')
  const inView = computed(() => view(videos.value))

  // While a card is being changed, every card stays where it is; new videos come last.
  const editing = reactive(new Set())
  const order = shallowRef(null)
  watch(() => editing.size > 0, (busy) => (order.value = busy ? ids(inView.value) : null), { flush: 'sync' })
  watch(sort, () => order.value && (order.value = ids(inView.value)))
  const shown = computed(() => {
    if (!order.value) return inView.value
    const byId = new Map([...videos.value, ...inView.value].map((video) => [video.id, video]))
    const visible = new Set([...ids(inView.value), ...editing])
    return [...new Set([...order.value, ...visible])].filter((id) => visible.has(id) && byId.has(id)).map((id) => byId.get(id))
  })
  // The browser loses the focus of a card that moves to another place. Only then: opening a text also
  // changes the list, and its field has the focus already.
  watch(shown, async () => {
    const focused = document.activeElement
    await nextTick()
    if (focused?.isConnected && (document.activeElement ?? document.body) === document.body) focused.focus()
  })

  // Counts every change of the list by this page. A list that was asked before a change is old.
  let revision = 0
  let lastRequest = 0
  async function load() {
    const request = ++lastRequest
    try {
      let answer
      let asked
      do {
        asked = revision
        answer = await list()
        if (request !== lastRequest) return
      } while (asked !== revision)
      videos.value = answer
      loadError.value = ''
    } catch (err) {
      if (request === lastRequest && err.status !== 401) loadError.value = LOAD_FAILED
    } finally {
      loaded.value = true
    }
  }

  function change(id, changes) {
    revision++
    videos.value = videos.value.map((video) => (video.id === id ? { ...video, ...changes } : video))
  }
  const setEditing = (id, now) => (now ? editing.add(id) : editing.delete(id))

  /** Saves one field. Only that field is taken from the answer: another change may be on its way. */
  async function save(video, changes) {
    try {
      const saved = await update(video.id, changes)
      const [field] = Object.keys(changes)
      change(video.id, { [field]: saved[field], ...(field === 'visibility' && { accessOrganisations: saved.accessOrganisations }) })
      return saved
    } catch (err) {
      if (err.status === 404) gone(video)
      throw err
    }
  }

  const cards = new Map()
  const setCard = (id, card) => (card ? cards.set(id, card) : cards.delete(id))

  /** Takes a video out of the list. Its focus goes to the next card, or else the one before it. */
  async function takeOut(id) {
    if (!videos.value.some((video) => video.id === id)) return
    const before = ids(shown.value)
    const at = before.indexOf(id)
    revision++
    editing.delete(id)
    videos.value = videos.value.filter((video) => video.id !== id)
    await nextTick()
    if (document.activeElement && document.activeElement !== document.body) return
    ;(cards.get(before[at + 1]) ?? cards.get(before[at - 1]) ?? lastFocus())?.focus()
  }

  function gone(video) {
    if (!videos.value.some((v) => v.id === video.id)) return
    toast('Deze video is niet meer beschikbaar.')
    takeOut(video.id)
  }

  return { videos, loaded, loadError, shown, load, change, save, setCard, setEditing, takeOut, gone }
}
