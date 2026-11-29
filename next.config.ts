import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '30mb', // Verhoogt de limiet van 1MB naar 30MB
    },
  },
  cacheComponents: true,
};



export default nextConfig;
