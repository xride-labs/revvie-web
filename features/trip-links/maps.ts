/**
 * Google Maps URLs (documented "Maps URLs" API, no key needed). They open the Maps app on
 * phones and maps.google.com elsewhere.
 * https://developers.google.com/maps/documentation/urls/get-started
 */
export interface MapPoint {
  lat: number | null | undefined
  lng: number | null | undefined
  /** Address text, used when there are no coordinates. */
  label?: string | null
}

function hasCoords(p: MapPoint | null | undefined): p is { lat: number; lng: number } & MapPoint {
  return (
    !!p &&
    typeof p.lat === 'number' &&
    typeof p.lng === 'number' &&
    Number.isFinite(p.lat) &&
    Number.isFinite(p.lng)
  )
}

function pointParam(p: MapPoint): string | null {
  if (hasCoords(p)) return `${p.lat},${p.lng}`
  const label = p.label?.trim()
  return label ? label : null
}

/** A single place: pin on the map. Null when there is nothing to point at. */
export function googleMapsPlaceUrl(point: MapPoint | null | undefined): string | null {
  if (!point) return null
  const q = pointParam(point)
  if (!q) return null
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
}

/**
 * Directions from origin to destination via up to 9 stops (Maps URLs cap). Falls back to a
 * place pin when there is no usable destination.
 */
export function googleMapsDirectionsUrl(
  origin: MapPoint,
  destination?: MapPoint | null,
  stops: MapPoint[] = [],
): string | null {
  const from = pointParam(origin)
  const to = destination ? pointParam(destination) : null
  if (!from) return to ? googleMapsPlaceUrl(destination) : null
  if (!to) return googleMapsPlaceUrl(origin)
  const params = new URLSearchParams({
    api: '1',
    origin: from,
    destination: to,
    travelmode: 'driving',
  })
  const via = stops
    .map(pointParam)
    .filter((s): s is string => !!s)
    .slice(0, 9)
  if (via.length) params.set('waypoints', via.join('|'))
  return `https://www.google.com/maps/dir/?${params.toString()}`
}

/** Reads `[{ latitude, longitude, name? }]` (the shape POST /rides stores) defensively. */
export function parseRideWaypoints(raw: unknown): MapPoint[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((w): MapPoint | null => {
      if (!w || typeof w !== 'object') return null
      const o = w as Record<string, unknown>
      const lat = typeof o.latitude === 'number' ? o.latitude : typeof o.lat === 'number' ? o.lat : null
      const lng =
        typeof o.longitude === 'number' ? o.longitude : typeof o.lng === 'number' ? o.lng : null
      const label = typeof o.name === 'string' ? o.name : typeof o.address === 'string' ? o.address : null
      if (lat === null || lng === null) return label ? { lat: null, lng: null, label } : null
      return { lat, lng, label }
    })
    .filter((p): p is MapPoint => p !== null)
}
