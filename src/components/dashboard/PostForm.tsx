'use client'

import { useState, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { useRouter } from 'next/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, X, Save, Globe, Code, Plus } from 'lucide-react'
import * as Tabs from '@radix-ui/react-tabs'
import * as Switch from '@radix-ui/react-switch'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { BlogEditor } from '@/components/dashboard/BlogEditor'
import { compressImage } from '@/lib/compressImage'
import { uploadImage } from '@/lib/uploadImage'
import { ping } from '@/lib/ping'

const LOCALES = ['ar', 'en', 'ru'] as const

const postFormSchema = z.object({
  slug: z.string().default(''),
  cover_image: z.string().default(''),
  category: z.enum(['technology', 'project']),
  published: z.boolean(),
  translations: z.object({
    ar: z.object({ title: z.string().default(''), description: z.string().default(''), content: z.string().default('') }),
    en: z.object({ title: z.string().default(''), description: z.string().default(''), content: z.string().default('') }),
    ru: z.object({ title: z.string().default(''), description: z.string().default(''), content: z.string().default('') }),
  }),
  github_url: z.string().default(''),
  live_demo_url: z.string().default(''),
})

type PostFormValues = z.input<typeof postFormSchema>

type PostEditData = {
  id: string
  slug: string
  cover_image: string | null
  category: string
  published: boolean
  post_translations: {
    language: string
    title: string
    description: string | null
    content: string | null
  }[]
  projects_meta?: {
    github_url: string | null
    live_demo_url: string | null
    tech_stack: string[]
  } | null
}

const localeLabels: Record<string, string> = {
  ar: 'العربية',
  en: 'English',
  ru: 'Русский',
}

/**
 * Resolves to `null` if the promise has not settled in time, so a stalled
 * request can never leave the submit button spinning forever.
 */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolve, reject) => {
    const id = setTimeout(() => resolve(null), ms)
    promise.then(
      (value) => {
        clearTimeout(id)
        resolve(value)
      },
      (error) => {
        clearTimeout(id)
        reject(error)
      }
    )
  })
}

type ActionResult =
  | { error: string; details?: unknown }
  | { success: true; slug: string; locale: string }

