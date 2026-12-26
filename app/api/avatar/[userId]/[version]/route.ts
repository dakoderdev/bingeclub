import { eq } from "drizzle-orm";
import { database } from "@/utils/db";
import { avatars } from "@/utils/db/schema";

/** An uploaded profile picture. Each upload gets a new version in the address, so it can be cached for good. */
export async function GET(_request: Request, { params }: { params: Promise<{ userId: string; version: string }> }) {
  const { userId } = await params;
  const row = (await database().select({ data: avatars.data }).from(avatars).where(eq(avatars.userId, userId))).at(0);
  if (!row) return new Response(null, { status: 404 });
  return new Response(Buffer.from(row.data, "base64"), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
