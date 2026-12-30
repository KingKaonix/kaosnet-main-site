// Deep SEO audit check engine (plan §7 Phase 3: free teaser → paywalled PDF).
//
// Pure functions only: the route layer fetches the page (template-generator
// scraper, SSRF-guarded) and hands the result here; this module turns it into
// scored findings. The free teaser (score + top findings) and the full report
// (everything) are both projections of one AuditResult; the PDF renderer
// consumes the full projection.

import { decodeEntities } from '@/lib/plugins/template-generator/scraper'

export type Severity = 'critical' | 'warning' | 'info'

export type Finding = {
  id: string
  severity: Severity
  passed: boolean
  title: string
  detail: string
}

export type AuditInput = {
  requestedUrl: string
  finalUrl: string
  html: string
  byteLength: number
  contentType: string
}

export type AuditResult = {
  score: number
  findings: Finding[]
  summary: { passed: number; failed: number; critical: number }
  meta: { url: string; finalUrl: string; byteLength: number; checkedAt: string }
}

const SEVERITY_WEIGHT: Record<Severity, number> = { critical: 3, warning: 2, info: 1 }
const SEVERITY_RANK: Record<Severity, number> = { critical: 0, warning: 1, info: 2 }
const PAGE_WEIGHT_LIMIT = 500_000

function tagContent(html: string, pattern: RegExp): string | null {
  const match = pattern.exec(html)
  return match !== null ? decodeEntities(match[1]).trim() : null
}

function hasMeta(html: string, key: 'name' | 'property', value: string): boolean {
  const tagPattern = /<meta\b[^>]*>/gi
  let tag: RegExpExecArray | null
  while ((tag = tagPattern.exec(html)) !== null) {
    const tagText = tag[0].toLowerCase()
    if (
      tagText.includes(`${key}="${value.toLowerCase()}"`) ||
      tagText.includes(`${key}='${value.toLowerCase()}'`)
    ) {
      return true
    }
  }
  return false
}

function checkHttps(input: AuditInput): Finding {
  let protocol = 'unknown'
  try {
    protocol = new URL(input.finalUrl).protocol
  } catch {
    // Unparseable final URL: treat as failure.
  }
  const passed = protocol === 'https:'
  return {
    id: 'https',
    severity: 'critical',
    passed,
    title: 'Served over HTTPS',
    detail: passed
      ? 'The page is served over TLS.'
      : 'The page is not served over HTTPS; search engines penalise and browsers warn.',
  }
}

function checkTitle(input: AuditInput): Finding {
  const title = tagContent(input.html, /<title[^>]*>([\s\S]*?)<\/title>/i)
  if (title === null || title.length === 0) {
    return {
      id: 'title',
      severity: 'critical',
      passed: false,
      title: 'Page title present',
      detail: 'The page has no <title> element.',
    }
  }
  const passed = title.length >= 10 && title.length <= 60
  return {
    id: 'title',
    severity: 'critical',
    passed,
    title: 'Page title length',
    detail: passed
      ? `Title is ${title.length} characters (target 10–60).`
      : `Title is ${title.length} characters; the target is 10–60.`,
  }
}

function checkMetaDescription(input: AuditInput): Finding {
  const found = findMetaContent(input.html, 'name', 'description')
  if (found === null) {
    return {
      id: 'meta-description',
      severity: 'warning',
      passed: false,
      title: 'Meta description present',
      detail: 'No meta description; search engines will snippet the page arbitrarily.',
    }
  }
  const passed = found.length >= 50 && found.length <= 160
  return {
    id: 'meta-description',
    severity: 'warning',
    passed,
    title: 'Meta description length',
    detail: passed
      ? `Description is ${found.length} characters (target 50–160).`
      : `Description is ${found.length} characters; the target is 50–160.`,
  }
}

