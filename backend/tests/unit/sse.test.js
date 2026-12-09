import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { openStream } from '../../src/lib/sse.js'

// Server-sent events for the school screen and the phones (specs/017 research R2).

function fakeReqRes() {
  const req = new EventEmitter()
  req.setTimeout = vi.fn()
  const res = new EventEmitter()
  res.headers = {}
  res.statusCode = 0
  res.chunks = []
  res.status = (code) => {
    res.statusCode = code
    return res
  }
  res.set = (headers) => {
    Object.assign(res.headers, headers)
    return res
  }
  res.flushHeaders = vi.fn()
  res.write = (chunk) => res.chunks.push(chunk)
  res.end = vi.fn()
  return { req, res }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('openStream', () => {
  it('sets the headers and the retry time', () => {
    const { req, res } = fakeReqRes()
    openStream(req, res)
    expect(res.statusCode).toBe(200)
    expect(res.headers).toMatchObject({
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    })
    expect(res.flushHeaders).toHaveBeenCalled()
    expect(req.setTimeout).toHaveBeenCalledWith(0)
    expect(res.chunks[0]).toBe('retry: 2000\n\n')
  })

  it('writes events as JSON', () => {
    const { req, res } = fakeReqRes()
    const stream = openStream(req, res)
    stream.send('state', { a: 1 })
    expect(res.chunks.at(-1)).toBe('event: state\ndata: {"a":1}\n\n')
  })

  it('sends a ping every 15 seconds until the request closes', () => {
    const { req, res } = fakeReqRes()
    const onClose = vi.fn()
    const stream = openStream(req, res, { onClose })
    vi.advanceTimersByTime(15000)
    expect(res.chunks.at(-1)).toBe(': ping\n\n')
    req.emit('close')
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(stream.closed).toBe(true)
    const count = res.chunks.length
    vi.advanceTimersByTime(60000)
    expect(res.chunks.length).toBe(count)
    // Sending after closing does nothing.
    stream.send('state', {})
    expect(res.chunks.length).toBe(count)
  })

  it('close() ends the response once', () => {
    const { req, res } = fakeReqRes()
    const onClose = vi.fn()
    const stream = openStream(req, res, { onClose })
    stream.close()
    stream.close()
    expect(res.end).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
