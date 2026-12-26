import type { NextConfig } from "next";
import templatePackages from "./components/base/template-packages.generated.json";

const nextConfig: NextConfig = {
  transpilePackages: [...templatePackages, "@eventlab/effects"],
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
