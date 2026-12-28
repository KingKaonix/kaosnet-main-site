// Splits backticked spans in a plain string into typed segments:
// `{ type: 'text'; value: string }` for prose, `{ type: 'code'; value: string }` for code.
// One string can feed both the page UI and JSON-LD without any framework component.
export type InlineSegment = { type: 'text'; value: string } | { type: 'code'; value: string }

export function withInlineCode(text: string): InlineSegment[] {
  return text.split(/(`[^`]+`)/).map((part) => {
    if (part.length > 2 && part.startsWith('`') && part.endsWith('`')) {
      return { type: 'code', value: part.slice(1, -1) }
    }
    return { type: 'text', value: part }
  })
}

export function stripInlineCode(text: string): string {
  return text.replaceAll('`', '')
}
