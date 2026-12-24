import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const SYSTEM_PROMPT = `
You are an expert front-end engineer. Generate a complete, single-file Next.js App Router website template based on the user's description.

Rules:
- Output ONLY the template source code. No markdown fences, no explanation, no text before or after the code.
- Use Next.js 16 App Router conventions ('use client' where interactivity is needed).
- Use Bootstrap 5 utility classes for layout and styling.
- Make it fully responsive (mobile-first) with a dark theme that matches the Kaos Luminary look: deep base #0f1115, accent #2d6df4, ivory text.
- Include a navigation bar, a hero section, a features section, and a footer.
- Use semantic HTML and accessible labels.
- Keep the code in one file, ready to copy into a new Next.js project.
`.trim()

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { description, site } = body

    if (
      typeof description !== 'string' ||
      description.trim().length === 0
    ) {
      return NextResponse.json(
        { error: 'description is required' },
        { status: 400 },
      )
    }

    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Template generator backend is not configured on this site.' },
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
        temperature: 0.4,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          {
            role: 'user',
            content: `Generate a Next.js + Bootstrap website template for: ${description}\nSite name: ${siteName}`,
          },
        ],
      }),
    })

    const text = await res.text()

    if (!res.ok) {
      return NextResponse.json(
        { error: 'Upstream template error', detail: text.slice(0, 500) },
        { status: 502 },
      )
    }

    let code = ''
    try {
      const data = JSON.parse(text)
      code = data.choices?.[0]?.message?.content || ''
    } catch {
      code = text
    }

    return NextResponse.json({ code })
  } catch (error) {
    return NextResponse.json(
      { error: String(error) || 'Failed to generate template' },
      { status: 500 },
    )
  }
}
