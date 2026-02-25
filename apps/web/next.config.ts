import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  transpilePackages: ['@dnm/kernel', '@dnm/module-compliance'],
  experimental: {
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },
}

export default nextConfig
