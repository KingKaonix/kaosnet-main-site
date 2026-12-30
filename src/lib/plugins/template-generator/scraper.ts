// Site template generator scraper (plan §7 Phase 3: URL → scrape → demo).
//
// Pipeline: validate the URL is public http(s) (SSRF guard), fetch it with a
// redirect cap, size cap and timeout, extract the page's identity (title,
// meta, headings, colors, links), then generate preview tokens the demo page
// renders as the customer's site preview. Extraction is regex-based (no HTML
// parser dependency): good enough for meta/heading/color discovery, and every
// pure step is unit-tested.
//
// Security: the fetch never touches private/loopback/link-local/reserved
// address space, at any redirect hop (see assertPublicHttpUrl).

import { lookup } from 'node:dns/promises'
import { badRequest, internal } from '@/lib/api/errors'

const FETCH_TIMEOUT_MS = 15_000
const MAX_BODY_BYTES = 2 * 1024 * 1024 // 2 MB
const MAX_REDIRECTS = 3
const MAX_HEADINGS = 20

export type ExtractedHeading = { level: number; text: string }

export type ExtractedColors = {
  primary?: string
  secondary?: string
  accent?: string
}

export type ExtractedPage = {
  title: string | null
  metaDescription: string | null
  ogTitle: string | null
  ogImageUrl: string | null
  faviconUrl: string | null
  headings: ExtractedHeading[]
  colors: ExtractedColors
  linkCounts: { internal: number; external: number }
}

export type PreviewTokens = {
  hero: { title: string; description: string; cta: string }
  palette: { primary: string; secondary: string; accent: string; background: string; text: string }
  outline: ExtractedHeading[]
  source: { url: string; faviconUrl: string | null; ogImageUrl: string | null }
  generatedAt: string
}

// ---------------------------------------------------------------------------
// SSRF guard
// ---------------------------------------------------------------------------

function ipv4ToInt(address: string): number | null {
  const parts = address.split('.')
  if (parts.length !== 4) return null
  let value = 0
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null
    const octet = Number.parseInt(part, 10)
    if (octet > 255) return null
    value = value * 256 + octet
  }
  return value >>> 0
}

function inCidr(value: number, base: number, bits: number): boolean {
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0
  return (value & mask) === (base & mask)
}

/** True for IPv4 space that must never be fetched (incl. cloud metadata). */
export function isPrivateIPv4(address: string): boolean {
  const value = ipv4ToInt(address)
  if (value === null) return false
  const ranges: Array<[number, number]> = [
    [0x00000000, 8], // "this" network
    [0x0a000000, 8], // 10.0.0.0/8
    [0x64400000, 10], // 100.64.0.0/10 CGN
    [0x7f000000, 8], // 127.0.0.0/8 loopback
    [0xa9fe0000, 16], // 169.254.0.0/16 link-local (cloud metadata)
    [0xac100000, 12], // 172.16.0.0/12
    [0xc0000000, 24], // 192.0.0.0/24
    [0xc0000200, 24], // 192.0.2.0/24 TEST-NET-1
    [0xc0a80000, 16], // 192.168.0.0/16
    [0xc6120000, 15], // 198.18.0.0/15 benchmarking
    [0xc6336400, 24], // 198.51.100.0/24 TEST-NET-2
    [0xcb007100, 24], // 203.0.113.0/24 TEST-NET-3
    [0xe0000000, 4], // 224.0.0.0/4 multicast
    [0xf0000000, 4], // 240.0.0.0/4 reserved
  ]
  return ranges.some(([base, bits]) => inCidr(value, base, bits))
}

/** True for IPv6 space that must never be fetched. */
export function isPrivateIPv6(address: string): boolean {
  const normalized = address.toLowerCase().split('%')[0]
  if (normalized === '::' || normalized === '::1') return true
  // IPv4-mapped (::ffff:a.b.c.d) and NAT64 (64:ff9b::/96) embed fetchable v4.
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(normalized)
  if (mapped !== null) return isPrivateIPv4(mapped[1])
  if (normalized.startsWith('64:ff9b:')) return true
  // ULA fc00::/7 and link-local fe80::/10 (first hextet).
  const firstHextet = Number.parseInt(normalized.split(':')[0] || '0', 16)
  if (!Number.isNaN(firstHextet)) {
    if ((firstHextet & 0xfe00) === 0xfc00) return true // fc00::/7
    if ((firstHextet & 0xffc0) === 0xfe80) return true // fe80::/10
  }
  return false
}

export function isPrivateAddress(address: string): boolean {
  return address.includes(':') ? isPrivateIPv6(address) : isPrivateIPv4(address)
}

/**
 * Reject URLs that could reach internal infrastructure: only http(s), a real
 * hostname, and every resolved address public. Called before the first fetch
 * and again at every redirect hop.
 */
