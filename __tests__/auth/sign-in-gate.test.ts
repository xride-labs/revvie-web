// @vitest-environment node
import { NextRequest } from 'next/server'
import { describe, expect, it } from 'vitest'

import { proxy } from '@/proxy'

const SESSION_COOKIE = 'better-auth.session_token=anything'

const visit = (path: string, cookie?: string) =>
  proxy(
    new NextRequest(`http://localhost:3000${path}`, {
      headers: { host: 'localhost:3000', ...(cookie && { cookie }) },
    }),
  )

const redirectOf = async (path: string, cookie?: string) =>
  (await visit(path, cookie)).headers.get('location')

describe('the sign-in gate', () => {
  it('moves a cookie holder on from a plain visit to /login', async () => {
    expect(await redirectOf('/login', SESSION_COOKIE)).toBe('http://localhost:3000/home')
  })

  // The cookie may be dead, and then the page at `next` sends the visitor straight back.
  it('lets /login?next= through with a cookie, so a dead one cannot loop', async () => {
    expect(await redirectOf('/login?next=%2Fhome', SESSION_COOKIE)).toBeNull()
  })

  it('sends a visitor without a cookie to sign in, keeping where they were going', async () => {
    expect(await redirectOf('/rides/create?x=1')).toBe(
      'http://localhost:3000/login?next=%2Frides%2Fcreate%3Fx%3D1',
    )
  })
})
