/** Genres people can browse by. Ids are TMDB's; slugs are used in URLs. */
export const GENRES = [
  { id: 18, slug: "drama", name: "Drama" },
  { id: 35, slug: "comedy", name: "Comedy" },
  { id: 80, slug: "crime", name: "Crime" },
  { id: 10765, slug: "sci-fi-fantasy", name: "Sci-Fi & Fantasy" },
  { id: 9648, slug: "mystery", name: "Mystery" },
  { id: 16, slug: "animation", name: "Animation" },
] as const;

export type Genre = (typeof GENRES)[number];
