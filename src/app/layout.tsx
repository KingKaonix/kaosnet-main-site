import type { Viewport } from 'next'
import { Montserrat } from 'next/font/google'

import './globals.css'
import './luminary.css'
import { LuminaryNavigation } from '@/components/luminary/Navigation'
import { createMetadata } from '@/lib/metadata'
import { ChatWidget } from '@/components/chat-widget'

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
})

export const metadata = createMetadata({})

export function generateViewport(): Viewport {
  return {
    viewportFit: 'cover',
    themeColor: [
      { media: '(prefers-color-scheme: light)', color: '#0F1115' },
      { media: '(prefers-color-scheme: dark)', color: '#0F1115' },
    ],
  }
}

export const dynamic = 'error'

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${montserrat.variable} antialiased`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="font-sans">
        {/* Luminary Background Elements */}
        <svg className="luminary-grain" width="100%" height="100%" aria-hidden="true">
          <filter id="n">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.65"
              numOctaves="5"
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#n)" />
        </svg>
        <div className="luminary-atmosphere" aria-hidden="true" />

        {/* Skip to main content */}
        <a
          href="#main"
          className="bg-base-deep ring-slate-warm sr-only rounded-md px-3 py-2 text-sm font-medium shadow-md ring-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
        >
          Skip To Content
        </a>

        <LuminaryNavigation />
        <main id="main">{children}</main>
        <ChatWidget />

        {/* Vercel Analytics - only in production */}
        {process.env.VERCEL_ENV === 'production' && process.env.ENABLE_VERCEL_ANALYTICS === 'true'
          ? // Analytics would be imported here if enabled
            null
          : null}
      </body>
    </html>
  )
}
