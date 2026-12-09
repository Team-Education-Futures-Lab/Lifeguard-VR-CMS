const HEARTBEAT_MS = 15000

/**
 * A server-sent events stream (specs/017 research R2). Every message is a full snapshot, so a
 * reconnect or a missed message does no harm. `X-Accel-Buffering: no` makes nginx (ours, and the
 * webserver of the VPS, research R19) pass each message on at once. A comment line every 15 s keeps
 * proxies from closing an idle connection.
 */
export function openStream(req, res, { onClose, heartbeatMs = HEARTBEAT_MS } = {}) {
  req.setTimeout?.(0)
  res.status(200).set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  })
  res.flushHeaders()
  res.write('retry: 2000\n\n')

  const stream = {
    closed: false,
    send(event, data) {
      if (stream.closed) return
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
    },
    close() {
      if (stream.closed) return
      finish()
      res.end()
    },
  }

  const heartbeat = setInterval(() => {
    if (!stream.closed) res.write(': ping\n\n')
  }, heartbeatMs)
  heartbeat.unref?.()

  function finish() {
    stream.closed = true
    clearInterval(heartbeat)
    onClose?.()
  }

  req.on('close', () => {
    if (!stream.closed) finish()
  })
  return stream
}
