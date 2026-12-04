import "server-only";
import { notFound } from "next/navigation";

export type Locale = "ar" | "en" | "ru";
export const locales: Locale[] = ["ar", "en", "ru"];
export const defaultLocale: Locale = "ar";

const dictionaries = {
  ar: () => import("./dictionaries/ar.json").then((m) => m.default),
  en: () => import("./dictionaries/en.json").then((m) => m.default),
  ru: () => import("./dictionaries/ru.json").then((m) => m.default),
} as const;

export async function getDictionary(locale: Locale) {
  // Unknown first segments (`/sitemap.xml` before `app/sitemap.ts` existed, an
  // image path, a typo) reach this module before the layout can reject them,
  // and `dictionaries[locale]` is not a function there. A 404 is the answer.
  if (!hasLocale(locale)) notFound();
  return dictionaries[locale]();
}

export function hasLocale(value: unknown): value is Locale {
  return locales.includes(value as Locale);
}
