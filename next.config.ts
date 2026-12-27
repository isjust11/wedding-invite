import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";
import templatePackages from "./components/base/template-packages.generated.json";

const effectsRoot = path.resolve(__dirname, "../effects");
const effectsEntry = path.join(effectsRoot, "src/index.ts");
const effectsCatalog = path.join(effectsRoot, "src/catalog.ts");

const nextConfig: NextConfig = {
  transpilePackages: [...templatePackages, "@eventlab/effects"],
  webpack: (config) => {
    // Local monorepo only. Hosting installs @eventlab/effects from GitHub
    // and does not have the sibling ../effects checkout.
    if (fs.existsSync(effectsEntry)) {
      config.resolve.alias = {
        ...config.resolve.alias,
        "@eventlab/effects$": effectsEntry,
        "@eventlab/effects/catalog": effectsCatalog,
      };
    }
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
