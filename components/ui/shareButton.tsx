"use client";
import { Check, Share2 } from "lucide-react";
import { useShare } from "@/components/ui/useShare";
import { useTranslations } from "@/utils/i18n/client";

/** Shares a page of the site. With `label` the word sits beside a smaller icon, and says how it went. Otherwise the message pops up below. */
export default function ShareButton({ path, label = false, className }: { path: string; label?: boolean; className: string }) {
  const t = useTranslations();
  const { shared, share } = useShare();
  const message = shared === "copied" ? t("Link copied") : shared === "failed" ? t("Couldn't share the link. Try again.") : null;
  const Icon = shared === "copied" ? Check : Share2;
  return (
    <div className="relative shrink-0">
      <button type="button" onClick={() => void share(path)} aria-label={label ? undefined : t("Share")} className={`flex items-center justify-center gap-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-accent ${className}`}>
        <Icon size={label ? 14 : 18} aria-hidden="true" />
        {label && (message ?? t("Share"))}
      </button>
      <p role="status" className={label ? "sr-only" : "absolute top-full right-0 z-20 mt-2 rounded-lg bg-neutral-800 px-3 py-1.5 text-xs whitespace-nowrap text-white shadow-md shadow-black/40 empty:hidden"}>
        {message}
      </p>
    </div>
  );
}
