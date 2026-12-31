import { describe, expect, it } from 'vitest'

import type { AdminBusinessDetail } from '@/features/admin/api/moderation'

import {
  businessFormFrom,
  businessUpdateFrom,
  campaignFormFrom,
  campaignUpdateFrom,
  discountFormFrom,
  discountUpdateFrom,
  discountValueLabel,
  validateBusinessForm,
  validateCampaignForm,
  validateDiscountForm,
} from './commerce-forms'

const business = {
  id: 'b1',
  displayName: 'Torque Garage',
  tagline: 'Fast service',
  description: null,
  email: 'hi@torque.example',
  phone: null,
  websiteUrl: null,
  city: 'Pune',
  region: null,
  country: 'India',
} as unknown as AdminBusinessDetail

const campaign = {
  title: 'Monsoon tyres',
  ctaLabel: 'Shop',
  ctaUrl: 'https://torque.example/tyres',
  startsAt: new Date(2026, 11, 1, 9, 0).toISOString(),
  endsAt: new Date(2026, 11, 31, 21, 0).toISOString(),
  budgetPaise: 500000,
  impressionCap: null,
  reviewNotes: null,
}

const discount = {
  title: 'Winter service',
  code: 'WINTER10',
  description: null,
  percentOff: 10,
  amountOffPaise: null,
  validFrom: new Date(2026, 11, 1, 0, 0).toISOString(),
  validUntil: new Date(2027, 0, 31, 23, 0).toISOString(),
  isFeatured: false,
}

describe('business form', () => {
  it('sends only the fields that changed and clears emptied ones', () => {
    const prev = businessFormFrom(business)
    const next = { ...prev, tagline: '', city: 'Mumbai' }
    expect(businessUpdateFrom(next, prev)).toEqual({ tagline: null, city: 'Mumbai' })
    expect(businessUpdateFrom(prev, prev)).toEqual({})
  })

  it('validates name, email and website the way the backend does', () => {
    const f = businessFormFrom(business)
    expect(validateBusinessForm(f)).toEqual({})
    expect(validateBusinessForm({ ...f, displayName: 'T' }).displayName).toBeDefined()
    expect(validateBusinessForm({ ...f, email: 'nope' }).email).toBeDefined()
    // The backend prefixes https:// itself, so a bare domain is fine.
    expect(
      validateBusinessForm({ ...f, websiteUrl: 'torque.example' }).websiteUrl,
    ).toBeUndefined()
    expect(
      validateBusinessForm({ ...f, websiteUrl: 'not a url' }).websiteUrl,
    ).toBeDefined()
  })
})

describe('campaign form', () => {
  it('converts rupees to paise and sends only changes', () => {
    const prev = campaignFormFrom(campaign)
    expect(prev.budget).toBe('5000')
    const body = campaignUpdateFrom({ ...prev, budget: '7500.50', ctaUrl: '' }, prev)
    expect(body).toEqual({ budgetPaise: 750050, ctaUrl: null })
  })

  it('rejects an end before the start, a bad link and a bad cap', () => {
    const f = campaignFormFrom(campaign)
    expect(validateCampaignForm(f)).toEqual({})
    const errs = validateCampaignForm({
      ...f,
      endsAt: '2026-11-01T09:00',
      ctaUrl: 'torque',
      impressionCap: '0',
      budget: '12abc',
    })
    expect(Object.keys(errs).sort()).toEqual([
      'budget',
      'ctaUrl',
      'endsAt',
      'impressionCap',
    ])
  })

  it('stops numbers the database cannot hold', () => {
    const f = campaignFormFrom(campaign)
    expect(validateCampaignForm({ ...f, budget: '30000000' }).budget).toBeDefined()
    expect(validateCampaignForm({ ...f, budget: '20000000' }).budget).toBeUndefined()
    expect(
      validateCampaignForm({ ...f, impressionCap: '99999999999' }).impressionCap,
    ).toBeDefined()
    const d = discountFormFrom(discount)
    expect(
      validateDiscountForm({ ...d, kind: 'amount', value: '30000000' }).value,
    ).toBeDefined()
  })
})

describe('discount form', () => {
  it('switches between percent and amount without leaving both set', () => {
    const prev = discountFormFrom(discount)
    expect(prev.kind).toBe('percent')
    const body = discountUpdateFrom({ ...prev, kind: 'amount', value: '250' }, prev)
    expect(body).toEqual({ percentOff: null, amountOffPaise: 25000 })
  })

  it('sends the featured flag and validates the value range', () => {
    const prev = discountFormFrom(discount)
    expect(discountUpdateFrom({ ...prev, isFeatured: true }, prev)).toEqual({
      isFeatured: true,
    })
    expect(validateDiscountForm({ ...prev, value: '150' }).value).toBeDefined()
    expect(
      validateDiscountForm({ ...prev, kind: 'amount', value: '0' }).value,
    ).toBeDefined()
    expect(validateDiscountForm(prev)).toEqual({})
  })

  it('labels the discount value', () => {
    expect(discountValueLabel({ percentOff: 15, amountOffPaise: null })).toBe('15% off')
    expect(discountValueLabel({ percentOff: null, amountOffPaise: 50000 })).toBe(
      '₹500 off',
    )
    expect(discountValueLabel({ percentOff: null, amountOffPaise: null })).toBe('—')
  })
})
