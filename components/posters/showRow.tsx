import { getTranslations } from "@/utils/i18n/server";
import Link from "next/link";
import PosterCard from "@/components/posters/posterCard";
import Poster from "@/components/posters/poster";
import { PROFILE_GUTTER, ROW_GUTTER } from "@/components/ui/rowGutter";
import RowSection from "@/components/ui/rowSection";
import { StarDisplay } from "@/components/ui/stars";

type ShowRowProps = {
  title: string;
  shows: { show_id: number; name: string; img_vertical: string | null }[];
  seeAllHref?: string;
  /** Shown beside the title. */
  count?: number;
  /** Old-web link style for "See all": [See all], in the accent colour. */
  bracketed?: boolean;
  /** The profile owner's rating of each show, in half stars, put under its poster. */
  ratings?: Map<number, number>;
  /** Said in place of the posters when there are none; without it the row is left out. */
  empty?: string;
  /** Sits in the profile's narrow column. */
  inColumn?: boolean;
};

/** A titled row of posters that scrolls sideways. */
export default async function ShowRow({ title, shows, seeAllHref, count, bracketed = false, ratings, empty, inColumn = false }: ShowRowProps) {
  const t = await getTranslations();
  if (shows.length === 0) {
    return empty === undefined ? null : <RowSection inColumn={inColumn} title={title} empty={<p className={`text-sm text-white/55 ${inColumn ? PROFILE_GUTTER : ROW_GUTTER}`}>{empty}</p>} />;
  }

  return (
    <RowSection arrowBand={ratings ? "bottom-6" : undefined} inColumn={inColumn} title={title} count={count} action={seeAllHref !== undefined && <Link href={seeAllHref} aria-label={t("See all: {0}", title)} className={`shrink-0 text-sm ${bracketed ? "text-accent underline-offset-4 hover:underline" : "text-foreground/60 transition-colors hover:text-foreground"}`}>{bracketed ? `[${t("See all")}]` : t("See all")}</Link>}>
      {shows.map((show) => (
        <li key={show.show_id} className="w-32 shrink-0 snap-start sm:w-44">
          <PosterCard show={show} className="relative block aspect-2/3 overflow-hidden rounded-xl before:pointer-events-none before:absolute before:inset-0 before:rounded-xl before:ring-2 before:ring-inset before:ring-white/10 hover:before:ring-white/20 before:transition-shadow focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
            <Poster src={show.img_vertical} name={show.name} width={176} height={264} sizes="(min-width: 640px) 176px, 128px" className="h-full w-full object-cover" />
          </PosterCard>
          {ratings && <div className="mt-2 h-4">{(ratings.get(show.show_id) ?? 0) > 0 && <StarDisplay rating={ratings.get(show.show_id) ?? 0} starClassName="size-4" />}</div>}
        </li>
      ))}
    </RowSection>
  );
}
