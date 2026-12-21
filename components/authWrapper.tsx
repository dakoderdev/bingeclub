import Image from "next/image";
import { connection } from "next/server";
import { dailyBackdrop } from "@/utils/data/backdrop";

// Shown if TMDB can't be reached, so signing in never depends on it.
const FALLBACK = { name: "Severance", year: "2022", src: "/authImages/severance.jpg" };

export default async function AuthWrapper({children, page}: {children: React.ReactNode; page: "login" | "signup"}) {
    // Look up today's image on each visit, not once at build time.
    await connection();
    const backdrop = (await dailyBackdrop(page)) ?? FALLBACK;

    return(
        <section className="relative -mt-14 grid md:grid-cols-2 w-full min-h-dvh">
            <div className="flex justify-center items-center w-full px-8 py-16">
                {children}
            </div>
            {/* The image fills its cell, so its own height never stretches the section into the footer. */}
            <figure className="relative hidden md:block">
                <Image className="object-cover object-center opacity-70" src={backdrop.src} alt="" fill sizes="90vw"/>
                <figcaption className="absolute inset-x-0 bottom-0 text-center bg-linear-to-t from-black/30 to-transparent px-6 pt-16 pb-5 text-sm italic text-neutral-200/30"><strong className="text-lg font-normal">{backdrop.name}</strong> - {backdrop.year}</figcaption>
            </figure>
        </section>
    );
}
