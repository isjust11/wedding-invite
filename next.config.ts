import path from "node:path";
import type { NextConfig } from "next";
import templatePackages from "./components/base/template-packages.generated.json";

const effectsRoot = path.resolve(__dirname, "../effects");

const nextConfig: NextConfig = {
  transpilePackages: [...templatePackages, "@eventlab/effects"],
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "@eventlab/effects$": path.join(effectsRoot, "src/index.ts"),
      "@eventlab/effects/catalog": path.join(effectsRoot, "src/catalog.ts"),
    };
    return config;
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
};

export default nextConfig;
