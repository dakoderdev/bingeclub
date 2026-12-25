import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { preferredLocale, translations } from ".";

export const getTranslations = cache(async () => {
  const locale = preferredLocale((await headers()).get("accept-language"));
  return translations[locale];
});
