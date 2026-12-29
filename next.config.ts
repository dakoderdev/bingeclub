import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets a phone on the home network run the dev server's scripts.
  allowedDevOrigins: ["192.168.*.*"],
  // Without this the browser asks Vercel about these files on every use. A changed file can take a day to show.
  async headers() {
    return [{ source: "/:file(.*\\.(?:svg|png|jpg))", headers: [{ key: "Cache-Control", value: "public, max-age=86400" }] }];
  },
  images: {
    // Images skip Vercel's resizer; see the loader.
    loader: "custom",
    loaderFile: "./app/utils/imageLoader.ts",
    // The widths TMDB keeps, so the size the browser asks for isn't rounded up a second time.
    deviceSizes: [342, 500, 780, 1280],
    imageSizes: [92, 154, 185],
  },
};

export default nextConfig;