export async function assertPublicHttpUrl(url: URL): Promise<void> {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw badRequest('"url" must be an http(s) URL')
  }
  const hostname = url.hostname.replace(/^\[|\]$/g, '')
  if (hostname.length === 0) {
    throw badRequest('"url" must include a hostname')
  }
  if (/^\d+\.\d+\.\d+\.\d+$/.test(hostname) || hostname.includes(':')) {
    // Literal IP: no DNS needed.
    if (isPrivateAddress(hostname)) {
      throw badRequest('"url" must not point at a private or reserved address')
    }
    return
  }
  let records: Array<{ address: string }>
  try {
    records = await lookup(hostname, { all: true, verbatim: true })
  } catch {
    throw badRequest('"url" could not be resolved')
  }
  if (records.length === 0) {
    throw badRequest('"url" could not be resolved')
  }
  if (records.some((record) => isPrivateAddress(record.address))) {
    throw badRequest('"url" must not point at a private or reserved address')
  }
}

// ---------------------------------------------------------------------------
// Fetch (size/timeout/redirect capped, each hop re-validated)
// ---------------------------------------------------------------------------

export type FetchedPage = {
  html: string
  finalUrl: string
  contentType: string
  byteLength: number
}

export async function fetchHtml(input: string): Promise<FetchedPage> {
  let url = new URL(input)
  await assertPublicHttpUrl(url)

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    let response: Response
    try {
      // eslint-disable-next-line eslint/no-await-in-loop -- each redirect hop must be resolved and re-validated before the next fetch
      response = await fetch(url, {
        redirect: 'manual',
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: { accept: 'text/html,application/xhtml+xml' },
      })
    } catch {
      throw internal('The source URL could not be reached (timeout or network error)')
    }

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get('location')
      if (location === null) {
        throw internal('The source URL redirect had no target')
      }
      url = new URL(location, url)
      // eslint-disable-next-line eslint/no-await-in-loop -- each hop must be SSRF-validated before it is fetched
      await assertPublicHttpUrl(url)
      continue
    }

    if (!response.ok) {
      throw badRequest(`The source URL answered HTTP ${response.status}`)
    }
    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.startsWith('text/html') && !contentType.startsWith('application/xhtml')) {
      throw badRequest('The source URL did not return an HTML page')
    }

    // Bounded body read: abort as soon as the cap is exceeded.
    if (response.body === null) {
      throw internal('The source URL returned an empty body')
    }
    const reader = response.body.getReader()
    const chunks: Uint8Array[] = []
    let total = 0
    while (true) {
      // eslint-disable-next-line eslint/no-await-in-loop -- the body must be read chunk by chunk to enforce the size cap in stream order
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > MAX_BODY_BYTES) {
        throw badRequest('The source page is larger than 2 MB')
      }
      chunks.push(value)
    }
    const body = new Uint8Array(total)
    let offset = 0
    for (const chunk of chunks) {
      body.set(chunk, offset)
      offset += chunk.byteLength
    }
    return {
      html: new TextDecoder().decode(body),
      finalUrl: url.toString(),
      contentType,
      byteLength: total,
    }
  }
  throw badRequest('The source URL redirected too many times')
}

// ---------------------------------------------------------------------------
// Extraction (pure, regex-based)
// ---------------------------------------------------------------------------

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
}

export function decodeEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_match, hex: string) =>
      String.fromCodePoint(Number.parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_match, dec: string) => String.fromCodePoint(Number.parseInt(dec, 10)))
    .replace(/&([a-z]+);/gi, (match, name: string) => ENTITIES[name.toLowerCase()] ?? match)
}

function stripTags(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function parseAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {}
  const pattern = /([a-zA-Z-][\w-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s">]+))/g
  let match: RegExpExecArray | null
  while ((match = pattern.exec(tag)) !== null) {
    const name = match[1].toLowerCase()
    attrs[name] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? '')
  }
  return attrs
}

function findMeta(html: string, key: 'name' | 'property', value: string): string | null {
  const tagPattern = /<meta\b[^>]*>/gi
  let tag: RegExpExecArray | null
  while ((tag = tagPattern.exec(html)) !== null) {
    const attrs = parseAttributes(tag[0])
    if (attrs[key]?.toLowerCase() === value.toLowerCase()) {
      return attrs.content ?? null
    }
  }
  return null
}

function resolveUrl(href: string | null | undefined, baseUrl: URL): string | null {
  if (href === null || href === undefined || href.trim().length === 0) return null
  try {
    return new URL(href.trim(), baseUrl).toString()
  } catch {
    return null
  }
}

const HEX_COLOR = /#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})\b/i

/** Most frequent hex colors in the page (style blocks + inline styles). */
export function extractColors(html: string): ExtractedColors {
  const counts = new Map<string, number>()
  for (const match of html.matchAll(new RegExp(HEX_COLOR.source, 'gi'))) {
    const normalized = `#${match[1].toLowerCase()}`
    counts.set(normalized, (counts.get(normalized) ?? 0) + 1)
  }
  const ranked = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([color]) => color)
    // Skip near-greys for the brand slots; they are usually text/background.
    .filter((color) => {
      const hex = color.slice(1)
      const full =
        hex.length === 3
          ? hex
              .split('')
              .map((c) => c + c)
              .join('')
          : hex.slice(0, 6)
      if (full.length !== 6) return true
      const r = Number.parseInt(full.slice(0, 2), 16)
      const g = Number.parseInt(full.slice(2, 4), 16)
      const b = Number.parseInt(full.slice(4, 6), 16)
      return Math.max(r, g, b) - Math.min(r, g, b) > 24
    })
  return {
    primary: ranked[0],
    secondary: ranked[1],
    accent: ranked[2],
  }
}

