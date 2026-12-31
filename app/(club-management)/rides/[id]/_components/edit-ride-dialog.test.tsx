import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { RideDetailWithCrew } from '@/features/rides/schemas'
import type { PlaceValue } from '@/features/route-places/schemas'

import { EditRideDialog } from './edit-ride-dialog'

const update = vi.hoisted(() => vi.fn())

vi.mock('@/features/rides/api', () => ({
  useUpdateRideMutation: () => [update, { isLoading: false }],
}))
vi.mock('@/features/route-places/place-field', () => ({
  PlaceField: ({
    label,
    value,
    onChange,
    hint,
  }: {
    label: string
    value: PlaceValue | null
    onChange: (v: PlaceValue | null) => void
    hint?: React.ReactNode
  }) =>
    value ? (
      <button type="button" onClick={() => onChange(null)}>
        Clear {label.toLowerCase()}
      </button>
    ) : (
      <div>{hint}</div>
    ),
}))
vi.mock('../../_components/level-pace-fields', () => ({ LevelPaceFields: () => null }))

const ride = {
  id: 'r1',
  title: 'Sunday run',
  description: null,
  startLocation: 'Indiranagar',
  startLat: 12.97,
  startLng: 77.64,
  endLocation: 'Nandi Hills',
  endLat: 13.37,
  endLng: 77.68,
  scheduledAt: '2027-02-14T01:00:00.000Z',
  distance: 62,
  duration: 90,
  experienceLevel: null,
  pace: null,
} as unknown as RideDetailWithCrew

const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

describe('EditRideDialog', () => {
  beforeEach(() => {
    update.mockReset()
    update.mockReturnValue({ unwrap: () => Promise.resolve({}) })
  })

  it('takes off a cleared destination, distance and duration', async () => {
    render(<EditRideDialog ride={ride} open onOpenChange={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Clear destination' }))
    type(/planned distance/i, '')
    type(/planned duration/i, '')
    save()

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(update).toHaveBeenCalledWith({
      rideId: 'r1',
      data: {
        endLocation: null,
        endLat: null,
        endLng: null,
        distance: null,
        duration: null,
        // The stored route line ran to the old destination.
        routeData: '',
      },
    })
  })

  it('says nothing about fields it was not asked to change', async () => {
    const bare = {
      ...ride,
      endLocation: 'Typed by hand',
      endLat: null,
      endLng: null,
      distance: null,
      duration: null,
    } as unknown as RideDetailWithCrew
    render(<EditRideDialog ride={bare} open onOpenChange={vi.fn()} />)
    type(/ride name/i, 'Monday run')
    save()

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(update).toHaveBeenCalledWith({ rideId: 'r1', data: { title: 'Monday run' } })
  })

  it('removes a destination typed by hand, which has no pin to clear', async () => {
    const typed = { ...ride, endLat: null, endLng: null } as unknown as RideDetailWithCrew
    render(<EditRideDialog ride={typed} open onOpenChange={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Remove it' }))
    save()

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(update).toHaveBeenCalledWith({ rideId: 'r1', data: { endLocation: null } })
  })
})
