import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ActionResult } from "@/utils/data/actions";
import type { SeasonView } from "@/utils/data/seasons";
import { rateSeasonOrEpisode, setEpisodeWatched, setSeasonWatched } from "@/utils/data/episodes";
import { run, type FailReason } from "@/utils/data/run";

/** A tick or rating of one episode, or of the whole season when episodeId is null. */
type Edit = { season: number; episodeId: number | null } & ({ watched: boolean } | { rating: number });

function applyEdit(view: SeasonView | null, edit: Edit): SeasonView | null {
  // Another season may have been opened while this was saving.
  if (view?.number !== edit.season) return view;
  if ("rating" in edit && edit.episodeId === null) return { ...view, seasonRating: edit.rating };
  const next = {
    ...view,
    episodes: view.episodes.map((e) => {
      if (edit.episodeId === null ? !e.aired : e.id !== edit.episodeId) return e;
      if ("rating" in edit) return { ...e, rating: edit.rating };
      return { ...e, watched: edit.watched, rating: edit.watched ? e.rating : null };
    }),
  };
  // Unticking a season's last episode takes its rating with it.
  return next.episodes.some((e) => e.watched) ? next : { ...next, seasonRating: null };
}

/** The season as it will look once everything the user just clicked is saved. Failed edits are undone. */
export function useSeasonEdits(showId: number, savedView: SeasonView | null) {
  const router = useRouter();
  const [view, showEdit] = useOptimistic(savedView, applyEdit);
  const [, startTransition] = useTransition();
  const [error, setError] = useState<FailReason | null>(null);

  // Next.js runs server functions one at a time, in order, so quick clicks can't overtake each other.
  const save = (edit: Edit, action: () => Promise<ActionResult>) => {
    startTransition(async () => {
      showEdit(edit);
      const result = await run(action);
      startTransition(() => {
        setError(result.ok ? null : result.reason);
        if (result.ok) router.refresh();
      });
    });
  };

  const tick = (season: number, episodeId: number | null, watched: boolean) => {
    save({ season, episodeId, watched }, () => (episodeId === null ? setSeasonWatched(showId, season, watched) : setEpisodeWatched(showId, season, episodeId, watched)));
  };
  const rate = (season: number, episodeId: number | null, rating: number) => {
    save({ season, episodeId, rating }, () => rateSeasonOrEpisode(showId, season, episodeId, rating));
  };

  return { view, error, tick, rate };
}
