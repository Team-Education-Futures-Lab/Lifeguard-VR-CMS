import { onUnmounted, watch } from 'vue'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]'

/** Whether a window is open on top: keys then belong to that window (specs/022 research R7). */
export const modalOpen = () => !!document.querySelector('[aria-modal="true"]')

/**
 * Keyboard use of a modal window (specs/021 FR-035): the focus starts at `[data-autofocus]` or else
 * the first control, Tab stays inside, and the focus goes back where it was. `root` is a ref to the
 * element of the window. It may appear later, and another element (a next question in the same
 * window) starts again at its first control.
 */
export function useDialogFocus(root) {
  let before = null

  function onTab(e) {
    if (e.key !== 'Tab') return
    const all = [...e.currentTarget.querySelectorAll(FOCUSABLE)]
    if (!all.length) return
    const edge = e.shiftKey ? all[0] : all.at(-1)
    if (all.includes(document.activeElement) && document.activeElement !== edge) return
    e.preventDefault()
    ;(e.shiftKey ? all.at(-1) : all[0]).focus()
  }
  function giveBack() {
    if (before?.isConnected) before.focus()
    before = null
  }

  watch(
    root,
    (el) => {
      if (!el) return giveBack()
      before ??= document.activeElement
      el.addEventListener('keydown', onTab)
      ;(el.querySelector('[data-autofocus]') ?? el.querySelector(FOCUSABLE))?.focus()
    },
    { flush: 'post' },
  )
  onUnmounted(giveBack)
}
