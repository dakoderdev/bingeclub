import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets a phone on the home network run the dev server's scripts.
  allowedDevOrigins: ["192.168.*.*"],
  images: {
    // Images skip Vercel's resizer; see the loader.
    loader: "custom",
    loaderFile: "./app/utils/imageLoader.ts",
  },
};

export default nextConfig;
