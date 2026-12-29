// Server-Sent Events plumbing shared by the API layer.
//
// Two consumers: the OmniRoute client (upstream OpenAI-compatible streams) and
// the chat widget (our own /api/v1/chat event stream). Both need the same
// frame-splitting mechanics, so the low-level parser lives here as a pure
// function plus a stream reader; protocol-specific payload handling stays with
// the consumer.
//
// Wire format handled (per the SSE spec subset both producers use):
//   - frames separated by a blank line (\n\n, tolerating \r\n)
//   - `data:` lines (multi-line data joined with \n)
//   - `event:` lines (default event name "message")
//   - comment lines starting with ":" (ignored; e.g. keep-alive pings)
//   - other fields (id:, retry:) ignored

export type SseFrame = {
  event: string
  data: string
}

/**
 * Pure buffer-splitting core: consume as many complete frames as the buffer
 * holds and return them plus the incomplete remainder. Unit-tested without
 * any I/O.
 */
export function feedSseBuffer(buffer: string): { frames: SseFrame[]; rest: string } {
  const frames: SseFrame[] = []
  // Normalize CRLF so frame/field splitting only ever sees \n. A trailing
  // lone \r stays in the remainder: its \n may arrive in the next chunk, and
  // parseFrame strips stray \r from line ends anyway.
  const normalized = buffer.replace(/\r\n/g, '\n')

  let searchFrom = 0
  while (true) {
    const boundary = normalized.indexOf('\n\n', searchFrom)
    if (boundary === -1) break
    const rawFrame = normalized.slice(searchFrom, boundary)
    searchFrom = boundary + 2
    const frame = parseFrame(rawFrame)
    if (frame !== undefined) frames.push(frame)
  }

  return { frames, rest: normalized.slice(searchFrom) }
}

function parseFrame(rawFrame: string): SseFrame | undefined {
  const dataLines: string[] = []
  let event = 'message'
  let sawData = false

  for (const line of rawFrame.split('\n')) {
    // Tolerate a stray \r when a chunk boundary split a CRLF pair.
    const cleaned = line.endsWith('\r') ? line.slice(0, -1) : line
    if (cleaned === '' || cleaned.startsWith(':')) continue
    const colon = cleaned.indexOf(':')
    const field = colon === -1 ? cleaned : cleaned.slice(0, colon)
    // A single leading space after the colon is part of the wire format and
    // must be stripped; further spaces belong to the value.
    let value = colon === -1 ? '' : cleaned.slice(colon + 1)
    if (value.startsWith(' ')) value = value.slice(1)

    if (field === 'data') {
      sawData = true
      dataLines.push(value)
    } else if (field === 'event') {
      event = value
    }
    // id:/retry: fields are intentionally ignored.
  }

  if (!sawData) return undefined
  return { event, data: dataLines.join('\n') }
}

/**
 * Read an SSE stream to completion, yielding each frame. Handles chunk
 * boundaries that split mid-frame or mid-line.
 */
export async function* parseSseStream(body: ReadableStream<Uint8Array>): AsyncGenerator<SseFrame> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  try {
    while (true) {
      // eslint-disable-next-line eslint/no-await-in-loop -- frames must be read and yielded in stream order
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const parsed = feedSseBuffer(buffer)
      buffer = parsed.rest
      for (const frame of parsed.frames) {
        yield frame
      }
    }
    buffer += decoder.decode()
    // A well-formed producer terminates the final frame with a blank line;
    // if the stream ended with a trailing frame anyway, flush it.
    const trailing = buffer.trim()
    if (trailing !== '') {
      const frame = parseFrame(trailing)
      if (frame !== undefined) yield frame
    }
  } finally {
    reader.releaseLock()
  }
}

/**
 * Serialize frames for our own producer side (the chat endpoint). Keeps the
 * wire format in one place.
 */
export function formatSseFrame(frame: SseFrame): string {
  const lines: string[] = []
  if (frame.event !== 'message') {
    lines.push(`event: ${frame.event}`)
  }
  for (const line of frame.data.split('\n')) {
    lines.push(`data: ${line}`)
  }
  lines.push('', '')
  return lines.join('\n')
}
