import { createClient } from "@/utils/supabase/client";

/** Browser-side sign-in, sign-up and session helpers. */

const client = () => createClient();

/** Returns an error message, or null on success. */
export async function signInWithPassword(email: string, password: string) {
  const { error } = await client().auth.signInWithPassword({ email, password });
  return error?.message ?? null;
}

/** Returns an error message, or null on success. */
export async function signUp(username: string, email: string, password: string) {
  const { error } = await client().auth.signUp({
    email,
    password,
    options: { data: { username }, emailRedirectTo: window.location.origin },
  });
  return error?.message ?? null;
}

export async function signInWithGoogle() {
  await client().auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } });
}

export async function signOut() {
  await client().auth.signOut();
}

export async function hasSession() {
  const { data } = await client().auth.getSession();
  return data.session !== null;
}

export type Account = { userId: string; profilePicture: string | null };

/** Calls back with the signed-in account (or null) now and on every sign-in or sign-out. Returns a function that stops watching. */
export function watchAccount(onChange: (account: Account | null) => void) {
  const supabase = client();
  let active = true;

  async function load(userId: string | null) {
    if (!userId) {
      if (active) onChange(null);
      return;
    }
    const { data } = await supabase.from("users").select("profile_picture").eq("user_id", userId).single();
    if (active) onChange({ userId, profilePicture: data?.profile_picture ?? null });
  }

  void supabase.auth.getUser().then(({ data: { user }, error }) => load(user && !error ? user.id : null));

  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    // Supabase advises against awaiting other calls inside this callback, so defer them.
    setTimeout(() => void load(session?.user.id ?? null), 0);
  });

  return () => {
    active = false;
    data.subscription.unsubscribe();
  };
}
