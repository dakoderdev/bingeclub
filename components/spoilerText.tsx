"use client";
import { useTranslations } from "@/utils/i18n/client";

import { useState } from "react";

export default function SpoilerText({ text, containsSpoilers, className }: { text: string | null; containsSpoilers: boolean; className: string }) {
  const t = useTranslations();
  const [revealed, setRevealed] = useState(false);

  if (containsSpoilers && !revealed) {
    return <p className="relative z-10 font-serif italic text-white/50">{t("This review contains spoilers.")} <button type="button" aria-label={t("Reveal review: The truth is out there")} onClick={() => setRevealed(true)} className="cursor-pointer text-white/85 hover:text-white focus-visible:outline focus-visible:outline-2">{t("The truth is out there.")}</button></p>;
  }
  return <p className={className}>{text}</p>;
}
