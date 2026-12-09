/**
 * Fixed-window rate limiting in memory (specs/017 research R10). There is one API process, so no
 * shared counter is needed. Keys (addresses, participant keys, organisation ids) only live as long
 * as their window and are never logged (FR-052).
 */
export function createRateLimiter({ limit, windowMs, now = Date.now }) {
  const windows = new Map()

  function prune(time) {
    for (const [key, entry] of windows) {
      if (time - entry.start >= windowMs) windows.delete(key)
    }
  }

  function current(key, time) {
    const entry = windows.get(key)
    if (!entry || time - entry.start >= windowMs) return null
    return entry
  }

  return {
    /** Counts one hit; false when the key is over its limit in this window. */
    hit(key) {
      const time = now()
      prune(time)
      let entry = current(key, time)
      if (!entry) {
        entry = { start: time, count: 0 }
        windows.set(key, entry)
      }
      entry.count += 1
      return entry.count <= limit
    },
    /** True when the key already used its limit in this window (without counting). */
    isBlocked(key) {
      const entry = current(key, now())
      return entry !== null && entry.count >= limit
    },
    size() {
      return windows.size
    },
    reset() {
      windows.clear()
    },
  }
}
