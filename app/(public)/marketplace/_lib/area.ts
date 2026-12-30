/**
 * The circle a visitor browses. Chosen once and remembered in a cookie (the server renders the
 * list, so it has to read it), and carried in the URL so a filtered view can be shared.
 * Nothing chosen means all of India.
 */
export interface BrowseArea {
  lat: number
  lng: number
  radiusKm: number
  label: string
}

export const AREA_COOKIE = 'revvie.marketArea'
export const DEFAULT_RADIUS_KM = 50
export const RADIUS_PRESETS = [5, 10, 25, 50, 100, 200, 500]

const MAX_RADIUS_KM = 500
const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60

/** Validates an area from the URL, a cookie or the picker; null when it is not a real point. */
export function normaliseArea(input: {
  lat?: unknown
  lng?: unknown
  radiusKm?: unknown
  label?: unknown
}): BrowseArea | null {
  const number = (value: unknown) =>
    value === undefined || value === null || value === '' ? Number.NaN : Number(value)
  const lat = number(input.lat)
  const lng = number(input.lng)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null
  const radius = number(input.radiusKm)
  const label = typeof input.label === 'string' ? input.label.trim().slice(0, 60) : ''
  return {
    lat: Math.round(lat * 100) / 100,
    lng: Math.round(lng * 100) / 100,
    radiusKm:
      Number.isFinite(radius) && radius >= 1
        ? Math.min(Math.round(radius), MAX_RADIUS_KM)
        : DEFAULT_RADIUS_KM,
    label: label || 'Chosen area',
  }
}

export function readAreaCookie(value: string | undefined): BrowseArea | null {
  if (!value) return null
  try {
    // The server's cookie store hands the value over already decoded.
    const text = value.startsWith('{') ? value : decodeURIComponent(value)
    const parsed: unknown = JSON.parse(text)
    return parsed && typeof parsed === 'object' ? normaliseArea(parsed) : null
  } catch {
    return null
  }
}

/** The `document.cookie` assignment that remembers an area, or forgets it for `null`. */
export function areaCookie(area: BrowseArea | null): string {
  const value = area ? encodeURIComponent(JSON.stringify(area)) : ''
  const age = area ? ONE_YEAR_SECONDS : 0
  return `${AREA_COOKIE}=${value}; Path=/; Max-Age=${age}; SameSite=Lax`
}

export function widerRadius(radiusKm: number): number | null {
  return RADIUS_PRESETS.find((preset) => preset > radiusKm) ?? null
}
