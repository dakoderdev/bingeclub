import { count } from "drizzle-orm";
import { database } from "@/utils/db";
import { shows } from "@/utils/db/schema";

/** Confirms the app can reach the database and read its tables. */
export async function GET() {
  try {
    const [row] = await database().select({ shows: count() }).from(shows);
    return Response.json({ ok: true, shows: row.shows });
  } catch (error) {
    console.error("database health:", error);
    return Response.json({ ok: false }, { status: 503 });
  }
}
