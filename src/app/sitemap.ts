import type { MetadataRoute } from 'next'
import { createAdminClient } from '@/lib/supabase/admin'
import { DEFAULT_LOCALE, LOCALES, SITE_URL, type Locale } from '@/lib/seo/site'

// Posts are the only volatile part; an hour of staleness is fine for crawlers.
export const revalidate = 3600

const STATIC_PAGES = [
  { path: '', changeFrequency: 'weekly', priority: 1 },
  { path: '/blog', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/projects', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/about', changeFrequency: 'monthly', priority: 0.6 },
] as const satisfies readonly {
  path: string
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']
  priority: number
}[]

type PostRow = {
  slug: string
  created_at: string
  post_translations: { language: string; content: unknown }[] | null
}

function languagesFor(path: string, locales: readonly Locale[]) {
  const languages: Record<string, string> = {}
  for (const locale of locales) languages[locale] = `${SITE_URL}/${locale}${path}`
  if (locales.includes(DEFAULT_LOCALE)) {
    languages['x-default'] = `${SITE_URL}/${DEFAULT_LOCALE}${path}`
  }
  return { languages }
}

async function loadPublishedPosts(): Promise<PostRow[]> {
  try {
    const supabase = createAdminClient()
    const { data } = await supabase
      .from('posts')
      .select('slug, created_at, post_translations(language, content)')
      .eq('published', true)
      // Project posts have a card on /projects and no article body; their
      // /blog/<slug> URL is an empty page, so it does not belong here.
      .eq('category', 'technology')
      .order('created_at', { ascending: false })
    return (data as PostRow[] | null) ?? []
  } catch {
    // A sitemap must never 500: without a database we still list static pages.
    return []
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = []

  for (const page of STATIC_PAGES) {
    for (const locale of LOCALES) {
      entries.push({
        url: `${SITE_URL}/${locale}${page.path}`,
        changeFrequency: page.changeFrequency,
        priority: page.priority,
        alternates: languagesFor(page.path, LOCALES),
      })
    }
  }

  for (const post of await loadPublishedPosts()) {
    const translated = (post.post_translations ?? [])
      .filter((translation) => typeof translation.content === 'string' && translation.content.trim().length > 0)
      .map((translation) => translation.language)
      .filter((language): language is Locale => (LOCALES as readonly string[]).includes(language))
    const locales = translated.length > 0 ? translated : [DEFAULT_LOCALE]
    const path = `/blog/${post.slug}`

    for (const locale of locales) {
      entries.push({
        url: `${SITE_URL}/${locale}${path}`,
        lastModified: post.created_at,
        changeFrequency: 'yearly',
        priority: 0.8,
        alternates: languagesFor(path, locales),
      })
    }
  }

  return entries
}
