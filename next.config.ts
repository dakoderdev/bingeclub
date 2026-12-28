import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Images skip Vercel's resizer; see the loader.
    loader: "custom",
    loaderFile: "./app/utils/imageLoader.ts",
  },
};

export default nextConfig;
