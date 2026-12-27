"use client";
import { useTranslations } from "@/utils/i18n/client";

import { useState } from "react";

export default function SpoilerText({ text, containsSpoilers, className, notice }: {
  text: string | null;
  containsSpoilers: boolean;
  className: string;
  /** Says why the text is hidden when its author didn't mark it as a spoiler. */
  notice?: string;
}) {
  const t = useTranslations();
  const [revealed, setRevealed] = useState(false);

  if (containsSpoilers && !revealed) {
    if (notice) return <p className="relative z-10 text-base text-white/75">{notice} <button type="button" onClick={() => setRevealed(true)} className="text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent">[{t("Read anyway")}]</button></p>;
    return <p className="relative z-10 font-serif italic text-white/50">{t("This review contains spoilers.")} <button type="button" aria-label={t("Reveal review: The truth is out there")} onClick={() => setRevealed(true)} className="cursor-pointer text-white/85 hover:text-white focus-visible:outline focus-visible:outline-2">{t("The truth is out there.")}</button></p>;
  }
  return <p className={className}>{text}</p>;
}
