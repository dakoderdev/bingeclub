export const SITE_URL = "https://thebingeclub.vercel.app";

/** On every page. WhatsApp only promises its large preview when the address is there; "./" becomes the page's own. */
export const SITE_PREVIEW = { siteName: "Bingeclub", type: "website", url: "./" } as const;

const SITE_IMAGE = "/opengraph-image.jpg";

/** A show's still with the logo and its name on it, or its poster when it has no still. */
export const showImage = (showId: number, still: string | null, poster: string | null) => (still ? `/api/share/${showId.toString()}` : poster);

/**
 * What chat apps show for a shared link. They don't say what language they want, so titles are best kept to names.
 * Without a picture it uses the site's own.
 */
export function linkPreview({ title, description, image, square = false }: { title: string; description?: string; image: string | null; /** The picture is a small square, like a profile picture. */ square?: boolean }) {
  // WhatsApp leaves out pictures that are too heavy.
  const url = image?.replace("/original/", "/w1280/") ?? SITE_IMAGE;
  const card = image !== null && square ? "summary" as const : "summary_large_image" as const;
  return { openGraph: { ...SITE_PREVIEW, title, description, images: [url] }, twitter: { card } };
}
