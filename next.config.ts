import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // Allow cross-origin requests from sandbox proxy domains (hostname matching, no protocol)
  allowedDevOrigins: [
    "*.space-z.ai",
    "space-z.ai",
    "*.z-ai.cn",
    "z-ai.cn",
  ],
};

export default nextConfig;