/** Extract the page identity: title, meta, headings, colors, link counts. */
export function extractPageData(html: string, baseUrl: URL): ExtractedPage {
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)
  const title = titleMatch !== null ? decodeEntities(stripTags(titleMatch[1])) : null

  const headings: ExtractedHeading[] = []
  const headingPattern = /<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1>/gi
  let heading: RegExpExecArray | null
  while ((heading = headingPattern.exec(html)) !== null && headings.length < MAX_HEADINGS) {
    const text = decodeEntities(stripTags(heading[2]))
    if (text.length > 0) {
      headings.push({ level: Number.parseInt(heading[1], 10), text })
    }
  }

  // Favicon: prefer rel=icon variants, fall back to apple-touch-icon.
  let faviconUrl: string | null = null
  const linkPattern = /<link\b[^>]*>/gi
  let link: RegExpExecArray | null
  const iconCandidates: string[] = []
  while ((link = linkPattern.exec(html)) !== null) {
    const attrs = parseAttributes(link[0])
    const rel = (attrs.rel ?? '').toLowerCase()
    if (rel.includes('icon')) {
      const href = resolveUrl(attrs.href, baseUrl)
      if (href !== null) iconCandidates.push(href)
    }
  }
  faviconUrl = iconCandidates[0] ?? null

  // Link counts: internal vs external by hostname.
  let internal = 0
  let external = 0
  const anchorPattern = /<a\b[^>]*href\s*=\s*(?:"([^"]*)"|'([^']*)')/gi
  let anchor: RegExpExecArray | null
  while ((anchor = anchorPattern.exec(html)) !== null) {
    const resolved = resolveUrl(anchor[1] ?? anchor[2], baseUrl)
    if (resolved === null) continue
    try {
      const target = new URL(resolved)
      if (target.protocol !== 'http:' && target.protocol !== 'https:') continue
      if (target.hostname === baseUrl.hostname) internal += 1
      else external += 1
    } catch {
      // Unparseable href: not a counted link.
    }
  }

  return {
    title: title !== null && title.length > 0 ? title.slice(0, 300) : null,
    metaDescription: findMeta(html, 'name', 'description')?.slice(0, 500) ?? null,
    ogTitle: findMeta(html, 'property', 'og:title')?.slice(0, 300) ?? null,
    ogImageUrl: resolveUrl(findMeta(html, 'property', 'og:image'), baseUrl),
    faviconUrl,
    headings,
    colors: extractColors(html),
    linkCounts: { internal, external },
  }
}

// ---------------------------------------------------------------------------
// Preview generation (pure)
// ---------------------------------------------------------------------------

const DEFAULT_PALETTE = {
  primary: '#1d4ed8',
  secondary: '#0f172a',
  accent: '#f59e0b',
  background: '#ffffff',
  text: '#0f172a',
} as const

/**
 * Build the preview tokens the demo page renders: a hero from the page's own
 * title/description, the extracted palette (brand defaults when the page
 * exposes none), and the heading outline as the section skeleton.
 */
export function generatePreview(extracted: ExtractedPage, sourceUrl: string): PreviewTokens {
  const hostname = (() => {
    try {
      return new URL(sourceUrl).hostname.replace(/^www\./, '')
    } catch {
      return sourceUrl
    }
  })()
  const heroTitle = extracted.title ?? extracted.ogTitle ?? hostname
  const heroDescription =
    extracted.metaDescription ??
    extracted.headings.find((heading) => heading.level >= 2)?.text ??
    `A preview generated from ${hostname}.`

  return {
    hero: {
      title: heroTitle.slice(0, 120),
      description: heroDescription.slice(0, 280),
      cta: 'Get in touch',
    },
    palette: {
      primary: extracted.colors.primary ?? DEFAULT_PALETTE.primary,
      secondary: extracted.colors.secondary ?? DEFAULT_PALETTE.secondary,
      accent: extracted.colors.accent ?? DEFAULT_PALETTE.accent,
      background: DEFAULT_PALETTE.background,
      text: DEFAULT_PALETTE.text,
    },
    outline: extracted.headings,
    source: {
      url: sourceUrl,
      faviconUrl: extracted.faviconUrl,
      ogImageUrl: extracted.ogImageUrl,
    },
    generatedAt: new Date().toISOString(),
  }
}
