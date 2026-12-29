import { describe, expect, it } from 'vitest'

import { feedSseBuffer, formatSseFrame } from '@/lib/api/sse'

describe('feedSseBuffer', () => {
  it('extracts one complete frame and leaves nothing behind', () => {
    const parsed = feedSseBuffer('data: hello\n\n')
    expect(parsed.frames).toEqual([{ event: 'message', data: 'hello' }])
    expect(parsed.rest).toBe('')
  })

  it('extracts several frames from one buffer', () => {
    const parsed = feedSseBuffer('data: one\n\nevent: tool\ndata: two\n\ndata: three\n\n')
    expect(parsed.frames).toEqual([
      { event: 'message', data: 'one' },
      { event: 'tool', data: 'two' },
      { event: 'message', data: 'three' },
    ])
    expect(parsed.rest).toBe('')
  })

  it('keeps the incomplete trailing frame in the remainder', () => {
    const parsed = feedSseBuffer('data: complete\n\ndata: partial')
    expect(parsed.frames).toHaveLength(1)
    expect(parsed.rest).toBe('data: partial')
  })

  it('handles CRLF line endings', () => {
    const parsed = feedSseBuffer('event: delta\r\ndata: {"text":"hi"}\r\n\r\n')
    expect(parsed.frames).toEqual([{ event: 'delta', data: '{"text":"hi"}' }])
    expect(parsed.rest).toBe('')
  })

  it('ignores comment lines and frames without data', () => {
    const parsed = feedSseBuffer(': keep-alive\n\nevent: ping\n\nid: 5\n\n')
    expect(parsed.frames).toEqual([])
  })

  it('joins multi-line data with newlines', () => {
    const parsed = feedSseBuffer('data: line1\ndata: line2\n\n')
    expect(parsed.frames).toEqual([{ event: 'message', data: 'line1\nline2' }])
  })

  it('strips only one leading space after the colon', () => {
    const parsed = feedSseBuffer('data:  two-space\n\n')
    expect(parsed.frames).toEqual([{ event: 'message', data: ' two-space' }])
  })

  it('tolerates a field with no value', () => {
    const parsed = feedSseBuffer('data\n\n')
    expect(parsed.frames).toEqual([{ event: 'message', data: '' }])
  })

  it('round-trips with formatSseFrame', () => {
    const frame = { event: 'done', data: '{"conversationId":"abc"}' }
    const parsed = feedSseBuffer(formatSseFrame(frame))
    expect(parsed.frames).toEqual([frame])
    expect(parsed.rest).toBe('')
  })

  it('feeds a stream split across arbitrary chunk boundaries', () => {
    // Simulate the wire arriving one byte at a time.
    const wire = 'event: delta\ndata: {"text":"hey"}\n\nevent: done\ndata: {}\n\n'
    const frames: Array<{ event: string; data: string }> = []
    let buffer = ''
    for (const char of wire) {
      buffer += char
      const parsed = feedSseBuffer(buffer)
      buffer = parsed.rest
      frames.push(...parsed.frames)
    }
    expect(frames).toEqual([
      { event: 'delta', data: '{"text":"hey"}' },
      { event: 'done', data: '{}' },
    ])
    expect(buffer).toBe('')
  })
})
