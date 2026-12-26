"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { database } from "../db";
import { avatars, profiles } from "../db/schema";
import type { ActionResult } from "./actions";
import { ensureProfile, getCurrentUser } from "./db";

/** The browser sends a 256px JPEG, far smaller than this. */
const MAX_BYTES = 200_000;

/** Sets the signed-in user's profile picture from the "avatar" field. */
export async function saveAvatar(form: FormData): Promise<ActionResult> {
  const file = form.get("avatar");
  if (!(file instanceof File) || file.size > MAX_BYTES) return { ok: false, reason: "invalid" };
  const bytes = Buffer.from(await file.arrayBuffer());
  // It is served back as a JPEG, so it has to be one.
  if (bytes.subarray(0, 3).toString("hex") !== "ffd8ff") return { ok: false, reason: "invalid" };
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "signed-out" };
  await ensureProfile(user);

  const data = bytes.toString("base64");
  // The number changes the address, so browsers don't keep showing the old picture.
  const avatarUrl = `/api/avatar/${encodeURIComponent(user.id)}/${Date.now().toString()}`;
  await database().transaction(async (tx) => {
    await tx.insert(avatars).values({ userId: user.id, data }).onConflictDoUpdate({ target: avatars.userId, set: { data } });
    await tx.update(profiles).set({ avatarUrl }).where(eq(profiles.userId, user.id));
  });
  // The home page shows pictures on reviews and is cached.
  revalidatePath("/");
  return { ok: true };
}
