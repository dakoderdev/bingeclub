import { cache } from "react";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

/** Server-side database client for the current request. */
export async function db() {
  return createClient(await cookies());
}

/** The signed-in user for this request, or null. */
export const getCurrentUser = cache(async () => {
  const supabase = await db();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});
