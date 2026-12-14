import type { NextConfig } from 'next'
import path from 'path'

import { responseHeaders } from '@/lib/headers'
import { isIndexable } from '@/lib/site-url'

const nextConfig: NextConfig = {
  transpilePackages: ['@tailwindcss/postcss', '@tailwindcss/node', 'tailwindcss', 'magic-string'],
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  webpack(config) {
    config.resolve.alias['@'] = path.join(process.cwd(), 'src')
    return config
  },
  async headers() {
    return [{ source: '/:path*', headers: responseHeaders({ indexable: isIndexable() }) }]
  },
}

export default nextConfig
