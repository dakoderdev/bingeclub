import type { DiaryRow } from "@/utils/data/diary";
import type { getTranslations } from "@/utils/i18n/server";

/** What a diary row covers, as short as it goes: "S2 E1–5", "S1, S2" or "Whole show". */
export function diaryScope({ episodes, seasons }: DiaryRow, t: Awaited<ReturnType<typeof getTranslations>>) {
  const seasonCode = (n: number) => (n === 0 ? t("Specials") : t("S{0}", n));
  if (episodes.length > 0) {
    const first = episodes[0];
    const last = episodes[episodes.length - 1];
    if (episodes.length === 1) return `${seasonCode(first.season)} E${first.episode.toString()}`;
    // In order without repeats, so the distance shows whether any were skipped.
    const unbroken = first.season === last.season && last.episode - first.episode === episodes.length - 1;
    return unbroken ? `${seasonCode(first.season)} E${first.episode.toString()}–${last.episode.toString()}` : t("{0} episodes", episodes.length);
  }
  return seasons.length > 0 ? seasons.map(seasonCode).join(", ") : t("Whole show");
}
