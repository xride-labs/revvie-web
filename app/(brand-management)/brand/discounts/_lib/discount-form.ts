import type { Discount } from '@/entities/business/model'
import type { CreateDiscountInput } from '@/features/business/schemas'
import { dateInputToIso, toDateInputValue } from '@/components/brand/format'

export type DiscountKind = 'percent' | 'amount'

export interface DiscountFormValues {
  title: string
  code: string
  kind: DiscountKind
  percentOff: string
  /** Rupees as typed; stored as paise. */
  amountOff: string
  validFrom: string
  validUntil: string
  description: string
  isFeatured: boolean
}

export type DiscountFormErrors = Partial<Record<keyof DiscountFormValues, string>>

export const EMPTY_DISCOUNT_FORM: DiscountFormValues = {
  title: '',
  code: '',
  kind: 'percent',
  percentOff: '',
  amountOff: '',
  validFrom: '',
  validUntil: '',
  description: '',
  isFeatured: false,
}

export function discountToFormValues(d: Discount): DiscountFormValues {
  return {
    title: d.title,
    code: d.code ?? '',
    kind: d.percentOff != null ? 'percent' : 'amount',
    percentOff: d.percentOff != null ? String(d.percentOff) : '',
    amountOff: d.amountOffPaise != null ? String(d.amountOffPaise / 100) : '',
    validFrom: toDateInputValue(d.validFrom),
    validUntil: toDateInputValue(d.validUntil),
    description: d.description ?? '',
    isFeatured: d.isFeatured,
  }
}

/** Limits from the backend `createDiscountSchema` (business.routes.ts). */
export function validateDiscountForm(v: DiscountFormValues): DiscountFormErrors {
  const e: DiscountFormErrors = {}
  const title = v.title.trim()
  if (title.length < 2) e.title = 'Enter a title of at least 2 characters.'
  else if (title.length > 120) e.title = 'Keep the title under 120 characters.'
  if (v.code.trim().length > 40) e.code = 'Keep the code under 40 characters.'
  if (/\s/.test(v.code.trim())) e.code = 'Codes cannot contain spaces.'
  if (v.kind === 'percent') {
    const n = Number(v.percentOff)
    if (!v.percentOff.trim() || !Number.isInteger(n) || n < 1 || n > 100)
      e.percentOff = 'Enter a whole percentage from 1 to 100.'
  } else {
    const n = Number(v.amountOff)
    if (!v.amountOff.trim() || !Number.isFinite(n) || Math.round(n * 100) < 1)
      e.amountOff = 'Enter an amount of at least ₹0.01.'
  }
  const from = dateInputToIso(v.validFrom, 'start')
  const until = dateInputToIso(v.validUntil, 'end')
  if (!from) e.validFrom = 'Choose a start date.'
  if (!until) e.validUntil = 'Choose an end date.'
  if (from && until && new Date(until) <= new Date(from))
    e.validUntil = 'End after the start date.'
  if (v.description.trim().length > 2000) e.description = 'Keep it under 2000 characters.'
  return e
}

/** Form values → discount body. The unused value is sent as null so a type switch clears it. */
export function toDiscountPayload(v: DiscountFormValues): CreateDiscountInput {
  return {
    title: v.title.trim(),
    code: v.code.trim().toUpperCase() || null,
    description: v.description.trim() || null,
    percentOff: v.kind === 'percent' ? Number(v.percentOff) : null,
    amountOffPaise: v.kind === 'amount' ? Math.round(Number(v.amountOff) * 100) : null,
    validFrom: dateInputToIso(v.validFrom, 'start') ?? '',
    validUntil: dateInputToIso(v.validUntil, 'end') ?? '',
    isFeatured: v.isFeatured,
  }
}

export type DiscountState = 'scheduled' | 'running' | 'ended'

export function discountState(d: Pick<Discount, 'validFrom' | 'validUntil'>, now = Date.now()): DiscountState {
  if (new Date(d.validUntil).getTime() < now) return 'ended'
  if (new Date(d.validFrom).getTime() > now) return 'scheduled'
  return 'running'
}
