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

describe('"Not listed" help text', () => {
  it('says only the host can open a personal event', () => {
    mount('')
    expect(screen.getByText(/only you can see it/i)).toBeTruthy()
    expect(screen.queryByText(/riders with the link can still open it/i)).toBeNull()
  })

  it('says a club event is for club members', () => {
    mount('c1')
    expect(
      screen.getByText(/only members of pune riders can see and book it/i),
    ).toBeTruthy()
  })
})
