import { describe, expect, it } from 'vitest'

import { buildReportContent, buildTeaser, runChecks } from '@/lib/plugins/seo-audit/checks'
import type { AuditInput } from '@/lib/plugins/seo-audit/checks'

function page(overrides: Partial<AuditInput> = {}): AuditInput {
  return {
    requestedUrl: 'https://example.com/',
    finalUrl: 'https://example.com/',
    byteLength: 10_000,
    contentType: 'text/html',
    html: `<!doctype html>
      <html lang="en">
        <head>
          <title>A Great Page Title Here</title>
          <meta name="description" content="A perfectly sized meta description for search engines.">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <link rel="canonical" href="https://example.com/">
          <meta property="og:title" content="OG">
          <meta property="og:image" content="https://example.com/og.png">
          <script type="application/ld+json">{"@context":"https://schema.org"}</script>
        </head>
        <body>
          <h1>The One Heading</h1>
          <img src="/a.png" alt="Described image">
        </body>
      </html>`,
    ...overrides,
  }
}

describe('runChecks', () => {
  it('scores a well-formed page at or near 100', () => {
    const result = runChecks(page())
    expect(result.score).toBeGreaterThanOrEqual(95)
    expect(result.summary.failed).toBe(0)
    expect(result.findings).toHaveLength(12)
  })

  it('fails the critical checks on a bare page', () => {
    const result = runChecks(page({ html: '<html><body><h1>a</h1><h1>b</h1></body></html>' }))
    const byId = new Map(result.findings.map((f) => [f.id, f]))
    expect(byId.get('title')?.passed).toBe(false)
    expect(byId.get('h1-count')?.passed).toBe(false)
    expect(byId.get('noindex')?.passed).toBe(true)
    expect(byId.get('https')?.passed).toBe(true)
    expect(result.summary.critical).toBeGreaterThan(0)
    expect(result.score).toBeLessThan(60)
  })

  it('flags noindex as a critical failure', () => {
    const result = runChecks(
      page({
        html: page().html.replace(
          '</head>',
          '<meta name="robots" content="noindex, follow"></head>',
        ),
      }),
    )
    const noindex = result.findings.find((f) => f.id === 'noindex')
    expect(noindex?.passed).toBe(false)
    expect(noindex?.severity).toBe('critical')
  })

  it('flags non-https delivery', () => {
    const result = runChecks(page({ finalUrl: 'http://example.com/' }))
    expect(result.findings.find((f) => f.id === 'https')?.passed).toBe(false)
  })

  it('measures title and description length windows', () => {
    const short = runChecks(
      page({ html: '<html><head><title>Short</title></head><body></body></html>' }),
    )
    expect(short.findings.find((f) => f.id === 'title')?.passed).toBe(false)

    const noDescription = runChecks(
      page({ html: page().html.replace(/<meta name="description"[^>]*>/, '') }),
    )
    expect(noDescription.findings.find((f) => f.id === 'meta-description')?.passed).toBe(false)
  })

  it('reports missing alt text counts', () => {
    const result = runChecks(
      page({
        html: page().html.replace('<img src="/a.png" alt="Described image">', '<img src="/a.png">'),
      }),
    )
    const finding = result.findings.find((f) => f.id === 'img-alt')
    expect(finding?.passed).toBe(false)
    expect(finding?.detail).toContain('1 of 1')
  })

  it('passes page weight under the limit and fails over it', () => {
    expect(
      runChecks(page({ byteLength: 400_000 })).findings.find((f) => f.id === 'page-weight')?.passed,
    ).toBe(true)
    expect(
      runChecks(page({ byteLength: 600_000 })).findings.find((f) => f.id === 'page-weight')?.passed,
    ).toBe(false)
  })

  it('records request metadata in the result', () => {
    const result = runChecks(page({ requestedUrl: 'https://example.com/start' }))
    expect(result.meta.url).toBe('https://example.com/start')
    expect(result.meta.finalUrl).toBe('https://example.com/')
    expect(result.meta.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })
})

describe('buildTeaser', () => {
  it('ranks failures first, then by severity, and locks the full report', () => {
    const result = runChecks(page({ html: '<html><body><h1>a</h1><h1>b</h1></body></html>' }))
    const teaser = buildTeaser(result, 5)
    expect(teaser.fullReportLocked).toBe(true)
    expect(teaser.findings).toHaveLength(5)
    expect(teaser.findings.every((f) => !f.passed)).toBe(true)
    // The first teaser finding must be a critical failure.
    expect(teaser.findings[0].severity).toBe('critical')
    expect(teaser.score).toBe(result.score)
  })

  it('shows only the top N findings', () => {
    const teaser = buildTeaser(runChecks(page()), 3)
    expect(teaser.findings).toHaveLength(3)
  })
})

describe('buildReportContent', () => {
  it('carries score, summary, findings and meta for the PDF renderer', () => {
    const result = runChecks(page())
    const content = buildReportContent(result)
    expect(content.score).toBe(result.score)
    expect(content.summary).toEqual(result.summary)
    expect(content.findings).toHaveLength(12)
    expect(content.meta).toEqual(result.meta)
  })
})
