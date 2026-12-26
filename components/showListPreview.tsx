import { getTranslations } from "@/utils/i18n/server";
import Link from "next/link";
import PosterCard from "@/components/posterCard";
import Poster from "@/components/poster";

type ShowListProps = {
  popularShows: { show_id: number; name: string; img_vertical: string | null }[] | null;
};

export default async function ShowListPreview({ popularShows }: ShowListProps) {
  const t = await getTranslations();
  return (
    <section className="relative w-full px-0 py-2 mb-6 sm:px-17 bg-background">
      <div className="flex flex-col gap-4 px-4 sm:px-0 pb-4">
        <h2 className="text-6xl tracking-tighter text-foreground/90 font-semibold"><strong className="gradient-text bg-clip-text text-white/70 font-semibold">{t("Popular shows")}</strong> {t("this week")}</h2>
        <div className="w-full grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(256px,1fr))] min-[92rem]:grid-cols-5 gap-3 max-[92rem]:[&>*:nth-child(5)]:hidden">
          {popularShows?.map((show, index) => (
            <PosterCard key={show.show_id} show={show} className="relative cursor-pointer w-full aspect-2/3 shadow-md shadow-black/30 rounded-2xl overflow-hidden before:inset-0 before:absolute before:pointer-events-none before:ring-2 before:ring-inset before:ring-white/10 before:rounded-2xl">
              <Poster priority={index < 4} src={show.img_vertical} width={256} height={384} sizes="(min-width: 1472px) 20vw, 256px" name={show.name} className="object-cover w-full h-full" />
            </PosterCard>
          ))}
        </div>
        <Link href="/shows/all?popular=this-week" className="self-center px-6 py-3 bg-solid rounded-full text-black">{t("View All")}</Link>
      </div>
    </section>
  );
}

