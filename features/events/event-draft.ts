import type { CreateEventInput, EventItem, UpdateEventInput } from './schemas'

/**
 * Event form logic shared by /events/create and /events/[id]/edit. Pure functions so the
 * rules are unit-tested (event-draft.test.ts). Limits mirror the backend validators in
 * `backend/src/routes/event/event.routes.ts` (createEventSchema / createTicketTierSchema).
 */

/** Same keys the mobile app and `GET /events?category=` use. */
export const EVENT_CATEGORIES = [
  { value: 'MEETUP', label: 'Meetup' },
  { value: 'TRACK_DAY', label: 'Track day' },
  { value: 'RALLY', label: 'Rally' },
  { value: 'WORKSHOP', label: 'Workshop' },
  { value: 'TOUR', label: 'Tour' },
] as const

export function eventCategoryLabel(value: string | null | undefined): string {
  if (!value) return 'Event'
  return EVENT_CATEGORIES.find((c) => c.value === value)?.label ?? value.replace(/_/g, ' ').toLowerCase()
}

export const MAX_TIERS = 10
/** What the backend uses when a free event has no capacity (`quantity: maxAttendees || 200`). */
export const DEFAULT_FREE_CAPACITY = 200

export interface TierDraft {
  name: string
  description: string
  /** rupees */
  price: string
  quantity: string
  maxPerUser: string
}

export interface EventDraft {
  title: string
  description: string
  category: string
  /** '' = hosted by you, not a club. */
  clubId: string
  /** listed = PUBLIC; unlisted = CLUB_ONLY (club events) or PRIVATE. */
  listing: 'listed' | 'unlisted'
  /** datetime-local values */
  startsAt: string
  endsAt: string
  venue: { name: string; lat: number; lng: number } | null
  /** Free text venue kept from an older event that has no coordinates. */
  venueText: string
  bannerImage: string
  ticketUrl: string
  capacity: string
  ticketing: 'free' | 'tiers'
  tiers: TierDraft[]
}

export type EventDraftErrors = Partial<
  Record<
    'title' | 'startsAt' | 'endsAt' | 'bannerImage' | 'ticketUrl' | 'capacity' | 'tiers',
    string
  >
> & { tierFields?: Record<number, Partial<Record<keyof TierDraft, string>>> }

export const emptyTier = (): TierDraft => ({
  name: '',
  description: '',
  price: '',
  quantity: '',
  maxPerUser: '5',
})

export const emptyEventDraft = (): EventDraft => ({
  title: '',
  description: '',
  category: 'MEETUP',
  clubId: '',
  listing: 'listed',
  startsAt: '',
  endsAt: '',
  venue: null,
  venueText: '',
  bannerImage: '',
  ticketUrl: '',
  capacity: '',
  ticketing: 'free',
  tiers: [emptyTier()],
})

function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

const isPositiveInt = (v: string) => /^\d+$/.test(v.trim()) && Number(v) > 0
const isMoney = (v: string) => /^\d+(\.\d{1,2})?$/.test(v.trim())

export function validateEventDraft(
  draft: EventDraft,
  opts: { now: Date; mode: 'create' | 'edit' },
): EventDraftErrors {
  const errors: EventDraftErrors = {}
  const title = draft.title.trim()
  if (title.length < 3) errors.title = 'Use at least 3 characters.'
  else if (title.length > 120) errors.title = 'Keep it under 120 characters.'

  const start = draft.startsAt ? new Date(draft.startsAt) : null
  if (!start || Number.isNaN(start.getTime())) errors.startsAt = 'Pick when the event starts.'
  else if (opts.mode === 'create' && start.getTime() < opts.now.getTime()) {
    errors.startsAt = 'Pick a time in the future.'
  }
  if (draft.endsAt) {
    const end = new Date(draft.endsAt)
    if (Number.isNaN(end.getTime())) errors.endsAt = 'Pick a valid end time.'
    else if (start && end.getTime() <= start.getTime()) errors.endsAt = 'End after the start.'
  }

  if (draft.bannerImage.trim() && !isHttpUrl(draft.bannerImage.trim())) {
    errors.bannerImage = 'Paste a full link that starts with https://'
  }
  if (draft.ticketUrl.trim() && !isHttpUrl(draft.ticketUrl.trim())) {
    errors.ticketUrl = 'Paste a full link that starts with https://'
  }
  if (draft.capacity.trim() && !isPositiveInt(draft.capacity)) {
    errors.capacity = 'Enter a whole number above 0.'
  }

  if (opts.mode === 'create' && draft.ticketing === 'tiers') {
    if (draft.tiers.length === 0) errors.tiers = 'Add at least one ticket type.'
    if (draft.tiers.length > MAX_TIERS) errors.tiers = `Up to ${MAX_TIERS} ticket types.`
    const tierFields: NonNullable<EventDraftErrors['tierFields']> = {}
    draft.tiers.forEach((t, i) => {
      const f: Partial<Record<keyof TierDraft, string>> = {}
      const name = t.name.trim()
      if (name.length < 2 || name.length > 60) f.name = 'Use 2 to 60 characters.'
      if (!isMoney(t.price)) f.price = 'Enter a price, 0 for free.'
      if (!isPositiveInt(t.quantity)) f.quantity = 'Whole number above 0.'
      if (!isPositiveInt(t.maxPerUser)) f.maxPerUser = 'Whole number above 0.'
      else if (Number(t.maxPerUser) > 10) f.maxPerUser = 'At most 10 per booking.'
      if (t.description.trim().length > 300) f.description = 'Keep it under 300 characters.'
      if (Object.keys(f).length) tierFields[i] = f
    })
    if (Object.keys(tierFields).length) errors.tierFields = tierFields
  }
  return errors
}

