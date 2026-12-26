import { NextResponse } from 'next/server'

import { getSession } from '@/core/auth/session'
import { isConsoleAdmin } from '@/features/admin/access'

const NO_STORE = { 'cache-control': 'no-store' }

function sanitizeString(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value.trim()
}

/**
 * Link to the launch-interest responses sheet, for the admin console only.
 *
 * `proxy.ts` never guards `/api/*`, so this handler checks the session itself (G-A15): the
 * sheet holds people's names and emails and its URL must not reach anyone else.
 */
export async function GET() {
  let session: Awaited<ReturnType<typeof getSession>>
  try {
    session = await getSession()
  } catch {
    return NextResponse.json(
      { error: 'Could not verify your session' },
      { status: 503, headers: NO_STORE },
    )
  }
  if (!session) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401, headers: NO_STORE })
  }
  if (!isConsoleAdmin(session.user.roles)) {
    return NextResponse.json({ error: 'Admins only' }, { status: 403, headers: NO_STORE })
  }

  const responsesUrl = sanitizeString(process.env.GOOGLE_FORM_RESPONSES_URL)

  return NextResponse.json(
    { googleForm: { responsesUrl: responsesUrl || null } },
    { headers: NO_STORE },
  )
}
