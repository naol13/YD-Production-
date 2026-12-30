import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  onDemandEntries: {
    maxInactiveAge: 60 * 60 * 1000,
    pagesBufferLength: 12,
  },
  async headers() {
    const immutableCache = [
      {
        key: "Cache-Control",
        value: "public, max-age=31536000, immutable",
      },
    ];
    return [
      { source: "/fonts/:path*", headers: immutableCache },
      { source: "/images/:path*", headers: immutableCache },
      { source: "/assets/:path*", headers: immutableCache },
      { source: "/portfolio/:path*", headers: immutableCache },
    ];
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.output = config.output || {};
      config.output.chunkLoadTimeout = 180000;
    }
    return config;
  },
};

export default nextConfig;
