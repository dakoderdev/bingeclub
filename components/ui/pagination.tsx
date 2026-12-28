import { getTranslations } from "@/utils/i18n/server";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

type PaginationProps = {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
};

const BUTTON = "flex items-center gap-1 rounded-full border border-white/10 bg-neutral-900/60 px-4 py-2 text-sm text-white/80 transition-colors hover:border-white/25 hover:text-white";

export default async function Pagination({ page, totalPages, hrefFor }: PaginationProps) {
  const t = await getTranslations();
  if (totalPages <= 1) return null;

  return (
    <nav aria-label={t("Pagination")} className="flex items-center justify-center gap-4 pt-4">
      {page > 1 && (
        <Link href={hrefFor(Math.min(page - 1, totalPages))} className={BUTTON}>
          <ChevronLeft size={16} aria-hidden />
          {t("Previous")}
        </Link>
      )}
      <span className="text-sm text-white/60">
        {t("Page")} {page} {t("of")} {totalPages}
      </span>
      {page < totalPages && (
        <Link href={hrefFor(page + 1)} className={BUTTON}>
          {t("Next")}
          <ChevronRight size={16} aria-hidden />
        </Link>
      )}
    </nav>
  );
}
