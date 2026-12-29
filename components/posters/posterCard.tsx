"use client";
import { useTranslations } from "@/utils/i18n/client";

import Link from "next/link";
import { useId, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import ProgressRing from "@/components/ui/progressRing";
import { EyeIcon } from "@/components/posters/watchButton";
import { LikeIcon } from "@/components/ui/icons";
import { usePosterActivity } from "@/components/posters/posterActivityContext";
import { setPosterChoice } from "@/utils/data/actions";
import { run, type FailReason } from "@/utils/data/run";
import ActionError from "@/components/ui/actionError";

const icon = "grid size-7 place-items-center rounded-full hover:bg-white/15 focus-visible:outline-accent";

export default function PosterCard({ show, children, className, actions = true, onNotWatching }: {
  show: { show_id: number; name: string }; children: ReactNode; className: string; actions?: boolean;
  /** Adds "Not watching" to the menu. */
  onNotWatching?: () => void;
}) {
  const t = useTranslations();
  const href = `/shows/${show.show_id}`;
  const menuId = useId();
  const anchor = `--poster-${menuId.replace(/[^a-z0-9]/gi, "")}`;
  const router = useRouter();
  const [pending, start] = useTransition();
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState<FailReason | null>(null);
  const { activity, setLiked } = usePosterActivity(show.show_id);
  const finished = activity.aired > 0 && activity.ticked >= activity.aired;
  const watchLabel = finished ? t("Finished") : activity.started ? (activity.aired > 0 ? t("Watching - {0}/{1} episodes", activity.ticked, activity.aired) : t("Watching")) : t("Review or log");
  function add(key: "liked" | "saved") {
    start(async () => {
      const value = key === "saved" || !activity.liked;
      if (key === "liked") setLiked(show.show_id, value);
      const result = await run(() => setPosterChoice(show.show_id, key, value));
      setError(result.ok ? null : result.reason);
      setFeedback(result.ok ? (key === "liked" ? (value ? t("Liked") : t("Unliked")) : t("Saved")) : "");
      if (result.ok) router.refresh();
    });
  }
  return (
    <div className={`group/poster ${className}`}>
      {children}
      <Link prefetch={false} aria-label={show.name} href={href} className="absolute inset-0 rounded-[inherit] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent" />
      {actions && <div className="absolute inset-x-0 bottom-2 z-20 mx-auto hidden w-fit flex-col items-center gap-1 rounded-2xl bg-neutral-950/95 p-1 text-white shadow-lg opacity-0 pointer-events-none group-hover/poster:opacity-100 group-hover/poster:pointer-events-auto group-focus-within/poster:opacity-100 group-focus-within/poster:pointer-events-auto has-[:popover-open]:opacity-100 has-[:popover-open]:pointer-events-auto [@media(hover:hover)]:flex">
        {error && <ActionError reason={error} signedOutText={t("to save shows.")} />}
        <span role="status" className="text-xs empty:hidden">{feedback}</span>
        <div className="flex">
          <Link prefetch={false} href={`${href}?log=1`} title={watchLabel} aria-label={t("{0}. Review or log {1}", watchLabel, show.name)} className={icon}>{finished ? <EyeIcon size={18} className="text-accent" /> : activity.started ? <ProgressRing width={19} height={19} value={activity.aired > 0 ? activity.ticked / activity.aired : 0} className="text-accent" /> : <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.6 -7 10 -7s10 7 10 7s-3.6 7 -10 7s-10 -7 -10 -7" /><circle cx="12" cy="12" r="3" /></svg>}</Link>
          <button type="button" disabled={pending} onClick={() => add("liked")} title={activity.liked ? t("Unlike show") : t("Like show")} aria-label={t("Like {0}", show.name)} aria-pressed={activity.liked} className={icon}>{activity.liked ? <LikeIcon size={18} className="text-accent" /> : <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 0 1 7.5 -6.572a5 5 0 0 1 7.5 6.572" /></svg>}</button>
          <button type="button" style={{ anchorName: anchor }} popoverTarget={menuId} title={t("More actions")} aria-label={t("More actions for {0}", show.name)} className={icon}><svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></svg></button>
          <div id={menuId} popover="auto" style={{ positionAnchor: anchor }} className="poster-menu rounded-xl border border-white/15 bg-neutral-900 p-1 text-sm text-white shadow-xl">
            <Link prefetch={false} href={`${href}?log=1`} className="block rounded-lg px-3 py-2 hover:bg-white/10">{t("Review or log")}</Link>
            <button type="button" disabled={pending} onClick={event => { event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover(); add("saved"); }} className="block w-full rounded-lg px-3 py-2 text-left hover:bg-white/10">{t("Save show")}</button>
            <Link prefetch={false} href={`${href}/reviews`} className="block rounded-lg px-3 py-2 hover:bg-white/10">{t("Read reviews")}</Link>
            {onNotWatching && <button type="button" onClick={event => { event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover(); onNotWatching(); }} className="block w-full rounded-lg px-3 py-2 text-left hover:bg-white/10">{t("Not watching")}</button>}
          </div>
        </div>
      </div>}
    </div>
  );
}


