import type { NextConfig } from "next";
import templatePackages from "./components/base/template-packages.generated.json";

const nextConfig: NextConfig = {
  // Templates ship TS source; effects does too — both must be transpiled by Next.
  transpilePackages: [...templatePackages, '@eventlab/effects'],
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
