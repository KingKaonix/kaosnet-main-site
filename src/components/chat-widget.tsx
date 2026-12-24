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
        className="fixed bottom-6 right-6 z-50"
        size="icon"
      >
        <MessageCircleIcon />
      </Button>

      {open && (
        <div
          className="fixed bottom-0 right-0 z-40 flex items-end justify-end p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Chat"
        >
          <div
            className="fixed inset-0 bg-black/20 transition-opacity z-40"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            className="w-full max-w-md h-[600px] bg-card border border-border rounded-2xl shadow-xl flex flex-col z-[41]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-border bg-card">
              <h2 className="text-lg font-medium text-foreground">Chat</h2>
              <Button variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Close">
                <XIcon />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={messagesEndRef}>
              {messages.length === 0 && (
                <div className="text-sm text-muted-foreground">
                  Hi! How can I help you today?
                </div>
              )}
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={cn(
                    'flex gap-3 max-w-[80%]',
                    message.role === 'user' ? 'flex-row-reverse ml-auto' : 'mr-auto',
                  )}
                >
                  <div
                    className={cn(
                      'rounded-lg px-3 py-2 text-sm whitespace-pre-wrap break-words',
                      message.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {message.content}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex gap-3 mr-auto">
                  <div className="bg-muted text-muted-foreground rounded-lg px-3 py-2 text-sm whitespace-pre-wrap break-words">
                    Typing…
                  </div>
                </div>
              )}
            </div>
            <div className="p-3 border-t border-border bg-card">
              <div className="flex items-end gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(event) => setInputValue(event.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type a message…"
                  className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                  disabled={sending}
                />
                <Button onClick={sendMessage} disabled={sending} aria-label="Send Message" size="icon">
                  <SendIcon />
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
