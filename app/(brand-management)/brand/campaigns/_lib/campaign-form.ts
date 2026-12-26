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
  slots: AdPlacementSlot[]
}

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
  slots: [],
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
    slots: [...c.slots],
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

/** Same limits as the backend `createCampaignSchema` (business.routes.ts). */
export function validateCampaignForm(v: CampaignFormValues): CampaignFormErrors {
  const e: CampaignFormErrors = {}
  const title = v.title.trim()
  if (title.length < 2) e.title = 'Enter a title of at least 2 characters.'
  else if (title.length > 120) e.title = 'Keep the title under 120 characters.'
  const cta = v.ctaLabel.trim()
  if (!cta) e.ctaLabel = 'Enter the button text riders will see.'
  else if (cta.length > 40) e.ctaLabel = 'Keep the button text under 40 characters.'
  if (v.ctaUrl.trim() && !isHttpUrl(v.ctaUrl.trim()))
    e.ctaUrl = 'Enter a full link starting with https://'
  if (!v.imageUrl) e.imageUrl = 'Add the creative riders will see.'
  const start = dateInputToIso(v.startsAt, 'start')
  const end = dateInputToIso(v.endsAt, 'end')
  if (!start) e.startsAt = 'Choose a start date.'
  if (!end) e.endsAt = 'Choose an end date.'
  if (start && end && new Date(end) <= new Date(start)) e.endsAt = 'End after the start date.'
  if (v.budgetRupees.trim()) {
    const n = Number(v.budgetRupees)
    if (!Number.isFinite(n) || n < 0) e.budgetRupees = 'Enter a budget of 0 or more.'
  }
  if (v.impressionCap.trim()) {
    const n = Number(v.impressionCap)
    if (!Number.isInteger(n) || n < 1) e.impressionCap = 'Enter a whole number of 1 or more.'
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
    imageUrl: v.imageUrl,
    startsAt: dateInputToIso(v.startsAt, 'start') ?? '',
    endsAt: dateInputToIso(v.endsAt, 'end') ?? '',
    budgetPaise: v.budgetRupees.trim() ? Math.round(Number(v.budgetRupees) * 100) : 0,
    slots: v.slots,
    targetTags: [],
    ...(cap ? { impressionCap: cap } : {}),
  }
}
