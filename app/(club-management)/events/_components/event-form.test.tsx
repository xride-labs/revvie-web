import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { emptyEventDraft } from '@/features/events/event-draft'

import { EventForm } from './event-form'

vi.mock('@/features/route-places/place-field', () => ({ PlaceField: () => null }))

const mount = (clubId: string) =>
  render(
    <EventForm
      mode="create"
      draft={{ ...emptyEventDraft(), listing: 'unlisted', clubId }}
      onChange={vi.fn()}
      errors={{}}
      clubs={[{ id: 'c1', name: 'Pune Riders' }]}
      submitting={false}
      submitLabel="Create"
      cancelHref="/events/hosting"
      onSubmit={vi.fn()}
    />,
  )

describe('who can find it', () => {
  it('offers no hidden option for a new personal event', () => {
    mount('')
    expect(screen.queryByRole('radiogroup', { name: 'Who can find it' })).toBeNull()
    expect(screen.getByText(/anyone can find it and book/i)).toBeTruthy()
  })

  it('offers "Club members only" for a club event', () => {
    mount('c1')
    expect(screen.getByRole('radio', { name: /club members only/i })).toBeTruthy()
    expect(
      screen.getByText(/only members of pune riders can see and book it/i),
    ).toBeTruthy()
  })
})
