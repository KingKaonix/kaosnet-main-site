'use client'

import { useEffect, useState } from 'react'

import { DownloadIcon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function TemplatePreviewPage() {
  const [html, setHtml] = useState('')

  useEffect(() => {
    const openerCode = (window.opener as any)?.__templatePreviewCode
    if (openerCode) {
      setHtml(templateToHtml(openerCode))
      ;(window.opener as any).__templatePreviewCode = undefined
    }
  }, [])

  const copyCode = () => {
    const openerCode = (window.opener as any)?.__templatePreviewCode
    if (openerCode) navigator.clipboard.writeText(openerCode)
  }

  const downloadCode = () => {
    const openerCode = (window.opener as any)?.__templatePreviewCode
    if (!openerCode?.trim()) return
    const blob = new Blob([openerCode], { type: 'text/x-typescript' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'template.tsx'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  if (!html) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-[#0f1115] p-8 text-center">
        <div className="w-16 h-16 rounded-full border border-[#3d424a] flex items-center justify-center mb-4 text-[#6b7280]">
          <DownloadIcon className="w-8 h-8" />
        </div>
        <p className="text-[#9ca3af] text-sm">
          No template to preview. Generate one first.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen bg-[#0f1115] text-[#e5e7eb] font-sans overflow-hidden">
      <header className="h-14 border-b border-[#2a2e35] bg-[#161a20]/60 backdrop-blur flex items-center justify-between px-6 z-10 flex-shrink-0">
        <div className="flex items-center gap-2">
          <DownloadIcon className="w-5 h-5 text-[#2d6df4]" />
          <span className="font-semibold tracking-tight text-[#fff]">Kaos Digital</span>
          <span className="text-xs font-medium text-[#6b7280] uppercase tracking-wider">
            · Template Preview
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={copyCode} className="text-[#c9cdd4] hover:text-[#fff] border-[#2a2e35] hover:border-[#2d6df4]">
            Copy Code
          </Button>
          <Button onClick={downloadCode}>
            <DownloadIcon className="w-4 h-4 mr-2" />
            Download
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => window.close()}
            aria-label="Close preview"
            className="text-[#6b7280] hover:text-[#fff]"
          >
            <XIcon className="w-5 h-5" />
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-auto bg-[#0f1115]">
        {/* eslint-disable-next-line react/no-danger */}
        <iframe className="w-full h-full border-0" title="Template preview" dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </div>
  )
}

function templateToHtml(code: string): string {
  // Strip JSX/TSX directives and imports so Next.js source renders as HTML.
  let html = code
    .replace(/^['"]use client['"]\s*;?\s*\n?/m, '')
    .replace(
      /^(import\s+['"][^'"]+['"]\s*(?:from\s+['"][^'"]+['"]\s*)?;?\s*\n?)+/m,
      '',
    )
    .replace(/export default function\s+\w+\s*\([^)]*\)\s*\{/, '')
    .replace(/\}\s*$/, '')

  // Extract the JSX returned by the component.
  const returnMatch = html.match(/return\s*\(([\s\S]*)\)\s*;?\s*$/m)
  const jsx = returnMatch ? returnMatch[1] : html

  // Minimal JSX -> HTML conversion for preview rendering.
  html = jsx
    // Self-closing tags with no children
    .replace(/<([A-Za-z][A-Za-z0-9]*)\s*\/?>/g, '<$1></$1>')
    // className -> class
    .replace(/className=/g, 'class=')
    // Remove remaining JSX braces interpolation (keep text only)
    .replace(/\{[^}]*\}/g, '')
    // Remove event handlers
    .replace(/\s*(on[A-Za-z]+)=["'][^"']*["']/g, '')

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Template Preview</title><link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet"><style>body{background:#0f1115;color:#e5e7eb;font-family:"Montserrat",system-ui,sans-serif}</style></head><body>${html}</body></html>`
}
