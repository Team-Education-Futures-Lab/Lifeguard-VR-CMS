// After Enter in a text on a card nothing on the page looks marked (specs/026 research R4): not the
// text that has the focus, and not another text that slid under the mouse. The focus itself stays, so
// Tab goes on from there. While <html> has `data-unmarked`, the styles leave the marks out.

const ATTRIBUTE = 'data-unmarked'
let stop = null

/** Leaves the marks out until the next key, or until the mouse really moves. */
export function unmark() {
  stop?.()
  const root = document.documentElement
  let from = null

  // A key that is held down is not a new key.
  const onKey = (event) => !event.repeat && stop()
  // The browser also reports a move when the page moved under a mouse that stands still.
  const onMove = ({ clientX, clientY }) => {
    from ??= { clientX, clientY }
    if (clientX !== from.clientX || clientY !== from.clientY) stop()
  }

  root.setAttribute(ATTRIBUTE, '')
  // Capture: the mark is back before the key moves the focus.
  window.addEventListener('keydown', onKey, true)
  window.addEventListener('pointermove', onMove, true)
  stop = () => {
    root.removeAttribute(ATTRIBUTE)
    window.removeEventListener('keydown', onKey, true)
    window.removeEventListener('pointermove', onMove, true)
    stop = null
  }
}
