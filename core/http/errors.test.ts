import { describe, expect, it } from 'vitest'

import { toFieldErrors } from './errors'

describe('toFieldErrors', () => {
  it('reads what the backend validation middleware sends', () => {
    expect(
      toFieldErrors({ target: 'body', errors: { ctaUrl: ['Invalid URL'] } }),
    ).toEqual({ ctaUrl: ['Invalid URL'] })
  })

  it('reads a zod flatten and a plain map', () => {
    expect(
      toFieldErrors({ formErrors: [], fieldErrors: { email: ['Invalid email'] } }),
    ).toEqual({ email: ['Invalid email'] })
    expect(toFieldErrors({ email: 'Invalid email' })).toEqual({
      email: ['Invalid email'],
    })
  })

  it('gives nothing rather than guessing', () => {
    expect(toFieldErrors(undefined)).toBeUndefined()
    expect(toFieldErrors({ count: 3 })).toBeUndefined()
  })
})
