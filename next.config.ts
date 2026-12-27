import type { NextConfig } from "next";
import { TOOL_REDIRECTS } from "./src/config/toolRedirects";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: false,
  async redirects() {
    return TOOL_REDIRECTS;
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
