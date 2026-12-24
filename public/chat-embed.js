/*
Kaos Digital Chatbot Embed Script
Drop this script on any HTML page to add the portable chatbot.

Usage:
  <script
    src="https://your-site.com/chat-embed.js"
    data-chat-api-endpoint="https://your-site.com/api/chat"
    data-chat-site-name="Your Site Name"
    data-chat-position="bottom-right"
    async
    defer
  ></script>

Or configure before loading:
  window.KaosChatConfig = {
    apiEndpoint: 'https://your-site.com/api/chat',
    siteName: 'Your Site Name',
    position: 'bottom-right',
  };
*/
(function () {
  'use strict'

  var config = window.KaosChatConfig || {}

  var API_ENDPOINT =
    config.apiEndpoint ||
    (document.currentScript &&
      document.currentScript.getAttribute('data-chat-api-endpoint')) ||
    '/api/chat'
  var SITE_NAME =
    config.siteName ||
    (document.currentScript &&
      document.currentScript.getAttribute('data-chat-site-name')) ||
    'this website'
  var POSITION =
    config.position ||
    (document.currentScript &&
      document.currentScript.getAttribute('data-chat-position')) ||
    'bottom-right'

  var styles = [
    '.kaos-chat-widget{position:fixed;z-index:2147483647;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-sizing:border-box}',
    '.kaos-chat-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.25);backdrop-filter:blur(2px);z-index:2147483646;cursor:pointer}',
    '.kaos-chat-container{position:fixed;bottom:20px;right:20px;width:380px;height:560px;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;box-shadow:0 20px 40px rgba(0,0,0,0.2);display:flex;flex-direction:column;z-index:2147483647}',
    '.kaos-chat-container.dark{background:#0f172a;border-color:#334155}',
    '.kaos-chat-header{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #e5e7eb;flex-shrink:0}',
    '.kaos-chat-header.dark{border-color:#334155}',
    '.kaos-chat-title{font-weight:600;font-size:16px;color:#0f172a}',
    '.kaos-chat-title.dark{color:#f8fafc}',
    '.kaos-chat-close{width:32px;height:32px;border-radius:8px;border:1px solid #e5e7eb;background:#ffffff;cursor:pointer;display:flex;align-items:center;justify-content:center}',
    '.kaos-chat-close.dark{background:#1e293b;border-color:#334155;color:#f8fafc}',
    '.kaos-chat-messages{flex:1;overflow-y:auto;padding:18px;display:flex;flex-direction:column;gap:12px}',
    '.kaos-chat-message{display:flex;gap:10px;max-width:80%}',
    '.kaos-chat-message.user{flex-direction:row-reverse;align-self:flex-end}',
    '.kaos-chat-message.assistant{align-self:flex-start}',
    '.kaos-chat-bubble{padding:8px 12px;border-radius:12px;font-size:14px;line-height:1.5;white-space:pre-wrap}',
    '.kaos-chat-bubble.user{background:#2563eb;color:#ffffff;border-bottom-right-radius:2px}',
    '.kaos-chat-bubble.assistant{background:#f1f5f9;color:#0f172a;border-bottom-left-radius:2px}',
    '.kaos-chat-bubble.assistant.dark{background:#1e293b;color:#f8fafc}',
    '.kaos-chat-typing{font-size:13px;color:#64748b;max-width:80%;align-self:flex-start}',
    '.kaos-chat-typing.dark{color:#94a3b8}',
    '.kaos-chat-input-area{padding:14px 18px;border-top:1px solid #e5e7eb;flex-shrink:0;display:flex;gap:10px}',
    '.kaos-chat-input-area.dark{border-color:#334155;background:#0f172a}',
    '.kaos-chat-input{flex:1;padding:10px 14px;border-radius:10px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;font-size:14px;outline:none}',
    '.kaos-chat-input.dark{background:#1e293b;border-color:#334155;color:#f8fafc}',
    '.kaos-chat-input:focus{border-color:#2563eb}',
    '.kaos-chat-send{width:40px;height:40px;border-radius:10px;border:none;background:#2563eb;color:#ffffff;cursor:pointer;display:flex;align-items:center;justify-content:center}',
    '.kaos-chat-send:disabled{opacity:0.5;cursor:not-allowed}',
    '.kaos-chat-button{position:fixed;bottom:24px;right:24px;width:52px;height:52px;border-radius:14px;border:none;background:#2563eb;color:#ffffff;box-shadow:0 10px 20px rgba(37,99,235,0.35);cursor:pointer;display:flex;align-items:center;justify-content:center;z-index:2147483647}',
    '.kaos-chat-button.dark{background:#0ea5e9}',
    '.kaos-chat-button svg{width:24px;height:24px;fill:none;stroke:#ffffff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.kaos-chat-hidden{display:none}',
    '@media (prefers-color-scheme: dark){.kaos-chat-container,.kaos-chat-header,.kaos-chat-close,.kaos-chat-title,.kaos-chat-bubble.assistant,.kaos-chat-typing,.kaos-chat-input-area,.kaos-chat-input{/* dark classes applied via JS */}}',
  ].join('')

  var styleEl = document.createElement('style')
  styleEl.textContent = styles
  document.head.appendChild(styleEl)

  var isDark = function () {
    return (
      document.documentElement.classList.contains('dark') ||
      window.matchMedia('(prefers-color-scheme: dark)').matches
    )
  }

  var toggleDarkClass = function (el) {
    if (isDark()) el.classList.add('dark')
    else el.classList.remove('dark')
  }

  var media = window.matchMedia('(prefers-color-scheme: dark)')
  var onDarkChange = function () {
    document.querySelectorAll('.kaos-chat-container, .kaos-chat-header, .kaos-chat-close, .kaos-chat-title, .kaos-chat-bubble.assistant, .kaos-chat-typing, .kaos-chat-input-area, .kaos-chat-input').forEach(toggleDarkClass)
  }
  media.addEventListener('change', onDarkChange)

  var container = document.createElement('div')
  container.className = 'kaos-chat-widget kaos-chat-hidden kaos-chat-container'
  toggleDarkClass(container)

  var overlay = document.createElement('div')
  overlay.className = 'kaos-chat-overlay kaos-chat-hidden'

  var header = document.createElement('div')
  header.className = 'kaos-chat-header'
  toggleDarkClass(header)

  var title = document.createElement('div')
  title.className = 'kaos-chat-title'
  toggleDarkClass(title)
  title.textContent = 'Chat'

  var closeBtn = document.createElement('button')
  closeBtn.className = 'kaos-chat-close'
  toggleDarkClass(closeBtn)
  closeBtn.setAttribute('aria-label', 'Close Chat')
  closeBtn.innerHTML =
    '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>'

  header.appendChild(title)
  header.appendChild(closeBtn)

  var messagesEl = document.createElement('div')
  messagesEl.className = 'kaos-chat-messages'

  var inputArea = document.createElement('div')
  inputArea.className = 'kaos-chat-input-area'
  toggleDarkClass(inputArea)

  var input = document.createElement('input')
  input.className = 'kaos-chat-input'
  toggleDarkClass(input)
  input.setAttribute('placeholder', 'Type a message...')
  input.setAttribute('autocomplete', 'off')

  var sendBtn = document.createElement('button')
  sendBtn.className = 'kaos-chat-send'
  sendBtn.setAttribute('aria-label', 'Send Message')
  sendBtn.innerHTML = '<svg viewBox="0 0 24 24"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>'

  inputArea.appendChild(input)
  inputArea.appendChild(sendBtn)

  container.appendChild(header)
  container.appendChild(messagesEl)
  container.appendChild(inputArea)

  var button = document.createElement('button')
  button.className = 'kaos-chat-button'
  toggleDarkClass(button)
  button.setAttribute('aria-label', 'Open Chat')
  button.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8-8 8.5 8.5 0 0 1 7.6 4.7"/></svg>'

  var openState = false
  var sending = false

  var addMessage = function (role, content) {
    var msg = document.createElement('div')
    msg.className = 'kaos-chat-message ' + role
    var bubble = document.createElement('div')
    bubble.className = 'kaos-chat-bubble ' + role
    toggleDarkClass(bubble)
    bubble.textContent = content
    msg.appendChild(bubble)
    messagesEl.appendChild(msg)
    messagesEl.scrollTop = messagesEl.scrollHeight
    return msg
  }

  var setTyping = function (show) {
    var existing = messagesEl.querySelector('.kaos-chat-typing')
    if (existing) existing.remove()
    if (show) {
      var typing = document.createElement('div')
      typing.className = 'kaos-chat-typing'
      toggleDarkClass(typing)
      typing.textContent = 'Typing...'
      messagesEl.appendChild(typing)
      messagesEl.scrollTop = messagesEl.scrollHeight
    }
  }

  var send = function () {
    var text = input.value.trim()
    if (!text || sending) return
    input.value = ''
    sending = true
    sendBtn.disabled = true

    addMessage('user', text)
    setTyping(true)

    fetch(API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: text }],
        site: SITE_NAME,
      }),
    })
      .then(function (res) {
        if (!res.ok) return res.json().then(function (err) { throw new Error(err.error || 'Chat error') })
        return res.json()
      })
      .then(function (data) {
        setTyping(false)
        addMessage('assistant', data.reply || 'I did not get a response. Please try again.')
      })
      .catch(function (err) {
        setTyping(false)
        addMessage('assistant', err.message || 'Unable to reach the chat backend. Please try again later.')
      })
      .finally(function () {
        sending = false
        sendBtn.disabled = false
        input.focus()
      })
  }

  var openChat = function () {
    openState = true
    container.classList.remove('kaos-chat-hidden')
    overlay.classList.remove('kaos-chat-hidden')
    button.classList.add('kaos-chat-hidden')
    input.focus()
    if (messagesEl.children.length === 0) {
      addMessage('assistant', 'Hi! How can I help you today?')
    }
  }

  var closeChat = function () {
    openState = false
    container.classList.add('kaos-chat-hidden')
    overlay.classList.add('kaos-chat-hidden')
    button.classList.remove('kaos-chat-hidden')
  }

  button.addEventListener('click', openChat)
  closeBtn.addEventListener('click', closeChat)
  overlay.addEventListener('click', closeChat)

  sendBtn.addEventListener('click', send)
  input.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      send()
    }
  })

  document.body.appendChild(button)
  document.body.appendChild(overlay)
  document.body.appendChild(container)
})()
