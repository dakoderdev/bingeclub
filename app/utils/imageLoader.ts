"use client";

/**
 * Picks an image size without Vercel's resizer, whose monthly quota stops serving images once it's used up.
 * TMDB keeps several widths of every image; anything else is served as it is.
 */
const TMDB_WIDTHS = [92, 154, 185, 342, 500, 780, 1280];

export default function imageLoader({ src, width }: { src: string; width: number }) {
  if (src.startsWith("https://image.tmdb.org/t/p/")) {
    const size = TMDB_WIDTHS.find((candidate) => candidate >= width) ?? 1280;
    return src.replace(/\/t\/p\/[^/]+\//, `/t/p/w${size.toString()}/`);
  }
  // The width changes nothing here, but Next expects each size to have its own address.
  return `${src}${src.includes("?") ? "&" : "?"}w=${width.toString()}`;
}
