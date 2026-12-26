import { describe, expect, it } from 'vitest'

import { toEventsPage } from './moderation'

describe('toEventsPage', () => {
  it('maps the events feed shape onto items + pagination', () => {
    const page = toEventsPage(
      {
        events: [
          {
            id: 'e1',
            title: 'Night run',
            scheduledAt: '2026-12-31T18:00:00Z',
            status: 'PLANNED',
            isFeatured: true,
          },
        ],
        total: 41,
        page: 3,
        totalPages: 3,
      },
      20,
    )
    expect(page.items).toHaveLength(1)
    expect(page.pagination).toEqual({ page: 3, limit: 20, total: 41, totalPages: 3 })
  })

  it('survives a missing or odd body without inventing rows', () => {
    expect(toEventsPage(undefined, 20)).toEqual({
      items: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
    })
  })
})
