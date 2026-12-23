// When and in which order the title and description of a course are saved (specs/021 research R3).
// Knows nothing of Vue or the API: `isDirty()` tells whether something is unsaved, `save()` stores it
// (a promise that rejects on failure) and `onState()` hears 'saving', 'saved' or 'failed'.

const DELAY_MS = 800

export function createAutosave({ isDirty, save, onState = () => {}, delay = DELAY_MS }) {
  let timer = null
  let paused = false
  let stopped = false
  // One request at a time: every task waits for the one before it.
  let queue = Promise.resolve()

  /** Runs `task` after everything that is already waiting; the next save waits for it. */
  function exclusive(task) {
    const result = queue.then(task)
    queue = result.catch(() => {})
    return result
  }

  /** Saves what is unsaved by the time it is our turn. Resolves false when something stays unsaved. */
  const attempt = () =>
    exclusive(async () => {
      if (!isDirty()) return true
      if (paused || stopped) return false
      onState('saving')
      try {
        await save()
      } catch {
        onState('failed')
        return false
      }
      onState('saved')
      return true
    })

  function clear() {
    clearTimeout(timer)
    timer = null
  }

  /** Saves a while after the last change; a failure is only tried again after another change. */
  function schedule() {
    clear()
    if (paused || stopped) return
    timer = setTimeout(attempt, delay)
  }

  /** Saves now, also what is typed meanwhile. Resolves true when nothing is left unsaved. */
  async function flush() {
    clear()
    do {
      if (!(await attempt())) return false
    } while (isDirty())
    return true
  }

  /** Drops a planned save and waits for a running one; nothing is saved until resume(). */
  function cancel() {
    clear()
    paused = true
    return queue
  }
  function resume() {
    paused = false
    if (isDirty()) schedule()
  }

  /** The end: the editor closes, or the draft cannot be saved anymore. */
  function stop() {
    clear()
    stopped = true
  }

  return { schedule, flush, cancel, resume, stop, exclusive }
}
