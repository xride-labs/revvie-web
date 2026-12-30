/** Who an ad is aimed at, and what a budget buys. Mirrors the app's ad screens. No I/O. */

/** The server's rate: ₹60 per thousand views. Budgets are metered at it; nothing is charged yet. */
export const PAISE_PER_VIEW = 6

export const DISTANCES_KM = [5, 10, 25, 50]

export const BIKE_CHOICES: { id: string; label: string }[] = [
  { id: 'CRUISER', label: 'Cruiser' },
  { id: 'SPORT', label: 'Sport' },
  { id: 'NAKED', label: 'Naked' },
  { id: 'ADVENTURE', label: 'Adventure' },
  { id: 'TOURING', label: 'Touring' },
  { id: 'CAFE_RACER', label: 'Cafe racer' },
  { id: 'SCOOTER', label: 'Scooter' },
  { id: 'COMMUTER', label: 'Commuter' },
  { id: 'SUPERBIKE', label: 'Superbike' },
]

/** The riding styles a rider can list on their profile in the app. */
export const RIDING_STYLES: { id: string; label: string }[] = [
  { id: 'cruising', label: 'Cruising' },
  { id: 'track', label: 'Track days' },
  { id: 'offroad', label: 'Off-road' },
  { id: 'commuting', label: 'Commuting' },
  { id: 'touring', label: 'Touring' },
  { id: 'stunting', label: 'Stunting' },
  { id: 'cafe_racer', label: 'Cafe racer' },
  { id: 'adv', label: 'ADV / dual sport' },
]

/** One line naming who is left out: distance and bikes. Riding styles only change the order. */
export function audienceSummary(ad: {
  radiusKm?: number | null
  targetBikeTypes?: string[]
}): string {
  const bikes = (ad.targetBikeTypes ?? []).map(
    (id) => BIKE_CHOICES.find((b) => b.id === id)?.label ?? id,
  )
  const parts = [
    ad.radiusKm ? `Within ${ad.radiusKm} km` : null,
    bikes.length ? `${bikes.join(', ')} riders` : null,
  ].filter(Boolean)
  return parts.length ? parts.join(' · ') : 'All riders'
}

/** About how many views a budget buys, rounded down to two figures. */
export function viewsFor(budgetRupees: string): number {
  const rupees = Number(budgetRupees.trim())
  if (!(rupees > 0)) return 0
  const views = Math.floor((rupees * 100) / PAISE_PER_VIEW)
  const step = 10 ** Math.max(0, String(views).length - 2)
  return Math.floor(views / step) * step
}

/** The calendar day in India (how the server groups figures) as YYYY-MM-DD. */
export function indiaDay(at: Date): string {
  return new Date(at.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10)
}

export interface DayFigures {
  day: string
  impressions: number
  clicks: number
  spentPaise: number
}

/**
 * The server lists only days that had a view or tap. This returns every day from the later of
 * the campaign's start and 13 days ago, up to today (or the campaign's end), so quiet days show.
 */
export function fillDays(
  daily: DayFigures[],
  startsAt: string,
  endsAt: string,
  now = new Date(),
): DayFigures[] {
  const day = 24 * 3_600_000
  const last = Math.min(now.getTime(), new Date(endsAt).getTime())
  const first = indiaDay(
    new Date(Math.max(new Date(startsAt).getTime(), now.getTime() - 13 * day)),
  )
  const seen = new Map(daily.map((d) => [d.day, d]))
  const out: DayFigures[] = []
  for (
    let t = Date.parse(`${first}T00:00:00Z`);
    t <= Date.parse(`${indiaDay(new Date(last))}T00:00:00Z`);
    t += day
  ) {
    const key = new Date(t).toISOString().slice(0, 10)
    out.push(seen.get(key) ?? { day: key, impressions: 0, clicks: 0, spentPaise: 0 })
  }
  return out
}
