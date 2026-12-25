import spanish from "./es.json";

export type Locale = "en" | "es";

export function preferredLocale(header: string | null): Locale {
  const choices = (header ?? "").toLowerCase().split(",").map((entry) => {
    const [range, weight = "q=1"] = entry.trim().split(/\s*;\s*/);
    const quality = /^q=(0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.exec(weight);
    return { language: range.split("-")[0], quality: quality ? Number(quality[1]) : 0 };
  }).filter(({ quality }) => quality > 0).sort((a, b) => b.quality - a.quality);

  return choices.find(({ language }) => language === "en" || language === "es")?.language === "es" ? "es" : "en";
}

const messages: Readonly<Record<string, string>> = spanish;

function translator(locale: Locale) {
  function t(message: string, ...values: (string | number)[]) {
    const translated = locale === "es" && Object.hasOwn(messages, message) ? messages[message] : message;
    return values.length ? translated.replace(/\{(\d+)\}/g, (_, index: string) => String(values[Number(index)])) : translated;
  }
  return Object.assign(t, { locale });
}

export const translations = { en: translator("en"), es: translator("es") };
