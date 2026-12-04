'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { getCurrentUser } from '@/lib/supabase/server'

/**
 * Server actions used to swallow every failure, so a broken delete looked like
 * a button that spins forever with nothing in the logs.
 */
function failure(action: string, e: unknown) {
  const aborted =
    e instanceof Error && (e.name === 'AbortError' || /aborted|timeout/i.test(e.message))
  console.error(`[${action}] failed${aborted ? ' (timed out)' : ''}`, e)
  if (aborted) {
    return { error: 'The server could not reach the database in time. Please try again.' }
  }
  return { error: e instanceof Error ? e.message : 'Unknown error' }
}

export async function deletePost(formData: FormData) {
  try {
    const id = formData.get('id') as string
    const locale = formData.get('locale') as string || 'ar'

    const user = await getCurrentUser()
    if (!user) return { error: 'Unauthorized' }

    const admin = createAdminClient()
    const { data: existing } = await admin
      .from('posts')
      .select('author_id')
      .eq('id', id)
      .single()

    if (!existing) return { error: 'Post not found' }
    if (existing.author_id !== user.id) return { error: 'Forbidden' }

    const { error } = await admin.from('posts').delete().eq('id', id).eq('author_id', user.id)
    if (error) return { error: error.message }

    revalidatePath(`/${locale}/dashboard/posts`)
    revalidatePath(`/${locale}/blog`)
    revalidatePath('/sitemap.xml')
    return { success: true }
  } catch (e) {
    return failure('deletePost', e)
  }
}
