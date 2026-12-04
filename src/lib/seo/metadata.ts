import type { Metadata } from 'next'
import { pageCopy, type PageKey } from './copy'
import { alternatesFor, OG_LOCALE, SITE_NAME, SITE_URL, type Locale } from './site'

const OG_IMAGE = {
  url: `${SITE_URL}/og-default.png`,
  width: 1200,
  height: 630,
  alt: SITE_NAME,
}

/**
 * Metadata for the four static pages, in every language.
 *
 * All URLs are relative to `metadataBase` (set once in the root layout) so a
 * domain change only touches `site.ts`.
 */
export function pageMetadata(page: PageKey, path: string, locale: Locale): Metadata {
  const copy = pageCopy(page, locale)

  return {
    title: { absolute: copy.title },
    description: copy.description,
    alternates: alternatesFor(path, locale),
    openGraph: {
      type: 'website',
      locale: OG_LOCALE[locale],
      url: `/${locale}${path}`,
      siteName: SITE_NAME,
      title: copy.title,
      description: copy.description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title: copy.title,
      description: copy.description,
      images: [OG_IMAGE.url],
    },
  }
}
