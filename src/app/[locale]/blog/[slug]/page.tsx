import { cache } from 'react'
import { notFound } from 'next/navigation'
import { getDictionary } from '@/lib/i18n/dictionaries'
import { createClient } from '@/lib/supabase/server'
import { getLoveData } from '@/actions/loves'
import ArticleDetail from '@/components/blog/ArticleDetail'
import { JsonLd } from '@/components/JsonLd'
import { articleSchema, breadcrumbSchema } from '@/lib/seo/schema'
import { DEFAULT_LOCALE, OG_LOCALE, SITE_NAME, SITE_URL, isLocale, type Locale } from '@/lib/seo/site'
import type { Metadata } from 'next'

type Props = {
  params: Promise<{ locale: string; slug: string }>
}

const POST_FIELDS =
  'id, slug, cover_image, category, published, created_at, updated_at, author_id, authors(username, avatar_url), post_translations(language, title, description, content)'

/** Shared by `generateMetadata` and the page so the post is fetched once. */
const getPost = cache(async (slug: string) => {
  const supabase = await createClient()
  const { data } = await supabase
    .from('posts')
    .select(POST_FIELDS)
    .eq('slug', slug)
    .eq('published', true)
    .single()
  return data
})

function availableLocales(
  translations: { language: string; content: unknown }[]
): Locale[] {
  return translations
    // An empty translation row is not a translated article: the page would show
    // the fallback text under this language's URL.
    .filter((translation) => typeof translation.content === 'string' && translation.content.trim().length > 0)
    .map((translation) => translation.language)
    .filter(isLocale)
}

function absoluteImage(image: string | null): string {
  if (!image) return `${SITE_URL}/og-default.png`
  return image.startsWith('http') ? image : `${SITE_URL}${image}`
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE
  const post = await getPost(slug)

  if (!post) {
    return { title: 'Article not found', robots: { index: false, follow: true } }
  }

  const translations = post.post_translations ?? []
  const locales = availableLocales(translations)
  const translation = translations.find((t) => t.language === locale) ?? translations[0]

  // When the article is not translated into this locale, the page shows the
  // fallback language. That is duplicate content, so point search engines at
  // the version that actually owns the text.
  const hasTranslation = locales.includes(locale)
  const canonicalLocale = hasTranslation ? locale : locales[0] ?? DEFAULT_LOCALE

  const languages: Record<string, string> = {}
  for (const available of locales) {
    languages[available] = `/${available}/blog/${slug}`
  }
  if (locales.includes(DEFAULT_LOCALE)) {
    languages['x-default'] = `/${DEFAULT_LOCALE}/blog/${slug}`
  }

  const title = translation?.title || 'Article'
  const description =
    translation?.description ||
    `${SITE_NAME}: articles about programming, technology and AI`

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: `/${canonicalLocale}/blog/${slug}`,
      languages: Object.keys(languages).length > 0 ? languages : undefined,
    },
    robots: hasTranslation ? undefined : { index: false, follow: true },
    openGraph: {
      type: 'article',
      locale: OG_LOCALE[locale],
      url: `/${canonicalLocale}/blog/${slug}`,
      siteName: SITE_NAME,
      title,
      description,
      publishedTime: post.created_at,
      modifiedTime: post.updated_at,
      authors: [SITE_NAME],
      images: [
        {
          url: absoluteImage(post.cover_image),
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [absoluteImage(post.cover_image)],
    },
  }
}

export default async function ArticlePage({ params }: Props) {
  const { locale: rawLocale, slug } = await params
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE
  const dict = await getDictionary(locale)
  const post = await getPost(slug)

  if (!post) notFound()

  const supabase = await createClient()

  const { data: relatedRaw } = await supabase
    .from('posts')
    .select('id, slug, cover_image, created_at, post_translations(title, description, language)')
    .eq('category', 'technology')
    .eq('published', true)
    .neq('id', post.id)
    .order('created_at', { ascending: false })
    .limit(2)

  const relatedPosts = (relatedRaw || []).map((p) => {
    const t = p.post_translations?.find((pt) => pt.language === locale) || p.post_translations?.[0]
    return {
      id: p.id,
      title: t?.title || '',
      slug: p.slug,
      excerpt: t?.description || '',
      cover_image: p.cover_image || '',
      created_at: p.created_at,
    }
  })

  const translation =
    post.post_translations?.find((t) => t.language === locale) || post.post_translations?.[0]

  const authorData = post.authors as { username?: string; avatar_url?: string | null } | null
  const article = {
    id: post.id,
    title: translation?.title || '',
    slug: post.slug,
    content: typeof translation?.content === 'string' ? translation.content : '',
    excerpt: translation?.description || '',
    cover_image: post.cover_image || '',
    created_at: post.created_at,
    author: 'Mina N. F.',
    author_avatar: authorData?.avatar_url || '/mina.jpg',
    tags: [] as string[],
  }

  // Fetch love data
  const loveData = await getLoveData(post.id)

  return (
    <>
      <JsonLd
        data={[
          articleSchema({
            locale,
            slug: post.slug,
            title: article.title,
            description: article.excerpt,
            image: absoluteImage(post.cover_image),
            publishedAt: post.created_at,
            updatedAt: post.updated_at,
          }),
          breadcrumbSchema(locale, [
            { name: dict.nav.home, path: '' },
            { name: dict.nav.blog, path: '/blog' },
            { name: article.title, path: `/blog/${post.slug}` },
          ]),
        ]}
      />
      <ArticleDetail
        dictionary={dict}
        post={article}
        relatedPosts={relatedPosts}
        loveCount={loveData.count}
        userLoved={loveData.loved}
      />
    </>
  )
}
