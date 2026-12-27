import { getTranslations } from "@/utils/i18n/server";
import Link from "next/link";
import PosterCard from "@/components/posterCard";
import Poster from "@/components/poster";
import RowSection from "@/components/rowSection";

type ShowRowProps = {
  title: string;
  shows: { show_id: number; name: string; img_vertical: string | null }[];
  seeAllHref: string;
  /** Old-web link style for "See all": [See all], in the accent colour. */
  bracketed?: boolean;
};

/** A titled row of posters that scrolls sideways. */
export default async function ShowRow({ title, shows, seeAllHref, bracketed = false }: ShowRowProps) {
  const t = await getTranslations();
  if (shows.length === 0) return null;

  return (
    <RowSection title={title} action={<Link href={seeAllHref} aria-label={t("See all: {0}", title)} className={`shrink-0 text-sm ${bracketed ? "text-accent underline-offset-4 hover:underline" : "text-foreground/60 transition-colors hover:text-foreground"}`}>{bracketed ? `[${t("See all")}]` : t("See all")}</Link>}>
      {shows.map((show) => (
        <li key={show.show_id} className="w-32 shrink-0 snap-start sm:w-44">
          <PosterCard show={show} className="relative block aspect-2/3 overflow-hidden rounded-xl before:pointer-events-none before:absolute before:inset-0 before:rounded-xl before:ring-2 before:ring-inset before:ring-white/10 hover:before:ring-white/20 before:transition-shadow focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
            <Poster src={show.img_vertical} name={show.name} width={176} height={264} sizes="(min-width: 640px) 176px, 128px" className="h-full w-full object-cover" />
          </PosterCard>
        </li>
      ))}
    </RowSection>
  );
}
