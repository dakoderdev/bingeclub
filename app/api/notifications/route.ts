import { getCurrentUser } from "@/utils/data/db";
import { getNotifications } from "@/utils/data/notifications";

const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401, headers });
  return Response.json(await getNotifications(user.id), { headers });
}
