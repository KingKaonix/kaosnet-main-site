import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const SYSTEM_PROMPT_TEMPLATE = (site: string) => `
You are a helpful assistant for ${site}.

Answer the visitor's questions about the site and its services. Be concise, friendly,
and practical. If you do not know something, say so and offer to help the visitor get
in touch. Never invent pricing, features, or contact details.
`.trim()

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { messages, site } = body

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: 'messages is required' }, { status: 400 })
    }

    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Chat backend is not configured on this site.' },
        { status: 500 },
      )
    }

    const baseUrl =
      typeof process.env.OPENAI_BASE_URL === 'string' &&
      process.env.OPENAI_BASE_URL.trim().length > 0
        ? process.env.OPENAI_BASE_URL.trim().replace(/\/+$/, '')
        : 'https://api.openai.com/v1'
    const model =
      typeof process.env.OPENAI_MODEL === 'string' &&
      process.env.OPENAI_MODEL.trim().length > 0
        ? process.env.OPENAI_MODEL.trim()
        : 'gpt-4o-mini'

    const siteName =
      typeof site === 'string' && site.trim() ? site.trim() : 'this website'

    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.5,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT_TEMPLATE(siteName) },
          ...messages,
        ],
      }),
    })

    const text = await res.text()

    if (!res.ok) {
      return NextResponse.json(
        { error: 'Upstream chat error', detail: text.slice(0, 500) },
        { status: 502 },
      )
    }

    let reply = ''
    try {
      const data = JSON.parse(text)
      reply = data.choices?.[0]?.message?.content || ''
    } catch {
      reply = text
    }

    return NextResponse.json({ reply })
  } catch (error) {
    return NextResponse.json(
      { error: String(error) || 'Failed to get chat response' },
      { status: 500 },
    )
  }
}
