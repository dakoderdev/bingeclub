import { PGlite } from "@electric-sql/pglite";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, beforeEach, vi } from "vitest";
import * as schema from "@/utils/db/schema";
import { session, tmdb } from "./fakes";

// The real code runs against a real Postgres, in memory. Only signing in, TMDB and Next's page cache are faked.
vi.mock("@/utils/auth/neonServer", () => ({
  neonAuth: {
    getSession: () => Promise.resolve({ data: session.user && { user: session.user } }),
    listAccounts: () => Promise.resolve({ data: [] }),
  },
}));
vi.mock("next/headers", () => ({
  cookies: () => Promise.resolve({ getAll: () => (session.user ? [{ name: "__Secure-neon-auth.session" }] : []) }),
  headers: () => Promise.resolve(new Headers()),
}));
vi.mock("next/cache", () => ({ refresh: vi.fn(), revalidatePath: vi.fn() }));

const client = new PGlite();
const db = drizzle(client, { schema });

beforeAll(async () => {
  vi.stubEnv("TMDB_TOKEN", "test");
  vi.stubGlobal("fetch", tmdb);
  await migrate(db, { migrationsFolder: "./drizzle" });
  // database() uses this if it's set, so nothing here can reach the live one. Both drivers take the same queries.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
  globalThis.bingeclubDb = db as unknown as typeof globalThis.bingeclubDb;
});

beforeEach(async () => {
  session.user = null;
  await db.execute(sql`truncate profiles, shows cascade`);
});

afterAll(() => client.close());