function findMetaContent(html: string, key: 'name' | 'property', value: string): string | null {
  const tagPattern = /<meta\b[^>]*>/gi
  let tag: RegExpExecArray | null
  while ((tag = tagPattern.exec(html)) !== null) {
    const attrs: Record<string, string> = {}
    const attrPattern = /([a-zA-Z-][\w-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s">]+))/g
    let attr: RegExpExecArray | null
    while ((attr = attrPattern.exec(tag[0])) !== null) {
      attrs[attr[1].toLowerCase()] = decodeEntities(attr[2] ?? attr[3] ?? attr[4] ?? '')
    }
    if (attrs[key]?.toLowerCase() === value.toLowerCase()) {
      return attrs.content ?? null
    }
  }
  return null
}

function checkH1(input: AuditInput): Finding {
  const h1s = [...input.html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)]
  const count = h1s.length
  const passed = count === 1
  return {
    id: 'h1-count',
    severity: 'critical',
    passed,
    title: 'Exactly one H1',
    detail:
      count === 1
        ? 'The page has exactly one H1.'
        : `The page has ${count} H1 elements; exactly one is the target.`,
  }
}

function checkImageAlt(input: AuditInput): Finding {
  const imgs = [...input.html.matchAll(/<img\b[^>]*>/gi)]
  if (imgs.length === 0) {
    return {
      id: 'img-alt',
      severity: 'warning',
      passed: true,
      title: 'Image alt text',
      detail: 'The page has no images.',
    }
  }
  const missing = imgs.filter((img) => {
    const alt = /alt\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(img[0])
    const value = alt !== null ? (alt[1] ?? alt[2] ?? '') : null
    return value === null || value.trim().length === 0
  }).length
  const passed = missing === 0
  return {
    id: 'img-alt',
    severity: 'warning',
    passed,
    title: 'Image alt text',
    detail: passed
      ? `All ${imgs.length} images carry alt text.`
      : `${missing} of ${imgs.length} images are missing alt text.`,
  }
}

function checkCanonical(input: AuditInput): Finding {
  const passed = /<link\b[^>]*rel\s*=\s*["']?canonical/i.test(input.html)
  return {
    id: 'canonical',
    severity: 'warning',
    passed,
    title: 'Canonical link',
    detail: passed
      ? 'A canonical link is present.'
      : 'No canonical link; duplicate URLs may split ranking signals.',
  }
}

function checkOpenGraph(input: AuditInput): Finding {
  const hasTitle = hasMeta(input.html, 'property', 'og:title')
  const hasImage = hasMeta(input.html, 'property', 'og:image')
  const passed = hasTitle && hasImage
  return {
    id: 'open-graph',
    severity: 'info',
    passed,
    title: 'Open Graph tags',
    detail: passed
      ? 'og:title and og:image are present.'
      : `Open Graph incomplete (${[hasTitle ? null : 'og:title', hasImage ? null : 'og:image'].filter((x): x is string => x !== null).join(', ')} missing); social previews will be poor.`,
  }
}

function checkStructuredData(input: AuditInput): Finding {
  const passed = /<script\b[^>]*type\s*=\s*["']application\/ld\+json["']/i.test(input.html)
  return {
    id: 'structured-data',
    severity: 'info',
    passed,
    title: 'Structured data (JSON-LD)',
    detail: passed
      ? 'JSON-LD structured data is present.'
      : 'No JSON-LD structured data; rich results are unavailable.',
  }
}

function checkViewport(input: AuditInput): Finding {
  const passed = hasMeta(input.html, 'name', 'viewport')
  return {
    id: 'viewport',
    severity: 'warning',
    passed,
    title: 'Viewport meta',
    detail: passed
      ? 'The viewport meta tag is present.'
      : 'No viewport meta; mobile rendering will be penalised.',
  }
}

function checkNoindex(input: AuditInput): Finding {
  const robots = findMetaContent(input.html, 'name', 'robots')?.toLowerCase() ?? ''
  const blocked = robots.includes('noindex')
  return {
    id: 'noindex',
    severity: 'critical',
    passed: !blocked,
    title: 'Not blocked from indexing',
    detail: blocked
      ? 'The robots meta tag contains noindex; the page cannot rank.'
      : 'The page is indexable.',
  }
}

function checkPageWeight(input: AuditInput): Finding {
  const passed = input.byteLength <= PAGE_WEIGHT_LIMIT
  const kb = Math.round(input.byteLength / 1024)
  return {
    id: 'page-weight',
    severity: 'warning',
    passed,
    title: 'Page weight',
    detail: passed
      ? `HTML document is ${kb} KB (limit 500 KB).`
      : `HTML document is ${kb} KB, over the 500 KB limit.`,
  }
}

function checkHtmlLang(input: AuditInput): Finding {
  const passed = /<html\b[^>]*\blang\s*=\s*(?:"[^"]+"|'[^']+')/i.test(input.html)
  return {
    id: 'html-lang',
    severity: 'info',
    passed,
    title: 'HTML lang attribute',
    detail: passed
      ? 'The html element declares a language.'
      : 'No lang attribute on <html>; screen readers and search engines guess.',
  }
}

const CHECKS: Array<(input: AuditInput) => Finding> = [
  checkHttps,
  checkNoindex,
  checkTitle,
  checkH1,
  checkMetaDescription,
  checkImageAlt,
  checkCanonical,
  checkViewport,
  checkPageWeight,
  checkOpenGraph,
  checkStructuredData,
  checkHtmlLang,
]

/** Run every check and score the result. */
export function runChecks(input: AuditInput): AuditResult {
  const findings = CHECKS.map((check) => check(input))
  const totalWeight = findings.reduce((sum, f) => sum + SEVERITY_WEIGHT[f.severity], 0)
  const earnedWeight = findings
    .filter((f) => f.passed)
    .reduce((sum, f) => sum + SEVERITY_WEIGHT[f.severity], 0)
  const score = totalWeight === 0 ? 0 : Math.round((100 * earnedWeight) / totalWeight)
  return {
    score,
    findings,
    summary: {
      passed: findings.filter((f) => f.passed).length,
      failed: findings.filter((f) => !f.passed).length,
      critical: findings.filter((f) => f.severity === 'critical' && !f.passed).length,
    },
    meta: {
      url: input.requestedUrl,
      finalUrl: input.finalUrl,
      byteLength: input.byteLength,
      checkedAt: new Date().toISOString(),
    },
  }
}

export type AuditTeaser = {
  score: number
  summary: AuditResult['summary']
  findings: Finding[]
  checkedAt: string
  url: string
  fullReportLocked: true
}

/**
 * Free teaser projection: score, summary and the top findings by severity
 * (failures first). The full report stays behind the Phase 4 paywall.
 */
export function buildTeaser(result: AuditResult, limit = 5): AuditTeaser {
  const ranked = [...result.findings].sort((a, b) => {
    if (a.passed !== b.passed) return a.passed ? 1 : -1
    return SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]
  })
  return {
    score: result.score,
    summary: result.summary,
    findings: ranked.slice(0, limit),
    checkedAt: result.meta.checkedAt,
    url: result.meta.url,
    fullReportLocked: true,
  }
}

/** Full report content stored in the reports table (PDF source of truth). */
export function buildReportContent(result: AuditResult): Record<string, unknown> {
  return {
    score: result.score,
    summary: result.summary,
    findings: result.findings,
    meta: result.meta,
  }
}
