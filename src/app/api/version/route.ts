import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

/**
 * Identifies the deployment the server is currently running.
 *
 * An open editor tab keeps the JS bundle it loaded; after a deploy its
 * server-action IDs no longer exist and saves fail with "Server Action ... was
 * not found on the server". The stale-build banner compares this id against the
 * one it saw on mount and offers a refresh.
 */
export function GET() {
  const id =
    process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.VERCEL_DEPLOYMENT_ID ?? 'local'

  return NextResponse.json(
    { id },
    { headers: { 'cache-control': 'no-store' } }
  )
}
