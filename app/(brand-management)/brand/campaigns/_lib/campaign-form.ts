import type { AdCampaign, AdPlacementSlot } from '@/entities/business/model'
import type { CreateCampaignInput } from '@/features/business/schemas'
import { dateInputToIso, toDateInputValue } from '@/components/brand/format'

export interface CampaignFormValues {
  title: string
  ctaLabel: string
  ctaUrl: string
  imageUrl: string
  startsAt: string
  endsAt: string
  /** Rupees, as typed. Stored as paise. */
  budgetRupees: string
  impressionCap: string
  /** Rupees a day, as typed; empty for no daily limit. */
  dailyRupees: string
  slots: AdPlacementSlot[]
  /** Distance from the business pin; null for anywhere. */
  radiusKm: number | null
  bikeTypes: string[]
  /** Riding styles riders list on their profile; they raise the ad's rank. */
  styles: string[]
}

/** The server refuses anything smaller. */
export const MIN_BUDGET_RUPEES = 100

export type CampaignFormErrors = Partial<Record<keyof CampaignFormValues, string>>

export const EMPTY_CAMPAIGN_FORM: CampaignFormValues = {
  title: '',
  ctaLabel: '',
  ctaUrl: '',
  imageUrl: '',
  startsAt: '',
  endsAt: '',
  budgetRupees: '',
  impressionCap: '',
  dailyRupees: '',
  slots: [],
  radiusKm: null,
  bikeTypes: [],
  styles: [],
}

export function campaignToFormValues(c: AdCampaign): CampaignFormValues {
  return {
    title: c.title,
    ctaLabel: c.ctaLabel,
    ctaUrl: c.ctaUrl ?? '',
    imageUrl: c.imageUrl,
    startsAt: toDateInputValue(c.startsAt),
    endsAt: toDateInputValue(c.endsAt),
    budgetRupees: c.budgetPaise ? String(c.budgetPaise / 100) : '',
    impressionCap: c.impressionCap ? String(c.impressionCap) : '',
    dailyRupees: c.dailyBudgetPaise ? String(c.dailyBudgetPaise / 100) : '',
    slots: [...c.slots],
    radiusKm: c.radiusKm ?? null,
    bikeTypes: [...(c.targetBikeTypes ?? [])],
    styles: [...c.targetTags],
  }
}

function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

/**
 * Same limits as the backend `createCampaignSchema` (business.routes.ts). A creative is only
 * required when the campaign already has one: the server cannot clear it, only replace it.
 */
export function validateCampaignForm(
  v: CampaignFormValues,
  { requireImage = false }: { requireImage?: boolean } = {},
): CampaignFormErrors {
  const e: CampaignFormErrors = {}
  const title = v.title.trim()
  if (title.length < 2) e.title = 'Enter a title of at least 2 characters.'
  else if (title.length > 120) e.title = 'Keep the title under 120 characters.'
  const cta = v.ctaLabel.trim()
  if (!cta) e.ctaLabel = 'Enter the button text riders will see.'
  else if (cta.length > 40) e.ctaLabel = 'Keep the button text under 40 characters.'
  if (v.ctaUrl.trim() && !isHttpUrl(v.ctaUrl.trim()))
    e.ctaUrl = 'Enter a full link starting with https://'
  if (requireImage && !v.imageUrl) e.imageUrl = 'Add the creative riders will see.'
  const start = dateInputToIso(v.startsAt, 'start')
  const end = dateInputToIso(v.endsAt, 'end')
  if (!start) e.startsAt = 'Choose a start date.'
  if (!end) e.endsAt = 'Choose an end date.'
  if (start && end && new Date(end) <= new Date(start))
    e.endsAt = 'End after the start date.'
  const budget = Number(v.budgetRupees)
  if (!Number.isFinite(budget) || budget < MIN_BUDGET_RUPEES)
    e.budgetRupees = `Enter a budget of ₹${MIN_BUDGET_RUPEES} or more.`
  if (v.dailyRupees.trim()) {
    const daily = Number(v.dailyRupees)
    const total = Number(v.budgetRupees)
    if (!Number.isFinite(daily) || daily < 1) e.dailyRupees = 'Enter ₹1 or more.'
    else if (total > 0 && daily > total)
      e.dailyRupees = 'Keep the daily limit within the budget.'
  }
  if (v.impressionCap.trim()) {
    const n = Number(v.impressionCap)
    if (!Number.isInteger(n) || n < 1)
      e.impressionCap = 'Enter a whole number of 1 or more.'
  }
  if (v.slots.length === 0) e.slots = 'Pick at least one placement.'
  return e
}

/** Form values → `POST/PATCH /business/:id/campaigns` body. Call after validation. */
export function toCampaignPayload(v: CampaignFormValues): CreateCampaignInput {
  const cap = v.impressionCap.trim() ? Number(v.impressionCap) : undefined
  return {
    title: v.title.trim(),
    ctaLabel: v.ctaLabel.trim(),
    ctaUrl: v.ctaUrl.trim() || null,
    ...(v.imageUrl ? { imageUrl: v.imageUrl } : {}),
    startsAt: dateInputToIso(v.startsAt, 'start') ?? '',
    endsAt: dateInputToIso(v.endsAt, 'end') ?? '',
    budgetPaise: Math.round(Number(v.budgetRupees) * 100),
    dailyBudgetPaise: v.dailyRupees.trim()
      ? Math.round(Number(v.dailyRupees) * 100)
      : null,
    slots: v.slots,
    targetTags: v.styles,
    radiusKm: v.radiusKm,
    targetBikeTypes: v.bikeTypes,
    ...(cap ? { impressionCap: cap } : {}),
  }
}

/** A picked file is a data URL: upload it first so the campaign stores a hosted address. */
export async function withHostedImage(
  values: CampaignFormValues,
  upload: (dataUrl: string) => Promise<{ imageUrl: string }>,
): Promise<CampaignFormValues> {
  if (!values.imageUrl.startsWith('data:')) return values
  const { imageUrl } = await upload(values.imageUrl)
  return { ...values, imageUrl }
}
