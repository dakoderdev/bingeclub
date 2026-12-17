import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseAnonKey, getSupabaseUrl } from "./env";
import type { Database } from "@/database.types";

export const createClient = () =>
  createBrowserClient<Database>(getSupabaseUrl(), getSupabaseAnonKey());
