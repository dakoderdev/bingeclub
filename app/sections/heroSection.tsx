"use client";
import { useTranslations } from "@/utils/i18n/client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAccount } from "@/utils/auth/client";
import PosterCard from "@/components/posters/posterCard";
import Poster from "@/components/posters/poster";
import { ROW_GUTTER } from "@/components/ui/rowGutter";

interface HeroSectionProps {
  randomShows: Array<{ show_id: number; name: string; img_vertical: string | null }>;
  /** A wide image of the middle card's show, or null when it has none. */
  still: string | null;
}

const HERO_PHRASES = ["Keep track of shows you've watched", "Save the shows that you want to see", "Check in and interact with your friends"] as const;
const PHRASE_MS = 8000;

const CARD = "w-56 h-84 md:w-64 md:h-96 bg-neutral-900 overflow-hidden shadow-md shadow-black/30 rounded-2xl before:inset-0 before:absolute before:pointer-events-none before:ring-2 before:ring-inset before:ring-white/10 before:rounded-2xl sm:hover:-translate-y-2 delay-75 transition-transform";
const SIDE_CARD = `${CARD} z-30 absolute top-12 pointer-events-none sm:pointer-events-auto`;
/** Left, middle, right. The side cards spread with the screen, up to a point, so they always stay tucked behind the middle one. */
const CARDS = [
  `${SIDE_CARD} left-1/3 sm:left-[calc(50%-min(30%-4rem,8.25rem))] -translate-x-1/3 sm:-translate-x-1/2 -rotate-3`,
  `${CARD} z-40 relative block mx-auto top-4`,
  `${SIDE_CARD} right-1/3 sm:right-[calc(50%-min(30%-4rem,8.25rem))] translate-x-1/3 sm:translate-x-1/2 rotate-3`,
];

export default function HeroSection({ randomShows, still }: HeroSectionProps) {
  const t = useTranslations();
  const [phrase, setPhrase] = useState(0);
  const getStartedLink = useAccount() ? "/shows" : "/auth/signup";

  useEffect(() => {
    // eslint-disable-next-line no-restricted-syntax -- only changes the words on screen, no requests
    const id = setInterval(() => { setPhrase((current) => (current + 1) % HERO_PHRASES.length); }, PHRASE_MS);
    return () => { clearInterval(id); };
  }, []);

  return (
    <header className={`relative isolate -mt-14 grid w-full gap-y-10 overflow-clip pt-24 lg:grid-cols-2 lg:pt-28 ${ROW_GUTTER}`}>
      {still && (
        <div aria-hidden="true" className="film-still absolute inset-x-0 top-0 bottom-10 -z-10 overflow-hidden bg-background">
          {/* TWEAK: brightness is how dark the still is. Its box stops short of the cards (bottom-10), so their fade reads apart from its own. */}
          <Image src={still} alt="" fill sizes="100vw" loading="eager" fetchPriority="high" className="object-cover object-[50%_25%] brightness-[0.42] saturate-[0.85]" />
          <div className="absolute inset-0 z-2 bg-linear-to-t from-background via-background/20 via-50% to-transparent" />
        </div>
      )}
      <div className="flex flex-col items-center gap-6 self-center sm:items-start lg:pb-12">
        {/* Every phrase shares one grid cell, so the button stays put when a longer one comes up. */}
        <h1 className="grid items-end text-center text-5xl font-semibold tracking-tighter text-balance sm:text-start sm:text-6xl">
          {HERO_PHRASES.map((text, i) => (
            <span key={text} aria-hidden={i !== phrase} className={`col-start-1 row-start-1 transition-[opacity,translate] duration-500 ease-out motion-reduce:transition-none ${i === phrase ? "opacity-100 delay-500" : "translate-y-1 opacity-0"}`}>
              {t(text)}
            </span>
          ))}
        </h1>
        <Link href={getStartedLink} className="rounded-full bg-solid px-6 py-3 font-medium text-black transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
          {t("Get Started")}
        </Link>
      </div>
      {/* Shorter than the cards, so their bottoms never show, even when one lifts on hover. The cards dim gently, so they stay in front of the still, then vanish at the very edge. TWEAK: the ellipse size and position (34rem 60%, 40%+5px) shape the fade; the 0.5 is how strong the cards stay near the edge. */}
      <div className="relative h-82 mask-[radial-gradient(34rem_60%_at_50%_calc(40%+5px),black_70%,rgb(0_0_0/0.5)_85%,transparent)] md:h-94">
        {randomShows.slice(0, CARDS.length).map((show, i) => (
          <PosterCard key={show.show_id} actions={false} show={show} className={CARDS[i]}>
            <Poster loading="eager" fetchPriority="low" src={show.img_vertical} name={show.name} width={256} height={384} sizes="256px" className="w-full h-full object-cover" />
          </PosterCard>
        ))}
      </div>
    </header>
  );
}
