import { describe, expect, it } from 'vitest'

import { commentInputSchema, commentPageSchema } from './schemas'

describe('comment schemas', () => {
  it('parses a GET /posts/:id/comments page', () => {
    const parsed = commentPageSchema.parse({
      comments: [
        {
          id: 'k1',
          content: 'See you at the start',
          author: { id: 'u1', name: 'Asha', username: null, avatar: null },
          createdAt: '2026-12-24T09:00:00.000Z',
        },
      ],
      hasMore: false,
    })
    expect(parsed.comments[0].author.username).toBeNull()
  })

  it('validates comment text like the backend', () => {
    expect(commentInputSchema.safeParse('   ').success).toBe(false)
    expect(commentInputSchema.safeParse('x'.repeat(500)).success).toBe(true)
    expect(commentInputSchema.safeParse('x'.repeat(501)).success).toBe(false)
    expect(commentInputSchema.parse('  ok  ')).toBe('ok')
  })
})
