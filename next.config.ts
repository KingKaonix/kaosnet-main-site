import type { NextConfig } from 'next'

import { responseHeaders } from '@/lib/headers'
import { isIndexable } from '@/lib/site-url'

const nextConfig: NextConfig = {
  agentRules: false,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  async headers() {
    return [{ source: '/:path*', headers: responseHeaders({ indexable: isIndexable() }) }]
  },
}

export default nextConfig
