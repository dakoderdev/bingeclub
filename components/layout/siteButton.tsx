"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "@/utils/i18n/client";
import { InstagramIcon } from "@/components/ui/icons";

const BUTTON = "flex h-[31px] shrink-0 items-center justify-center bg-solid text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Cycles the white through red, blue and green, like the nav logo's letters. */
function flash(event: React.PointerEvent<HTMLElement>) {
  if (event.pointerType === "touch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const button = event.currentTarget;
  button.getAnimations().forEach((animation) => animation.cancel());
  button.animate({ backgroundColor: ["#ff0000", "#0000ff", "#00ff00", getComputedStyle(button).backgroundColor] }, { duration: 440, easing: "steps(3, end)" });
}

/** The footer's old-web buttons: Instagram, and an 88×31 one that leads home. */
export default function SiteButtons() {
  const t = useTranslations();
  const pathname = usePathname();
  return (
    <div className="flex items-center gap-2">
      <a href="https://www.instagram.com/_thebingeclub" target="_blank" rel="noopener noreferrer" aria-label={t("Bingeclub on Instagram")} onPointerEnter={flash} className={`${BUTTON} w-[31px]`}>
        <InstagramIcon size={18} />
      </a>
      {/* Already home, the link has nowhere to go, so it goes to the top. */}
      <Link href="/" aria-label={`bingeclub, ${t("Home")}`} onPointerEnter={flash} onClick={() => { if (pathname === "/") window.scrollTo({ top: 0 }); }} className={`${BUTTON} w-[88px] gap-1.5 text-[11px] font-semibold`}>
        <svg viewBox="0 0 38 48" fill="currentColor" aria-hidden="true" className="h-4">
          <path d="M27.7 0a10.06 10.06 0 0 1 1.18 20.04A10.06 10.06 0 0 1 27.7 40.08H0V0z" />
          <path d="M23.6 47.5H5.4L9 41h11z" />
        </svg>
        bingeclub
      </Link>
    </div>
  );
}
