// Magic-link delivery for Better Auth sign-in (plan §7 Phase 0).
//
// Phase 0 ships no email provider: the console provider prints the link for
// local development, and any other configured provider fails loudly instead
// of silently dropping authentication emails. Wire a real provider here
// before production sign-in is enabled.

export interface MagicLinkData {
  email: string
  url: string
  token: string
  metadata?: Record<string, unknown>
}

export async function sendMagicLink({ email, url }: MagicLinkData): Promise<void> {
  const provider = process.env.EMAIL_PROVIDER ?? 'console'
  if (provider === 'console') {
    console.log(`[auth] Magic link for ${email}: ${url}`)
    return
  }
  throw new Error(
    `EMAIL_PROVIDER "${provider}" is not wired for magic links. ` +
      'Set EMAIL_PROVIDER=console for local development, or implement the ' +
      'provider in src/lib/auth/magic-link.ts before enabling sign-in.',
  )
}