export function PostForm({ locale, post }: { locale: string; post?: PostEditData }) {
  const router = useRouter()
  const { addToast } = useToast()
  const [activeTab, setActiveTab] = useState(locale)
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [techStack, setTechStack] = useState<string[]>(post?.projects_meta?.tech_stack || [])
  const [techInput, setTechInput] = useState('')

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PostFormValues>({
    resolver: zodResolver(postFormSchema),
    defaultValues: {
      slug: post?.slug || '',
      cover_image: post?.cover_image || '',
      category: (post?.category as 'technology' | 'project') || 'technology',
      published: post ? post.published : true,
      translations: {
        ar: {
          title: post?.post_translations?.find(t => t.language === 'ar')?.title || '',
          description: post?.post_translations?.find(t => t.language === 'ar')?.description || '',
          content: post?.post_translations?.find(t => t.language === 'ar')?.content || '',
        },
        en: {
          title: post?.post_translations?.find(t => t.language === 'en')?.title || '',
          description: post?.post_translations?.find(t => t.language === 'en')?.description || '',
          content: post?.post_translations?.find(t => t.language === 'en')?.content || '',
        },
        ru: {
          title: post?.post_translations?.find(t => t.language === 'ru')?.title || '',
          description: post?.post_translations?.find(t => t.language === 'ru')?.description || '',
          content: post?.post_translations?.find(t => t.language === 'ru')?.content || '',
        },
      },
      github_url: post?.projects_meta?.github_url || '',
      live_demo_url: post?.projects_meta?.live_demo_url || '',
    },
  })

  const category = watch('category')
  const slug = watch('slug')
  const coverImage = watch('cover_image')

  const generateSlug = useCallback((title: string) => {
    if (slug) return
    const s = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    if (s) setValue('slug', s)
  }, [slug, setValue])

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // Allow picking the same file again after a failed attempt.
    e.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      addToast('Only image files are allowed', 'error')
      return
    }

    if (file.size > 25 * 1024 * 1024) {
      addToast('Image must be under 25MB', 'error')
      return
    }

    setUploading(true)
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 60000)

    try {
      // Shrink the image in the browser first: a 4MB photo would otherwise take
      // far longer to upload than the request timeout allows on a slow link.
      const compressed = await compressImage(file, {
        maxWidth: 1600,
        maxHeight: 900,
        aspectRatio: 16 / 9,
        quality: 0.86,
      })

      if (compressed.size > 4 * 1024 * 1024) {
        addToast('Image could not be compressed below 4MB', 'error')
        return
      }

      const url = await uploadImage(compressed, { signal: controller.signal })

      setValue('cover_image', url)
      addToast('Image uploaded', 'success')
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        addToast('Upload timed out. Check your connection and try again.', 'error')
      } else {
        addToast('Upload failed: ' + (err instanceof Error ? err.message : 'Unknown error'), 'error')
      }
    } finally {
      clearTimeout(timeout)
      setUploading(false)
    }
  }

  const addTechStack = () => {
    if (techInput.trim() && !techStack.includes(techInput.trim())) {
      setTechStack([...techStack, techInput.trim()])
      setTechInput('')
    }
  }

  const removeTechStack = (index: number) => {
    setTechStack(techStack.filter((_, i) => i !== index))
  }

  const onSubmit = async (data: PostFormValues) => {
    setSubmitting(true)
    try {
      const t = data.translations
      const titles = [t.ar.title, t.en.title, t.ru.title]
      const nonEmptyTitles = titles.filter(t => t?.trim())
      if (nonEmptyTitles.length === 0) {
        addToast('At least one title is required', 'error')
        setSubmitting(false)
        return
      }

      let slug = data.slug?.trim()
      if (!slug) {
        slug = nonEmptyTitles[0]!.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      }

      const formData = new FormData()
      
      const setField = (key: string, value: unknown) => {
        if (value !== undefined && value !== null && value !== '') {
          formData.append(key, typeof value === 'boolean' ? String(value) : String(value))
        }
      }
      
      setField('slug', slug)
      setField('cover_image', data.cover_image)
      setField('category', data.category)
      setField('published', data.published)
      setField('translations.ar.title', t.ar.title)
      setField('translations.ar.description', t.ar.description)
      setField('translations.ar.content', t.ar.content)
      setField('translations.en.title', t.en.title)
      setField('translations.en.description', t.en.description)
      setField('translations.en.content', t.en.content)
      setField('translations.ru.title', t.ru.title)
      setField('translations.ru.description', t.ru.description)
      setField('translations.ru.content', t.ru.content)
      setField('github_url', data.github_url)
      setField('live_demo_url', data.live_demo_url)
      setField('locale', locale)
      if (post) formData.append('post_id', post.id)
      
      techStack.forEach(t => formData.append('tech_stack', t))

      // The save goes to a route handler now. As a server action it finished in
      // ~300ms but its streamed reply sometimes never reached the browser, which
      // then waited 20-40s and reported a dropped connection for a save that had
      // in fact succeeded. A plain JSON response arrives in ~150ms.
      const call = async (): Promise<ActionResult> => {
        const response = await fetch('/api/posts/save', { method: 'POST', body: formData })
        const payload = (await response.json().catch(() => null)) as ActionResult | null
        if (!payload) {
          throw new Error(`Unexpected response from the server (${response.status})`)
        }
        return payload
      }

      // A reply can be lost or stalled long after the server answered (seen:
      // 19.6s in the browser for a 359ms save, and one save whose response
      // never arrived at all). Both actions are idempotent, so a stalled
      // attempt is abandoned and re-sent rather than waited out.
      const attempt = async (ms: number) => {
        try {
          return { ok: true as const, result: await withTimeout(call(), ms) }
        } catch (error) {
          return { ok: false as const, error }
        }
      }

      // Wake the connection before the POST. Browsers retry a GET on a dead
      // connection but not a POST, so a save could be written and still be
      // reported as unreachable. A ping that stalls heals the connection in the
      // background; it is capped so an unreachable network still gets to try.
      await Promise.race([ping(), new Promise((resolve) => setTimeout(resolve, 8_000))])

      let outcome = await attempt(10_000)
      if (!outcome.ok || outcome.result === null) {
        console.warn('[PostForm] no usable reply, re-sending the save', outcome.ok ? 'stalled' : outcome.error)
        await new Promise((resolve) => setTimeout(resolve, 800))
        formData.append('_retry', '1')
        outcome = await attempt(30_000)
      }

      if (!outcome.ok) throw outcome.error

      const result = outcome.result
      if (!result) {
        addToast(
          'The server took too long to respond. Your post may still be saving — check the Posts list before trying again.',
          'error'
        )
        return
      }

      if ('error' in result && result.error) {
        addToast(result.error, 'error')
        return
      }

      if ('success' in result && result.success) {
        addToast(
          post
            ? (locale === 'ar' ? 'تم تحديث المقالة بنجاح' : locale === 'ru' ? 'Статья обновлена' : 'Post updated successfully')
            : (locale === 'ar' ? 'تم إنشاء المقالة بنجاح' : locale === 'ru' ? 'Статья создана' : 'Post created successfully'),
          'success'
        )

        setTimeout(() => {
          if (post) {
            router.push(`/${result.locale || locale}/dashboard/posts`)
          } else {
            router.push(`/${result.locale || locale}/blog/${result.slug}`)
          }
        }, 1500)
        return
      }

      addToast('The server returned an unexpected response. Please try again.', 'error')
    } catch (err) {
      console.error('[PostForm] save failed', err)
      const message = err instanceof Error ? err.message : String(err)
      addToast(
        /fetch|network|load failed|timeout|abort/i.test(message)
          ? 'The connection dropped before the server confirmed the save. Check the Posts list — the post may already be there.'
          : 'Error: ' + message,
        'error'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      <div className="rounded-2xl border border-zinc-800/50 bg-zinc-900/40 p-6 backdrop-blur-xl space-y-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-0">
            <label className="mb-1.5 block text-sm font-medium text-zinc-300">Slug</label>
            <input
              {...register('slug')}
              placeholder="my-post-slug"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950/50 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
            />
            {errors.slug && <p className="mt-1 text-xs text-red-400">{errors.slug.message}</p>}
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <Switch.Root
              checked={watch('published')}
              onCheckedChange={(v) => setValue('published', v)}
              className={cn(
                'relative h-6 w-11 rounded-full transition-colors',
                watch('published') ? 'bg-green-600' : 'bg-zinc-700'
              )}
            >
              <Switch.Thumb className="block h-5 w-5 translate-x-0.5 rounded-full bg-white transition-transform data-[state=checked]:translate-x-[22px]" />
            </Switch.Root>
            <span className="text-sm text-zinc-300">
              {watch('published') ? 'Published' : 'Draft'}
            </span>
          </label>
        </div>

        <div className="flex items-center gap-4">
          <label className="flex items-center gap-3 cursor-pointer">
            <Switch.Root
              checked={category === 'project'}
              onCheckedChange={(v) => setValue('category', v ? 'project' : 'technology')}
              className={cn(
                'relative h-6 w-11 rounded-full transition-colors',
                category === 'project' ? 'bg-cyan-600' : 'bg-zinc-700'
              )}
            >
              <Switch.Thumb className="block h-5 w-5 translate-x-0.5 rounded-full bg-white transition-transform data-[state=checked]:translate-x-[22px]" />
            </Switch.Root>
            <span className="text-sm text-zinc-300">
              {category === 'project' ? 'Project' : 'Technology Article'}
            </span>
          </label>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-800/50 bg-zinc-900/40 backdrop-blur-xl overflow-hidden">
        <Tabs.Root value={activeTab} onValueChange={setActiveTab} dir={locale === 'ar' ? 'rtl' : 'ltr'}>
          <Tabs.List className="flex border-b border-zinc-800/50 bg-zinc-950/30">
            {LOCALES.map((l) => (
              <Tabs.Trigger
                key={l}
                value={l}
                className={cn(
                  'flex-1 px-4 py-3 text-sm font-medium transition-colors',
                  activeTab === l
                    ? 'text-cyan-400 border-b-2 border-cyan-400'
                    : 'text-zinc-500 hover:text-zinc-300'
                )}
              >
                <Globe size={14} className="inline-block me-1.5" />
                {localeLabels[l]}
              </Tabs.Trigger>
            ))}
          </Tabs.List>

          {LOCALES.map((l) => (
            <Tabs.Content key={l} value={l} className="p-6 space-y-4">
              <Input
                label={`Title (${localeLabels[l]})`}
                placeholder="Enter title..."
                error={(errors.translations as any)?.[l]?.title?.message as string}
                {...register(`translations.${l}.title` as keyof PostFormValues, {
                  onChange: (e) => {
                    if (l === 'en') generateSlug(e.target.value)
                  }
                })}
              />

              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-300">
                  Description ({localeLabels[l]})
                </label>
                <textarea
                  {...register(`translations.${l}.description` as keyof PostFormValues)}
                  rows={3}
                  placeholder="Brief description..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950/50 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 resize-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-300">
                  Content (Markdown) ({localeLabels[l]})
                </label>
                <BlogEditor
                  value={watch(`translations.${l}.content` as any) || ''}
                  onChange={(v) => setValue(`translations.${l}.content` as any, v, { shouldDirty: true })}
                  locale={l}
                  draftKey={post ? `edit:${post.id}:${l}` : `new:${locale}:${l}`}
                />
              </div>
            </Tabs.Content>
          ))}
        </Tabs.Root>
      </div>

      <div className="rounded-2xl border border-zinc-800/50 bg-zinc-900/40 p-6 backdrop-blur-xl space-y-4">
        <h3 className="text-sm font-semibold text-zinc-300">Cover Image</h3>

        {coverImage ? (
          <div className="relative group">
            <img
              src={coverImage}
              alt="Cover"
              className="w-full rounded-xl object-contain bg-zinc-950/50"
              style={{ maxHeight: '70vh' }}
              onError={(e) => {
                (e.target as HTMLImageElement).src = ''
                setValue('cover_image', '')
              }}
            />
            <div className="absolute inset-0 flex items-center justify-center gap-3 rounded-xl bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-sm text-white hover:bg-white/20 transition-colors">
                <Upload size={16} />
                Change
                <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
              </label>
              <button
                type="button"
                onClick={() => setValue('cover_image', '')}
                className="rounded-lg bg-red-500/80 px-4 py-2 text-sm text-white hover:bg-red-500 transition-colors"
              >
                <X size={16} className="inline me-1" />
                Remove
              </button>
            </div>
          </div>
        ) : (
          <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-zinc-700 py-12 text-zinc-400 transition-colors hover:border-zinc-500 hover:text-zinc-300">
            {uploading ? (
              <>
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-600 border-t-cyan-400" />
                <span className="text-sm">Uploading...</span>
              </>
            ) : (
              <>
                <Upload size={32} />
                <div className="text-center">
                  <p className="text-sm font-medium">Click to upload</p>
                  <p className="text-xs text-zinc-500 mt-1">PNG, JPG or WebP</p>
                </div>
                <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
              </>
            )}
          </label>
        )}
      </div>

      <AnimatePresence>
        {category === 'project' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="rounded-2xl border border-zinc-800/50 bg-zinc-900/40 p-6 backdrop-blur-xl space-y-4 overflow-hidden"
          >
            <h3 className="text-sm font-semibold text-zinc-300">Project Details</h3>

            <Input
              label="GitHub URL"
              placeholder="https://github.com/username/repo"
              {...register('github_url')}
            />

            <Input
              label="Live Demo URL"
              placeholder="https://my-project.vercel.app"
              {...register('live_demo_url')}
            />

            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-300">Tech Stack</label>
              <div className="flex items-center gap-2 mb-3">
                <input
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTechStack() } }}
                  placeholder="Add technology..."
                  className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950/50 px-4 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
                <Button type="button" variant="secondary" size="sm" onClick={addTechStack}>
                  <Plus size={16} />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {techStack.map((tech, i) => (
                  <span key={i} className="inline-flex items-center gap-1.5 rounded-full bg-zinc-800/70 px-3 py-1 text-xs text-zinc-300">
                    <Code size={12} />
                    {tech}
                    <button type="button" onClick={() => removeTechStack(i)} className="text-zinc-500 hover:text-red-400">
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-end gap-3">
        <Button type="submit" size="lg" loading={submitting}>
          <Save size={18} />
          {post ? 'Update Post' : 'Create Post'}
        </Button>
      </div>
    </form>
  )
}