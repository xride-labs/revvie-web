/**
 * Form state, validation and PATCH-body building for the admin business, campaign and discount
 * editors. Only changed fields are sent, so an edit never overwrites a value the admin did not
 * touch. Limits mirror the backend's zod schemas in `admin.commerce.routes.ts`.
 */
import type { AdminAdCampaign, AdminDiscount } from '@/entities/admin/model'
import type {
  AdCampaignUpdate,
  AdminBusinessDetail,
  AdminBusinessUpdate,
  DiscountUpdate,
} from '@/features/admin/api/moderation'

import { fromLocalInput, toLocalInput } from '../../_lib/moderation'

export type FormErrors<K extends string> = Partial<Record<K, string>>

const isUrl = (v: string) => {
  try {
    const u = new URL(v)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
/** Empty text → null (clears the field), else trimmed text. */
const orNull = (v: string) => (v.trim() ? v.trim() : null)

function diff<T extends object>(next: T, prev: T): Partial<T> {
  const out: Partial<T> = {}
  for (const key of Object.keys(next) as (keyof T)[]) {
    if (next[key] !== prev[key]) out[key] = next[key]
  }
  return out
}

// ── Business ─────────────────────────────────────────────────────────────────────────────

export interface BusinessForm {
  displayName: string
  tagline: string
  description: string
  email: string
  phone: string
  websiteUrl: string
  city: string
  region: string
  country: string
}
export type BusinessField = keyof BusinessForm

export function businessFormFrom(b: AdminBusinessDetail): BusinessForm {
  return {
    displayName: b.displayName ?? '',
    tagline: b.tagline ?? '',
    description: b.description ?? '',
    email: b.email ?? '',
    phone: b.phone ?? '',
    websiteUrl: b.websiteUrl ?? '',
    city: b.city ?? '',
    region: b.region ?? '',
    country: b.country ?? '',
  }
}

export function validateBusinessForm(f: BusinessForm): FormErrors<BusinessField> {
  const e: FormErrors<BusinessField> = {}
  const name = f.displayName.trim()
  if (name.length < 2) e.displayName = 'Enter a name of at least 2 characters.'
  else if (name.length > 100) e.displayName = 'Keep the name under 100 characters.'
  if (f.tagline.trim().length > 200) e.tagline = 'Keep the tagline under 200 characters.'
  if (f.description.trim().length > 5000)
    e.description = 'Keep the description under 5,000 characters.'
  if (f.email.trim() && !isEmail(f.email.trim())) e.email = 'Enter a valid email address.'
  if (f.phone.trim().length > 40) e.phone = 'Keep the phone number under 40 characters.'
  // The backend adds https:// when the scheme is missing, so only check what it would accept.
  const site = f.websiteUrl.trim()
  if (site && !isUrl(/^https?:\/\//i.test(site) ? site : `https://${site}`)) {
    e.websiteUrl = 'Enter a valid web address.'
  }
  for (const k of ['city', 'region', 'country'] as const) {
    if (f[k].trim().length > 100) e[k] = 'Keep this under 100 characters.'
  }
  return e
}

export function businessUpdateFrom(
  next: BusinessForm,
  prev: BusinessForm,
): AdminBusinessUpdate {
  const map = (f: BusinessForm): AdminBusinessUpdate => ({
    displayName: f.displayName.trim(),
    tagline: orNull(f.tagline),
    description: orNull(f.description),
    email: orNull(f.email),
    phone: orNull(f.phone),
    websiteUrl: orNull(f.websiteUrl),
    city: orNull(f.city),
    region: orNull(f.region),
    country: orNull(f.country),
  })
  return diff(map(next), map(prev))
}

// ── Ad campaign ──────────────────────────────────────────────────────────────────────────

export interface CampaignForm {
  title: string
  ctaLabel: string
  ctaUrl: string
  /** datetime-local values */
  startsAt: string
  endsAt: string
  /** rupees, as typed */
  budget: string
  impressionCap: string
  reviewNotes: string
}
export type CampaignField = keyof CampaignForm

export function campaignFormFrom(
  c: Pick<
    AdminAdCampaign,
    | 'title'
    | 'ctaLabel'
    | 'ctaUrl'
    | 'startsAt'
    | 'endsAt'
    | 'budgetPaise'
    | 'impressionCap'
    | 'reviewNotes'
  >,
): CampaignForm {
  return {
    title: c.title ?? '',
    ctaLabel: c.ctaLabel ?? '',
    ctaUrl: c.ctaUrl ?? '',
    startsAt: toLocalInput(c.startsAt),
    endsAt: toLocalInput(c.endsAt),
    budget: String((c.budgetPaise ?? 0) / 100),
    impressionCap: c.impressionCap ? String(c.impressionCap) : '',
    reviewNotes: c.reviewNotes ?? '',
  }
}

const isWholeNumber = (v: string) => /^\d+$/.test(v.trim())
const isMoney = (v: string) => /^\d+(\.\d{1,2})?$/.test(v.trim())
/** The backend keeps money in paise and view caps in 32-bit columns. */
const MAX_RUPEES = 2_00_00_000
const MAX_VIEWS = 1_00_00_00_000

export function validateCampaignForm(f: CampaignForm): FormErrors<CampaignField> {
  const e: FormErrors<CampaignField> = {}
  const title = f.title.trim()
  if (title.length < 2) e.title = 'Enter a title of at least 2 characters.'
  else if (title.length > 120) e.title = 'Keep the title under 120 characters.'
  const cta = f.ctaLabel.trim()
  if (!cta) e.ctaLabel = 'Enter the button label.'
  else if (cta.length > 40) e.ctaLabel = 'Keep the label under 40 characters.'
  if (f.ctaUrl.trim() && !isUrl(f.ctaUrl.trim()))
    e.ctaUrl = 'Enter a full link starting with https://'
  const start = fromLocalInput(f.startsAt)
  const end = fromLocalInput(f.endsAt)
  if (!start) e.startsAt = 'Choose when the campaign starts.'
  if (!end) e.endsAt = 'Choose when the campaign ends.'
  else if (start && new Date(end) <= new Date(start))
    e.endsAt = 'The end has to be after the start.'
  if (!isMoney(f.budget)) e.budget = 'Enter an amount in rupees, like 5000.'
  else if (Number(f.budget) > MAX_RUPEES) e.budget = 'Keep the budget to ₹2 crore or less.'
  if (
    f.impressionCap.trim() &&
    (!isWholeNumber(f.impressionCap) || Number(f.impressionCap) < 1)
  ) {
    e.impressionCap = 'Enter a whole number of at least 1, or leave it empty.'
  } else if (Number(f.impressionCap) > MAX_VIEWS) {
    e.impressionCap = 'Keep the cap to 100 crore views or less.'
  }
  if (f.reviewNotes.trim().length > 2000)
    e.reviewNotes = 'Keep notes under 2,000 characters.'
  return e
}

export function campaignUpdateFrom(
  next: CampaignForm,
  prev: CampaignForm,
): AdCampaignUpdate {
  const map = (f: CampaignForm) => ({
    title: f.title.trim(),
    ctaLabel: f.ctaLabel.trim(),
    ctaUrl: orNull(f.ctaUrl),
    startsAt: fromLocalInput(f.startsAt) ?? undefined,
    endsAt: fromLocalInput(f.endsAt) ?? undefined,
    budgetPaise: Math.round(Number(f.budget.trim() || '0') * 100),
    impressionCap: f.impressionCap.trim() ? Number(f.impressionCap.trim()) : null,
    reviewNotes: orNull(f.reviewNotes),
  })
  return diff(map(next), map(prev)) as AdCampaignUpdate
}

// ── Discount ─────────────────────────────────────────────────────────────────────────────

export interface DiscountForm {
  title: string
  code: string
  description: string
  kind: 'percent' | 'amount'
  /** percent (1-100) or rupees, as typed */
  value: string
  validFrom: string
  validUntil: string
  isFeatured: boolean
}
export type DiscountField = Exclude<keyof DiscountForm, 'isFeatured' | 'kind'>

export function discountFormFrom(
  d: Pick<
    AdminDiscount,
    | 'title'
    | 'code'
    | 'description'
    | 'percentOff'
    | 'amountOffPaise'
    | 'validFrom'
    | 'validUntil'
    | 'isFeatured'
  >,
): DiscountForm {
  const percent = d.percentOff !== null && d.percentOff !== undefined
  return {
    title: d.title ?? '',
    code: d.code ?? '',
    description: d.description ?? '',
    kind:
      percent || d.amountOffPaise === null || d.amountOffPaise === undefined
        ? 'percent'
        : 'amount',
    value: percent
      ? String(d.percentOff)
      : d.amountOffPaise !== null && d.amountOffPaise !== undefined
        ? String(d.amountOffPaise / 100)
        : '',
    validFrom: toLocalInput(d.validFrom),
    validUntil: toLocalInput(d.validUntil),
    isFeatured: !!d.isFeatured,
  }
}

export function validateDiscountForm(f: DiscountForm): FormErrors<DiscountField> {
  const e: FormErrors<DiscountField> = {}
  const title = f.title.trim()
  if (title.length < 2) e.title = 'Enter a title of at least 2 characters.'
  else if (title.length > 120) e.title = 'Keep the title under 120 characters.'
  if (f.code.trim().length > 40) e.code = 'Keep the code under 40 characters.'
  if (f.description.trim().length > 2000)
    e.description = 'Keep the description under 2,000 characters.'
  if (f.kind === 'percent') {
    if (!isWholeNumber(f.value) || Number(f.value) < 1 || Number(f.value) > 100) {
      e.value = 'Enter a whole percentage from 1 to 100.'
    }
  } else if (!isMoney(f.value) || Number(f.value) <= 0) {
    e.value = 'Enter an amount in rupees, like 500.'
  } else if (Number(f.value) > MAX_RUPEES) {
    e.value = 'Keep the amount to ₹2 crore or less.'
  }
  const from = fromLocalInput(f.validFrom)
  const until = fromLocalInput(f.validUntil)
  if (!from) e.validFrom = 'Choose when the discount starts.'
  if (!until) e.validUntil = 'Choose when the discount ends.'
  else if (from && new Date(until) <= new Date(from))
    e.validUntil = 'The end has to be after the start.'
  return e
}

export function discountUpdateFrom(
  next: DiscountForm,
  prev: DiscountForm,
): DiscountUpdate {
  const map = (f: DiscountForm) => ({
    title: f.title.trim(),
    code: orNull(f.code),
    description: orNull(f.description),
    percentOff: f.kind === 'percent' ? Number(f.value.trim()) : null,
    amountOffPaise: f.kind === 'amount' ? Math.round(Number(f.value.trim()) * 100) : null,
    validFrom: fromLocalInput(f.validFrom) ?? undefined,
    validUntil: fromLocalInput(f.validUntil) ?? undefined,
    isFeatured: f.isFeatured,
  })
  return diff(map(next), map(prev)) as DiscountUpdate
}

/** "20% off" or "₹500 off". */
export function discountValueLabel(
  d: Pick<AdminDiscount, 'percentOff' | 'amountOffPaise'>,
): string {
  if (d.percentOff !== null && d.percentOff !== undefined) return `${d.percentOff}% off`
  if (d.amountOffPaise !== null && d.amountOffPaise !== undefined) {
    return `${new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(d.amountOffPaise / 100)} off`
  }
  return '—'
}
