import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'

const LOCALE_KEYS = ['ar', 'en', 'ru'] as const

export type SaveResult =
  | { success: true; slug: string; locale: string }
  | { error: string; details?: unknown }

/**
 * Every step is timed and every failure is logged with its original error, so a
 * save that does not work can be diagnosed from the logs instead of looking
 * like a button that spins forever.
 */
function timer(action: string) {
  const startedAt = Date.now()
  return (step: string) => {
    console.log(`[${action}] ${step} +${Date.now() - startedAt}ms`)
  }
}

function failure(action: string, e: unknown): SaveResult {
  const aborted =
    e instanceof Error && (e.name === 'AbortError' || /aborted|timeout/i.test(e.message))
  console.error(`[${action}] failed${aborted ? ' (timed out)' : ''}`, e)
  if (aborted) {
    return { error: 'The server could not reach the database in time. Please try again.' }
  }
  return { error: e instanceof Error ? e.message : 'Unknown error' }
}

const translationSchema = z.object({
  title: z.string().optional().default(''),
  description: z.string().optional().default(''),
  content: z.string().optional().default(''),
})

const postSchema = z.object({
  slug: z.string().min(1, 'Slug is required').regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  cover_image: z.string().optional().default(''),
  category: z.enum(['technology', 'project']).default('technology'),
  published: z.boolean().default(true),
  translations: z.object({
    ar: translationSchema,
    en: translationSchema,
    ru: translationSchema,
  }),
  github_url: z.string().optional().default(''),
  live_demo_url: z.string().optional().default(''),
  tech_stack: z.array(z.string()).default([]),
})

function parsePostForm(formData: FormData) {
  const raw: Record<string, unknown> = {}
  formData.forEach((value, key) => { raw[key] = value })

  const text = (key: string) => (raw[key] !== undefined ? String(raw[key]) : '')

  return postSchema.safeParse({
    slug: text('slug'),
    cover_image: text('cover_image'),
    category: (raw.category as 'technology' | 'project') || 'technology',
    published: raw.published === 'true',
    translations: {
      ar: {
        title: text('translations.ar.title'),
        description: text('translations.ar.description'),
        content: text('translations.ar.content'),
      },
      en: {
        title: text('translations.en.title'),
        description: text('translations.en.description'),
        content: text('translations.en.content'),
      },
      ru: {
        title: text('translations.ru.title'),
        description: text('translations.ru.description'),
        content: text('translations.ru.content'),
      },
    },
    github_url: text('github_url'),
    live_demo_url: text('live_demo_url'),
    tech_stack: formData.getAll('tech_stack').map(String),
  })
}

function revalidate(locale: string) {
  revalidatePath(`/${locale}/dashboard/posts`)
  revalidatePath(`/${locale}/blog`)
  // The sitemap is ISR-cached; publishing must not wait an hour for a crawl.
  revalidatePath('/sitemap.xml')
}

export async function createPostRecord(userId: string, formData: FormData): Promise<SaveResult> {
  const mark = timer('createPost')
  try {
    const validated = parsePostForm(formData)
    if (!validated.success) {
      return { error: 'Validation failed', details: validated.error.flatten() }
    }

    // Set by the client when it re-sends after a dropped connection, so a
    // duplicate slug can be recognised as our own earlier save rather than a
    // real collision.
    const isRetry = String(formData.get('_retry') ?? '') === '1'
    const locale = String(formData.get('locale') || 'ar')

    const admin = createAdminClient()
    const { data: post, error: postError } = await admin
      .from('posts')
      .insert({
        author_id: userId,
        slug: validated.data.slug,
        cover_image: validated.data.cover_image,
        category: validated.data.category,
        published: validated.data.published,
      })
      .select()
      .single()

    mark('insert post')
    if (postError) {
      console.error('[createPost] post insert failed', postError)
      if (postError.code === '23505') {
        // Same slug twice: either a real conflict, or this is a retry after the
        // response to a save that did go through was lost in transit. If the
        // save is ours, report it as successful so a retry cannot duplicate or
        // confuse the author.
        if (!isRetry) {
          return { error: `A post with the slug "${validated.data.slug}" already exists.` }
        }
        const { data: existing } = await admin
          .from('posts')
          .select('id, author_id')
          .eq('slug', validated.data.slug)
          .maybeSingle()

        if (existing && existing.author_id === userId) {
          revalidate(locale)
          mark('already saved by this author, treated as success')
          return { success: true, slug: validated.data.slug, locale }
        }
        return { error: `A post with the slug "${validated.data.slug}" already exists.` }
      }
      return { error: postError.message }
    }
    if (!post) return { error: 'Failed to create post' }

    const { error: transError } = await admin.from('post_translations').insert(
      LOCALE_KEYS.map((language) => ({
        post_id: post.id,
        language,
        title: validated.data.translations[language].title,
        description: validated.data.translations[language].description,
        content: validated.data.translations[language].content,
      }))
    )

    mark('insert translations')
    if (transError) {
      console.error('[createPost] translations insert failed', transError)
      return { error: transError.message }
    }

    if (validated.data.category === 'project') {
      const { error: metaError } = await admin.from('projects_meta').insert({
        post_id: post.id,
        github_url: validated.data.github_url,
        live_demo_url: validated.data.live_demo_url,
        tech_stack: validated.data.tech_stack,
      })

      if (metaError) return { error: metaError.message }
    }

    revalidate(locale)
    mark('revalidated')
    return { success: true, slug: validated.data.slug, locale }
  } catch (e) {
    return failure('createPost', e)
  }
}

export async function updatePostRecord(
  userId: string,
  id: string,
  formData: FormData
): Promise<SaveResult> {
  const mark = timer('updatePost')
  try {
    const validated = parsePostForm(formData)
    if (!validated.success) {
      return { error: 'Validation failed', details: validated.error.flatten() }
    }
    const locale = String(formData.get('locale') || 'ar')

    const admin = createAdminClient()
    const { data: existing } = await admin
      .from('posts')
      .select('author_id')
      .eq('id', id)
      .single()

    if (!existing) return { error: 'Post not found' }
    if (existing.author_id !== userId) return { error: 'Forbidden' }

    const { error: postError } = await admin
      .from('posts')
      .update({
        slug: validated.data.slug,
        cover_image: validated.data.cover_image,
        category: validated.data.category,
        published: validated.data.published,
      })
      .eq('id', id)
      .eq('author_id', userId)

    mark('update post')
    if (postError) {
      console.error('[updatePost] post update failed', postError)
      if (postError.code === '23505') {
        return { error: `A post with the slug "${validated.data.slug}" already exists.` }
      }
      return { error: postError.message }
    }

    for (const language of LOCALE_KEYS) {
      const { error: transError } = await admin
        .from('post_translations')
        .upsert({
          post_id: id,
          language,
          title: validated.data.translations[language].title,
          description: validated.data.translations[language].description,
          content: validated.data.translations[language].content,
        }, { onConflict: 'post_id,language' })

      if (transError) {
        console.error('[updatePost] translations upsert failed', transError)
        return { error: transError.message }
      }
    }
    mark('update translations')

    if (validated.data.category === 'project') {
      const { error: metaError } = await admin
        .from('projects_meta')
        .upsert({
          post_id: id,
          github_url: validated.data.github_url,
          live_demo_url: validated.data.live_demo_url,
          tech_stack: validated.data.tech_stack,
        }, { onConflict: 'post_id' })

      if (metaError) return { error: metaError.message }
    }

    revalidate(locale)
    mark('revalidated')
    return { success: true, slug: validated.data.slug, locale }
  } catch (e) {
    return failure('updatePost', e)
  }
}
