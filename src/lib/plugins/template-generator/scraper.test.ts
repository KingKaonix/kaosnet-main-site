import { describe, expect, it } from 'vitest'

import {
  decodeEntities,
  extractColors,
  extractPageData,
  generatePreview,
  isPrivateIPv4,
  isPrivateIPv6,
} from '@/lib/plugins/template-generator/scraper'

describe('isPrivateIPv4', () => {
  it('blocks the standard private and reserved ranges', () => {
    for (const address of [
      '10.1.2.3',
      '172.16.0.1',
      '172.31.255.255',
      '192.168.1.1',
      '127.0.0.1',
      '169.254.169.254', // cloud metadata
      '100.64.0.1',
      '0.0.0.0',
      '224.0.0.1',
      '240.0.0.1',
      '192.0.2.1',
      '198.18.0.1',
      '203.0.113.9',
    ]) {
      expect(isPrivateIPv4(address), address).toBe(true)
    }
  })

  it('allows public addresses', () => {
    for (const address of ['8.8.8.8', '1.1.1.1', '93.184.216.34', '172.32.0.1', '11.0.0.1']) {
      expect(isPrivateIPv4(address), address).toBe(false)
    }
  })

  it('treats malformed input as not-private (callers validate elsewhere)', () => {
    expect(isPrivateIPv4('not-an-ip')).toBe(false)
    expect(isPrivateIPv4('256.1.1.1')).toBe(false)
  })
})

describe('isPrivateIPv6', () => {
  it('blocks loopback, unspecified, ULA and link-local', () => {
    for (const address of ['::1', '::', 'fc00::1', 'fd12:3456::1', 'fe80::1']) {
      expect(isPrivateIPv6(address), address).toBe(true)
    }
  })

  it('blocks IPv4-mapped private addresses', () => {
    expect(isPrivateIPv6('::ffff:127.0.0.1')).toBe(true)
    expect(isPrivateIPv6('::ffff:10.0.0.1')).toBe(true)
    expect(isPrivateIPv6('::ffff:8.8.8.8')).toBe(false)
  })

  it('allows public IPv6', () => {
    expect(isPrivateIPv6('2001:4860:4860::8888')).toBe(false)
  })
})

describe('decodeEntities', () => {
  it('decodes named, decimal and hex entities', () => {
    expect(decodeEntities('a &amp; b &lt;c&gt; &quot;d&quot; &#39;e&#39;')).toBe(
      'a & b <c> "d" \'e\'',
    )
    expect(decodeEntities('&#65;&#x42;')).toBe('AB')
  })

  it('leaves unknown entities alone', () => {
    expect(decodeEntities('&nosuchentity;')).toBe('&nosuchentity;')
  })
})

describe('extractColors', () => {
  it('ranks the most frequent chromatic colors', () => {
    const html = `
      <style>
        .a { color: #ff0000; background: #00ff00; }
        .b { color: #ff0000; }
        .c { color: #123456; }
        .d { color: #808080; }
      </style>`
    const colors = extractColors(html)
    expect(colors.primary).toBe('#ff0000')
    // Grey (#808080) is filtered out of the brand slots.
    expect([colors.secondary, colors.accent]).toContain('#00ff00')
    expect([colors.secondary, colors.accent]).toContain('#123456')
  })

  it('returns no brand colors when the page has none', () => {
    expect(extractColors('<html><body><p>plain</p></body></html>')).toEqual({})
  })
})

describe('extractPageData', () => {
  const baseUrl = new URL('https://example.com/page/')
  const html = `<!doctype html>
    <html lang="en">
      <head>
        <title>Example &amp; Domain</title>
        <meta name="description" content="A useful description of the page.">
        <meta property="og:title" content="OG Title">
        <meta property="og:image" content="/images/og.png">
        <link rel="icon" href="/favicon.ico">
        <link rel="apple-touch-icon" href="/touch.png">
      </head>
      <body>
        <h1>Main Heading</h1>
        <h2>Section <em>One</em></h2>
        <h3>Sub</h3>
        <a href="/about">About</a>
        <a href="https://other.example.org/x">External</a>
        <a href="mailto:someone@example.com">Mail</a>
        <img src="/a.png">
      </body>
    </html>`

  it('extracts title, meta, og tags and favicon', () => {
    const extracted = extractPageData(html, baseUrl)
    expect(extracted.title).toBe('Example & Domain')
    expect(extracted.metaDescription).toBe('A useful description of the page.')
    expect(extracted.ogTitle).toBe('OG Title')
    expect(extracted.ogImageUrl).toBe('https://example.com/images/og.png')
    expect(extracted.faviconUrl).toBe('https://example.com/favicon.ico')
  })

  it('extracts the heading outline with tags stripped', () => {
    const extracted = extractPageData(html, baseUrl)
    expect(extracted.headings).toEqual([
      { level: 1, text: 'Main Heading' },
      { level: 2, text: 'Section One' },
      { level: 3, text: 'Sub' },
    ])
  })

  it('counts internal vs external links (mailto excluded)', () => {
    const extracted = extractPageData(html, baseUrl)
    expect(extracted.linkCounts).toEqual({ internal: 1, external: 1 })
  })

  it('survives a page with no extractable identity', () => {
    const extracted = extractPageData('<html><body>nothing</body></html>', baseUrl)
    expect(extracted.title).toBeNull()
    expect(extracted.headings).toEqual([])
    expect(extracted.linkCounts).toEqual({ internal: 0, external: 0 })
  })
})

describe('generatePreview', () => {
  it('builds hero, palette and outline from extracted data', () => {
    const extracted = extractPageData(
      `<!doctype html>
       <html><head>
         <title>Acme Plumbing</title>
         <meta name="description" content="Fast pipes.">
         <link rel="icon" href="/fav.ico">
       </head>
       <body><h1>Acme</h1><h2>Services</h2><h2>Contact</h2>
       <style>.x{color:#0066cc}</style></body></html>`,
      new URL('https://acme.example.com/'),
    )
    const preview = generatePreview(extracted, 'https://acme.example.com/')
    expect(preview.hero.title).toBe('Acme Plumbing')
    expect(preview.hero.description).toBe('Fast pipes.')
    expect(preview.palette.primary).toBe('#0066cc')
    expect(preview.outline.map((h) => h.text)).toEqual(['Acme', 'Services', 'Contact'])
    expect(preview.source.faviconUrl).toBe('https://acme.example.com/fav.ico')
  })

  it('falls back to hostname and defaults for a sparse page', () => {
    const extracted = extractPageData(
      '<html><body>x</body></html>',
      new URL('https://bare.example.com/'),
    )
    const preview = generatePreview(extracted, 'https://bare.example.com/')
    expect(preview.hero.title).toBe('bare.example.com')
    expect(preview.palette.primary).toBe('#1d4ed8')
    expect(preview.hero.description).toContain('bare.example.com')
  })
})
