'use client'

import { useState, useCallback, useRef } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { siteConfig } from '@/config/site'
import { ArrowRightIcon, DownloadIcon, PlayIcon, XIcon } from 'lucide-react'

const GENERATE_API_PATH = '/api/generate-template'

export function TemplateGenerator() {
  const [description, setDescription] = useState('')
  const [generatedCode, setGeneratedCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewUrl, setPreviewUrl] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const generateTemplate = useCallback(async () => {
    const desc = description.trim()
    if (!desc || loading) return

    setLoading(true)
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

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && event.metaKey) {
      event.preventDefault()
      generateTemplate()
    }
  }

  const downloadTemplate = () => {
    if (!generatedCode.trim()) return
    const blob = new Blob([generatedCode], { type: 'text/x-typescript' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'template.tsx'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <section id="template-generator" className="relative overflow-hidden">
      <div className="relative z-10 max-w-7xl mx-auto pt-20 pb-24 px-6 sm:px-8 lg:px-12">
        <div className="max-w-3xl mx-auto text-center mb-16">
          <h2 className="text-[1.5rem] font-[500] tracking-[0.08em] text-[var(--accent)] uppercase mb-3">
            AI Template Generator
          </h2>
          <h1 className="text-3xl font-[600] tracking-tight text-[var(--foreground)] sm:text-4xl">
            Generate Your Next Website Template
          </h1>
          <p className="mt-5 text-[var(--muted-foreground)] max-w-xl mx-auto text-[0.95rem] leading-relaxed">
            Describe the site you need and get a complete Next.js 16 App Router
            template built with Bootstrap 5, ready to drop into any project.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-[2rem] p-8 shadow-xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-3 h-3 rounded-full bg-[var(--accent)] animate-pulse" />
              <span className="text-sm font-[500] uppercase tracking-[0.1em] text-[var(--muted-foreground)]">
                Prompt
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
          </div>

          <div className="bg-[var(--card)] border border-[var(--border)] rounded-[2rem] p-8 shadow-xl flex flex-col">
            <div className="flex items-center gap-3 mb-6">
              <DownloadIcon className="w-5 h-5 text-[var(--accent)]" />
              <span className="text-sm font-[500] uppercase tracking-[0.1em] text-[var(--muted-foreground)]">
                Template
              </span>
            </div>
            <div className="flex-1 overflow-hidden rounded-[1rem] border border-[var(--border)] bg-[var(--base-mid)] mb-5">
              {generatedCode ? (
                <pre className="p-5 text-[0.8rem] font-mono text-[var(--muted-foreground)] overflow-auto selectable">
                  {generatedCode}
                </pre>
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-10 text-center">
                  <div className="w-10 h-10 rounded-full border border-[var(--border)] flex items-center justify-center mb-3 text-[var(--muted-foreground)]">
                    <DownloadIcon className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-[400] text-[var(--muted-foreground)]">
                    Your generated template appears here
                  </p>
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <Button
                onClick={downloadTemplate}
                disabled={!generatedCode.trim()}
                className="flex-1 bg-[var(--base-mid)] border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--base-soft)] transition-all"
              >
                <DownloadIcon className="size-4 mr-2" />
                Download Template
              </Button>
              <Button
                onClick={() => setPreviewOpen(true)}
                disabled={!generatedCode.trim()}
                variant="outline"
                className="flex-1"
              >
                <ArrowRightIcon className="size-4 mr-2" />
                Preview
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

      {previewOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setPreviewOpen(false)}
          aria-hidden="true"
        >
          <div
            className="relative z-[101] w-full max-w-4xl max-h-[90vh] bg-[var(--card)] border border-[var(--border)] rounded-[2rem] shadow-2xl overflow-hidden flex flex-col"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between p-6 border-b border-[var(--border)] bg-[var(--card)]">
              <h3 className="text-sm font-[500] uppercase tracking-[0.1em] text-[var(--foreground)]">
                Template Preview
              </h3>
              <Button variant="ghost" size="icon-sm" onClick={() => setPreviewOpen(false)} aria-label="Close Preview">
                <XIcon className="size-4" />
              </Button>
            </div>
            <div className="flex-1 overflow-auto p-8">
              <iframe
                srcDoc={`<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet"><style>body{background:#0f1115;color:#e5e7eb;font-family:Montserrat,system-ui,sans-serif}</style></head><body>${generatedCode}</body></html>`}
                className="w-full h-full border-0"
                sandbox="allow-same-origin allow-scripts"
                title="Template preview"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
