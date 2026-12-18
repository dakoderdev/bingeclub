/** Genres people can browse by. Ids are TMDB's; slugs are used in URLs. */
export const GENRES = [
  { id: 18, slug: "drama", name: "Drama" },
  { id: 35, slug: "comedy", name: "Comedy" },
  { id: 80, slug: "crime", name: "Crime" },
  { id: 10765, slug: "sci-fi-fantasy", name: "Sci-Fi & Fantasy" },
  { id: 9648, slug: "mystery", name: "Mystery" },
  { id: 16, slug: "animation", name: "Animation" },
] as const;

/** Every genre with a browse page. GENRES alone get a row on /shows. */
export const BROWSABLE_GENRES = [
  ...GENRES,
  { id: 10759, slug: "action-adventure", name: "Action & Adventure" },
  { id: 10751, slug: "family", name: "Family" },
  { id: 10768, slug: "war-politics", name: "War & Politics" },
  { id: 37, slug: "western", name: "Western" },
] as const;

export type Genre = (typeof GENRES)[number];
