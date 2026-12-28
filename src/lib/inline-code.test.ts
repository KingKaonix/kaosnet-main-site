import { describe, expect, it } from 'vitest'

import { stripInlineCode, withInlineCode } from '@/lib/inline-code'

describe('inline code', () => {
  it('splits backticked spans into typed code and text segments', () => {
    const segments = withInlineCode('Run `pnpm dev`, then `pnpm build`.')

    expect(segments).toEqual([
      { type: 'text', value: 'Run ' },
      { type: 'code', value: 'pnpm dev' },
      { type: 'text', value: ', then ' },
      { type: 'code', value: 'pnpm build' },
      { type: 'text', value: '.' },
    ])
  })

  it('strips backticks for plain text, such as JSON-LD', () => {
    expect(stripInlineCode('Run `pnpm dev`.')).toBe('Run pnpm dev.')
  })
})
