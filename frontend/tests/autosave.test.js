import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAutosave } from '../src/lib/autosave'

// When and in which order the title and description are saved (specs/021 research R3).

let text // what is in the field
let stored // what the server has
let requests // open requests: { text, done(), fail() }
let states
let autosave

beforeEach(() => {
  vi.useFakeTimers()
  text = stored = 'a'
  requests = []
  states = []
  autosave = createAutosave({
    isDirty: () => text !== stored,
    save: () => {
      const sent = text
      return new Promise((resolve, reject) => {
        requests.push({ text: sent, done: () => { stored = sent; resolve() }, fail: () => reject(new Error('nee')) })
      })
    },
    onState: (state) => states.push(state),
  })
})
afterEach(() => vi.useRealTimers())

function type(value) {
  text = value
  autosave.schedule()
}
const tick = (ms = 0) => vi.advanceTimersByTimeAsync(ms)

describe('waiting', () => {
  it('saves once, 800 ms after the last change', async () => {
    type('ab')
    await tick(500)
    type('abc')
    await tick(799)
    expect(requests).toHaveLength(0)
    await tick(1)
    expect(requests.map((r) => r.text)).toEqual(['abc'])
    requests[0].done()
    await tick()
    expect(states).toEqual(['saving', 'saved'])
  })

  it('sends nothing when the text is back to what was saved', async () => {
    type('ab')
    type('a')
    await tick(1000)
    expect(requests).toHaveLength(0)
  })

  it('flush() sends at once and waits for the answer', async () => {
    type('ab')
    const done = vi.fn()
    autosave.flush().then(done)
    await tick()
    expect(requests).toHaveLength(1)
    expect(done).not.toHaveBeenCalled()
    requests[0].done()
    await tick()
    expect(done).toHaveBeenCalledWith(true)
    await tick(1000)
    expect(requests).toHaveLength(1)
  })
})

describe('one request at a time', () => {
  it('sends what was typed meanwhile in a next request', async () => {
    type('ab')
    await tick(800)
    type('abc')
    await tick(800)
    expect(requests).toHaveLength(1)
    requests[0].done()
    await tick()
    expect(requests.map((r) => r.text)).toEqual(['ab', 'abc'])
  })

  it('flush() also sends what was typed during the request', async () => {
    type('ab')
    const flushed = autosave.flush()
    await tick()
    text = 'abc'
    requests[0].done()
    await tick()
    expect(requests.map((r) => r.text)).toEqual(['ab', 'abc'])
    requests[1].done()
    await tick()
    expect(await flushed).toBe(true)
  })

  it('exclusive() waits for a running request and holds the next one', async () => {
    type('ab')
    await tick(800)
    const other = vi.fn(async () => 'klaar')
    const result = autosave.exclusive(other)
    await tick()
    expect(other).not.toHaveBeenCalled()
    requests[0].done()
    await tick()
    expect(await result).toBe('klaar')
  })
})

describe('failing', () => {
  it('says so, does not repeat by itself, and tries again after the next change', async () => {
    type('ab')
    await tick(800)
    requests[0].fail()
    await tick(5000)
    expect(states).toEqual(['saving', 'failed'])
    expect(requests).toHaveLength(1)
    type('abc')
    await tick(800)
    expect(requests.map((r) => r.text)).toEqual(['ab', 'abc'])
  })

  it('flush() gives false', async () => {
    type('ab')
    const flushed = autosave.flush()
    await tick()
    requests[0].fail()
    await tick()
    expect(await flushed).toBe(false)
  })
})

describe('stopping', () => {
  it('cancel() drops a planned request and waits for a running one; resume() plans it again', async () => {
    type('ab')
    await tick(800)
    type('abc')
    const cancelled = vi.fn()
    autosave.cancel().then(cancelled)
    await tick(1000)
    expect(cancelled).not.toHaveBeenCalled()
    requests[0].done()
    await tick(1000)
    expect(cancelled).toHaveBeenCalled()
    expect(requests).toHaveLength(1)
    autosave.resume()
    await tick(800)
    expect(requests.map((r) => r.text)).toEqual(['ab', 'abc'])
  })

  it('stop() ends it for good', async () => {
    type('ab')
    autosave.stop()
    type('abc')
    await tick(1000)
    expect(requests).toHaveLength(0)
  })
})
