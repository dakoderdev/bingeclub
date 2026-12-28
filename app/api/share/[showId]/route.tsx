import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { getShowById } from "@/utils/data/shows";
import { getShowStill } from "@/utils/data/stills";
import { parseId } from "@/utils/show";

const SIZE = { width: 1200, height: 630 };
const HERE = join(process.cwd(), "app/api/share/[showId]");

/** A show's link preview, laid out like the site's own: its still, the logo and its name. */
export async function GET(_request: Request, { params }: { params: Promise<{ showId: string }> }) {
  const show = await getShowById(parseId((await params).showId) ?? 0);
  const still = show && (await getShowStill(show.show_id));
  if (!show || !still) return new Response(null, { status: 404 });

  const [font, wordmark] = await Promise.all([readFile(join(HERE, "Geist-SemiBold.ttf")), readFile(join(HERE, "wordmark.svg"), "base64")]);
  const png = new ImageResponse(
    (
      <div style={{ display: "flex", position: "relative", width: "100%", height: "100%", background: "#0a0a0a", color: "white" }}>
        <img src={still.replace("/original/", "/w1280/")} alt="" {...SIZE} style={{ objectFit: "cover" }} />
        <div style={{ display: "flex", position: "absolute", top: 0, left: 0, ...SIZE, backgroundImage: "linear-gradient(to bottom, rgba(10,10,10,0.55), rgba(10,10,10,0.2) 35%, rgba(10,10,10,0.55) 65%, rgba(10,10,10,0.95))" }} />
        <img src={`data:image/svg+xml;base64,${wordmark}`} alt="" width={204} height={44} style={{ position: "absolute", top: 62, left: 64 }} />
        <div style={{ display: "block", position: "absolute", left: 64, bottom: 72, maxWidth: 900, fontSize: show.name.length > 30 ? 60 : 80, lineHeight: 1.15, letterSpacing: "-0.02em", lineClamp: 3 }}>{show.name}</div>
      </div>
    ),
    { ...SIZE, fonts: [{ name: "Geist", data: font, weight: 600 }] },
  );
  // ImageResponse only makes PNGs, which for a photo are too heavy for WhatsApp.
  const jpeg = await sharp(await png.arrayBuffer()).jpeg({ quality: 82 }).toBuffer();
  return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400, s-maxage=604800" } });
}
