export type DistanceUnits = 'metric' | 'imperial'

const KM_PER_MILE = 1.609344

/** Distance stored in km, shown in the rider's chosen units. */
export function convertDistance(km: number, units: DistanceUnits): number {
  return units === 'imperial' ? km / KM_PER_MILE : km
}

export function distanceUnitLabel(units: DistanceUnits): string {
  return units === 'imperial' ? 'mi' : 'km'
}

/** "1,204 km" / "748 mi"; one decimal under 10. */
export function formatDistance(km: number, units: DistanceUnits): string {
  const v = convertDistance(km, units)
  const rounded = v < 10 ? Math.round(v * 10) / 10 : Math.round(v)
  return `${rounded.toLocaleString('en-IN')} ${distanceUnitLabel(units)}`
}
