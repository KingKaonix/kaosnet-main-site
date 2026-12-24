'use client'

import { useState, useCallback, useEffect, useRef } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { siteConfig } from '@/config/site'
import { SendIcon, MessageCircleIcon, XIcon } from 'lucide-react'

const CHAT_API_PATH = '/api/chat'

export function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([])
  const [inputValue, setInputValue] = useState('')
  const [sending, setSending] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  const sendMessage = useCallback(async () => {
    const content = inputValue.trim()
    if (!content || sending) return

    setInputValue('')
    setMessages((prev) => [...prev, { role: 'user', content }])
    setSending(true)

    try {
      const res = await fetch(CHAT_API_PATH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, { role: 'user', content }],
          site: siteConfig.name,
        }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: err.error || 'Something went wrong. Please try again.' },
        ])
        return
      }

      const data = await res.json()
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.reply || 'I did not get a response. Please try again.' },
      ])
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Unable to reach the chat backend. Please try again later.' },
      ])
    } finally {
      setSending(false)
      if (inputRef.current) inputRef.current.focus()
    }
  }, [inputValue, sending, messages])

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      sendMessage()
    }
  }

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        aria-label="Open Chat"
        className="fixed bottom-6 right-6 z-[600] size-auto px-4 py-2 rounded-full bg-[linear-gradient(135deg,var(--accent),var(--accent-dark))] text-[var(--ivory)] text-xs font-[500] uppercase tracking-[0.15em] shadow-[0_8px_40px_var(--accent-glow)] hover:shadow-[0_12px_48px_var(--accent-glow-strong)] hover:scale-[1.02] transition-all duration-300"
        size="icon"
      >
        <MessageCircleIcon className="size-4 mr-1.5" />
        <span className="hidden sm:inline">Chat</span>
      </Button>

      {open && (
        <div
          className="fixed bottom-0 right-0 z-[610] flex items-end justify-end p-6 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Chat"
        >
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity z-[605]"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            className="w-full max-w-md h-[560px] bg-[var(--panel-bg)] border border-[var(--panel-border)] rounded-[36px] backdrop-blur-[20px] flex flex-col z-[615] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between p-6 border-b border-[var(--panel-border)] bg-[var(--panel-bg)] rounded-t-[36px]">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[var(--accent)] shadow-[0_0_8px_var(--accent-glow)] animate-pulse" />
                <h2 className="text-[0.85rem] font-[500] tracking-[0.12em] uppercase text-[var(--ivory)]">
                  Chat
                </h2>
              </div>
              <Button variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Close">
                <XIcon className="size-4" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-5" ref={messagesEndRef}>
              {messages.length === 0 && (
                <div className="text-[0.85rem] font-[300] text-[var(--slate-light)] text-center">
                  Hi! How can I help you today?
                </div>
              )}
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={cn(
                    'flex gap-3 max-w-[85%]',
                    message.role === 'user' ? 'flex-row-reverse ml-auto' : 'mr-auto',
                  )}
                >
                  <div
                    className={cn(
                      'rounded-[24px] px-4 py-3 text-[0.85rem] font-[400] leading-relaxed whitespace-pre-wrap break-words',
                      message.role === 'user'
                        ? 'bg-[var(--accent)] text-[var(--primary-foreground)] rounded-tr-none shadow-[0_4px_20px_var(--accent-glow)]'
                        : 'bg-[var(--base-mid)] border border-[var(--panel-border)] text-[var(--ivory)] rounded-tl-none',
                    )}
                  >
                    {message.content}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex gap-3 mr-auto">
                  <div className="bg-[var(--base-mid)] border border-[var(--panel-border)] rounded-[24px] rounded-tl-none px-4 py-3 text-[0.85rem] font-[300] text-[var(--slate-light)] animate-pulse">
                    Typing…
                  </div>
                </div>
              )}
            </div>
            <div className="p-6 border-t border-[var(--panel-border)] bg-[var(--panel-bg)] rounded-b-[36px]">
              <div className="flex items-end gap-3">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(event) => setInputValue(event.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type a message…"
                  className="flex-1 rounded-[24px] border border-[var(--panel-border)] bg-[var(--base-soft)] px-4 py-3 text-[0.85rem] font-[400] text-[var(--ivory)] placeholder-[var(--slate-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:opacity-50 disabled:pointer-events-none"
                  disabled={sending}
                />
                <Button onClick={sendMessage} disabled={sending} aria-label="Send Message" size="icon" className="rounded-full bg-[var(--base-mid)] border border-[var(--panel-border)] text-[var(--ivory)] hover:bg-[var(--base-soft)] hover:border-[var(--slate-light)] transition-all">
                  <SendIcon className="size-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
