import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import CreateClubPage from './page'

const api = vi.hoisted(() => ({ create: vi.fn(), reverse: vi.fn() }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), back: vi.fn() }),
}))
vi.mock('@/features/clubs/api', () => ({
  useCreateClubMutation: () => [api.create, { isLoading: false }],
}))
vi.mock('@/features/media/api', () => ({ useUploadClubImageMutation: () => [vi.fn()] }))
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

describe('create a club', () => {
  beforeEach(() => {
    api.create.mockReset()
    api.create.mockReturnValue(ok({ club: { id: 'c1' } }))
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
  })

  const name = () =>
    fireEvent.change(screen.getByLabelText('Club name'), {
      target: { value: 'Deccan Riders' },
    })

  it('needs a home base', async () => {
    render(<CreateClubPage />)
    name()
    fireEvent.click(screen.getByRole('button', { name: 'Create club' }))
    expect(await screen.findByText("Choose your club's home base")).toBeInTheDocument()
    expect(api.create).not.toHaveBeenCalled()
  })

  it('cannot create the same club twice while the page moves on', async () => {
    render(<CreateClubPage />)
    name()
    fireEvent.click(screen.getByRole('button', { name: /use my location/i }))
    await screen.findByText('Baner, Pune')
    fireEvent.click(screen.getByRole('button', { name: 'Create club' }))
    await waitFor(() => expect(api.create).toHaveBeenCalled())
    const submit = screen.getByRole('button', { name: /creat/i })
    await waitFor(() => expect(submit).toBeDisabled())
    fireEvent.click(submit)
    expect(api.create).toHaveBeenCalledTimes(1)
  })

  it('takes the user to the first thing missing', () => {
    render(<CreateClubPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Create club' }))
    expect(screen.getByLabelText('Club name')).toHaveFocus()
  })

  it('saves the home base with coordinates', async () => {
    render(<CreateClubPage />)
    name()
    fireEvent.click(screen.getByRole('button', { name: /use my location/i }))
    await screen.findByText('Baner, Pune')
    fireEvent.click(screen.getByRole('button', { name: 'Create club' }))
    await waitFor(() => expect(api.create).toHaveBeenCalled())
    expect(api.create.mock.calls[0][0]).toMatchObject({
      location: 'Baner, Pune',
      latitude: 18.56,
      longitude: 73.78,
    })
  })
})
