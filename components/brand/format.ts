/**
 * Formatting helpers shared by the brand portal pages. Pure, unit-tested
 * (`format.test.ts`). Money from the API is in paise for campaigns and discounts and in
 * rupees for catalogue products and marketplace listings; the names say which.
 */

const rupeeFormat = (digits: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
const whole = rupeeFormat(0)
const withPaise = rupeeFormat(2)

export function formatRupees(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return '—'
  // Paise are written in full: "₹499.50", not "₹499.5".
  return (Number.isInteger(amount) ? whole : withPaise).format(amount)
}

export function formatPaise(paise: number | null | undefined): string {
  if (paise === null || paise === undefined || !Number.isFinite(paise)) return '—'
  return formatRupees(paise / 100)
}

export function formatCount(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—'
  return n.toLocaleString('en-IN')
}

const dateFmt = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '—' : dateFmt.format(d)
}

export function formatDateRange(from: string, until: string): string {
  const first = formatDate(from)
  const last = formatDate(until)
  return first === last ? first : `${first} – ${last}`
}

/** ISO timestamp → `YYYY-MM-DD` in the viewer's local time zone (for `<input type=date>`). */
export function toDateInputValue(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/**
 * `YYYY-MM-DD` from a date input → ISO timestamp at the start (or end) of that local day,
 * so "valid until 31 Dec" includes the whole of 31 Dec. Returns null for empty/invalid.
 */
export function dateInputToIso(value: string, edge: 'start' | 'end' = 'start'): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const time = edge === 'start' ? 'T00:00:00' : 'T23:59:59.999'
  const d = new Date(`${value}${time}`)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

/** Click-through rate in percent, or null when there were no impressions. */
export function clickThroughRate(clicks: number, impressions: number): number | null {
  if (!impressions || impressions <= 0) return null
  return (clicks / impressions) * 100
}

export function formatPercent(value: number | null, digits = 1): string {
  return value === null ? '—' : `${value.toFixed(digits)}%`
}

/** `PENDING_APPROVAL` → `Pending approval`. */
export function humanizeEnum(value: string | null | undefined): string {
  if (!value) return '—'
  const s = value.replace(/_/g, ' ').toLowerCase()
  return s.charAt(0).toUpperCase() + s.slice(1)
}
