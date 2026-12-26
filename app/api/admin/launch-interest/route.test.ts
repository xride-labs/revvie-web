import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const session = vi.hoisted(() => ({ value: null as unknown, throws: false }))

vi.mock('@/core/auth/session', () => ({
  getSession: vi.fn(async () => {
    if (session.throws) throw new Error('upstream down')
    return session.value
  }),
}))

import { GET } from './route'

const signedIn = (roles: string[]) => ({
  user: { id: 'u1', email: null, name: null, image: null, phone: null, roles },
  session: { id: 's1', token: 't', expiresAt: '2027-01-01' },
})

describe('GET /api/admin/launch-interest', () => {
  beforeEach(() => {
    session.value = null
    session.throws = false
    vi.stubEnv('GOOGLE_FORM_RESPONSES_URL', 'https://sheet.example/responses')
  })
  afterEach(() => vi.unstubAllEnvs())

  it('rejects signed-out callers without leaking the sheet URL', async () => {
    const res = await GET()
    expect(res.status).toBe(401)
    expect(JSON.stringify(await res.json())).not.toContain('sheet.example')
  })

  it('rejects signed-in non-admins, moderators included', async () => {
    for (const roles of [['RIDER'], ['CLUB_OWNER'], ['MODERATOR']]) {
      session.value = signedIn(roles)
      const res = await GET()
      expect(res.status).toBe(403)
    }
  })

  it('returns the sheet URL to admins and co-admins', async () => {
    for (const roles of [['ADMIN'], ['CO_ADMIN']]) {
      session.value = signedIn(roles)
      const res = await GET()
      expect(res.status).toBe(200)
      expect(await res.json()).toEqual({
        googleForm: { responsesUrl: 'https://sheet.example/responses' },
      })
    }
  })

  it('fails closed when the session cannot be checked', async () => {
    session.throws = true
    const res = await GET()
    expect(res.status).toBe(503)
  })
})
