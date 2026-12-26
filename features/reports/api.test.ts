import { describe, expect, it } from 'vitest'

import { createReportInputSchema, reportTitle } from './api'

describe('reportTitle', () => {
  it('prefixes the reason and caps at 160 characters', () => {
    expect(reportTitle('spam', 'post by Asha')).toBe('Spam or scam: post by Asha')
    expect(reportTitle('other', 'x'.repeat(300))).toHaveLength(160)
  })
})

describe('createReportInputSchema', () => {
  it('accepts a report without details and rejects too-short details', () => {
    const base = { type: 'user', title: 'Spam or scam: Asha', reportedItemId: 'u1' } as const
    expect(createReportInputSchema.safeParse(base).success).toBe(true)
    expect(createReportInputSchema.safeParse({ ...base, description: 'bad' }).success).toBe(
      false,
    )
  })
})
