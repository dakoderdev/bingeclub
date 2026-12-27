"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { database } from "../db";
import { profileBanners } from "../db/schema";
import type { ActionResult } from "./actions";
import { ensureShow } from "./catalog";
import { ensureProfile, getCurrentUser } from "./db";
import { getShowStill } from "./stills";
import { isId } from "./write";

/** Puts a show's image at the top of the signed-in user's profile, or takes it away with null. */
export async function saveBanner(showId: number | null): Promise<ActionResult> {
  if (showId !== null && !isId(showId)) return { ok: false, reason: "invalid" };
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "signed-out" };

  if (showId === null) {
    await database().delete(profileBanners).where(eq(profileBanners.userId, user.id));
  } else {
    // Without an image there would be nothing to show.
    if ((await getShowStill(showId)) === null) return { ok: false, reason: "invalid" };
    await Promise.all([ensureProfile(user), ensureShow(showId)]);
    await database().insert(profileBanners).values({ userId: user.id, showId }).onConflictDoUpdate({ target: profileBanners.userId, set: { showId } });
  }
  revalidatePath(`/profile/${encodeURIComponent(user.id)}`);
  return { ok: true };
}
