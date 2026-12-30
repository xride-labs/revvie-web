import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import CreateListingPage from './page'

const api = vi.hoisted(() => ({ create: vi.fn(), reverse: vi.fn() }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), back: vi.fn() }),
}))
vi.mock('@/features/marketplace/api', () => ({
  useCreateListingMutation: () => [api.create],
  useUpdateListingMutation: () => [vi.fn()],
}))
vi.mock('@/features/media/api', () => ({
  useUploadListingImageMutation: () => [vi.fn()],
}))
vi.mock('@/features/places/api', () => ({
  useLazyPlacesSearchQuery: () => [vi.fn(), {}],
  useLazyPlacesReverseQuery: () => [api.reverse],
}))

const ok = <T,>(value: T) => ({ unwrap: () => Promise.resolve(value) })

// Radix measures its controls; jsdom has no ResizeObserver.
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
)

function choose(select: string, option: string) {
  fireEvent.keyDown(screen.getByRole('combobox', { name: select }), { key: 'ArrowDown' })
  fireEvent.click(screen.getByRole('option', { name: option }))
}

function fill() {
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Riding jacket' } })
  fireEvent.change(screen.getByLabelText('Price (₹)'), { target: { value: '9000' } })
  fireEvent.change(screen.getByLabelText('Description'), {
    target: { value: 'Worn twice, size L, no marks.' },
  })
  choose('Category', 'Riding gear')
  choose('Condition', 'Good')
}

describe('new listing', () => {
  beforeEach(() => {
    api.create.mockReset()
    api.create.mockReturnValue(ok({ listing: { id: 'l1' } }))
    api.reverse.mockReturnValue(
      ok({ place: { label: 'Baner, Pune', city: 'Pune', lat: 18.56, lng: 73.78 } }),
    )
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (done: (p: unknown) => void) =>
          done({ coords: { latitude: 18.55912, longitude: 73.77683 } }),
      },
    })
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('needs a picked place before publishing', async () => {
    render(<CreateListingPage />)
    fill()
    fireEvent.click(screen.getByRole('button', { name: 'Publish listing' }))
    expect(await screen.findByText('Choose where the item is')).toBeInTheDocument()
    expect(api.create).not.toHaveBeenCalled()
  })

  it('publishes with coordinates, so buyers nearby can find it', async () => {
    render(<CreateListingPage />)
    fill()
    fireEvent.click(screen.getByRole('button', { name: /use my location/i }))
    await screen.findByText('Baner, Pune')
    fireEvent.click(screen.getByRole('button', { name: 'Publish listing' }))

    await waitFor(() => expect(api.create).toHaveBeenCalled())
    expect(api.create.mock.calls[0][0]).toMatchObject({
      locationLabel: 'Baner, Pune',
      city: 'Pune',
      latitude: 18.56,
      longitude: 73.78,
    })
  })
})
