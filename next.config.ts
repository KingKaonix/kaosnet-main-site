import type { NextConfig } from 'next'

import { responseHeaders } from '@/lib/headers'
import { isIndexable } from '@/lib/site-url'

const nextConfig: NextConfig = {
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
  experimental: {
    workerThreads: false,
    cpus: 1,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  async headers() {
    return [{ source: '/:path*', headers: responseHeaders({ indexable: isIndexable() }) }]
  },
}

export default nextConfig
