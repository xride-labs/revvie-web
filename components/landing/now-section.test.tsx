import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { publicListingsSummaryResponseSchema } from '@/features/landing/schemas'

import { NowSection } from './now-section'

const { listings } = publicListingsSummaryResponseSchema.parse({
  listings: [
    {
      id: 'l1',
      title: 'Touring jacket',
      price: 4000,
      currency: 'INR',
      condition: 'Like New',
      locationLabel: 'Koramangala, Bengaluru',
      featured: true,
      images: [],
    },
    {
      id: 'l2',
      title: 'Chain lube',
      price: 400,
      currency: 'INR',
      condition: null,
      locationLabel: 'Baner, Pune',
      featured: false,
      images: [],
    },
  ],
})

describe('NowSection listings', () => {
  it('shows each place on its own line and labels only the paid one', () => {
    render(
      <NowSection
        events={{ ok: true, items: [] }}
        listings={{ ok: true, items: listings }}
      />,
    )
    expect(screen.getByText('Koramangala, Bengaluru')).toBeInTheDocument()
    expect(screen.getByText('Baner, Pune')).toBeInTheDocument()
    expect(screen.getByText('Sponsored · Like New')).toBeInTheDocument()
    expect(screen.getAllByText(/Sponsored/)).toHaveLength(1)
  })
})