export function hasErrors(errors: EventDraftErrors): boolean {
  const { tierFields, ...rest } = errors
  return Object.keys(rest).length > 0 || (!!tierFields && Object.keys(tierFields).length > 0)
}

/** How a saved event's visibility reads in lists; the same words as the form's choices. */
export function eventListingLabel(visibility: EventItem['visibility']): string {
  if (visibility === 'PUBLIC') return 'Listed publicly'
  return visibility === 'CLUB_ONLY' ? 'Club members only' : 'Hidden'
}

function visibilityFor(draft: EventDraft): 'PUBLIC' | 'CLUB_ONLY' | 'PRIVATE' {
  if (draft.listing === 'listed') return 'PUBLIC'
  return draft.clubId ? 'CLUB_ONLY' : 'PRIVATE'
}

/** `POST /events`. Call after validateEventDraft returned no errors. */
export function buildCreateEventPayload(draft: EventDraft): CreateEventInput {
  const payload: CreateEventInput = {
    title: draft.title.trim(),
    scheduledAt: new Date(draft.startsAt).toISOString(),
    category: draft.category,
    visibility: visibilityFor(draft),
    ...(draft.description.trim() ? { description: draft.description.trim() } : {}),
    ...(draft.endsAt ? { endedAt: new Date(draft.endsAt).toISOString() } : {}),
    ...(draft.clubId ? { clubId: draft.clubId } : {}),
    ...(draft.bannerImage.trim() ? { bannerImage: draft.bannerImage.trim() } : {}),
    ...(draft.ticketUrl.trim() ? { ticketUrl: draft.ticketUrl.trim() } : {}),
    ...(draft.capacity.trim() ? { maxAttendees: Number(draft.capacity) } : {}),
    ...venueFields(draft),
  }
  if (draft.ticketing === 'tiers') {
    payload.tiers = draft.tiers.map((t) => ({
      name: t.name.trim(),
      ...(t.description.trim() ? { description: t.description.trim() } : {}),
      price: Number(t.price),
      quantity: Number(t.quantity),
      maxPerUser: Number(t.maxPerUser),
    }))
    // Headline price on cards = the cheapest ticket.
    payload.price = Math.min(...payload.tiers.map((t) => t.price))
  } else {
    payload.price = 0
  }
  return payload
}

function venueFields(draft: EventDraft): Partial<CreateEventInput> {
  if (draft.venue) {
    return { location: draft.venue.name, latitude: draft.venue.lat, longitude: draft.venue.lng }
  }
  return draft.venueText.trim() ? { location: draft.venueText.trim() } : {}
}

/**
 * `PUT /events/:id`: only the fields the backend updates. Ticket tiers and the club are not
 * editable after creation (the update handler ignores them). An end time, limit or venue the
 * event had and the form no longer has is sent as `null`, which takes it off.
 */
export function buildUpdateEventPayload(draft: EventDraft, event: EventItem): UpdateEventInput {
  const venue = venueFields(draft)
  const capacity = draft.capacity.trim()
  return {
    title: draft.title.trim(),
    description: draft.description.trim(),
    category: draft.category,
    visibility: visibilityFor(draft),
    scheduledAt: new Date(draft.startsAt).toISOString(),
    ...(draft.endsAt
      ? { endedAt: new Date(draft.endsAt).toISOString() }
      : event.endedAt
        ? { endedAt: null }
        : {}),
    bannerImage: draft.bannerImage.trim(),
    ticketUrl: draft.ticketUrl.trim(),
    ...(capacity
      ? { maxAttendees: Number(capacity) }
      : event.maxAttendees
        ? { maxAttendees: null }
        : {}),
    ...(!venue.location && event.location
      ? { location: null, latitude: null, longitude: null }
      : venue),
  }
}

function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Pre-fills the edit form from a loaded event. */
export function draftFromEvent(event: EventItem): EventDraft {
  const hasCoords = typeof event.latitude === 'number' && typeof event.longitude === 'number'
  return {
    ...emptyEventDraft(),
    title: event.title,
    description: event.description ?? '',
    category: event.category ?? 'MEETUP',
    clubId: event.clubId ?? '',
    listing: event.visibility === 'PUBLIC' ? 'listed' : 'unlisted',
    startsAt: toLocalInput(event.scheduledAt),
    endsAt: toLocalInput(event.endedAt),
    venue:
      hasCoords && event.location
        ? { name: event.location, lat: event.latitude as number, lng: event.longitude as number }
        : null,
    venueText: hasCoords ? '' : (event.location ?? ''),
    bannerImage: event.bannerImage ?? '',
    ticketUrl: event.ticketUrl ?? '',
    capacity: event.maxAttendees ? String(event.maxAttendees) : '',
    ticketing: 'tiers',
    tiers: [],
  }
}

/** ₹1,250 / Free. Prices are rupees on events (not paise). */
export function formatRupees(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return '—'
  if (amount === 0) return 'Free'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount)
}
