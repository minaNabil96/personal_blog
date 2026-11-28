import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/supabase/server'
import { createPostRecord, updatePostRecord, type SaveResult } from '@/lib/posts/save'

export const maxDuration = 60

function reply(result: SaveResult) {
  return NextResponse.json(result, { status: 'error' in result ? 400 : 200 })
}

/**
 * Saves a post (create, or update when a `post_id` is present).
 *
 * This used to be a server action. The action itself finished in ~300ms, but
 * its streamed RSC reply regularly never reached the browser (the client waited
 * 20-40s, then reported a dropped connection for a save that had in fact
 * succeeded). A plain route handler answers with JSON that arrives in ~150ms.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 })
  }

  const id = String(formData.get('post_id') ?? '')
  return reply(
    id
      ? await updatePostRecord(user.id, id, formData)
      : await createPostRecord(user.id, formData)
  )
}
