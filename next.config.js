/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  turbopack: {
    root: __dirname,
  },
  images: {
    // Allow Worker gateway + common product image hosts.
    // Be strict — add hostnames only as needed.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "asean-marketplace-gateway.system-a59.workers.dev",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "*.workers.dev",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "*.r2.cloudflarestorage.com",
        pathname: "/**",
      },
    ],
    // Modern formats first; Next.js will negotiate via Accept header.
    formats: ["image/avif", "image/webp"],
    // Sensible default device sizes for ASEAN mobile-first market.
    deviceSizes: [360, 414, 640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256],
    // 7 days minimum cache TTL for optimized variants.
    minimumCacheTTL: 60 * 60 * 24 * 7,
  },
};

module.exports = nextConfig;
