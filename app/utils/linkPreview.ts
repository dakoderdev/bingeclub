const SITE_IMAGE = "/opengraph-image.jpg";

/**
 * What chat apps show for a shared link. They don't say what language they want, so titles are best kept to names.
 * Without a picture it uses the site's own.
 */
export function linkPreview({ title, description, image, square = false }: { title: string; description?: string; image: string | null; /** The picture is a small square, like a profile picture. */ square?: boolean }) {
  // WhatsApp leaves out pictures that are too heavy.
  const url = image?.replace("/original/", "/w1280/") ?? SITE_IMAGE;
  const card = image !== null && square ? "summary" as const : "summary_large_image" as const;
  return { openGraph: { siteName: "Bingeclub", title, description, images: [url] }, twitter: { card } };
}
