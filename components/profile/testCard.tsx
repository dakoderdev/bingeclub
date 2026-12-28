import type { ReactNode } from "react";
import Image from "next/image";

/** What a profile with nothing logged shows in place of its sections: a TV test card with a subtitle. */
export default function TestCard({ children }: { children: ReactNode }) {
  return (
    <div className="film-still relative h-72 overflow-hidden rounded-xl sm:h-96">
      {/* Stretched, not cropped, so every strip of the card stays in view. */}
      <Image src="/test-card.png" alt="" fill sizes="(min-width: 1288px) 1152px, 100vw" className="object-fill" />
      <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/90 via-black/35 to-black/20" />
      <p className="subtitle absolute inset-x-0 bottom-0 z-10 px-6 pb-8 text-center text-lg text-balance text-white sm:pb-10 sm:text-2xl">
        {children} <Image src="/emoticons/sweat.png" alt="" width={28} height={28} className="inline-block size-6 align-[-0.3em] sm:size-7 sm:align-[-0.15em]" />
      </p>
    </div>
  );
}
