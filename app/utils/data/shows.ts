import { cache } from "react";
import { db, getCurrentUser } from "./db";

export const getShows = cache(async (limit: number = 10) => {
  const supabase = await db();
  const { data } = await supabase.from("shows").select("show_id, img_vertical").limit(limit);
  return data ?? [];
});

export const getShowById = cache(async (id: number) => {
  const supabase = await db();
  return supabase.from("shows").select("*").eq("show_id", id).single();
});

export const getTop10Shows = cache(async () => {
  const supabase = await db();
  const { data } = await supabase
    .from("most_watched_shows")
    .select(
      `
    show_id,
    watch_count,
    shows!inner (
      name,
      img_vertical
    )
  `,
    )
    .limit(10);
  return (data ?? []).flatMap((row) => (row.show_id === null ? [] : [{ ...row, show_id: row.show_id }]));
});

/** The most watched shows, in order. */
export async function getPopularShows(limit: number) {
  const supabase = await db();
  const { data: watchedData } = await supabase.from("most_watched_shows").select("show_id, watch_count").order("watch_count", { ascending: false }).limit(limit);
  const topShowIds = watchedData?.flatMap((r) => (r.show_id === null ? [] : [r.show_id])) ?? [];

  const { data: popularShows } = await supabase.from("shows").select("show_id, name, img_vertical").in("show_id", topShowIds);
  return topShowIds.map((id) => popularShows?.find((show) => show.show_id === id)).filter((s): s is NonNullable<typeof s> => s != null);
}

/** Shows, ratings and watch records for the browse page. */
export async function getBrowseData(watchedSince: string | null) {
  const supabase = await db();
  const watched = supabase.from("show_interaction").select("show_id, created_at").eq("watched", true);

  const [{ data: shows }, { data: ratings }, { data: interactions }] = await Promise.all([
    supabase.from("shows").select("show_id, name, img_vertical, release_year").limit(48),
    supabase.from("reviews").select("show_id, rating"),
    watchedSince ? watched.gte("created_at", watchedSince) : watched,
  ]);

  return { shows: shows ?? [], ratings: ratings ?? [], interactions: interactions ?? [] };
}

/** Community counts for a show, plus the signed-in user's own choices and review. */
export async function getShowActivity(showId: number) {
  const supabase = await db();
  const user = await getCurrentUser();
  const countWhere = (column: "saved" | "watched" | "liked") => supabase.from("show_interaction").select("*", { count: "exact", head: true }).eq("show_id", showId).eq(column, true);

  const [saved, watched, liked, interaction, review, average] = await Promise.all([
    countWhere("saved"),
    countWhere("watched"),
    countWhere("liked"),
    user ? supabase.from("show_interaction").select("saved, watched, liked").eq("show_id", showId).eq("user_id", user.id).single() : Promise.resolve({ data: null }),
    user ? supabase.from("reviews").select("rating, comment").eq("show_id", showId).eq("user_id", user.id).single() : Promise.resolve({ data: null }),
    supabase.from("show_avg_ratings").select("avg_rating").eq("show_id", showId).single(),
  ]);

  return {
    counts: { saved: saved.count ?? 0, watched: watched.count ?? 0, liked: liked.count ?? 0 },
    averageRating: average.data?.avg_rating ?? 0,
    choices: {
      saved: interaction.data?.saved ?? false,
      watched: interaction.data?.watched ?? false,
      liked: interaction.data?.liked ?? false,
    },
    review: review.data,
  };
}
