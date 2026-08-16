import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",
  experimental: {
    serverActions: {
      bodySizeLimit: '200mb',
    },
  },
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
