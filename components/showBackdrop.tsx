"use client";
import { useState } from "react";
import Image from "next/image";

/**
 * A show's wide image, very dark, behind the top of its page. It fades in once loaded instead of popping in.
 * Low priority, so it never holds up the poster, and half width is sharp enough this dark.
 */
export default function ShowBackdrop({ src }: { src: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    // Starts behind the nav.
    <div aria-hidden="true" className={`film-still pointer-events-none absolute inset-x-0 -top-14 -z-10 h-[130svh] overflow-hidden transition-opacity duration-1000 ease-out motion-reduce:transition-none ${loaded ? "" : "opacity-0"}`}>
      <Image src={src} alt="" fill sizes="50vw" loading="eager" fetchPriority="low" onLoad={() => setLoaded(true)} className="object-cover object-[50%_25%]" />
      {/* TWEAK: the angle, how black it is (0 to 1), and where it is fully dark. It must be fully dark before the bottom left corner, about 58%. */}
      <div className="absolute inset-0 z-2 bg-linear-[160deg,rgb(10_10_10/0.76),rgb(10_10_10/0.88)_30%,var(--background)_56%]" />
    </div>
  );
}
