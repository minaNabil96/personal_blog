import { SITE_URL, SITE_NAME, AUTHOR_NAME, OG_LOCALE, type Locale } from './site'

const LOGO = `${SITE_URL}/a_png_logo_for_tech_an.png`

/** Knowledge-panel / brand entity. Emitted once, from the locale layout. */
export function organizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: {
      '@type': 'ImageObject',
      url: LOGO,
      width: 512,
      height: 512,
    },
    founder: {
      '@type': 'Person',
      name: AUTHOR_NAME,
      jobTitle: 'Full Stack Developer & Prompt Engineer',
    },
    sameAs: ['https://github.com/minaNabil96'],
  }
}

/**
 * Sitelinks search box. Google only shows it for the site it associates with
 * the domain, so the target is the localized blog search that actually exists.
 */
export function websiteSchema(locale: Locale) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: `${SITE_URL}/${locale}`,
    name: SITE_NAME,
    inLanguage: OG_LOCALE[locale],
    publisher: { '@id': `${SITE_URL}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/${locale}/blog?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  }
}

export function personSchema(locale: Locale) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${SITE_URL}/#person`,
    name: AUTHOR_NAME,
    url: `${SITE_URL}/${locale}/about`,
    image: `${SITE_URL}/mina.jpg`,
    jobTitle: 'Full Stack Developer & Prompt Engineer',
    description:
      'AI implementation specialist and full stack developer, MSc student at LETI University.',
    knowsLanguage: ['ar', 'en', 'ru'],
    sameAs: ['https://github.com/minaNabil96'],
  }
}

export function breadcrumbSchema(
  locale: Locale,
  trail: { name: string; path: string }[]
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${SITE_URL}/${locale}${item.path}`,
    })),
  }
}

export function articleSchema(input: {
  locale: Locale
  slug: string
  title: string
  description: string
  image?: string | null
  publishedAt: string
  updatedAt?: string | null
}) {
  const url = `${SITE_URL}/${input.locale}/blog/${input.slug}`
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    url,
    headline: input.title.slice(0, 110),
    description: input.description,
    image: input.image ? [input.image] : [`${SITE_URL}/og-default.png`],
    datePublished: input.publishedAt,
    dateModified: input.updatedAt || input.publishedAt,
    inLanguage: OG_LOCALE[input.locale],
    author: {
      '@type': 'Person',
      name: AUTHOR_NAME,
      url: `${SITE_URL}/${input.locale}/about`,
    },
    publisher: { '@id': `${SITE_URL}/#organization` },
    isPartOf: { '@id': `${SITE_URL}/#website` },
  }
}
