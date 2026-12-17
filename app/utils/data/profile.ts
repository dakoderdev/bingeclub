import { cache } from "react";
import { db, getCurrentUser } from "./db";

export const getProfileData = cache(async (userId: string) => {
  const supabase = await db();
  const viewer = await getCurrentUser();

  const [profileRes, interactionsRes, reviewsRes] = await Promise.all([
    supabase.from("users").select("username, profile_picture, created_at").eq("user_id", userId).single(),
    supabase
      .from("show_interaction")
      .select("saved, watched, liked, created_at, shows(show_id, name, img_vertical)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("reviews")
      .select("id, rating, comment, created_at, shows(show_id, name, img_vertical)")
      .eq("user_id", userId)
      .filter("comment", "not.is", null)
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  return {
    viewerId: viewer?.id ?? null,
    profile: profileRes.data,
    interactions: interactionsRes.data ?? [],
    reviews: reviewsRes.data ?? [],
  };
});
