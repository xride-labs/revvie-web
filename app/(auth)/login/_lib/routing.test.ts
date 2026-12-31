import { describe, expect, it } from 'vitest'

import {
  continueHref,
  destinationForRoles,
  needsBusinessCheck,
  resolvePostSignInPath,
  safeNextPath,
} from './routing'

describe('safeNextPath', () => {
  it('keeps same-origin paths with query and hash', () => {
    expect(safeNextPath('/clubs/abc/manage?tab=members#roles')).toBe(
      '/clubs/abc/manage?tab=members#roles',
    )
  })

  it.each([
    ['empty', ''],
    ['absolute URL', 'https://evil.example/home'],
    ['protocol-relative', '//evil.example'],
    ['backslash trick', '/\\evil.example'],
    ['embedded backslash', '/foo\\bar'],
    ['javascript scheme', 'javascript:alert(1)'],
    ['control character', '/home\n'.replace('\n', '\u0001')],
    ['login loop', '/login?next=/home'],
    ['continue loop', '/continue'],
    ['api route', '/api/admin/launch-interest'],
  ])('rejects %s', (_label, value) => {
    expect(safeNextPath(value)).toBeNull()
  })

  it('handles null and undefined', () => {
    expect(safeNextPath(null)).toBeNull()
    expect(safeNextPath(undefined)).toBeNull()
  })
})

describe('destinationForRoles', () => {
  it('sends club managers to the club console', () => {
    expect(destinationForRoles(['USER', 'CLUB_OWNER'])).toBe('/home')
    expect(destinationForRoles(['CLUB_MODERATOR', 'BRAND_OWNER'])).toBe('/home')
  })

  it('sends brand owners to the brand portal', () => {
    expect(destinationForRoles(['BRAND_ADMIN'])).toBe('/brand/dashboard')
  })

  it('sends platform admins without a club or brand role to the admin console', () => {
    expect(destinationForRoles(['ADMIN'])).toBe('/admin')
    expect(destinationForRoles(['CO_ADMIN'])).toBe('/admin')
    expect(destinationForRoles(['SUPER_ADMIN'])).toBe('/admin')
  })

  it('keeps platform moderators out of the admin console (backend requireAdmin rejects them)', () => {
    expect(destinationForRoles(['MODERATOR'])).toBe('/home')
  })

  it('sends riders to /home, where the console shows the get-the-app screen', () => {
    expect(destinationForRoles(['USER'])).toBe('/home')
    expect(destinationForRoles([])).toBe('/home')
    expect(destinationForRoles(undefined)).toBe('/home')
  })
})

describe('needsBusinessCheck', () => {
  it('asks only when no role names a console and no page was asked for', () => {
    expect(needsBusinessCheck(['USER'], null)).toBe(true)
    expect(needsBusinessCheck(['MODERATOR'], null)).toBe(true)
    expect(needsBusinessCheck(['BRAND_ADMIN'], null)).toBe(false)
    expect(needsBusinessCheck(['ADMIN'], null)).toBe(false)
    expect(needsBusinessCheck(['USER'], '/events/my-tickets')).toBe(false)
  })
})

describe('resolvePostSignInPath / continueHref', () => {
  it('prefers a safe next path over the role default', () => {
    expect(resolvePostSignInPath(['BRAND_OWNER'], '/brand/products')).toBe(
      '/brand/products',
    )
    expect(resolvePostSignInPath(['BRAND_OWNER'], '//evil')).toBe('/brand/dashboard')
  })

  it('builds the hand-off URL with an encoded next', () => {
    expect(continueHref(null)).toBe('/continue')
    expect(continueHref('/clubs/a?b=c')).toBe('/continue?next=%2Fclubs%2Fa%3Fb%3Dc')
    expect(continueHref('https://evil.example')).toBe('/continue')
  })
})
