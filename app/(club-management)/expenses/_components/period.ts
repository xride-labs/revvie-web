/** 'all' or 'YYYY-MM'. Maps to `GET /expenses?month=&year=`. */
export type Period = 'all' | `${number}-${number}`

export function periodParams(period: Period): { month?: number; year?: number } {
  if (period === 'all') return {}
  const [year, month] = period.split('-').map(Number)
  return { year, month }
}

export function periodLabel(period: Period): string {
  if (period === 'all') return 'All time'
  const { year, month } = periodParams(period)
  return new Date(year!, month! - 1, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  })
}

/** The current month and the 11 before it, newest first. */
export function recentPeriods(now = new Date(), count = 12): Period[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` as Period
  })
}
