import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AreaButton } from './area-dialog'

let locate: (position: unknown) => void = () => undefined
const here = { coords: { latitude: 19.0761, longitude: 72.8774 } }

function open(onChoose: (area: unknown) => void) {
  render(<AreaButton onChoose={onChoose} />)
  fireEvent.click(screen.getByRole('button', { name: 'Area: All India' }))
}

const useMyLocation = () =>
  fireEvent.click(screen.getByRole('button', { name: /use my location/i }))

describe('area dialog', () => {
  beforeEach(() => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (ok: (p: unknown) => void) => {
          locate = ok
        },
      },
    })
  })

  it('ignores a location answer that arrives after the dialog was dismissed', async () => {
    const onChoose = vi.fn()
    open(onChoose)
    useMyLocation()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    await act(async () => locate(here))
    expect(onChoose).not.toHaveBeenCalled()
  })

  it('keeps the city picked while the location was still being found', async () => {
    const onChoose = vi.fn()
    open(onChoose)
    useMyLocation()
    fireEvent.click(screen.getByRole('button', { name: /^Pune/ }))
    await act(async () => locate(here))
    expect(onChoose).toHaveBeenCalledTimes(1)
    expect(onChoose.mock.calls[0][0]).toMatchObject({ label: 'Pune' })
  })

  it('uses the distance chosen while the location was being found', async () => {
    const onChoose = vi.fn()
    open(onChoose)
    useMyLocation()
    fireEvent.click(screen.getByRole('button', { name: '10 km' }))
    await act(async () => locate(here))
    expect(onChoose).toHaveBeenCalledWith({
      lat: 19.08,
      lng: 72.88,
      radiusKm: 10,
      label: 'Mumbai',
    })
  })

  it('takes the first match when Enter is pressed in the search', () => {
    const onChoose = vi.fn()
    open(onChoose)
    const search = screen.getByRole('searchbox', { name: 'Search cities' })
    fireEvent.keyDown(search, { key: 'Enter' })
    expect(onChoose).not.toHaveBeenCalled()

    fireEvent.change(search, { target: { value: 'pun' } })
    fireEvent.keyDown(search, { key: 'Enter' })
    expect(onChoose).toHaveBeenCalledWith(expect.objectContaining({ label: 'Pune' }))
  })
})
