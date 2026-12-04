/**
 * One place for everything search engines need to agree on.
 *
 * `SITE_URL` must be the domain that is canonical for the whole site. It used to
 * be hard-coded to the `*.vercel.app` preview host in five files, while the site
 * is served from www.minatech.ru, so every canonical/OG URL pointed at a
 * different host than the page itself.
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || 'https://www.minatech.ru'

export const LOCALES = ['ar', 'en', 'ru'] as const
export type Locale = (typeof LOCALES)[number]

/** Locale served when nothing better is known; also the `x-default` target. */
export const DEFAULT_LOCALE: Locale = 'en'

/** BCP 47 tags for <html lang> and hreflang. */
export const HTML_LANG: Record<Locale, string> = {
  ar: 'ar',
  en: 'en',
  ru: 'ru',
}

/** Open Graph wants territory-qualified locales. */
export const OG_LOCALE: Record<Locale, string> = {
  ar: 'ar_EG',
  en: 'en_US',
  ru: 'ru_RU',
}

export const SITE_NAME = "Mina's tech"
export const AUTHOR_NAME = 'Mina Hanna'

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (LOCALES as readonly string[]).includes(value)
}

/** Absolute URL for a site path, e.g. `/${locale}/blog`. */
export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

/**
 * Canonical + hreflang for one page.
 *
 * `path` is the locale-less route (`''`, `/blog`, `/projects`, `/about`,
 * `/blog/<slug>`), so every language of the same document points at itself and
 * at its siblings. `x-default` is the English version, which is the one a
 * search engine should show someone whose language we do not serve.
 */
export function alternatesFor(path: string, locale: Locale) {
  const suffix = path === '/' ? '' : path
  return {
    canonical: `/${locale}${suffix}`,
    languages: {
      'ar': `/ar${suffix}`,
      'en': `/en${suffix}`,
      'ru': `/ru${suffix}`,
      'x-default': `/${DEFAULT_LOCALE}${suffix}`,
    },
  }
}
