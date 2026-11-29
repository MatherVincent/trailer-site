import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '50mb', // Verhoogt de limiet van 1MB naar 50MB
    },
  },
  cacheComponents: true,
};



export default nextConfig;
