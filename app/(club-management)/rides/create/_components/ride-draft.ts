import type { CreateRideInput } from '@/features/rides/schemas'
import type { PlaceValue } from '@/features/route-places/schemas'

/** Form state for /rides/create. Strings mirror the inputs; parsing happens on submit. */
export interface RideDraft {
  title: string
  description: string
  start: PlaceValue | null
  end: PlaceValue | null
  stops: PlaceValue[]
  /** yyyy-mm-dd */
  date: string
  /** HH:mm */
  time: string
  /** km */
  distance: string
  /** minutes */
  duration: string
  experienceLevel: string
  pace: string
  privacy: 'default' | 'PUBLIC' | 'FRIENDS_ONLY'
}

export type RideDraftErrors = Partial<
  Record<'title' | 'start' | 'date' | 'time' | 'distance' | 'duration', string>
>

/** Local date + time -> Date in the browser's zone; null when either part is missing/invalid. */
export function draftScheduledAt(draft: Pick<RideDraft, 'date' | 'time'>): Date | null {
  if (!draft.date || !draft.time) return null
  const d = new Date(`${draft.date}T${draft.time}`)
  return Number.isNaN(d.getTime()) ? null : d
}

export function validateRideDraft(draft: RideDraft, now: Date): RideDraftErrors {
  const errors: RideDraftErrors = {}
  if (!draft.title.trim()) errors.title = 'Give the ride a name.'
  if (!draft.start) errors.start = 'Pick a meeting point from the search results.'
  if (!draft.date) errors.date = 'Pick a date.'
  if (!draft.time) errors.time = 'Pick a meeting time.'
  const when = draftScheduledAt(draft)
  if (when && when.getTime() < now.getTime()) errors.date = 'Pick a date and time in the future.'
  if (draft.distance) {
    const km = Number(draft.distance)
    if (!(km > 0)) errors.distance = 'Enter a distance above 0.'
  }
  if (draft.duration) {
    const min = Number(draft.duration)
    if (!(Number.isInteger(min) && min > 0)) errors.duration = 'Enter whole minutes above 0.'
  }
  return errors
}

/** Maps a valid draft to `POST /rides`. Call only after `validateRideDraft` returned {}. */
export function buildCreateRidePayload(draft: RideDraft): CreateRideInput {
  const start = draft.start!
  const when = draftScheduledAt(draft)
  return {
    title: draft.title.trim(),
    ...(draft.description.trim() ? { description: draft.description.trim() } : {}),
    startLocation: start.name,
    startLat: start.lat,
    startLng: start.lng,
    ...(draft.end
      ? { endLocation: draft.end.name, endLat: draft.end.lat, endLng: draft.end.lng }
      : {}),
    ...(draft.stops.length
      ? {
          waypoints: draft.stops.map((s) => ({ latitude: s.lat, longitude: s.lng, name: s.name })),
        }
      : {}),
    ...(when ? { scheduledAt: when.toISOString() } : {}),
    ...(draft.distance ? { distance: Number(draft.distance) } : {}),
    ...(draft.duration ? { duration: Number(draft.duration) } : {}),
    ...(draft.experienceLevel ? { experienceLevel: draft.experienceLevel } : {}),
    ...(draft.pace ? { pace: draft.pace } : {}),
    ...(draft.privacy !== 'default' ? { privacyLevel: draft.privacy } : {}),
    keepPermanently: false,
  }
}
