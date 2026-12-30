import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { describeHit, type PickedPlace } from './place'
import { PlacePicker } from './place-picker'

const api = vi.hoisted(() => ({
  search: vi.fn(),
  reverse: vi.fn(),
  searchState: {} as Record<string, unknown>,
}))

vi.mock('./api', () => ({
  useLazyPlacesSearchQuery: () => [api.search, api.searchState],
  useLazyPlacesReverseQuery: () => [api.reverse, { isFetching: false }],
}))

const hit = describeHit({
  geometry: { coordinates: [73.77683, 18.55912] },
  properties: { name: 'Baner', osm_value: 'suburb', city: 'Pune' },
})

function Harness({ onPick }: { onPick: (place: PickedPlace | null) => void }) {
  const [value, setValue] = React.useState<PickedPlace | null>(null)
  return (
    <PlacePicker
      label="Location"
      value={value}
      onChange={(next) => {
        setValue(next)
        onPick(next)
      }}
    />
  )
}

async function type(text: string) {
  fireEvent.change(screen.getByRole('combobox', { name: 'Location' }), {
    target: { value: text },
  })
  await act(() => new Promise((r) => setTimeout(r, 400)))
}

describe('PlacePicker', () => {
  beforeEach(() => {
    api.search.mockReset()
    api.reverse.mockReset()
    api.searchState = {
      originalArgs: { q: 'baner', final: false },
      data: { hits: [hit], superseded: false },
      isFetching: false,
      isError: false,
    }
  })

  it('searches through our own proxy and hands back the picked point', async () => {
    const onPick = vi.fn()
    render(<Harness onPick={onPick} />)
    await type('baner')
    expect(api.search).toHaveBeenCalledWith({ q: 'baner', final: false })

    fireEvent.click(screen.getByRole('option', { name: /baner/i }))
    expect(onPick).toHaveBeenCalledWith({
      label: 'Baner, Pune',
      city: 'Pune',
      lat: 18.56,
      lng: 73.78,
    })
    expect(screen.getByText('Baner, Pune')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Change location' }))
    expect(onPick).toHaveBeenLastCalledWith(null)
  })

  it('fills from the device position, rounded', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (ok: (p: unknown) => void) =>
          ok({ coords: { latitude: 18.559123, longitude: 73.776834 } }),
      },
    })
    api.reverse.mockReturnValue({ unwrap: () => Promise.resolve(hit) })
    const onPick = vi.fn()
    render(<Harness onPick={onPick} />)

    fireEvent.click(screen.getByRole('button', { name: /use my location/i }))
    await waitFor(() =>
      expect(onPick).toHaveBeenCalledWith({
        label: 'Baner, Pune',
        city: 'Pune',
        lat: 18.56,
        lng: 73.78,
      }),
    )
  })

  it('offers a retry when search fails', async () => {
    api.searchState = {
      originalArgs: { q: 'baner', final: false },
      isFetching: false,
      isError: true,
    }
    render(<Harness onPick={vi.fn()} />)
    await type('baner')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(api.search).toHaveBeenLastCalledWith({ q: 'baner', final: true })
  })

  const geolocation = (getCurrentPosition: unknown) =>
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    })

  it('keeps the picked place when its label is clicked', async () => {
    const onPick = vi.fn()
    render(<Harness onPick={onPick} />)
    await type('baner')
    fireEvent.click(screen.getByRole('option', { name: /baner/i }))

    fireEvent.click(screen.getByText('Location'))
    expect(onPick).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Baner, Pune')).toBeInTheDocument()
  })

  it('keeps the deliberate search when Enter beats the as-you-type one', async () => {
    render(<Harness onPick={vi.fn()} />)
    const input = screen.getByRole('combobox', { name: 'Location' })
    fireEvent.change(input, { target: { value: 'baner' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    await act(() => new Promise((r) => setTimeout(r, 400)))
    expect(api.search.mock.calls).toEqual([[{ q: 'baner', final: true }]])
  })

  it('offers a retry, not "no places", when another search replaced this one', async () => {
    api.searchState = {
      originalArgs: { q: 'baner', final: false },
      data: { hits: [], superseded: true },
      isFetching: false,
      isError: false,
    }
    render(<Harness onPick={vi.fn()} />)
    await type('baner')
    expect(screen.queryByText(/no places found/i)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })

  it('never lets a slow location answer replace a later choice', async () => {
    let locate: (position: unknown) => void = () => undefined
    geolocation((ok: (p: unknown) => void) => {
      locate = ok
    })
    api.reverse.mockReturnValue({
      unwrap: () =>
        Promise.resolve({ ...hit, place: { ...hit.place, label: 'Aundh, Pune' } }),
    })
    const onPick = vi.fn()
    render(<Harness onPick={onPick} />)
    fireEvent.click(screen.getByRole('button', { name: /use my location/i }))
    await type('baner')
    fireEvent.click(screen.getByRole('option', { name: /baner/i }))

    await act(async () => locate({ coords: { latitude: 18.55, longitude: 73.8 } }))
    expect(onPick).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Baner, Pune')).toBeInTheDocument()
  })

  it('says "blocked" only when permission was refused', () => {
    geolocation((_ok: unknown, fail: (e: unknown) => void) => fail({ code: 3 }))
    const { unmount } = render(<Harness onPick={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /use my location/i }))
    expect(screen.getByText(/couldn't get your location/i)).toBeInTheDocument()
    expect(screen.queryByText(/blocked/i)).not.toBeInTheDocument()
    unmount()

    geolocation((_ok: unknown, fail: (e: unknown) => void) => fail({ code: 1 }))
    render(<Harness onPick={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /use my location/i }))
    expect(screen.getByText(/location is blocked/i)).toBeInTheDocument()
  })

  it('moves focus to whatever replaced the control just used', async () => {
    render(<Harness onPick={vi.fn()} />)
    await type('baner')
    fireEvent.click(screen.getByRole('option', { name: /baner/i }))
    const change = screen.getByRole('button', { name: 'Change location' })
    expect(change).toHaveFocus()

    fireEvent.click(change)
    expect(screen.getByRole('combobox', { name: 'Location' })).toHaveFocus()
  })

  it('does not submit the form on Enter', () => {
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault())
    render(
      <form onSubmit={onSubmit}>
        <Harness onPick={vi.fn()} />
        <button type="submit">Publish</button>
      </form>,
    )
    const enterAllowed = fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' })
    expect(enterAllowed).toBe(false)
  })
})
