import { cache } from "react";
import { db } from "./db";

type GetReviews = {
  isComment: boolean;
  limit: number;
  uniquePerUser?: boolean;
};

/** Newest reviews across all shows. */
export const getReviews = cache(async ({ isComment, limit, uniquePerUser = false }: GetReviews) => {
  const supabase = await db();

  const query = supabase
    .from("reviews")
    .select("id, show_id, user_id, rating, comment, users(username, profile_picture), shows(name)")
    .order("created_at", { ascending: false })
    .limit(uniquePerUser ? limit * 4 : limit);

  const { data } = isComment ? await query.filter("comment", "not.is", null) : await query;

  if (!data || !uniquePerUser) return data || [];

  const seenUserIds = new Set<string>();
  return data
    .filter((review) => {
      if (seenUserIds.has(review.user_id)) return false;
      seenUserIds.add(review.user_id);
      return true;
    })
    .slice(0, limit);
});

/** The few newest reviews shown on a show's page. */
export async function getShowReviewsPreview(showId: number) {
  const supabase = await db();
  const { data } = await supabase.from("reviews").select("id, rating, comment, users(username, profile_picture)").eq("show_id", showId).limit(4).order("created_at", { ascending: false });
  return data ?? [];
}

/** Every written review of a show, newest first. */
export async function getShowReviews(showId: number) {
  const supabase = await db();
  const { data } = await supabase.from("reviews").select("id, rating, comment, created_at, users(username, profile_picture)").eq("show_id", showId).filter("comment", "not.is", null).order("created_at", { ascending: false });
  return data ?? [];
}

export async function getReviewById(id: number) {
  const supabase = await db();
  const { data } = await supabase
    .from("reviews")
    .select(
      `
    id,
    rating,
    comment,
    created_at,
    users:user_id (
      username,
      profile_picture
    ),
    shows:show_id (
      show_id,
      name,
      img_vertical,
      release_year
    )
  `,
    )
    .eq("id", id)
    .single();
  return data;
}
