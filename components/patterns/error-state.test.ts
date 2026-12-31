import { describe, expect, it } from 'vitest'

import { describeError } from './error-state'

describe('describeError', () => {
  it('names the field instead of saying only that validation failed', () => {
    const error = {
      status: 400,
      message: 'Validation failed for body',
      fieldErrors: { websiteUrl: ['Invalid URL'] },
    }
    expect(describeError(error).message).toBe('Website url: Invalid URL')
  })

  it('keeps the server message when no field is named', () => {
    expect(describeError({ status: 400, message: 'Validation failed for params' }).message).toBe(
      'Validation failed for params',
    )
    expect(describeError({ status: 403, message: 'Only a super admin can do that' }).message).toBe(
      'Only a super admin can do that',
    )
  })
})
