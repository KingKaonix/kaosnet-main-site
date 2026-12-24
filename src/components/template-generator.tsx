'use client'

import { useState, useCallback, useRef } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { siteConfig } from '@/config/site'
import {
  ArrowRightIcon,
  DownloadIcon,
  PlayIcon,
  XIcon,
  RefreshCcwIcon,
} from 'lucide-react'

const GENERATE_API_PATH = '/api/generate-template'

export function TemplateGenerator() {
  const [description, setDescription] = useState('')
  const [refineDescription, setRefineDescription] = useState('')
  const [generatedCode, setGeneratedCode] = useState('')
  const [refinedCode, setRefinedCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [refining, setRefining] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewUrl, setPreviewUrl] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const refineRef = useRef<HTMLTextAreaElement>(null)

  const activeCode = refinedCode || generatedCode

  const generateTemplate = useCallback(async () => {
    const desc = description.trim()
    if (!desc || loading) return

    setLoading(true)
    setRefinedCode('')
    try {
      const res = await fetch(GENERATE_API_PATH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: desc,
          site: siteConfig.name,
        }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        setGeneratedCode(
          `// Error: ${err.error || 'Failed to generate template. Please try again.'}\n`,
        )
        return
      }

      const data = await res.json()
      setGeneratedCode(data.code || '// No template code returned.')
    } catch {
      setGeneratedCode(
        '// Unable to reach the template generator backend. Please try again later.\n',
      )
    } finally {
      setLoading(false)
      if (textareaRef.current) textareaRef.current.focus()
    }
  }, [description, loading])

  const refineTemplate = useCallback(async () => {
    const refinement = refineDescription.trim()
    const base = description.trim()
    if (!refinement || !base || refining) return

    setRefining(true)
    try {
      const res = await fetch(GENERATE_API_PATH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: `${base}. Refinement request: ${refinement}`,
          site: siteConfig.name,
        }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        setRefinedCode(
          `// Error: ${err.error || 'Refinement failed. Please try again.'}\n`,
        )
        return
      }

      const data = await res.json()
      setRefinedCode(data.code || '// No template code returned.')
    } catch {
      setRefinedCode(
        '// Unable to reach the refinement backend. Please try again later.\n',
      )
    } finally {
      setRefining(false)
      if (refineRef.current) refineRef.current.focus()
    }
  }, [description, refineDescription, refining])

  const downloadTemplate = () => {
    if (!activeCode.trim()) return
    const blob = new Blob([activeCode], { type: 'text/x-typescript' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'template.tsx'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && event.metaKey) {
      event.preventDefault()
      generateTemplate()
    }
  }

  const handleRefineKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && event.metaKey) {
      event.preventDefault()
      refineTemplate()
    }
  }

  return (
    <section id="template-generator" className="relative overflow-hidden py-20">
      <div className="relative z-10 max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="max-w-3xl mx-auto text-center mb-16">
          <h2 className="text-[1.5rem] font-[500] tracking-[0.08em] text-[var(--accent)] uppercase mb-3">
            Free Site Generator
          </h2>
          <h1 className="text-3xl font-[600] tracking-tight text-[var(--foreground)] sm:text-4xl">
            Generate Your Next Website Template
          </h1>
          <p className="mt-5 text-[var(--muted-foreground)] max-w-xl mx-auto text-[0.95rem] leading-relaxed">
            Describe the site you need and get a complete Next.js 16 App Router
            template built with Bootstrap 5, ready to drop into any project.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Prompt column */}
          <div
            className="lg:col-span-5 bg-[var(--card)] border border-[var(--border)] rounded-[2rem] p-8 shadow-xl"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-3 h-3 rounded-full bg-[var(--accent)] animate-pulse" />
              <span className="text-sm font-[500] uppercase tracking-[0.1em] text-[var(--muted-foreground)]">
                Describe Your Site
              </span>
            </div>
            <textarea
              ref={textareaRef}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="E.g. A dark-themed landing page for a local accounting practice with a booking form and testimonials..."
              className="w-full h-48 rounded-[1rem] border border-[var(--border)] bg-[var(--background)] p-5 text-[0.9rem] font-[400] text-[var(--foreground)] placeholder-[var(--muted-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] resize-none"
              rows={10}
            />
            <div className="mt-5 flex items-center gap-3">
              <p className="text-xs font-[400] text-[var(--muted-foreground)]">
                Press Cmd + Enter to generate
              </p>
            </div>
            <Button
              onClick={generateTemplate}
              disabled={loading || !description.trim()}
              className="w-full mt-6 bg-[var(--accent)] text-[var(--primary-foreground)] hover:bg-[var(--accent)]/90 shadow-[0_0_20px_var(--accent-glow)] transition-all"
            >
              {loading ? (
                <>
                  <PlayIcon className="size-4 mr-2" animate-spin />
                  Generating...
                </>
              ) : (
                <>
                  <PlayIcon className="size-4 mr-2" />
                  Generate Template
                </>
              )}
            </Button>

            {/* Refinement */}
            {generatedCode.trim() && (
              <div className="mt-10 border-t border-[var(--border)] pt-8">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-3 h-3 rounded-full bg-[var(--accent)] animate-pulse" />
                  <span className="text-sm font-[500] uppercase tracking-[0.1em] text-[var(--muted-foreground)]">
                    Refine Template
                  </span>
                </div>
                <textarea
                  ref={refineRef}
                  value={refineDescription}
                  onChange={(event) => setRefineDescription(event.target.value)}
                  onKeyDown={handleRefineKeyDown}
                  placeholder="E.g. Make the hero section taller and add a pricing table..."
                  className="w-full h-24 rounded-[1rem] border border-[var(--border)] bg-[var(--background)] p-4 text-[0.85rem] font-[400] text-[var(--foreground)] placeholder-[var(--muted-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] resize-none"
                  rows={6}
                />
                <div className="mt-3 flex items-center gap-3">
                  <p className="text-xs font-[400] text-[var(--muted-foreground)]">
                    Press Cmd + Enter to refine
                  </p>
                </div>
                <Button
                  onClick={refineTemplate}
                  disabled={refining || !refineDescription.trim()}
                  className="w-full mt-4 bg-[var(--base-mid)] border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--base-soft)] transition-all"
                >
                  {refining ? (
                    <>
                      <RefreshCcwIcon className="size-4 mr-2 animate-spin" />
                      Refining...
                    </>
                  ) : (
                    <>
                      <RefreshCcwIcon className="size-4 mr-2" />
                      Apply Refinement
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>

          {/* Preview column */}
          <div
            className="lg:col-span-7 flex flex-col gap-4"
          >
            <div
              className="flex items-center gap-3 mb-2"
            >
              <DownloadIcon className="w-5 h-5 text-[var(--accent)]" />
              <span className="text-sm font-[500] uppercase tracking-[0.1em] text-[var(--muted-foreground)]">
                Template Preview
              </span>
            </div>
            <div className="flex-1 overflow-hidden rounded-[2rem] border border-[var(--border)] bg-[var(--base-mid)] shadow-xl relative">
              {activeCode ? (
                <>
                  <div className="absolute inset-0 flex items-center justify-center p-10 text-center">
                    <div className="w-12 h-12 rounded-full border border-[var(--border)] flex items-center justify-center mb-3 text-[var(--muted-foreground)]">
                      <DownloadIcon className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-[400] text-[var(--muted-foreground)]">
                      Your generated template appears here
                    </p>
                  </div>
                  <iframe
                    className="absolute inset-0 w-full h-full border-0 opacity-0 transition-opacity duration-300"
                    title="Template preview"
                    srcDoc={previewDoc(activeCode)}
                    sandbox="allow-same-origin allow-scripts"
                    loading="eager"
                  />
                </>
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-16 text-center">
                  <div className="w-16 h-16 rounded-full border border-[var(--border)] flex items-center justify-center mb-4 text-[var(--muted-foreground)]">
                    <DownloadIcon className="w-8 h-8" />
                  </div>
                  <p className="text-sm font-[400] text-[var(--muted-foreground)]">
                    Generate a template to preview it
                  </p>
                </div>
              )}
            </div>

            <div className="flex gap-3 flex-wrap">
              <Button
                onClick={downloadTemplate}
                disabled={!activeCode.trim()}
                className="flex-1 sm:flex-auto bg-[var(--accent)] text-[var(--primary-foreground)] hover:bg-[var(--accent)]/90 shadow-[0_0_20px_var(--accent-glow)] transition-all"
              >
                <DownloadIcon className="size-4 mr-2" />
                Download Template
              </Button>
              <Button
                onClick={() => setPreviewOpen(true)}
                disabled={!activeCode.trim()}
                variant="outline"
                className="flex-1 sm:flex-auto"
              >
                <ArrowRightIcon className="size-4 mr-2" />
                Full Preview
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-16 border-t border-[var(--border)] pt-12 text-center">
          <p className="text-[0.85rem] font-[400] text-[var(--muted-foreground)]">
            Powered by {siteConfig.name} &middot; AI key stays server-side
          </p>
        </div>
      </div>

      {previewOpen && activeCode && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setPreviewOpen(false)}
          aria-hidden="true"
        >
          <div
            className="relative z-[101] w-full max-w-5xl max-h-[90vh] bg-[var(--card)] border border-[var(--border)] rounded-[2rem] shadow-2xl overflow-hidden flex flex-col"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between p-6 border-b border-[var(--border)] bg-[var(--card)]">
              <h3 className="text-sm font-[500] uppercase tracking-[0.1em] text-[var(--foreground)]">
                Full Template Preview
              </h3>
              <Button variant="ghost" size="icon-sm" onClick={() => setPreviewOpen(false)} aria-label="Close Preview">
                <XIcon className="size-4" />
              </Button>
            </div>
            <div className="flex-1 overflow-auto p-0">
              <iframe
                className="w-full h-full border-0"
                title="Full template preview"
                srcDoc={previewDoc(activeCode)}
                sandbox="allow-same-origin allow-scripts"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function previewDoc(code: string): string {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Template Preview</title><link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet"><style>body{background:#0f1115;color:#e5e7eb;font-family:"Montserrat",system-ui,sans-serif}</style></head><body>${code}</body></html>`
}
