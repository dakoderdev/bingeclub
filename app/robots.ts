import type { MetadataRoute } from "next";

/** Keeps search engines off addresses with endless variations, since every visit counts against Vercel's quota. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        // Link previews use these two; the longer rule wins over /api/.
        allow: ["/", "/api/share/", "/api/avatar/"],
        // "/shows/*?" is every filter, search, page and season of a show address.
        disallow: ["/api/", "/auth/", "/welcome", "/shows/*?"],
      },
      // These only open links people share, to show a preview.
      { userAgent: ["facebookexternalhit", "Twitterbot"], allow: "/" },
    ],
  };
}
