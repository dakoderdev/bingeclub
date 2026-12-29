import { getTranslations } from "@/utils/i18n/server";
import Link from "next/link";

type ReviewTabsProps = {
  seasons: number[];
  /** A season number, "show" for the whole show, or null for everything. */
  scope: string | null;
  counts: Map<string, number>;
  total: number;
  hrefFor: (scope: string | null) => string;
};

const GROUP = "flex shrink-0 gap-1 rounded-2xl bg-neutral-900 p-1";

/** Picks which part of the show to read about: one group for the show, one for its seasons. Parts without reviews are dimmer. */
export default async function ReviewTabs({ seasons, scope, counts, total, hrefFor }: ReviewTabsProps) {
  const t = await getTranslations();
  const tab = (key: string | null, label: string, count: number, name = label) => (
    <Link prefetch={false} key={label} href={hrefFor(key)} scroll={false} title={name} aria-label={`${name}, ${count.toString()}`} aria-current={key === scope ? "page" : undefined} className={`flex h-8 min-w-11 items-center justify-center rounded-xl px-3 text-sm tabular-nums transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${key === scope ? "bg-foreground font-medium text-black" : `hover:bg-white/10 hover:text-white ${count > 0 ? "text-white/90" : "text-white/35"}`}`}>
      {label}
    </Link>
  );
  return (
    <nav aria-label={t("Seasons")} className="no-scrollbar flex min-w-0 gap-2 overflow-x-auto max-sm:-mx-4 max-sm:px-4 sm:flex-wrap">
      <div className={GROUP}>
        {tab(null, t("All"), total)}
        {tab("show", t("Whole show"), counts.get("show") ?? 0)}
      </div>
      {seasons.length > 0 && <div className={`${GROUP} sm:shrink sm:flex-wrap`}>{seasons.map((n) => tab(n.toString(), t("S{0}", n), counts.get(n.toString()) ?? 0, t("Season {0}", n)))}</div>}
    </nav>
  );
}
