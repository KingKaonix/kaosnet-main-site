/*
Kaos Digital Template Generator Embed Script
Drop this script on any HTML page to add the portable AI template generator.

Usage:
  <script
    src="https://your-site.com/template-generator-embed.js"
    data-template-api-endpoint="https://your-site.com/api/generate-template"
    data-template-site-name="Your Site Name"
    async
    defer
  ></script>

Or configure before loading:
  window.KaosTemplateConfig = {
    apiEndpoint: 'https://your-site.com/api/generate-template',
    siteName: 'Your Site Name',
  };
*/
(function () {
  'use strict'

  var config = window.KaosTemplateConfig || {}

  var API_ENDPOINT =
    config.apiEndpoint ||
    (document.currentScript &&
      document.currentScript.getAttribute('data-template-api-endpoint')) ||
    '/api/generate-template'
  var SITE_NAME =
    config.siteName ||
    (document.currentScript &&
      document.currentScript.getAttribute('data-template-site-name')) ||
    'this website'

  var styles = [
    '.kaos-template-widget{position:fixed;z-index:2147483647;font-family:Montserrat,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-sizing:border-box}',
    '.kaos-template-overlay{position:fixed;inset:0;background:rgba(15,17,21,0.55);backdrop-filter:blur(12px);z-index:2147483646;cursor:pointer}',
    '.kaos-template-container{position:fixed;top:10vh;left:10%;width:80%;max-width:980px;max-height:85vh;background:#161a20;border:1px solid rgba(156,163,175,0.08);border-radius:1rem;box-shadow:0 20px 60px rgba(0,0,0,0.5);display:flex;flex-direction:column;z-index:2147483647}',
    '.kaos-template-header{display:flex;align-items:center;justify-content:space-between;padding:1rem 1.25rem;border-bottom:1px solid rgba(156,163,175,0.08);flex-shrink:0}',
    '.kaos-template-title{font-weight:600;font-size:0.9rem;letter-spacing:0.1em;text-transform:uppercase;color:#b0b8c4}',
    '.kaos-template-close{width:34px;height:34px;border-radius:0.5rem;border:1px solid rgba(156,163,175,0.15);background:#2a2e35;color:#e5e7eb;cursor:pointer;display:flex;align-items:center;justify-content:center}',
    '.kaos-template-body{flex:1;overflow-y:auto;padding:1.25rem;display:flex;flex-direction:column;gap:1rem}',
    '.kaos-template-label{font-size:0.75rem;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:#9ca3af;margin-bottom:0.5rem}',
    '.kaos-template-textarea{width:100%;height:140px;border-radius:0.75rem;border:1px solid rgba(156,163,175,0.15);background:#1c2128;padding:1rem;color:#e5e7eb;font-size:0.9rem;font-family:inherit;resize:vertical;outline:none}',
    '.kaos-template-textarea:focus{border-color:#2d6df4}',
    '.kaos-template-placeholder{font-size:0.85rem;color:#6b7280;font-style:italic}',
    '.kaos-template-actions{display:flex;gap:0.75rem;padding:1rem 1.25rem;border-top:1px solid rgba(156,163,175,0.08);flex-shrink:0}',
    '.kaos-template-btn-primary{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:0.5rem;padding:0.6rem 1rem;border-radius:2rem;border:1px solid transparent;background:#2d6df4;color:#e5e7eb;font-size:0.85rem;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;cursor:pointer;box-shadow:0 8px 24px rgba(45,109,244,0.3);transition:all 0.2s}',
    '.kaos-template-btn-primary:hover{background:#1a54c4;box-shadow:0 12px 32px rgba(45,109,244,0.5)}',
    '.kaos-template-btn-primary:disabled{opacity:0.5;cursor:not-allowed;box-shadow:none}',
    '.kaos-template-btn-secondary{width:44px;height:44px;border-radius:1rem;border:1px solid rgba(156,163,175,0.15);background:#2a2e35;color:#e5e7eb;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all 0.2s}',
    '.kaos-template-btn-secondary:hover{background:#3d424a;border-color:#9ca3af}',
    '.kaos-template-code{border-radius:0.75rem;border:1px solid rgba(156,163,175,0.15);background:#0f1115;padding:1rem;font-family:"JetBrains Mono","Fira Code",monospace;font-size:0.8rem;color:#c9cdd4;overflow:auto;max-height:40vh}',
    '.kaos-template-download{width:44px;height:44px;border-radius:1rem;border:1px solid rgba(156,163,175,0.15);background:#2a2e35;color:#e5e7eb;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all 0.2s;flex-shrink:0}',
    '.kaos-template-download:hover{background:#3d424a;border-color:#9ca3af}',
    '.kaos-template-empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#6b7280;font-size:0.9rem;text-align:center}',
    '.kaos-template-hidden{display:none}',
    '.kaos-template-button{position:fixed;bottom:24px;right:24px;width:52px;height:52px;border-radius:1rem;border:none;background:linear-gradient(135deg,#2d6df4,#1a54c4);color:#e5e7eb;box-shadow:0 10px 24px rgba(45,109,244,0.4);cursor:pointer;display:flex;align-items:center;justify-content:center;z-index:2147483647;transition:all 0.2s}',
    '.kaos-template-button:hover{transform:scale(1.05);box-shadow:0 14px 32px rgba(45,109,244,0.6)}',
  ].join('')

  var styleEl = document.createElement('style')
  styleEl.textContent = styles
  document.head.appendChild(styleEl)

  var container = document.createElement('div')
  container.className = 'kaos-template-widget kaos-template-hidden kaos-template-container'

  var overlay = document.createElement('div')
  overlay.className = 'kaos-template-overlay kaos-template-hidden'

  var header = document.createElement('div')
  header.className = 'kaos-template-header'

  var title = document.createElement('div')
  title.className = 'kaos-template-title'
  title.textContent = 'AI Template Generator'

  var closeBtn = document.createElement('button')
  closeBtn.className = 'kaos-template-close'
  closeBtn.setAttribute('aria-label', 'Close Template Generator')
  closeBtn.innerHTML =
    '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>'

  header.appendChild(title)
  header.appendChild(closeBtn)

  var label = document.createElement('div')
  label.className = 'kaos-template-label'
  label.textContent = 'Describe Your Website'

  var textarea = document.createElement('textarea')
  textarea.className = 'kaos-template-textarea'
  textarea.setAttribute('placeholder', 'E.g. A dark-themed landing page for a local accounting practice with a booking form and testimonials...')
  textarea.setAttribute('autocomplete', 'off')

  var placeholder = document.createElement('div')
  placeholder.className = 'kaos-template-placeholder'
  placeholder.textContent = 'Press Cmd + Enter to generate'

  var actions = document.createElement('div')
  actions.className = 'kaos-template-actions'

  var generateBtn = document.createElement('button')
  generateBtn.className = 'kaos-template-btn-primary'
  generateBtn.setAttribute('aria-label', 'Generate Template')
  generateBtn.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg> Generate Template'

  var previewBtn = document.createElement('button')
  previewBtn.className = 'kaos-template-btn-secondary'
  previewBtn.setAttribute('aria-label', 'Preview Template')
  previewBtn.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M5 3l14 9-14 9V3z"/></svg>'

  var downloadBtn = document.createElement('button')
  downloadBtn.className = 'kaos-template-download'
  downloadBtn.setAttribute('aria-label', 'Download Template')
  downloadBtn.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>'

  var codeArea = document.createElement('div')
  codeArea.className = 'kaos-template-code kaos-template-hidden'

  var emptyState = document.createElement('div')
  emptyState.className = 'kaos-template-empty'
  emptyState.innerHTML =
    '<svg viewBox="0 0 24 24" width="48" height="48" style="opacity:0.3;margin-bottom:0.75rem"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg><div>Your generated template appears here</div>'

  actions.appendChild(generateBtn)
  actions.appendChild(previewBtn)
  actions.appendChild(downloadBtn)

  container.appendChild(header)
  container.appendChild(label)
  container.appendChild(textarea)
  container.appendChild(placeholder)
  container.appendChild(actions)
  container.appendChild(codeArea)
  container.appendChild(emptyState)

  var button = document.createElement('button')
  button.className = 'kaos-template-button'
  button.setAttribute('aria-label', 'Open Template Generator')
  button.innerHTML =
    '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>'

  var openState = false
  var generating = false
  var generatedCode = ''

  var addCode = function (code) {
    generatedCode = code || ''
    if (generatedCode.trim()) {
      emptyState.classList.add('kaos-template-hidden')
      codeArea.classList.remove('kaos-template-hidden')
      codeArea.textContent = generatedCode
    } else {
      emptyState.classList.remove('kaos-template-hidden')
      codeArea.classList.add('kaos-template-hidden')
      codeArea.textContent = ''
    }
  }

  var setGenerating = function (isGenerating) {
    generating = isGenerating
    generateBtn.disabled = isGenerating
    generateBtn.innerHTML = isGenerating
      ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="2" x2="12" y2="6"></line><line x1="12" y1="18" x2="12" y2="22"></line><line x1="4.93" y1="4.93" x2="7.76" y2="7.76"></line><line x1="16.24" y1="16.24" x2="19.07" y2="19.07"></line><line x1="2" y1="12" x2="6" y2="12"></line><line x1="18" y1="12" x2="22" y2="12"></line><line x1="4.93" y1="19.07" x2="7.76" y2="16.24"></line><line x1="16.24" y1="7.76" x2="19.07" y2="4.93"></line></svg> Generating...'
      : '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg> Generate Template'
  }

  var generate = function () {
    var text = textarea.value.trim()
    if (!text || generating) return

    setGenerating(true)
    addCode('// Generating template...\n')

    fetch(API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        description: text,
        site: SITE_NAME,
      }),
    })
      .then(function (res) {
        if (!res.ok) {
          return res.json().then(function (err) {
            throw new Error(err.error || 'Template generation failed')
          })
        }
        return res.json()
      })
      .then(function (data) {
        addCode(data.code || '// No template code returned.')
      })
      .catch(function (err) {
        addCode('// Error: ' + (err.message || 'Unable to reach the backend.') + '\n')
      })
      .finally(function () {
        setGenerating(false)
        textarea.focus()
      })
  }

  var downloadTemplate = function () {
    if (!generatedCode.trim()) return
    var blob = new Blob([generatedCode], { type: 'text/x-typescript' })
    var url = URL.createObjectURL(blob)
    var a = document.createElement('a')
    a.href = url
    a.download = 'template.tsx'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  var openGenerator = function () {
    openState = true
    container.classList.remove('kaos-template-hidden')
    overlay.classList.remove('kaos-template-hidden')
    button.classList.add('kaos-template-hidden')
    textarea.focus()
  }

  var closeGenerator = function () {
    openState = false
    container.classList.add('kaos-template-hidden')
    overlay.classList.add('kaos-template-hidden')
    button.classList.remove('kaos-template-hidden')
  }

  var previewTemplate = function () {
    if (!generatedCode.trim()) return
    var win = window.open('', '_blank', 'width=900,height=700')
    if (!win) return
    win.document.open()
    win.document.write(
      '<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Template Preview</title><link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet"><style>body{background:#0f1115;color:#e5e7eb;font-family:Montserrat,system-ui,sans-serif}</style></head><body>' +
        generatedCode +
        '</body></html>',
    )
    win.document.close()
  }

  button.addEventListener('click', openGenerator)
  closeBtn.addEventListener('click', closeGenerator)
  overlay.addEventListener('click', closeGenerator)
  generateBtn.addEventListener('click', generate)
  downloadBtn.addEventListener('click', downloadTemplate)
  previewBtn.addEventListener('click', previewTemplate)
  textarea.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && event.metaKey) {
      event.preventDefault()
      generate()
    }
  })

  document.body.appendChild(button)
  document.body.appendChild(overlay)
  document.body.appendChild(container)
})()
