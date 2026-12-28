import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Photos may be up to 8 MB (see lib/bridge/actions.ts); the default is 1 MB.
    serverActions: { bodySizeLimit: '9mb' },
  },
};

export default nextConfig;
