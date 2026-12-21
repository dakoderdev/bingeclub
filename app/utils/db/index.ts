import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

function createDatabase() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  return drizzle(new Pool({ connectionString, connectionTimeoutMillis: 10_000 }), { schema });
}

// Created on first use (so builds work without a database) and kept across dev reloads.
declare global {
  var bingeclubDb: ReturnType<typeof createDatabase> | undefined;
}

/** Drizzle client for Neon, using the pooled connection. Server only. */
export function database() {
  globalThis.bingeclubDb ??= createDatabase();
  return globalThis.bingeclubDb;
}

export type DbQueries = Pick<ReturnType<typeof database>, "select" | "insert" | "update">;
