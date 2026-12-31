import { describe, expect, it } from 'vitest'

import { mutationErrorMessage } from './errors'

describe('mutationErrorMessage', () => {
  it('shows the field message when the server only says validation failed', () => {
    const error = {
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed for body',
      fieldErrors: { amountPaise: ['That amount is too large'] },
    }
    expect(mutationErrorMessage(error, 'fallback')).toBe('That amount is too large')
  })

  it('falls back when a validation error carries no field messages', () => {
    const error = { status: 400, message: 'Validation failed for params' }
    expect(mutationErrorMessage(error, 'Try again.')).toBe('Try again.')
  })

  it('keeps a specific 4xx message and hides a 500', () => {
    expect(mutationErrorMessage({ status: 403, message: 'Only the creator can edit' }, 'x')).toBe(
      'Only the creator can edit',
    )
    expect(mutationErrorMessage({ status: 500, message: 'boom' }, 'Try again.')).toBe('Try again.')
  })
})
